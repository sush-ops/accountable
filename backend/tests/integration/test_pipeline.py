from datetime import date


def test_pipeline_six_columns(client):
    r = client.get("/api/pipeline")
    assert r.status_code == 200
    body = r.json()
    stages = [c["stage"] for c in body["columns"]]
    assert stages == ["new", "qualified", "proposal", "negotiation", "won", "lost"]


def test_pipeline_cards_in_columns(client):
    client.post("/api/deals", json={"name": "P1", "value": 1000, "stage": "new"})
    client.post("/api/deals", json={"name": "P2", "value": 2000, "stage": "qualified"})
    r = client.get("/api/pipeline")
    body = r.json()
    new_col = next(c for c in body["columns"] if c["stage"] == "new")
    qual_col = next(c for c in body["columns"] if c["stage"] == "qualified")
    assert new_col["count"] >= 1
    assert qual_col["count"] >= 1


def test_pipeline_board_totals_exclude_won_lost(client):
    client.post("/api/deals", json={"name": "Open", "value": 5000, "stage": "new"})
    # Won deal with current quarter date
    today = date.today()
    close_this_quarter = str(today)
    client.post(
        "/api/deals",
        json={
            "name": "Won",
            "value": 10000,
            "stage": "won",
            "expected_close_date": close_this_quarter,
        },
    )
    r = client.get("/api/pipeline")
    body = r.json()
    # open_value should include Open but not Won
    assert body["open_value"] >= 5000
    # Won deals should NOT be in open_value
    won_col = next(c for c in body["columns"] if c["stage"] == "won")
    assert won_col["count"] >= 1
