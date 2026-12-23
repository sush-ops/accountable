def test_meta_has_six_stages(client):
    r = client.get("/api/meta")
    assert r.status_code == 200
    body = r.json()
    assert "today" in body
    assert "now" in body
    assert "quarter_start" in body
    stages = body["stages"]
    assert len(stages) == 6
    keys = [s["key"] for s in stages]
    assert keys == ["new", "qualified", "proposal", "negotiation", "won", "lost"]


def test_meta_probabilities(client):
    r = client.get("/api/meta")
    stages = {s["key"]: s["probability"] for s in r.json()["stages"]}
    assert stages["new"] == 10
    assert stages["qualified"] == 25
    assert stages["proposal"] == 50
    assert stages["negotiation"] == 75
    assert stages["won"] == 100
    assert stages["lost"] == 0


def test_404_shape(client):
    r = client.get("/api/organizations/999")
    assert r.status_code == 404
    assert "detail" in r.json()


def test_test_reset_present_when_test_flag(client):
    r = client.post("/api/test/reset")
    assert r.status_code == 204


def test_test_reset_absent_without_flag(db_path, monkeypatch):
    import app.core.config as cfg_mod
    import app.core.db as db_mod
    from fastapi.testclient import TestClient

    monkeypatch.setenv("ACCOUNTABLE_DB", db_path)
    monkeypatch.delenv("ACCOUNTABLE_TEST", raising=False)
    cfg_mod.settings = cfg_mod.Settings()
    db_mod._engine = None

    from app.main import create_app

    application = create_app()
    with TestClient(application) as c:
        r = c.post("/api/test/reset")
        assert r.status_code == 404

    db_mod._engine = None
