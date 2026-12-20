from datetime import datetime, date, timedelta


def test_dashboard_shape(client):
    r = client.get("/api/dashboard")
    assert r.status_code == 200
    body = r.json()
    assert "revenue_by_month" in body
    assert "won_by_month" in body
    assert "pipeline_by_stage" in body
    assert "recent_activity" in body
    assert "follow_ups" in body
    assert "overdue" in body["follow_ups"]
    assert "upcoming" in body["follow_ups"]


def test_dashboard_12_months(client):
    r = client.get("/api/dashboard")
    body = r.json()
    assert len(body["revenue_by_month"]) == 12
    assert len(body["won_by_month"]) == 12


def test_dashboard_pipeline_by_stage(client):
    client.post("/api/deals", json={"name": "Open", "value": 5000, "stage": "new"})
    r = client.get("/api/dashboard")
    body = r.json()
    stages = [p["stage"] for p in body["pipeline_by_stage"]]
    assert "new" in stages
    assert "won" not in stages
    assert "lost" not in stages


def test_follow_up_boundaries(client):
    # Create contact with overdue follow-up
    contact = client.post("/api/contacts", json={"name": "FUTest", "status": "lead"}).json()
    cid = contact["id"]
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    today = date.today().isoformat()
    in_7 = (date.today() + timedelta(days=7)).isoformat()

    client.post(f"/api/contacts/{cid}/activities", json={
        "type": "note",
        "occurred_at": datetime.utcnow().isoformat(),
        "follow_up_date": yesterday,
    })
    client.post(f"/api/contacts/{cid}/activities", json={
        "type": "call",
        "occurred_at": datetime.utcnow().isoformat(),
        "follow_up_date": today,
    })
    client.post(f"/api/contacts/{cid}/activities", json={
        "type": "email",
        "occurred_at": datetime.utcnow().isoformat(),
        "follow_up_date": in_7,
    })

    r = client.get("/api/dashboard")
    body = r.json()
    overdue_dates = [f["follow_up_date"] for f in body["follow_ups"]["overdue"]]
    upcoming_dates = [f["follow_up_date"] for f in body["follow_ups"]["upcoming"]]

    assert yesterday in overdue_dates
    assert today in upcoming_dates
    assert in_7 in upcoming_dates
    assert today not in overdue_dates
