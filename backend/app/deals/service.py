from typing import Optional
from fastapi import HTTPException
from sqlalchemy import select, delete
from sqlalchemy.engine import Connection
from app.tables import deals, organizations, contacts, deal_activities, stage_changes, contact_activities
from app.deals.schemas import DealCreate, DealUpdate, StageChange, PositionChange
from app.deals.stages import default_probability
from app.core.clock import now


def _row_to_dict(row) -> dict:
    return dict(row._mapping)


def list_deals(conn: Connection, search: Optional[str] = None,
               sort: str = "name", order: str = "asc") -> list[dict]:
    q = select(deals)
    if search:
        q = q.where(deals.c.name.ilike(f"%{search}%"))
    col = getattr(deals.c, sort, deals.c.name)
    q = q.order_by(col.asc() if order == "asc" else col.desc())
    return [_row_to_dict(r) for r in conn.execute(q)]


def get_deal(conn: Connection, deal_id: int) -> dict:
    row = conn.execute(select(deals).where(deals.c.id == deal_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Deal not found")
    deal = _row_to_dict(row)

    if deal["organization_id"]:
        org = conn.execute(
            select(organizations).where(organizations.c.id == deal["organization_id"])
        ).first()
        deal["organization"] = _row_to_dict(org) if org else None
    else:
        deal["organization"] = None

    if deal["contact_id"]:
        contact = conn.execute(
            select(contacts).where(contacts.c.id == deal["contact_id"])
        ).first()
        deal["contact"] = _row_to_dict(contact) if contact else None
    else:
        deal["contact"] = None

    activities = conn.execute(
        select(deal_activities)
        .where(deal_activities.c.deal_id == deal_id)
    ).fetchall()

    changes = conn.execute(
        select(stage_changes)
        .where(stage_changes.c.deal_id == deal_id)
    ).fetchall()

    timeline = []
    for a in activities:
        entry = _row_to_dict(a)
        entry["kind"] = "activity"
        entry["at"] = entry["occurred_at"]
        timeline.append(entry)
    for c in changes:
        entry = _row_to_dict(c)
        entry["kind"] = "stage_change"
        entry["at"] = entry["changed_at"]
        timeline.append(entry)

    timeline.sort(key=lambda e: (str(e["at"]), -e["id"]), reverse=True)
    deal["timeline"] = timeline
    return deal


def create_deal(conn: Connection, data: DealCreate) -> dict:
    prob = data.probability
    overridden = data.probability_overridden
    if prob is None:
        prob = default_probability(data.stage)
        overridden = False
    else:
        overridden = True

    ts = now().replace(tzinfo=None)
    result = conn.execute(
        deals.insert().values(
            name=data.name,
            organization_id=data.organization_id,
            contact_id=data.contact_id,
            stage=data.stage,
            value=data.value,
            probability=prob,
            probability_overridden=overridden,
            expected_close_date=data.expected_close_date,
            pipeline_position=None,
            created_at=ts,
            updated_at=ts,
        )
    )
    return get_deal(conn, result.inserted_primary_key[0])


def update_deal(conn: Connection, deal_id: int, data: DealUpdate) -> dict:
    row = conn.execute(select(deals).where(deals.c.id == deal_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Deal not found")

    old = _row_to_dict(row)
    prob = data.probability
    overridden = old["probability_overridden"]
    new_stage = data.stage

    if new_stage != old["stage"]:
        # Stage change: use default probability unless explicitly overridden in this request
        if prob is not None and prob != default_probability(new_stage):
            overridden = True
        else:
            prob = default_probability(new_stage)
            overridden = False
        _insert_stage_change(conn, deal_id, old["stage"], new_stage)
    else:
        if prob is not None and prob != old["probability"]:
            overridden = True
        elif prob is None:
            prob = old["probability"]

    conn.execute(
        deals.update()
        .where(deals.c.id == deal_id)
        .values(
            name=data.name,
            organization_id=data.organization_id,
            contact_id=data.contact_id,
            stage=new_stage,
            value=data.value,
            probability=prob,
            probability_overridden=overridden,
            expected_close_date=data.expected_close_date,
            updated_at=now().replace(tzinfo=None),
        )
    )
    return get_deal(conn, deal_id)


def change_stage(conn: Connection, deal_id: int, data: StageChange) -> dict:
    row = conn.execute(select(deals).where(deals.c.id == deal_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Deal not found")
    old = _row_to_dict(row)
    if old["stage"] == data.stage:
        return get_deal(conn, deal_id)

    _insert_stage_change(conn, deal_id, old["stage"], data.stage)
    conn.execute(
        deals.update()
        .where(deals.c.id == deal_id)
        .values(
            stage=data.stage,
            probability=default_probability(data.stage),
            probability_overridden=False,
            updated_at=now().replace(tzinfo=None),
        )
    )
    return get_deal(conn, deal_id)


def _insert_stage_change(conn: Connection, deal_id: int, from_stage: str, to_stage: str) -> None:
    conn.execute(
        stage_changes.insert().values(
            deal_id=deal_id,
            from_stage=from_stage,
            to_stage=to_stage,
            changed_at=now().replace(tzinfo=None),
        )
    )


def update_position(conn: Connection, deal_id: int, data: PositionChange) -> dict:
    row = conn.execute(select(deals).where(deals.c.id == deal_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Deal not found")

    if row.stage != data.stage:
        _insert_stage_change(conn, deal_id, row.stage, data.stage)
        conn.execute(
            deals.update()
            .where(deals.c.id == deal_id)
            .values(
                stage=data.stage,
                probability=default_probability(data.stage),
                probability_overridden=False,
                updated_at=now().replace(tzinfo=None),
            )
        )

    # Fetch all deals in the target stage, ordered by position/close date
    col_deals = conn.execute(
        select(deals.c.id, deals.c.pipeline_position, deals.c.expected_close_date)
        .where(deals.c.stage == data.stage)
        .order_by(
            deals.c.pipeline_position.asc().nullslast(),
            deals.c.expected_close_date.asc().nullslast(),
        )
    ).fetchall()

    has_null = any(d.pipeline_position is None for d in col_deals)

    if has_null:
        # Assign integer positions to all cards
        for i, d in enumerate(col_deals):
            conn.execute(
                deals.update()
                .where(deals.c.id == d.id)
                .values(pipeline_position=(i + 1) * 1000)
            )
        col_deals = conn.execute(
            select(deals.c.id, deals.c.pipeline_position, deals.c.expected_close_date)
            .where(deals.c.stage == data.stage)
            .order_by(deals.c.pipeline_position.asc())
        ).fetchall()

    # Compute new position
    above = data.above_position
    below = data.below_position

    if above is None and below is None:
        # Drop at bottom
        last = max((d.pipeline_position or 0) for d in col_deals if d.id != deal_id) if col_deals else 0
        new_pos = last + 1000
    elif above is None:
        # Drop at top
        new_pos = below / 2
    elif below is None:
        # Drop at bottom
        new_pos = above + 1000
    else:
        new_pos = (above + below) / 2

    # Renumber if gap too small
    others = [d for d in col_deals if d.id != deal_id]
    min_gap = min(
        (abs(new_pos - (d.pipeline_position or 0)) for d in others),
        default=float("inf")
    )
    if min_gap < 1e-9:
        # Collect all deals including the current one with its new position
        all_with_new = [(d.id, d.pipeline_position) for d in others] + [(deal_id, new_pos)]
        all_with_new.sort(key=lambda x: x[1])
        for i, (did, _) in enumerate(all_with_new):
            conn.execute(
                deals.update().where(deals.c.id == did).values(pipeline_position=(i + 1) * 1000)
            )
        final_pos = next(
            (i + 1) * 1000 for i, (did, _) in enumerate(all_with_new) if did == deal_id
        )
        new_pos = final_pos

    conn.execute(
        deals.update()
        .where(deals.c.id == deal_id)
        .values(pipeline_position=new_pos, updated_at=now().replace(tzinfo=None))
    )

    # Return updated positions for all deals in column
    updated = conn.execute(
        select(deals.c.id, deals.c.pipeline_position)
        .where(deals.c.stage == data.stage)
    ).fetchall()
    return {
        "deal_id": deal_id,
        "new_position": new_pos,
        "column_positions": {str(d.id): d.pipeline_position for d in updated},
    }


def delete_deal(conn: Connection, deal_id: int) -> None:
    row = conn.execute(select(deals).where(deals.c.id == deal_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Deal not found")
    # FK CASCADE handles deal_activities and stage_changes
    conn.execute(delete(deals).where(deals.c.id == deal_id))
