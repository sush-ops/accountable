from typing import Optional

from fastapi import APIRouter, Query

from app.core.db import get_connection
from app.deals import service
from app.deals.schemas import DealCreate, DealUpdate, PositionChange, StageChange

router = APIRouter(prefix="/api/deals", tags=["deals"])


@router.get("")
def list_deals(
    search: Optional[str] = Query(None),
    sort: str = Query("name"),
    order: str = Query("asc"),
):
    with get_connection() as conn:
        return service.list_deals(conn, search=search, sort=sort, order=order)


@router.post("", status_code=201)
def create_deal(data: DealCreate):
    with get_connection() as conn:
        return service.create_deal(conn, data)


@router.get("/{deal_id}")
def get_deal(deal_id: int):
    with get_connection() as conn:
        return service.get_deal(conn, deal_id)


@router.put("/{deal_id}")
def update_deal(deal_id: int, data: DealUpdate):
    with get_connection() as conn:
        return service.update_deal(conn, deal_id, data)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int):
    with get_connection() as conn:
        service.delete_deal(conn, deal_id)


@router.patch("/{deal_id}/stage")
def change_stage(deal_id: int, data: StageChange):
    with get_connection() as conn:
        return service.change_stage(conn, deal_id, data)


@router.patch("/{deal_id}/position")
def update_position(deal_id: int, data: PositionChange):
    with get_connection() as conn:
        return service.update_position(conn, deal_id, data)
