def test_crud_contact(client):
    r = client.post(
        "/api/contacts", json={"name": "Alice", "email": "alice@example.com", "status": "lead"}
    )
    assert r.status_code == 201
    contact = r.json()
    cid = contact["id"]
    assert contact["status"] == "lead"

    r = client.put(f"/api/contacts/{cid}", json={"name": "Alice B", "status": "qualified"})
    assert r.status_code == 200
    assert r.json()["status"] == "qualified"

    r = client.get(f"/api/contacts/{cid}")
    assert r.status_code == 200
    assert r.json()["name"] == "Alice B"

    r = client.delete(f"/api/contacts/{cid}")
    assert r.status_code == 204

    r = client.get(f"/api/contacts/{cid}")
    assert r.status_code == 404


def test_contact_defaults_to_lead(client):
    r = client.post("/api/contacts", json={"name": "Bob"})
    assert r.status_code == 201
    assert r.json()["status"] == "lead"


def test_contact_invalid_email(client):
    r = client.post("/api/contacts", json={"name": "Bad", "email": "notanemail"})
    assert r.status_code == 422


def test_contact_status_filter(client):
    client.post("/api/contacts", json={"name": "Lead1", "status": "lead"})
    client.post("/api/contacts", json={"name": "Cust1", "status": "customer"})
    r = client.get("/api/contacts?status=customer")
    assert r.status_code == 200
    for c in r.json():
        assert c["status"] == "customer"


def test_cascade_delete_activities(client):
    contact = client.post("/api/contacts", json={"name": "CascadeMe", "status": "lead"}).json()
    cid = contact["id"]
    from datetime import UTC, datetime

    client.post(
        f"/api/contacts/{cid}/activities",
        json={
            "type": "note",
            "description": "test",
            "occurred_at": datetime.now(UTC).isoformat(),
        },
    )
    r = client.delete(f"/api/contacts/{cid}")
    assert r.status_code == 204


def test_contact_404(client):
    r = client.get("/api/contacts/9999")
    assert r.status_code == 404
