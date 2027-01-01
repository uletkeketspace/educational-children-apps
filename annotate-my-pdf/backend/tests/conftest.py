import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

FIXTURES = Path(__file__).parent / "fixtures"


@pytest.fixture
def settings(tmp_path):
    return Settings(data_dir=tmp_path / "data", frontend_dir=tmp_path / "none", max_pdf_pages=10)


@pytest.fixture
def client(settings):
    with TestClient(
        create_app(settings), base_url="http://127.0.0.1:8000", client=("127.0.0.1", 5000)
    ) as client:
        yield client


@pytest.fixture
def import_pdf(client):
    def run(name: str, filename: str | None = None) -> str:
        response = client.post(
            "/api/projects",
            params={"filename": filename or name},
            content=(FIXTURES / name).read_bytes(),
        )
        assert response.status_code == 201, response.text
        project_id = response.json()["id"]
        wait_for_job(client, project_id)
        return project_id

    return run


def wait_for_job(client, project_id: str) -> dict:
    for _ in range(200):
        job = client.get(f"/api/projects/{project_id}").json()["job"]
        if job["status"] in ("done", "failed"):
            return job
        time.sleep(0.05)
    raise AssertionError("The job did not finish")
