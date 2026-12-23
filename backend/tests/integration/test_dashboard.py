from datetime import UTC, date, datetime, timedelta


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

    client.post(
        f"/api/contacts/{cid}/activities",
        json={
            "type": "note",
            "occurred_at": datetime.now(UTC).isoformat(),
            "follow_up_date": yesterday,
        },
    )
    client.post(
        f"/api/contacts/{cid}/activities",
        json={
            "type": "call",
            "occurred_at": datetime.now(UTC).isoformat(),
            "follow_up_date": today,
        },
    )
    client.post(
        f"/api/contacts/{cid}/activities",
        json={
            "type": "email",
            "occurred_at": datetime.now(UTC).isoformat(),
            "follow_up_date": in_7,
        },
    )

    r = client.get("/api/dashboard")
    body = r.json()
    overdue_dates = [f["follow_up_date"] for f in body["follow_ups"]["overdue"]]
    upcoming_dates = [f["follow_up_date"] for f in body["follow_ups"]["upcoming"]]

    assert yesterday in overdue_dates
    assert today in upcoming_dates
    assert in_7 in upcoming_dates
    assert today not in overdue_dates


def test_recent_activity_capped_at_20(client):
    """recent_activity returns at most 20 entries even when more exist."""
    contact = client.post("/api/contacts", json={"name": "ManyActs", "status": "lead"}).json()
    cid = contact["id"]

    for i in range(25):
        client.post(
            f"/api/contacts/{cid}/activities",
            json={
                "type": "note",
                "description": f"act {i}",
                "occurred_at": f"2026-01-{i + 1:02d}T10:00:00",
            },
        )

    recent = client.get("/api/dashboard").json()["recent_activity"]
    assert len(recent) == 20


def test_recent_activity_tie_breaking_id_desc(client):
    """recent_activity entries with the same timestamp are ordered by id DESC."""
    contact = client.post("/api/contacts", json={"name": "TieDash", "status": "lead"}).json()
    cid = contact["id"]

    # Use a timestamp newer than any seed data so both entries land in the top 20
    t = "2027-01-01T12:00:00"
    a1 = client.post(
        f"/api/contacts/{cid}/activities",
        json={
            "type": "note",
            "description": "lower id",
            "occurred_at": t,
        },
    ).json()
    a2 = client.post(
        f"/api/contacts/{cid}/activities",
        json={
            "type": "call",
            "description": "higher id",
            "occurred_at": t,
        },
    ).json()
    assert a2["id"] > a1["id"]

    recent = client.get("/api/dashboard").json()["recent_activity"]
    # Filter by source + related_id to avoid relying on the exact timestamp string format
    ties = [e for e in recent if e["source"] == "contact_activity" and e["related_id"] == cid]
    assert len(ties) == 2
    # Both entries share the same occurred_at → higher id must appear first
    assert ties[0]["id"] > ties[1]["id"]
