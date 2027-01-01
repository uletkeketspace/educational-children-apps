"""Set up Annotate My PDF if needed, then start it. Needs only Python and Node.js."""

import hashlib
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VENV = ROOT / ".venv"
FRONTEND = ROOT / "frontend"
PYTHON = VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def fingerprint(paths: list[Path]) -> str:
    digest = hashlib.sha256()
    for path in sorted(paths):
        digest.update(path.relative_to(ROOT).as_posix().encode() + path.read_bytes())
    return digest.hexdigest()


def run_if_changed(marker: Path, inputs: list[Path], message: str, commands: list[list]) -> None:
    current = fingerprint(inputs)
    if marker.exists() and marker.read_text() == current:
        return
    print(message, flush=True)
    for command, folder in commands:
        if subprocess.run(command, cwd=folder).returncode != 0:
            sys.exit("\nSetup did not finish. The message above says why. Fix it, then run this again.")
    marker.write_text(current)


def main() -> None:
    if sys.version_info < (3, 11):
        sys.exit("Python 3.11 or newer is needed. Download it from https://www.python.org/downloads/")
    npm = shutil.which("npm")
    if npm is None:
        sys.exit("Node.js is needed. Download the LTS version from https://nodejs.org/")

    if not PYTHON.exists():
        print("Creating a private Python environment…", flush=True)
        subprocess.run([sys.executable, "-m", "venv", str(VENV)], check=True)
    requirements = ROOT / "backend" / "requirements.txt"
    run_if_changed(
        VENV / ".installed",
        [requirements],
        "Installing Python packages (first run only)…",
        [([str(PYTHON), "-m", "pip", "install", "-q", "-r", str(requirements)], ROOT)],
    )
    sources = [
        FRONTEND / name for name in ("package.json", "package-lock.json", "index.html", "vite.config.ts")
    ] + [p for p in (FRONTEND / "src").rglob("*") if p.is_file()]
    run_if_changed(
        FRONTEND / "dist" / ".built",
        sources,
        "Building the web page (first run only)…",
        [([npm, "ci", "--no-fund", "--no-audit"], FRONTEND), ([npm, "run", "build"], FRONTEND)],
    )
    try:
        code = subprocess.run([str(PYTHON), "-m", "app", *sys.argv[1:]], cwd=ROOT / "backend").returncode
    except KeyboardInterrupt:
        code = 0
    sys.exit(code)


if __name__ == "__main__":
    main()
