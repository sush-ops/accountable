from fastapi import APIRouter

from app.activities import service
from app.activities.schemas import ActivityCreate, ActivityUpdate
from app.core.db import get_connection

router = APIRouter(tags=["activities"])


@router.post("/api/contacts/{contact_id}/activities", status_code=201)
def create_contact_activity(contact_id: int, data: ActivityCreate):
    with get_connection() as conn:
        return service.create_contact_activity(conn, contact_id, data)


@router.put("/api/contact-activities/{activity_id}")
def update_contact_activity(activity_id: int, data: ActivityUpdate):
    with get_connection() as conn:
        return service.update_contact_activity(conn, activity_id, data)


@router.delete("/api/contact-activities/{activity_id}", status_code=204)
def delete_contact_activity(activity_id: int):
    with get_connection() as conn:
        service.delete_contact_activity(conn, activity_id)


@router.post("/api/deals/{deal_id}/activities", status_code=201)
def create_deal_activity(deal_id: int, data: ActivityCreate):
    with get_connection() as conn:
        return service.create_deal_activity(conn, deal_id, data)


@router.put("/api/deal-activities/{activity_id}")
def update_deal_activity(activity_id: int, data: ActivityUpdate):
    with get_connection() as conn:
        return service.update_deal_activity(conn, activity_id, data)


@router.delete("/api/deal-activities/{activity_id}", status_code=204)
def delete_deal_activity(activity_id: int):
    with get_connection() as conn:
        service.delete_deal_activity(conn, activity_id)
