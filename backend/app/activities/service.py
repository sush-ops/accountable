from fastapi import HTTPException
from sqlalchemy import select, delete
from sqlalchemy.engine import Connection
from app.tables import contact_activities, deal_activities, contacts, deals
from app.activities.schemas import ActivityCreate, ActivityUpdate
from app.core.clock import now


def _row_to_dict(row) -> dict:
    return dict(row._mapping)


def create_contact_activity(conn: Connection, contact_id: int, data: ActivityCreate) -> dict:
    row = conn.execute(select(contacts.c.id).where(contacts.c.id == contact_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Contact not found")
    ts = now().replace(tzinfo=None)
    result = conn.execute(
        contact_activities.insert().values(
            contact_id=contact_id,
            type=data.type,
            description=data.description,
            occurred_at=data.occurred_at.replace(tzinfo=None),
            follow_up_date=data.follow_up_date,
            follow_up_done=data.follow_up_done,
            created_at=ts,
            updated_at=ts,
        )
    )
    row = conn.execute(
        select(contact_activities).where(contact_activities.c.id == result.inserted_primary_key[0])
    ).first()
    return _row_to_dict(row)


def update_contact_activity(conn: Connection, activity_id: int, data: ActivityUpdate) -> dict:
    row = conn.execute(
        select(contact_activities).where(contact_activities.c.id == activity_id)
    ).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Activity not found")
    conn.execute(
        contact_activities.update()
        .where(contact_activities.c.id == activity_id)
        .values(
            type=data.type,
            description=data.description,
            occurred_at=data.occurred_at.replace(tzinfo=None),
            follow_up_date=data.follow_up_date,
            follow_up_done=data.follow_up_done,
            updated_at=now().replace(tzinfo=None),
        )
    )
    row = conn.execute(
        select(contact_activities).where(contact_activities.c.id == activity_id)
    ).first()
    return _row_to_dict(row)


def delete_contact_activity(conn: Connection, activity_id: int) -> None:
    row = conn.execute(
        select(contact_activities).where(contact_activities.c.id == activity_id)
    ).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Activity not found")
    conn.execute(delete(contact_activities).where(contact_activities.c.id == activity_id))


def create_deal_activity(conn: Connection, deal_id: int, data: ActivityCreate) -> dict:
    row = conn.execute(select(deals.c.id).where(deals.c.id == deal_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Deal not found")
    ts = now().replace(tzinfo=None)
    result = conn.execute(
        deal_activities.insert().values(
            deal_id=deal_id,
            type=data.type,
            description=data.description,
            occurred_at=data.occurred_at.replace(tzinfo=None),
            follow_up_date=data.follow_up_date,
            follow_up_done=data.follow_up_done,
            created_at=ts,
            updated_at=ts,
        )
    )
    row = conn.execute(
        select(deal_activities).where(deal_activities.c.id == result.inserted_primary_key[0])
    ).first()
    return _row_to_dict(row)


def update_deal_activity(conn: Connection, activity_id: int, data: ActivityUpdate) -> dict:
    row = conn.execute(
        select(deal_activities).where(deal_activities.c.id == activity_id)
    ).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Activity not found")
    conn.execute(
        deal_activities.update()
        .where(deal_activities.c.id == activity_id)
        .values(
            type=data.type,
            description=data.description,
            occurred_at=data.occurred_at.replace(tzinfo=None),
            follow_up_date=data.follow_up_date,
            follow_up_done=data.follow_up_done,
            updated_at=now().replace(tzinfo=None),
        )
    )
    row = conn.execute(
        select(deal_activities).where(deal_activities.c.id == activity_id)
    ).first()
    return _row_to_dict(row)


def delete_deal_activity(conn: Connection, activity_id: int) -> None:
    row = conn.execute(
        select(deal_activities).where(deal_activities.c.id == activity_id)
    ).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Activity not found")
    conn.execute(delete(deal_activities).where(deal_activities.c.id == activity_id))
