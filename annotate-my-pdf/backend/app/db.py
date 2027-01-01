import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

# Each entry upgrades the database by one version. Never edit a released entry.
MIGRATIONS = [
    """
    CREATE TABLE project (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        created_at TEXT NOT NULL
    );
    CREATE TABLE source_file (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES project(id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK (kind IN ('pdf', 'recording')),
        original_name TEXT NOT NULL,
        size INTEGER NOT NULL,
        sha256 TEXT NOT NULL,
        path TEXT NOT NULL,            -- relative to the files folder
        origin TEXT NOT NULL DEFAULT 'device'
    );
    CREATE TABLE page (
        project_id TEXT NOT NULL REFERENCES project(id) ON DELETE CASCADE,
        number INTEGER NOT NULL,
        width REAL NOT NULL,           -- as displayed, after rotation
        height REAL NOT NULL,
        rotation INTEGER NOT NULL,
        text_source TEXT NOT NULL CHECK (text_source IN ('pdf', 'ocr', 'none', 'broken')),
        PRIMARY KEY (project_id, number)
    );
    CREATE TABLE pdf_word (
        project_id TEXT NOT NULL,
        page INTEGER NOT NULL,
        idx INTEGER NOT NULL,          -- reading order on the page
        line INTEGER NOT NULL,
        text TEXT NOT NULL,
        normalised TEXT NOT NULL,
        x0 REAL NOT NULL, y0 REAL NOT NULL, x1 REAL NOT NULL, y1 REAL NOT NULL,
        ocr_confidence REAL,
        PRIMARY KEY (project_id, page, idx),
        FOREIGN KEY (project_id, page) REFERENCES page(project_id, number) ON DELETE CASCADE
    );
    CREATE TABLE annotation (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        page INTEGER NOT NULL,
        phrase TEXT NOT NULL,
        word_indexes TEXT NOT NULL,    -- JSON list of pdf_word.idx
        boxes TEXT NOT NULL,           -- JSON list of [x0, y0, x1, y1]
        explanation TEXT NOT NULL,
        quote TEXT,
        start_time REAL,
        end_time REAL,
        confidence REAL,
        origin TEXT NOT NULL CHECK (origin IN ('manual', 'auto')),
        status TEXT NOT NULL CHECK (status IN ('suggested', 'accepted', 'edited', 'rejected')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (project_id, page) REFERENCES page(project_id, number) ON DELETE CASCADE
    );
    CREATE INDEX annotation_project ON annotation(project_id, page);
    CREATE TABLE job (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES project(id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'done', 'failed')),
        progress REAL NOT NULL DEFAULT 0,
        error TEXT,
        attempts INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
    );
    """,
]


class Database:
    def __init__(self, path: Path):
        self.path = path
        path.parent.mkdir(parents=True, exist_ok=True)
        with self.connect() as db:
            db.execute("PRAGMA journal_mode = WAL")
            version = db.execute("PRAGMA user_version").fetchone()[0]
        for number, script in enumerate(MIGRATIONS[version:], start=version + 1):
            with self.connect() as db:
                db.executescript(f"BEGIN; {script} PRAGMA user_version = {number}; COMMIT;")

    @contextmanager
    def connect(self) -> Iterator[sqlite3.Connection]:
        """One connection per unit of work: commit on success, else roll back."""
        db = sqlite3.connect(self.path, timeout=30)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys = ON")
        db.execute("PRAGMA secure_delete = ON")  # overwrite deleted content
        try:
            with db:
                yield db
        finally:
            db.close()

    def compact(self) -> None:
        """Drop deleted content from the database file and its log."""
        db = sqlite3.connect(self.path, timeout=30, isolation_level=None)
        try:
            db.execute("VACUUM")
            db.execute("PRAGMA wal_checkpoint(TRUNCATE)")
        finally:
            db.close()
