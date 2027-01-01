import hashlib
import json
import logging
import mimetypes
import shutil
import time
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from pypdf import PdfReader

from .config import Settings, load_settings
from .db import Database
from .jobs import JobError, JobQueue
from .pdf_export import Note, export_pdf
from .pdf_extract import extract_pages
from .security import COOKIE, Pairing, check_request

log = logging.getLogger(__name__)

# Windows sometimes reports the wrong type for these, which breaks the page.
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("application/wasm", ".wasm")

CSP = (
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; "
    "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data: blob:; "
    "object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
)
REVIEWED = ("accepted", "edited")


class NoteIn(BaseModel):
    page: int = Field(ge=1)
    word_indexes: list[int] = Field(min_length=1, max_length=200)
    explanation: str = Field(max_length=10_000)


class PinIn(BaseModel):
    pin: str = Field(max_length=20)


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or load_settings()
    settings.files_dir.mkdir(parents=True, exist_ok=True)
    database = Database(settings.data_dir / "annotate.db")
    pairing = Pairing(settings.pin)

    def pdf_path(db, project_id: str) -> tuple[Path, str]:
        row = db.execute(
            "SELECT path, original_name FROM source_file WHERE project_id = ? AND kind = 'pdf'",
            (project_id,),
        ).fetchone()
        if row is None:
            raise HTTPException(404, "This project no longer exists.")
        path = settings.files_dir / row["path"]
        return path, row["original_name"]

    def read_pdf(project_id: str, report) -> None:
        with database.connect() as db:
            path, _ = pdf_path(db, project_id)
            db.execute("DELETE FROM page WHERE project_id = ?", (project_id,))
        if not path.exists():
            raise JobError("The imported PDF is missing. Delete this project and import it again.")
        total = len(PdfReader(path).pages)
        for page in extract_pages(path):
            with database.connect() as db:
                db.execute(
                    "INSERT INTO page VALUES (?, ?, ?, ?, ?, ?)",
                    (project_id, page.number, page.width, page.height, page.rotation, page.text_source),
                )
                db.executemany(
                    "INSERT INTO pdf_word (project_id, page, idx, line, text, normalised, x0, y0, x1, y1) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    [
                        (project_id, page.number, i, w.line, w.text, w.normalised, *w.box)
                        for i, w in enumerate(page.words)
                    ],
                )
            report(page.number / total)

    jobs = JobQueue(database, {"read_pdf": read_pdf})

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        remove_orphans()
        jobs.start()
        yield
        jobs.stop()

    def remove_orphans() -> None:
        """Remove files left behind by an import or delete that was cut short."""
        with database.connect() as db:
            known = {row["id"] for row in db.execute("SELECT id FROM project")}
        for folder in settings.files_dir.iterdir():
            if folder.name not in known:
                remove_folder(folder)

    app = FastAPI(title="Annotate My PDF", lifespan=lifespan, docs_url=None, redoc_url=None)

    @app.middleware("http")
    async def guard(request: Request, call_next):
        response = check_request(request, pairing) or await call_next(request)
        response.headers["Content-Security-Policy"] = CSP
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.post("/api/pair")
    def pair(body: PinIn, response: Response):
        session, error = pairing.try_pin(body.pin.strip())
        if error:
            raise HTTPException(403, error)
        response.set_cookie(COOKIE, session, httponly=True, samesite="strict")
        return {"ok": True}

    # --- projects -----------------------------------------------------------

    def project_json(db, row) -> dict:
        job = db.execute(
            "SELECT id, status, progress, error FROM job WHERE project_id = ? "
            "ORDER BY created_at DESC LIMIT 1",
            (row["id"],),
        ).fetchone()
        notes = db.execute(
            "SELECT count(*) FROM annotation WHERE project_id = ?", (row["id"],)
        ).fetchone()[0]
        return {**dict(row), "note_count": notes, "job": dict(job)}

    @app.get("/api/projects")
    def list_projects():
        with database.connect() as db:
            rows = db.execute("SELECT * FROM project ORDER BY created_at DESC").fetchall()
            return [project_json(db, row) for row in rows]

    @app.post("/api/projects", status_code=201)
    async def import_pdf(request: Request, filename: str):
        name = Path(filename.replace("\\", "/")).name.strip()[:200] or "document.pdf"
        if not name.lower().endswith(".pdf"):
            raise HTTPException(415, "Choose a PDF file (its name should end in .pdf).")
        project_id = uuid.uuid4().hex
        folder = settings.files_dir / project_id
        folder.mkdir()
        path = folder / "original.pdf"
        try:
            size, digest = 0, hashlib.sha256()
            with path.open("wb") as file:
                async for chunk in request.stream():
                    size += len(chunk)
                    if size > settings.max_pdf_bytes:
                        limit = settings.max_pdf_bytes // (1024 * 1024)
                        raise HTTPException(413, f"This PDF is larger than the {limit} MB limit.")
                    digest.update(chunk)
                    file.write(chunk)
            await run_in_threadpool(check_pdf, path, settings.max_pdf_pages)
            with database.connect() as db:
                db.execute(
                    "INSERT INTO project VALUES (?, ?, ?)", (project_id, name[:-4] or name, now())
                )
                db.execute(
                    "INSERT INTO source_file (id, project_id, kind, original_name, size, sha256, path) "
                    "VALUES (?, ?, 'pdf', ?, ?, ?, ?)",
                    (uuid.uuid4().hex, project_id, name, size, digest.hexdigest(), f"{project_id}/original.pdf"),
                )
                jobs.add(db, project_id, "read_pdf")
        except BaseException:
            shutil.rmtree(folder, ignore_errors=True)
            raise
        jobs.wake()
        return {"id": project_id}

    @app.get("/api/projects/{project_id}")
    def get_project(project_id: str):
        with database.connect() as db:
            row = db.execute("SELECT * FROM project WHERE id = ?", (project_id,)).fetchone()
            if row is None:
                raise HTTPException(404, "This project no longer exists.")
            pages = db.execute(
                "SELECT number, width, height, rotation, text_source FROM page "
                "WHERE project_id = ? ORDER BY number",
                (project_id,),
            )
            return {**project_json(db, row), "pages": [dict(p) for p in pages]}

    @app.delete("/api/projects/{project_id}", status_code=204)
    def delete_project(project_id: str):
        with database.connect() as db:
            if not db.execute("DELETE FROM project WHERE id = ?", (project_id,)).rowcount:
                raise HTTPException(404, "This project no longer exists.")
        database.compact()
        confirm_removed([settings.files_dir / project_id])

    @app.delete("/api/data", status_code=204)
    def delete_everything():
        with database.connect() as db:
            ids = [row["id"] for row in db.execute("SELECT id FROM project")]
            db.execute("DELETE FROM project")
        database.compact()
        confirm_removed([settings.files_dir / i for i in ids])

    @app.post("/api/jobs/{job_id}/retry", status_code=204)
    def retry_job(job_id: str):
        if not jobs.retry(job_id):
            raise HTTPException(409, "Only a failed job can be retried.")

    @app.get("/api/projects/{project_id}/pdf")
    def get_pdf(project_id: str):
        with database.connect() as db:
            path, _ = pdf_path(db, project_id)
        if not path.exists():
            raise HTTPException(404, "The imported PDF is missing.")
        return FileResponse(path, media_type="application/pdf")

    @app.get("/api/projects/{project_id}/pages/{page}/words")
    def get_words(project_id: str, page: int):
        with database.connect() as db:
            rows = db.execute(
                "SELECT idx, text, x0, y0, x1, y1 FROM pdf_word "
                "WHERE project_id = ? AND page = ? ORDER BY idx",
                (project_id, page),
            )
            return [
                {"idx": r["idx"], "text": r["text"], "box": [r["x0"], r["y0"], r["x1"], r["y1"]]}
                for r in rows
            ]

    # --- notes --------------------------------------------------------------

    def resolve_words(db, project_id: str, note: NoteIn) -> tuple[str, list[int], list[list[float]]]:
        """Take the phrase and coordinates from the PDF, never from the browser."""
        indexes = sorted(set(note.word_indexes))
        marks = ",".join("?" * len(indexes))
        words = db.execute(
            f"SELECT idx, line, text, x0, y0, x1, y1 FROM pdf_word "
            f"WHERE project_id = ? AND page = ? AND idx IN ({marks}) ORDER BY idx",
            (project_id, note.page, *indexes),
        ).fetchall()
        if len(words) != len(indexes):
            raise HTTPException(422, "Those words are not on this page.")
        return " ".join(w["text"] for w in words), indexes, merge_boxes(words)

    def note_json(row) -> dict:
        data = dict(row)
        data["word_indexes"] = json.loads(data["word_indexes"])
        data["boxes"] = json.loads(data["boxes"])
        return data

    def find_note(db, note_id: str):
        row = db.execute("SELECT * FROM annotation WHERE id = ?", (note_id,)).fetchone()
        if row is None:
            raise HTTPException(404, "This note no longer exists.")
        return row

    def clean(explanation: str) -> str:
        text = explanation.strip()
        if not text:
            raise HTTPException(422, "Write a note before saving.")
        return text

    @app.get("/api/projects/{project_id}/notes")
    def list_notes(project_id: str):
        with database.connect() as db:
            rows = db.execute(
                "SELECT * FROM annotation WHERE project_id = ?", (project_id,)
            ).fetchall()
        notes = [note_json(row) for row in rows]
        return sorted(notes, key=lambda n: (n["page"], n["word_indexes"][0], n["created_at"]))

    @app.post("/api/projects/{project_id}/notes", status_code=201)
    def add_note(project_id: str, note: NoteIn):
        text = clean(note.explanation)
        with database.connect() as db:
            phrase, indexes, boxes = resolve_words(db, project_id, note)
            note_id, time_now = uuid.uuid4().hex, now()
            db.execute(
                "INSERT INTO annotation (id, project_id, page, phrase, word_indexes, boxes, explanation, "
                "origin, status, created_at, updated_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, 'manual', 'accepted', ?, ?)",
                (note_id, project_id, note.page, phrase, json.dumps(indexes), json.dumps(boxes),
                 text, time_now, time_now),
            )  # fmt: skip
            return note_json(find_note(db, note_id))

    @app.put("/api/notes/{note_id}")
    def edit_note(note_id: str, note: NoteIn):
        text = clean(note.explanation)
        with database.connect() as db:
            project_id = find_note(db, note_id)["project_id"]
            phrase, indexes, boxes = resolve_words(db, project_id, note)
            db.execute(
                "UPDATE annotation SET page = ?, phrase = ?, word_indexes = ?, boxes = ?, "
                "explanation = ?, status = 'edited', updated_at = ? WHERE id = ?",
                (note.page, phrase, json.dumps(indexes), json.dumps(boxes), text, now(), note_id),
            )
            return note_json(find_note(db, note_id))

    @app.delete("/api/notes/{note_id}", status_code=204)
    def delete_note(note_id: str):
        with database.connect() as db:
            find_note(db, note_id)
            db.execute("DELETE FROM annotation WHERE id = ?", (note_id,))

    @app.get("/api/projects/{project_id}/export")
    def export(project_id: str):
        with database.connect() as db:
            path, name = pdf_path(db, project_id)
            # Suggestions that nobody has reviewed must never be exported.
            rows = db.execute(
                "SELECT * FROM annotation WHERE project_id = ? AND status IN (?, ?) ORDER BY page",
                (project_id, *REVIEWED),
            ).fetchall()
        if not rows:
            raise HTTPException(409, "There are no notes to export yet.")
        notes = [
            Note(
                id=r["id"],
                page=r["page"],
                boxes=json.loads(r["boxes"]),
                explanation=r["explanation"],
                quote=r["quote"],
                start_time=r["start_time"],
                end_time=r["end_time"],
            )
            for r in rows
        ]
        try:
            data = export_pdf(path, notes)
        except Exception:
            log.exception("Export failed")
            raise HTTPException(500, "The annotated PDF could not be created. Your notes are safe.")
        filename = quote(f"{name[:-4]}-annotated.pdf")
        return Response(
            data,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename*=UTF-8''{filename}"},
        )

    if settings.frontend_dir.is_dir():
        app.mount("/", StaticFiles(directory=settings.frontend_dir, html=True))
    return app


def check_pdf(path: Path, max_pages: int) -> None:
    with path.open("rb") as file:
        if b"%PDF-" not in file.read(1024):
            raise HTTPException(415, "This file is not a PDF, even though its name ends in .pdf.")
    try:
        reader = PdfReader(path)
        if reader.is_encrypted:
            raise HTTPException(
                422, "This PDF is password-protected. Save an unprotected copy and import that."
            )
        pages = len(reader.pages)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(422, "This PDF is damaged and could not be opened.")
    if pages == 0:
        raise HTTPException(422, "This PDF has no pages.")
    if pages > max_pages:
        raise HTTPException(413, f"This PDF has {pages} pages. The limit is {max_pages}.")


def merge_boxes(words) -> list[list[float]]:
    """Join neighbouring words on a line into one box, so highlights have no gaps."""
    boxes: list[list[float]] = []
    previous = None
    for w in words:
        if previous and w["line"] == previous["line"] and w["idx"] == previous["idx"] + 1:
            box = boxes[-1]
            box[0], box[1] = min(box[0], w["x0"]), min(box[1], w["y0"])
            box[2], box[3] = max(box[2], w["x1"]), max(box[3], w["y1"])
        else:
            boxes.append([w["x0"], w["y0"], w["x1"], w["y1"]])
        previous = w
    return boxes


def remove_folder(folder: Path) -> bool:
    # On Windows a file can't be deleted while the background job still has it open.
    for _ in range(20):
        shutil.rmtree(folder, ignore_errors=True)
        if not folder.exists():
            return True
        time.sleep(0.25)
    return False


def confirm_removed(folders: list[Path]) -> None:
    if not all([remove_folder(f) for f in folders]):
        raise HTTPException(
            500, "Some files are still in use. Restart the app and they will be removed."
        )
