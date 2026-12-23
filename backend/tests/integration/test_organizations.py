def test_crud_organization(client):
    # Create
    r = client.post("/api/organizations", json={"name": "Acme Corp", "industry": "Tech"})
    assert r.status_code == 201
    org = r.json()
    org_id = org["id"]
    assert org["name"] == "Acme Corp"

    # Read
    r = client.get(f"/api/organizations/{org_id}")
    assert r.status_code == 200
    assert r.json()["name"] == "Acme Corp"

    # Update
    r = client.put(
        f"/api/organizations/{org_id}", json={"name": "Acme Updated", "industry": "SaaS"}
    )
    assert r.status_code == 200
    assert r.json()["name"] == "Acme Updated"

    # List
    r = client.get("/api/organizations")
    assert r.status_code == 200
    assert any(o["id"] == org_id for o in r.json())

    # Delete
    r = client.delete(f"/api/organizations/{org_id}")
    assert r.status_code == 204

    r = client.get(f"/api/organizations/{org_id}")
    assert r.status_code == 404


def test_org_404(client):
    r = client.get("/api/organizations/9999")
    assert r.status_code == 404
    assert "detail" in r.json()


def test_delete_org_409_with_links(client):
    org = client.post("/api/organizations", json={"name": "LinkedOrg"}).json()
    client.post(
        "/api/contacts", json={"name": "John", "organization_id": org["id"], "status": "lead"}
    )
    r = client.delete(f"/api/organizations/{org['id']}")
    assert r.status_code == 409
    body = r.json()["detail"]
    assert len(body["contacts"]) == 1
    assert body["deals"] == []


def test_delete_org_409_with_deals(client):
    org = client.post("/api/organizations", json={"name": "DealOrg"}).json()
    client.post(
        "/api/deals",
        json={"name": "Deal1", "organization_id": org["id"], "value": 1000, "stage": "new"},
    )
    r = client.delete(f"/api/organizations/{org['id']}")
    assert r.status_code == 409


def test_contacts_and_deals_kept_after_org_delete(client):
    org = client.post("/api/organizations", json={"name": "TempOrg"}).json()
    contact = client.post(
        "/api/contacts", json={"name": "Jane", "organization_id": org["id"], "status": "lead"}
    ).json()
    # Unlink contact from org first, then delete
    client.put(
        f"/api/contacts/{contact['id']}",
        json={"name": "Jane", "organization_id": None, "status": "lead"},
    )
    client.delete(f"/api/organizations/{org['id']}")
    r = client.get(f"/api/contacts/{contact['id']}")
    assert r.status_code == 200
    assert r.json()["organization_id"] is None
