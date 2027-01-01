# Annotate My PDF

Add notes to the words in a PDF and export them as standard annotations that
other PDF readers can open. The app runs on your own computer.

**Status: phase 1 of 5.** Importing a PDF, writing notes by hand and exporting
work. Recordings, transcription, automatic matching, scanned pages and Google
Drive come in later phases.

## Set up (once)

1. Install **Python 3.11 or newer** from <https://www.python.org/downloads/>.
   On Windows, tick **Add python.exe to PATH** in the installer.
2. Install **Node.js 22.13 or newer** (the "LTS" version) from <https://nodejs.org/>.
3. Download this project: on its GitHub page, choose the branch you want, then
   **Code → Download ZIP**, and unzip it.

## Start the app

Open a terminal in the `annotate-my-pdf` folder. On Windows, open the folder in
File Explorer, type `cmd` in the address bar and press Enter.

| Windows | Mac or Linux |
|---|---|
| `py start.py` | `python3 start.py` |

The first start needs the internet and takes a few minutes. After that the app
opens in your browser at <http://localhost:8000> and works offline. Press
**Ctrl+C** in the terminal to stop it.

## Use it

1. **Import** a PDF.
2. **Select** a word. With a mouse, drag to select a phrase. While writing a note,
   select more words to add them, or a selected word to remove it.
3. **Write** the note and save it. Select a highlight to read, edit, move or delete it.
4. **Export** downloads a new PDF. Your original file is never changed.

### On your phone

The phone and the computer must be on the same Wi-Fi. Start the app with
`--phone`, for example `python3 start.py --phone`. Open the address it prints on
your phone and enter the PIN. If the page doesn't load, allow Python through your
computer's firewall for private networks.

The connection is not encrypted, so use this only on a Wi-Fi network you trust.

## Your data

- PDFs and notes are stored in the `data` folder. Phase 1 sends nothing to any
  outside service.
- **Delete** removes one PDF and its notes. **Delete all my data** removes everything.
  Files you exported are yours to delete.
- Optional settings are in `.env.example`. Copy it to `.env` to change them.

## Known limits

- Scanned pages and pages with unreadable text encoding are labelled, and can't be
  annotated until OCR arrives in phase 4.
- On pages with two or more columns, dragging may pick up words from the next
  column. Select the words one at a time instead.
- Password-protected PDFs are refused. Import an unprotected copy.
- Exporting a digitally signed PDF invalidates the signature in the exported copy.

## For developers

```
backend/app/pdf_extract.py   words, reading order and coordinates
backend/app/pdf_export.py    standard highlight annotations
backend/app/main.py          API
backend/app/jobs.py          background queue, kept in SQLite
backend/app/security.py      address checks and the phone PIN
frontend/src/                React interface, PDF.js viewer
```

Coordinates are stored in the PDF's own unrotated space. Page rotation and
cropping are handled only in `pdf_extract.py`; PDF.js converts them for display.

Run the backend tests after the first start (on Windows use `.venv\Scripts\python`):

```
.venv/bin/python -m pip install -r backend/requirements-dev.txt
.venv/bin/python -m pytest backend
```

The browser test's instructions are at the top of `frontend/e2e/smoke.mjs`.

Libraries: pdfplumber (MIT), pypdf (BSD-3-Clause), FastAPI (MIT), Uvicorn
(BSD-3-Clause), python-dotenv (BSD-3-Clause), PDF.js (Apache-2.0), React (MIT).
