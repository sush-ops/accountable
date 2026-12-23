def test_crud_deal(client):
    r = client.post("/api/deals", json={"name": "BigDeal", "value": 50000, "stage": "new"})
    assert r.status_code == 201
    deal = r.json()
    did = deal["id"]
    assert deal["stage"] == "new"
    assert deal["probability"] == 10  # default

    r = client.put(
        f"/api/deals/{did}", json={"name": "BigDeal Updated", "value": 60000, "stage": "new"}
    )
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
    deal = client.post(
        "/api/deals",
        json={
            "name": "D3",
            "value": 1000,
            "stage": "new",
            "probability": 42,
            "probability_overridden": True,
        },
    ).json()
    did = deal["id"]
    assert deal["probability"] == 42
    assert deal["probability_overridden"] is True

    # PUT that doesn't change stage should preserve overridden flag
    r = client.put(f"/api/deals/{did}", json={"name": "D3 Updated", "value": 1000, "stage": "new"})
    updated = r.json()
    # probability not changed in PUT => kept
    assert updated["probability_overridden"] is True


def test_probability_overridden_cleared_on_stage_change(client):
    deal = client.post(
        "/api/deals",
        json={
            "name": "D4",
            "value": 1000,
            "stage": "new",
            "probability": 42,
            "probability_overridden": True,
        },
    ).json()
    did = deal["id"]
    r = client.patch(f"/api/deals/{did}/stage", json={"stage": "qualified"})
    assert r.json()["probability_overridden"] is False
    assert r.json()["probability"] == 25


def test_pipeline_position_null_then_manual(client):
    d1 = client.post("/api/deals", json={"name": "P1", "value": 1000, "stage": "new"}).json()
    d2 = client.post("/api/deals", json={"name": "P2", "value": 2000, "stage": "new"}).json()

    # Set position for d1 (triggers NULL->explicit assignment for all)
    r = client.patch(
        f"/api/deals/{d1['id']}/position",
        json={"stage": "new", "above_position": None, "below_position": None},
    )
    assert r.status_code == 200
    body = r.json()
    assert "column_positions" in body
    # Both deals now have positions
    assert str(d1["id"]) in body["column_positions"]
    assert str(d2["id"]) in body["column_positions"]


def test_pipeline_position_renumber_on_tiny_gap(client):
    d1 = client.post("/api/deals", json={"name": "Gap1", "value": 1000, "stage": "new"}).json()
    d2 = client.post("/api/deals", json={"name": "Gap2", "value": 2000, "stage": "new"}).json()

    # Initialize explicit positions: d1 at top (below=d2 position)
    r = client.patch(
        f"/api/deals/{d1['id']}/position",
        json={"stage": "new", "above_position": None, "below_position": None},
    )
    positions = r.json()["column_positions"]
    p2 = positions[str(d2["id"])]

    # Squeeze d1 between d2 and itself many times until gap < 1e-9
    # Simulate by directly placing with a sub-epsilon gap
    above = p2
    below = p2 + 1e-10  # gap well below 1e-9

    r = client.patch(
        f"/api/deals/{d1['id']}/position",
        json={
            "stage": "new",
            "above_position": above,
            "below_position": below,
        },
    )
    assert r.status_code == 200
    body = r.json()
    # After renumber all positions are multiples of 1000
    for pos in body["column_positions"].values():
        assert pos is not None
        assert pos % 1000 == 0


def test_deal_404(client):
    r = client.get("/api/deals/9999")
    assert r.status_code == 404


# --- probability_overridden via PUT ---


def test_put_stage_change_clears_probability_overridden(client):
    """PUT /deals/{id} changing the stage must reset probability to default and clear overridden."""
    deal = client.post(
        "/api/deals",
        json={
            "name": "PO Clear",
            "value": 1000,
            "stage": "new",
            "probability": 42,
        },
    ).json()
    did = deal["id"]
    assert deal["probability_overridden"] is True

    r = client.put(
        f"/api/deals/{did}",
        json={
            "name": "PO Clear",
            "value": 1000,
            "stage": "qualified",
        },
    )
    updated = r.json()
    assert updated["stage"] == "qualified"
    assert updated["probability"] == 25
    assert updated["probability_overridden"] is False


def test_put_same_stage_explicit_probability_sets_overridden(client):
    """PUT /deals/{id} with same stage but a new probability value sets overridden=True."""
    deal = client.post("/api/deals", json={"name": "PO Set", "value": 1000, "stage": "new"}).json()
    did = deal["id"]
    assert deal["probability_overridden"] is False

    r = client.put(
        f"/api/deals/{did}",
        json={
            "name": "PO Set",
            "value": 1000,
            "stage": "new",
            "probability": 42,
        },
    )
    updated = r.json()
    assert updated["probability"] == 42
    assert updated["probability_overridden"] is True


def test_put_stage_change_inserts_stage_change_row(client):
    """PUT /deals/{id} with a stage change must record a stage-change timeline entry."""
    deal = client.post("/api/deals", json={"name": "SC Row", "value": 1000, "stage": "new"}).json()
    did = deal["id"]

    client.put(f"/api/deals/{did}", json={"name": "SC Row", "value": 1000, "stage": "proposal"})

    timeline = client.get(f"/api/deals/{did}").json()["timeline"]
    sc = [e for e in timeline if e["kind"] == "stage_change"]
    assert len(sc) == 1
    assert sc[0]["from_stage"] == "new"
    assert sc[0]["to_stage"] == "proposal"


def test_position_patch_cross_column_clears_probability_overridden(client):
    """PATCH /deals/{id}/position to a different stage must clear probability_overridden."""
    deal = client.post(
        "/api/deals",
        json={
            "name": "PP Cross",
            "value": 1000,
            "stage": "new",
            "probability": 42,
        },
    ).json()
    did = deal["id"]
    assert deal["probability_overridden"] is True

    client.patch(
        f"/api/deals/{did}/position",
        json={
            "stage": "qualified",
            "above_position": None,
            "below_position": None,
        },
    )

    updated = client.get(f"/api/deals/{did}").json()
    assert updated["stage"] == "qualified"
    assert updated["probability"] == 25
    assert updated["probability_overridden"] is False


# --- timeline tie-breaking ---


def test_timeline_tie_breaking_id_desc(client):
    """Two timeline entries with identical timestamps must be ordered by id DESC."""
    deal = client.post(
        "/api/deals", json={"name": "Tie Deal", "value": 1000, "stage": "new"}
    ).json()
    did = deal["id"]

    t = "2026-06-01T12:00:00"
    a1 = client.post(
        f"/api/deals/{did}/activities",
        json={
            "type": "note",
            "description": "first",
            "occurred_at": t,
        },
    ).json()
    a2 = client.post(
        f"/api/deals/{did}/activities",
        json={
            "type": "call",
            "description": "second",
            "occurred_at": t,
        },
    ).json()
    assert a2["id"] > a1["id"]

    timeline = client.get(f"/api/deals/{did}").json()["timeline"]
    ties = [e for e in timeline if e["kind"] == "activity" and e["at"] == t]
    assert len(ties) == 2
    assert ties[0]["id"] > ties[1]["id"]
