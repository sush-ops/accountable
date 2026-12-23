from fastapi import APIRouter

from app.core.db import get_connection
from app.dashboard import service

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("")
def get_dashboard():
    with get_connection() as conn:
        return service.get_dashboard(conn)
