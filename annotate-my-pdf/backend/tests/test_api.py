import sqlite3
from io import BytesIO

import pypdfium2
import pytest
from fastapi.testclient import TestClient
from pypdf import PdfReader, PdfWriter

from app import main
from app.config import Settings
from app.security import LOCK_SECONDS, Pairing

from .conftest import FIXTURES, wait_for_job


def words(client, project, page=1):
    return client.get(f"/api/projects/{project}/pages/{page}/words").json()


def add_note(client, project, indexes, text="catatan", page=1):
    return client.post(
        f"/api/projects/{project}/notes",
        json={"page": page, "word_indexes": indexes, "explanation": text},
    )


def exported(client, project) -> bytes:
    response = client.get(f"/api/projects/{project}/export")
    assert response.status_code == 200, response.text
    return response.content


def highlights(data: bytes) -> list[tuple[int, dict]]:
    return [
        (number, annotation.get_object())
        for number, page in enumerate(PdfReader(BytesIO(data)).pages, 1)
        for annotation in page.get("/Annots", [])
        if annotation.get_object()["/Subtype"] == "/Highlight"
    ]


def text_under(data: bytes, page: int, annotation) -> list[str]:
    """What PDFium, a different PDF engine, finds under each highlighted area."""
    text_page = pypdfium2.PdfDocument(data)[page - 1].get_textpage()
    quads = [float(v) for v in annotation["/QuadPoints"]]
    found = []
    for i in range(0, len(quads), 8):
        xs, ys = quads[i : i + 8 : 2], quads[i + 1 : i + 8 : 2]
        found.append(text_page.get_text_bounded(min(xs), min(ys), max(xs), max(ys)).strip())
    return found


# --- export ---


def test_repeated_word_note_lands_on_the_chosen_one(client, import_pdf):
    project = import_pdf("english.pdf")
    banks = [w for w in words(client, project) if w["text"] == "bank"]
    assert len(banks) == 3
    add_note(client, project, [banks[1]["idx"]], "A place that keeps money")
    data = exported(client, project)
    ((page, annotation),) = highlights(data)
    assert annotation["/Contents"] == "A place that keeps money"
    assert [float(v) for v in annotation["/Rect"]] == pytest.approx(banks[1]["box"], abs=0.01)
    assert text_under(data, page, annotation) == ["bank"]


def test_phrase_across_two_lines(client, import_pdf):
    project = import_pdf("english.pdf")
    start = next(w["idx"] for w in words(client, project) if w["text"] == "savings")
    note = add_note(client, project, [start + 1, start]).json()
    assert note["phrase"] == "savings account"
    assert len(note["boxes"]) == 2
    data = exported(client, project)
    ((page, annotation),) = highlights(data)
    assert text_under(data, page, annotation) == ["savings", "account"]


@pytest.mark.parametrize("page", [1, 2, 3, 4])
def test_rotated_pages(client, import_pdf, page):
    project = import_pdf("rotated.pdf")
    river = next(w for w in words(client, project, page) if w["text"] == "river")
    add_note(client, project, [river["idx"]], page=page)
    data = exported(client, project)
    ((found, annotation),) = highlights(data)
    assert found == page
    assert text_under(data, page, annotation) == ["river"]
    # The first corner must be the top left as displayed, for every rotation.
    x0, y0, x1, y1 = (float(v) for v in annotation["/Rect"])
    top_left = {1: (x0, y1), 2: (x0, y0), 3: (x1, y0), 4: (x1, y1)}[page]
    assert [float(v) for v in annotation["/QuadPoints"]][:2] == pytest.approx(top_left)


def test_arabic_note_survives_export(client, import_pdf):
    project = import_pdf("arabic_browser.pdf")
    text = "عِلْمٌ نَافِعٌ: ilmu yang bermanfaat"
    note = add_note(client, project, [0, 1], text).json()
    assert note["phrase"] == "عِلْمٌ نَافِعٌ"
    ((_, annotation),) = highlights(exported(client, project))
    assert annotation["/Contents"] == text


def test_unreviewed_and_rejected_notes_are_not_exported(client, import_pdf, settings):
    project = import_pdf("english.pdf")
    kept = add_note(client, project, [0], "kept").json()
    for index, status in [(1, "suggested"), (2, "rejected")]:
        note = add_note(client, project, [index], status).json()
        db = sqlite3.connect(settings.data_dir / "annotate.db")
        db.execute("UPDATE annotation SET status = ? WHERE id = ?", (status, note["id"]))
        db.commit()
        db.close()
    assert [a["/Contents"] for _, a in highlights(exported(client, project))] == ["kept"]
    client.delete(f"/api/notes/{kept['id']}")
    assert client.get(f"/api/projects/{project}/export").status_code == 409


def test_export_keeps_existing_annotations_and_the_original(client, import_pdf, settings):
    project = import_pdf("english.pdf")
    add_note(client, project, [0], "first")
    once = exported(client, project)
    original = settings.files_dir / project / "original.pdf"
    assert original.read_bytes() == (FIXTURES / "english.pdf").read_bytes()

    second = client.post("/api/projects", params={"filename": "b.pdf"}, content=once).json()["id"]
    wait_for_job(client, second)
    add_note(client, second, [1], "second")
    contents = [a["/Contents"] for _, a in highlights(exported(client, second))]
    assert contents == ["first", "second"]


def test_export_file_name(client, import_pdf):
    project = import_pdf("english.pdf", "دروس 1.PDF")
    add_note(client, project, [0])
    header = client.get(f"/api/projects/{project}/export").headers["content-disposition"]
    assert header.endswith("%D8%AF%D8%B1%D9%88%D8%B3%201-annotated.pdf")


# --- notes ---


def test_edit_move_and_delete(client, import_pdf):
    project = import_pdf("english.pdf")
    note = add_note(client, project, [0], " a ").json()
    assert (note["phrase"], note["explanation"], note["status"]) == ("The", "a", "accepted")
    moved = client.put(
        f"/api/notes/{note['id']}", json={"page": 2, "word_indexes": [3], "explanation": "b"}
    ).json()
    assert (moved["phrase"], moved["page"], moved["status"]) == ("bank", 2, "edited")
    assert client.delete(f"/api/notes/{note['id']}").status_code == 204
    assert client.get(f"/api/projects/{project}/notes").json() == []


def test_invalid_notes(client, import_pdf):
    project = import_pdf("english.pdf")
    assert add_note(client, project, [9999]).status_code == 422
    assert add_note(client, project, [0], "   ").status_code == 422
    assert add_note(client, project, [0], page=99).status_code == 422
    assert add_note(client, "missing", [0]).status_code == 422


# --- import ---


def upload(client, name, content):
    return client.post("/api/projects", params={"filename": name}, content=content)


def test_import_rejects_bad_files(client, settings):
    encrypted = PdfWriter(clone_from=FIXTURES / "english.pdf")
    encrypted.encrypt("secret", algorithm="RC4-128")
    locked = BytesIO()
    encrypted.write(locked)
    many = PdfWriter()
    for _ in range(settings.max_pdf_pages + 1):
        many.add_blank_page(100, 100)
    long = BytesIO()
    many.write(long)
    pdf = (FIXTURES / "english.pdf").read_bytes()

    assert upload(client, "a.exe", pdf).status_code == 415
    assert upload(client, "a.pdf", b"not a pdf").status_code == 415
    assert upload(client, "a.pdf", b"").status_code == 415
    assert upload(client, "a.pdf", b"%PDF-1.7 broken").status_code == 422
    assert "password" in upload(client, "a.pdf", locked.getvalue()).json()["detail"]
    assert upload(client, "a.pdf", long.getvalue()).status_code == 413
    assert list(settings.files_dir.iterdir()) == []
    assert client.get("/api/projects").json() == []


def test_import_size_limit(tmp_path):
    settings = Settings(data_dir=tmp_path, max_pdf_bytes=1000)
    with TestClient(main.create_app(settings), base_url="http://localhost", client=("127.0.0.1", 1)) as c:
        assert upload(c, "a.pdf", (FIXTURES / "english.pdf").read_bytes()).status_code == 413
    assert list(settings.files_dir.iterdir()) == []


def test_file_name_cannot_escape_the_data_folder(client, settings):
    response = upload(client, "..\\..\\evil.pdf", (FIXTURES / "english.pdf").read_bytes())
    assert response.status_code == 201
    assert client.get("/api/projects").json()[0]["title"] == "evil"


# --- jobs and deletion ---


def test_failed_job_can_be_retried(client, monkeypatch):
    real = main.extract_pages

    def half_way(path):
        yield next(real(path))
        raise RuntimeError("disk error")

    monkeypatch.setattr(main, "extract_pages", half_way)
    project = upload(client, "a.pdf", (FIXTURES / "english.pdf").read_bytes()).json()["id"]
    job = wait_for_job(client, project)
    assert job["status"] == "failed"
    assert "disk error" not in job["error"]

    monkeypatch.setattr(main, "extract_pages", real)
    assert client.post(f"/api/jobs/{job['id']}/retry").status_code == 204
    assert wait_for_job(client, project)["status"] == "done"
    assert len(client.get(f"/api/projects/{project}").json()["pages"]) == 2
    assert client.post(f"/api/jobs/{job['id']}/retry").status_code == 409


def test_interrupted_job_resumes_after_restart(client, import_pdf, settings):
    project = import_pdf("english.pdf")
    db = sqlite3.connect(settings.data_dir / "annotate.db")
    db.execute("PRAGMA foreign_keys = ON")
    db.execute("UPDATE job SET status = 'running'")
    db.execute("DELETE FROM page WHERE number = 2")
    db.commit()
    db.close()
    with TestClient(
        main.create_app(settings), base_url="http://localhost", client=("127.0.0.1", 1)
    ) as restarted:
        assert wait_for_job(restarted, project)["status"] == "done"
        assert len(restarted.get(f"/api/projects/{project}").json()["pages"]) == 2


def test_delete_all_data_leaves_nothing(client, import_pdf, settings):
    project = import_pdf("english.pdf")
    add_note(client, project, [0], "very private sentence")
    import_pdf("arabic_browser.pdf")
    assert client.delete("/api/data").status_code == 204
    assert client.get("/api/projects").json() == []
    assert list(settings.files_dir.iterdir()) == []
    for file in settings.data_dir.glob("annotate.db*"):
        assert b"very private sentence" not in file.read_bytes()


# --- access ---


def test_requests_from_other_websites_are_blocked(client):
    evil = {"Origin": "https://evil.example"}
    assert client.delete("/api/data", headers=evil).status_code == 403
    assert client.delete("/api/data", headers={"Origin": "null"}).status_code == 403
    assert client.get("/api/projects", headers={"Host": "evil.example"}).status_code == 400
    assert client.delete("/api/data", headers={"Origin": "http://127.0.0.1:8000"}).status_code == 204


def test_phone_needs_the_pin(tmp_path):
    app = main.create_app(Settings(data_dir=tmp_path, pin="123456"))
    with TestClient(app, base_url="http://192.168.1.5:8000", client=("192.168.1.9", 1)) as phone:
        assert phone.get("/api/projects").status_code == 401
        assert phone.post("/api/pair", json={"pin": "000000"}).status_code == 403
        assert phone.post("/api/pair", json={"pin": "123456"}).status_code == 200
        assert phone.get("/api/projects").status_code == 200


def test_pin_guessing_is_locked(monkeypatch):
    clock = [1000.0]
    monkeypatch.setattr("app.security.time.monotonic", lambda: clock[0])
    pairing = Pairing("123456")
    for _ in range(5):
        pairing.try_pin("000000")
    assert "Too many" in pairing.try_pin("123456")[1]
    clock[0] += LOCK_SECONDS + 1
    assert pairing.try_pin("123456")[0]
