from datetime import datetime, date


def test_crud_deal(client):
    r = client.post("/api/deals", json={"name": "BigDeal", "value": 50000, "stage": "new"})
    assert r.status_code == 201
    deal = r.json()
    did = deal["id"]
    assert deal["stage"] == "new"
    assert deal["probability"] == 10  # default

    r = client.put(f"/api/deals/{did}", json={"name": "BigDeal Updated", "value": 60000, "stage": "new"})
    assert r.status_code == 200
    assert r.json()["value"] == 60000

    r = client.delete(f"/api/deals/{did}")
    assert r.status_code == 204

    r = client.get(f"/api/deals/{did}")
    assert r.status_code == 404


def test_stage_change_updates_probability(client):
    deal = client.post("/api/deals", json={"name": "D1", "value": 1000, "stage": "new"}).json()
    did = deal["id"]
    assert deal["probability"] == 10

    r = client.patch(f"/api/deals/{did}/stage", json={"stage": "qualified"})
    assert r.status_code == 200
    updated = r.json()
    assert updated["stage"] == "qualified"
    assert updated["probability"] == 25
    assert updated["probability_overridden"] is False


def test_stage_change_inserts_stage_change_row(client):
    deal = client.post("/api/deals", json={"name": "D2", "value": 1000, "stage": "new"}).json()
    did = deal["id"]
    client.patch(f"/api/deals/{did}/stage", json={"stage": "proposal"})
    r = client.get(f"/api/deals/{did}")
    timeline = r.json()["timeline"]
    sc = [e for e in timeline if e["kind"] == "stage_change"]
    assert len(sc) == 1
    assert sc[0]["from_stage"] == "new"
    assert sc[0]["to_stage"] == "proposal"


def test_probability_overridden_survives_put(client):
    deal = client.post("/api/deals", json={"name": "D3", "value": 1000, "stage": "new", "probability": 42, "probability_overridden": True}).json()
    did = deal["id"]
    assert deal["probability"] == 42
    assert deal["probability_overridden"] is True

    # PUT that doesn't change stage should preserve overridden flag
    r = client.put(f"/api/deals/{did}", json={"name": "D3 Updated", "value": 1000, "stage": "new"})
    updated = r.json()
    # probability not changed in PUT => kept
    assert updated["probability_overridden"] is True


def test_probability_overridden_cleared_on_stage_change(client):
    deal = client.post("/api/deals", json={"name": "D4", "value": 1000, "stage": "new", "probability": 42, "probability_overridden": True}).json()
    did = deal["id"]
    r = client.patch(f"/api/deals/{did}/stage", json={"stage": "qualified"})
    assert r.json()["probability_overridden"] is False
    assert r.json()["probability"] == 25


def test_pipeline_position_null_then_manual(client):
    d1 = client.post("/api/deals", json={"name": "P1", "value": 1000, "stage": "new"}).json()
    d2 = client.post("/api/deals", json={"name": "P2", "value": 2000, "stage": "new"}).json()

    # Set position for d1 (triggers NULL->explicit assignment for all)
    r = client.patch(f"/api/deals/{d1['id']}/position", json={"stage": "new", "above_position": None, "below_position": None})
    assert r.status_code == 200
    body = r.json()
    assert "column_positions" in body
    # Both deals now have positions
    assert str(d1["id"]) in body["column_positions"]
    assert str(d2["id"]) in body["column_positions"]


def test_deal_404(client):
    r = client.get("/api/deals/9999")
    assert r.status_code == 404
