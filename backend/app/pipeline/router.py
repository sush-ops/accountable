from fastapi import APIRouter
from sqlalchemy import select

from app.core.clock import today as get_today
from app.core.db import get_connection
from app.deals.stages import expected_revenue as calc_er
from app.tables import deals

router = APIRouter(prefix="/api/pipeline", tags=["pipeline"])

STAGE_ORDER = ["new", "qualified", "proposal", "negotiation", "won", "lost"]


@router.get("")
def get_pipeline():
    with get_connection() as conn:
        today = get_today()
        # Quarter start
        qm = ((today.month - 1) // 3) * 3 + 1
        import datetime

        q_start = str(datetime.date(today.year, qm, 1))

        all_deals = conn.execute(
            select(
                deals.c.id,
                deals.c.name,
                deals.c.stage,
                deals.c.value,
                deals.c.probability,
                deals.c.probability_overridden,
                deals.c.expected_close_date,
                deals.c.pipeline_position,
                deals.c.contact_id,
                deals.c.organization_id,
            )
        ).fetchall()

        columns: dict[str, list] = {s: [] for s in STAGE_ORDER}

        for d in all_deals:
            stage = d.stage
            if stage not in columns:
                continue
            # Won/Lost: only this quarter
            if stage in ("won", "lost"):
                if d.expected_close_date is None:
                    continue
                if str(d.expected_close_date) < q_start:
                    continue

            er = calc_er(d.value or 0, d.probability)
            card = {
                "id": d.id,
                "name": d.name,
                "stage": stage,
                "value": d.value,
                "probability": d.probability,
                "probability_overridden": d.probability_overridden,
                "expected_close_date": str(d.expected_close_date)
                if d.expected_close_date
                else None,
                "pipeline_position": d.pipeline_position,
                "contact_id": d.contact_id,
                "organization_id": d.organization_id,
                "expected_revenue": er,
            }
            columns[stage].append(card)

        def sort_key(card):
            pos = card["pipeline_position"]
            close = card["expected_close_date"] or "9999-99-99"
            if pos is not None:
                return (0, pos, close)
            return (1, 0, close)

        result_columns = []
        open_value = 0.0
        open_count = 0
        open_er = 0
        late_count = 0

        import datetime as dt

        from app.deals.stages import is_late

        for stage in STAGE_ORDER:
            cards = sorted(columns[stage], key=sort_key)
            col_value = sum(c["value"] or 0 for c in cards)
            col_er_raw = sum(int((c["value"] or 0) * c["probability"]) for c in cards)
            col_er = (col_er_raw + 50) // 100

            if stage not in ("won", "lost"):
                open_value += col_value
                open_count += len(cards)
                open_er += col_er_raw

            for card in cards:
                close_date = None
                if card["expected_close_date"]:
                    close_date = dt.date.fromisoformat(card["expected_close_date"])
                card["is_late"] = is_late(card["stage"], close_date, today)
                if card["is_late"] and stage not in ("won", "lost"):
                    late_count += 1

            result_columns.append(
                {
                    "stage": stage,
                    "count": len(cards),
                    "value": col_value,
                    "expected_revenue": col_er,
                    "cards": cards,
                }
            )

        return {
            "columns": result_columns,
            "open_value": open_value,
            "open_count": open_count,
            "expected_revenue": (open_er + 50) // 100,
            "late_count": late_count,
        }
