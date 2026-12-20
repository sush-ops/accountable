from datetime import datetime
from typing import Optional
from fastapi import HTTPException
from sqlalchemy import select, delete
from sqlalchemy.engine import Connection
from app.tables import organizations, contacts, deals
from app.organizations.schemas import OrgCreate, OrgUpdate, OrgRow, OrgDetail, LinkedContact, LinkedDeal
from app.core.clock import now


def _row_to_dict(row) -> dict:
    return dict(row._mapping)


def list_orgs(conn: Connection, search: Optional[str] = None,
              sort: str = "name", order: str = "asc") -> list[dict]:
    q = select(organizations)
    if search:
        q = q.where(organizations.c.name.ilike(f"%{search}%"))
    col = getattr(organizations.c, sort, organizations.c.name)
    q = q.order_by(col.asc() if order == "asc" else col.desc())
    return [_row_to_dict(r) for r in conn.execute(q)]


def get_org(conn: Connection, org_id: int) -> dict:
    row = conn.execute(select(organizations).where(organizations.c.id == org_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Organization not found")
    org = _row_to_dict(row)

    org_contacts = conn.execute(
        select(contacts.c.id, contacts.c.name).where(contacts.c.organization_id == org_id)
    ).fetchall()
    org_deals = conn.execute(
        select(deals.c.id, deals.c.name).where(deals.c.organization_id == org_id)
    ).fetchall()

    org["contacts"] = [{"id": r.id, "name": r.name} for r in org_contacts]
    org["deals"] = [{"id": r.id, "name": r.name} for r in org_deals]
    return org


def create_org(conn: Connection, data: OrgCreate) -> dict:
    ts = now().replace(tzinfo=None)
    result = conn.execute(
        organizations.insert().values(
            name=data.name,
            website=data.website,
            industry=data.industry,
            notes=data.notes,
            created_at=ts,
            updated_at=ts,
        )
    )
    return get_org(conn, result.inserted_primary_key[0])


def update_org(conn: Connection, org_id: int, data: OrgUpdate) -> dict:
    row = conn.execute(select(organizations).where(organizations.c.id == org_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Organization not found")
    conn.execute(
        organizations.update()
        .where(organizations.c.id == org_id)
        .values(
            name=data.name,
            website=data.website,
            industry=data.industry,
            notes=data.notes,
            updated_at=now().replace(tzinfo=None),
        )
    )
    return get_org(conn, org_id)


def delete_org(conn: Connection, org_id: int) -> None:
    row = conn.execute(select(organizations).where(organizations.c.id == org_id)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Organization not found")

    linked_contacts = conn.execute(
        select(contacts.c.id, contacts.c.name).where(contacts.c.organization_id == org_id)
    ).fetchall()
    linked_deals = conn.execute(
        select(deals.c.id, deals.c.name).where(deals.c.organization_id == org_id)
    ).fetchall()

    if linked_contacts or linked_deals:
        raise HTTPException(
            status_code=409,
            detail={
                "message": "Organization has linked records",
                "contacts": [{"id": r.id, "name": r.name} for r in linked_contacts],
                "deals": [{"id": r.id, "name": r.name} for r in linked_deals],
            },
        )

    conn.execute(delete(organizations).where(organizations.c.id == org_id))
