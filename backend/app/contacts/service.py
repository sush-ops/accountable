from typing import Optional
from fastapi import HTTPException
from sqlalchemy import select, delete
from sqlalchemy.engine import Connection
from app.tables import contacts, organizations, contact_activities
from app.contacts.schemas import ContactCreate, ContactUpdate
from app.core.clock import now


def _row_to_dict(row) -> dict:
    return dict(row._mapping)


def list_contacts(conn: Connection, search: Optional[str] = None,
                  status: Optional[str] = None,
                  sort: str = "name", order: str = "asc") -> list[dict]:
    q = select(contacts)
    if search:
        q = q.where(
            contacts.c.name.ilike(f"%{search}%") |
            contacts.c.email.ilike(f"%{search}%")
        )
    if status:
        q = q.where(contacts.c.status == status)
    col = getattr(contacts.c, sort, contacts.c.name)
    q = q.order_by(col.asc() if order == "asc" else col.desc())
    return [_row_to_dict(r) for r in conn.execute(q)]


def get_contact(conn: Connection, contact_id: int) -> dict:
    row = conn.execute(select(contacts).where(contacts.c.id == contact_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Contact not found")
    contact = _row_to_dict(row)

    if contact["organization_id"]:
        org_row = conn.execute(
            select(organizations).where(organizations.c.id == contact["organization_id"])
        ).first()
        contact["organization"] = _row_to_dict(org_row) if org_row else None
    else:
        contact["organization"] = None

    acts = conn.execute(
        select(contact_activities)
        .where(contact_activities.c.contact_id == contact_id)
        .order_by(contact_activities.c.occurred_at.desc(), contact_activities.c.id.desc())
    ).fetchall()
    contact["timeline"] = [
        {**_row_to_dict(a), "kind": "activity"}
        for a in acts
    ]
    return contact


def create_contact(conn: Connection, data: ContactCreate) -> dict:
    if data.organization_id:
        exists = conn.execute(
            select(organizations.c.id).where(organizations.c.id == data.organization_id)
        ).first()
        if exists is None:
            raise HTTPException(status_code=422, detail={"organization_id": "Organization not found"})

    ts = now().replace(tzinfo=None)
    result = conn.execute(
        contacts.insert().values(
            name=data.name,
            email=data.email,
            phone=data.phone,
            job_title=data.job_title,
            organization_id=data.organization_id,
            status=data.status,
            created_at=ts,
            updated_at=ts,
        )
    )
    return get_contact(conn, result.inserted_primary_key[0])


def update_contact(conn: Connection, contact_id: int, data: ContactUpdate) -> dict:
    row = conn.execute(select(contacts).where(contacts.c.id == contact_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Contact not found")

    if data.organization_id:
        exists = conn.execute(
            select(organizations.c.id).where(organizations.c.id == data.organization_id)
        ).first()
        if exists is None:
            raise HTTPException(status_code=422, detail={"organization_id": "Organization not found"})

    conn.execute(
        contacts.update()
        .where(contacts.c.id == contact_id)
        .values(
            name=data.name,
            email=data.email,
            phone=data.phone,
            job_title=data.job_title,
            organization_id=data.organization_id,
            status=data.status,
            updated_at=now().replace(tzinfo=None),
        )
    )
    return get_contact(conn, contact_id)


def delete_contact(conn: Connection, contact_id: int) -> None:
    row = conn.execute(select(contacts).where(contacts.c.id == contact_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Contact not found")
    # FK CASCADE handles contact_activities
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))
