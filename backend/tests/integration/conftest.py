import os
import tempfile
import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def db_path(tmp_path):
    return str(tmp_path / "test.db")


@pytest.fixture
def empty_app(db_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DB", db_path)
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")

    # Reset settings and engine
    import app.core.config as cfg_mod
    import app.core.db as db_mod

    cfg_mod.settings = cfg_mod.Settings()
    db_mod._engine = None

    from app.main import create_app
    application = create_app()
    with TestClient(application, raise_server_exceptions=True) as client:
        yield client

    db_mod._engine = None


@pytest.fixture
def client(empty_app):
    return empty_app
