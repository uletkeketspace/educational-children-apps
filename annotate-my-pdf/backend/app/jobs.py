"""A small background queue kept in SQLite, so it survives a restart."""

import logging
import threading
import uuid
from datetime import datetime, timezone
from typing import Callable

from .db import Database

log = logging.getLogger(__name__)

Progress = Callable[[float], None]
Handler = Callable[[str, Progress], None]  # (project_id, report_progress)


class JobError(Exception):
    """A failure whose message is safe and useful to show to the user."""


class JobQueue:
    def __init__(self, db: Database, handlers: dict[str, Handler]):
        self.db = db
        self.handlers = handlers
        self._wake = threading.Event()
        self._stop = threading.Event()
        self._thread = threading.Thread(target=self._work, name="jobs", daemon=True)

    def start(self) -> None:
        with self.db.connect() as db:
            # Work interrupted by closing the app starts again from the beginning.
            db.execute("UPDATE job SET status = 'queued', progress = 0 WHERE status = 'running'")
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        self._wake.set()
        self._thread.join(timeout=5)

    def add(self, db, project_id: str, kind: str) -> None:
        """Add a job in the caller's transaction. Call wake() after it commits."""
        db.execute(
            "INSERT INTO job (id, project_id, kind, status, created_at) VALUES (?, ?, ?, 'queued', ?)",
            (uuid.uuid4().hex, project_id, kind, datetime.now(timezone.utc).isoformat()),
        )

    def retry(self, job_id: str) -> bool:
        with self.db.connect() as db:
            changed = db.execute(
                "UPDATE job SET status = 'queued', progress = 0, error = NULL "
                "WHERE id = ? AND status = 'failed'",
                (job_id,),
            ).rowcount
        self.wake()
        return changed == 1

    def wake(self) -> None:
        self._wake.set()

    def _work(self) -> None:
        while not self._stop.is_set():
            self._wake.clear()
            try:
                while not self._stop.is_set() and self._run_next():
                    pass
            except Exception:
                log.exception("The job queue hit an error and will try again")
                self._wake.wait(timeout=5)
                continue
            self._wake.wait()

    def _run_next(self) -> bool:
        with self.db.connect() as db:
            job = db.execute(
                "SELECT * FROM job WHERE status = 'queued' ORDER BY created_at LIMIT 1"
            ).fetchone()
            if job is None:
                return False
            db.execute(
                "UPDATE job SET status = 'running', attempts = attempts + 1 WHERE id = ?",
                (job["id"],),
            )

        def report(progress: float) -> None:
            with self.db.connect() as db:
                db.execute("UPDATE job SET progress = ? WHERE id = ?", (progress, job["id"]))

        status, error = "done", None
        try:
            self.handlers[job["kind"]](job["project_id"], report)
        except JobError as e:
            status, error = "failed", str(e)
        except Exception:
            with self.db.connect() as db:
                deleted = not db.execute("SELECT 1 FROM job WHERE id = ?", (job["id"],)).fetchone()
            if deleted:  # the user removed the project while it was being read
                return True
            log.exception("Job %s failed", job["kind"])
            status, error = "failed", "Something went wrong while reading this file. Try again."
        with self.db.connect() as db:
            db.execute(
                "UPDATE job SET status = ?, error = ?, progress = ? WHERE id = ?",
                (status, error, 1 if status == "done" else 0, job["id"]),
            )
        return True
