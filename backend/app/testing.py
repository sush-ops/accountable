from fastapi import APIRouter
from app.core.db import get_connection
from app.tables import organizations, contacts, deals, contact_activities, deal_activities, stage_changes
from sqlalchemy import delete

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
    from app.seed.generate import load, generate
    from app.core.clock import now
    data = generate(now())
    load(data)
