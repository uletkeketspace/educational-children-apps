import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")


@dataclass(frozen=True)
class Settings:
    data_dir: Path
    frontend_dir: Path = ROOT / "frontend" / "dist"
    max_pdf_bytes: int = 100 * 1024 * 1024
    max_pdf_pages: int = 1000
    pin: str | None = None  # set only when other devices may connect

    @property
    def files_dir(self) -> Path:
        return self.data_dir / "files"


def load_settings() -> Settings:
    return Settings(
        data_dir=ROOT / os.environ.get("DATA_DIR", "data"),
        max_pdf_bytes=int(os.environ.get("MAX_PDF_MB", "100")) * 1024 * 1024,
        max_pdf_pages=int(os.environ.get("MAX_PDF_PAGES", "1000")),
        pin=os.environ.get("ANNOTATE_PIN") or None,
    )
