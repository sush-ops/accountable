from datetime import datetime, timedelta


def _now():
    return datetime.utcnow().isoformat()


def test_contact_activity_crud(client):
    contact = client.post("/api/contacts", json={"name": "ActTest", "status": "lead"}).json()
    cid = contact["id"]

    r = client.post(f"/api/contacts/{cid}/activities", json={
        "type": "note",
        "description": "first note",
        "occurred_at": _now(),
    })
    assert r.status_code == 201
    act = r.json()
    aid = act["id"]

    r = client.put(f"/api/contact-activities/{aid}", json={
        "type": "call",
        "description": "updated",
        "occurred_at": _now(),
    })
    assert r.status_code == 200
    assert r.json()["type"] == "call"

    r = client.delete(f"/api/contact-activities/{aid}")
    assert r.status_code == 204


def test_deal_activity_crud(client):
    deal = client.post("/api/deals", json={"name": "ActDeal", "value": 1000, "stage": "new"}).json()
    did = deal["id"]

    r = client.post(f"/api/deals/{did}/activities", json={
        "type": "email",
        "description": "sent proposal",
        "occurred_at": _now(),
    })
    assert r.status_code == 201
    act = r.json()
    aid = act["id"]

    r = client.delete(f"/api/deal-activities/{aid}")
    assert r.status_code == 204


def test_timeline_merge_sorted_newest_first(client):
    deal = client.post("/api/deals", json={"name": "TL Deal", "value": 1000, "stage": "new"}).json()
    did = deal["id"]

    t1 = "2026-01-01T10:00:00"
    t2 = "2026-01-02T10:00:00"

    client.post(f"/api/deals/{did}/activities", json={"type": "note", "description": "A1", "occurred_at": t1})
    client.patch(f"/api/deals/{did}/stage", json={"stage": "qualified"})
    client.post(f"/api/deals/{did}/activities", json={"type": "call", "description": "A2", "occurred_at": t2})

    r = client.get(f"/api/deals/{did}")
    timeline = r.json()["timeline"]
    assert timeline[0]["kind"] in ("activity", "stage_change")
    # Newest first
    times = [e["at"] for e in timeline]
    assert times == sorted(times, reverse=True)


def test_follow_up_done_requires_date(client):
    contact = client.post("/api/contacts", json={"name": "FUTest", "status": "lead"}).json()
    cid = contact["id"]
    r = client.post(f"/api/contacts/{cid}/activities", json={
        "type": "note",
        "occurred_at": _now(),
        "follow_up_done": True,
    })
    assert r.status_code == 422
