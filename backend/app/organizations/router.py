from typing import Optional

from fastapi import APIRouter, Query

from app.core.db import get_connection
from app.organizations import service
from app.organizations.schemas import OrgCreate, OrgUpdate

router = APIRouter(prefix="/api/organizations", tags=["organizations"])


@router.get("")
def list_organizations(
    search: Optional[str] = Query(None),
    sort: str = Query("name"),
    order: str = Query("asc"),
):
    with get_connection() as conn:
        return service.list_orgs(conn, search=search, sort=sort, order=order)


@router.post("", status_code=201)
def create_organization(data: OrgCreate):
    with get_connection() as conn:
        return service.create_org(conn, data)


@router.get("/{org_id}")
def get_organization(org_id: int):
    with get_connection() as conn:
        return service.get_org(conn, org_id)


@router.put("/{org_id}")
def update_organization(org_id: int, data: OrgUpdate):
    with get_connection() as conn:
        return service.update_org(conn, org_id, data)


@router.delete("/{org_id}", status_code=204)
def delete_organization(org_id: int):
    with get_connection() as conn:
        service.delete_org(conn, org_id)
