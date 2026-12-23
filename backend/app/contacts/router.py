from typing import Optional

from fastapi import APIRouter, Query

from app.contacts import service
from app.contacts.schemas import ContactCreate, ContactUpdate
from app.core.db import get_connection

router = APIRouter(prefix="/api/contacts", tags=["contacts"])


@router.get("")
def list_contacts(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort: str = Query("name"),
    order: str = Query("asc"),
):
    with get_connection() as conn:
        return service.list_contacts(conn, search=search, status=status, sort=sort, order=order)


@router.post("", status_code=201)
def create_contact(data: ContactCreate):
    with get_connection() as conn:
        return service.create_contact(conn, data)


@router.get("/{contact_id}")
def get_contact(contact_id: int):
    with get_connection() as conn:
        return service.get_contact(conn, contact_id)


@router.put("/{contact_id}")
def update_contact(contact_id: int, data: ContactUpdate):
    with get_connection() as conn:
        return service.update_contact(conn, contact_id, data)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int):
    with get_connection() as conn:
        service.delete_contact(conn, contact_id)
