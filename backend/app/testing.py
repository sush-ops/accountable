from fastapi import APIRouter
from sqlalchemy import delete

from app.core.db import get_connection
from app.tables import (
    contact_activities,
    contacts,
    deal_activities,
    deals,
    organizations,
    stage_changes,
)

router = APIRouter(prefix="/api/test")


@router.post("/reset", status_code=204)
def reset_db():
    with get_connection() as conn:
        conn.execute(delete(stage_changes))
        conn.execute(delete(deal_activities))
        conn.execute(delete(contact_activities))
        conn.execute(delete(deals))
        conn.execute(delete(contacts))
        conn.execute(delete(organizations))
    from app.core.clock import now
    from app.seed.generate import generate, load

    data = generate(now())
    load(data)
