from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.engine import Connection

from app.core.clock import today as get_today
from app.tables import contact_activities, deal_activities, deals, stage_changes


def get_dashboard(conn: Connection) -> dict:
    today = get_today()

    # Build 12-month buckets starting from 12 months ago
    months = []
    y, m = today.year, today.month
    # Go back 12 months
    for _ in range(11):
        m -= 1
        if m == 0:
            m = 12
            y -= 1
    start_year, start_month = y, m
    y2, m2 = start_year, start_month
    for _ in range(12):
        months.append(f"{y2:04d}-{m2:02d}")
        m2 += 1
        if m2 > 12:
            m2 = 1
            y2 += 1

    # revenue_by_month and won_by_month
    won_rows = conn.execute(
        select(
            func.strftime("%Y-%m", deals.c.expected_close_date).label("month"),
            func.sum(deals.c.value).label("revenue"),
            func.count(deals.c.id).label("count"),
        )
        .where(deals.c.stage == "won")
        .where(func.strftime("%Y-%m", deals.c.expected_close_date) >= months[0])
        .group_by(func.strftime("%Y-%m", deals.c.expected_close_date))
    ).fetchall()

    won_map = {r.month: (r.revenue or 0, r.count or 0) for r in won_rows}
    today_month = f"{today.year:04d}-{today.month:02d}"
    revenue_by_month = []
    won_by_month = []
    for mo in months:
        rev, cnt = won_map.get(mo, (0, 0))
        if mo > today_month:
            rev, cnt = 0, 0
        revenue_by_month.append({"month": mo, "revenue": rev})
        won_by_month.append({"month": mo, "count": cnt})

    # pipeline_by_stage (open only)
    open_deals = conn.execute(
        select(deals.c.stage, deals.c.value, deals.c.probability).where(
            deals.c.stage.notin_(["won", "lost"])
        )
    ).fetchall()

    stage_map: dict[str, list] = {s: [] for s in ["new", "qualified", "proposal", "negotiation"]}
    for r in open_deals:
        if r.stage in stage_map:
            stage_map[r.stage].append((r.value or 0, r.probability))

    pipeline_by_stage = []
    for s in ["new", "qualified", "proposal", "negotiation"]:
        rows = stage_map[s]
        total_value = sum(v for v, _ in rows)
        total_er_raw = sum(v * p for v, p in rows)
        total_er = int((total_er_raw + 50) // 100)
        pipeline_by_stage.append({"stage": s, "value": total_value, "expected_revenue": total_er})

    # Recent activity - fetch from each table and merge in Python
    ca_rows = conn.execute(
        select(
            contact_activities.c.id,
            contact_activities.c.occurred_at,
            contact_activities.c.type,
            contact_activities.c.description,
            contact_activities.c.contact_id,
        )
    ).fetchall()

    da_rows = conn.execute(
        select(
            deal_activities.c.id,
            deal_activities.c.occurred_at,
            deal_activities.c.type,
            deal_activities.c.description,
            deal_activities.c.deal_id,
        )
    ).fetchall()

    sc_rows = conn.execute(
        select(
            stage_changes.c.id,
            stage_changes.c.changed_at,
            stage_changes.c.from_stage,
            stage_changes.c.to_stage,
            stage_changes.c.deal_id,
        )
    ).fetchall()

    all_activity = []
    for r in ca_rows:
        all_activity.append(
            {
                "id": r.id,
                "source": "contact_activity",
                "summary": f"{r.type}: {r.description or ''}".strip(": "),
                "occurred_at": str(r.occurred_at),
                "related_id": r.contact_id,
            }
        )
    for r in da_rows:
        all_activity.append(
            {
                "id": r.id,
                "source": "deal_activity",
                "summary": f"{r.type}: {r.description or ''}".strip(": "),
                "occurred_at": str(r.occurred_at),
                "related_id": r.deal_id,
            }
        )
    for r in sc_rows:
        all_activity.append(
            {
                "id": r.id,
                "source": "stage_change",
                "summary": f"Moved from {r.from_stage} to {r.to_stage}",
                "occurred_at": str(r.changed_at),
                "related_id": r.deal_id,
            }
        )

    all_activity.sort(key=lambda x: (x["occurred_at"], x["id"]), reverse=True)
    recent_activity = all_activity[:20]

    # Follow-ups
    today_str = today.isoformat()
    upcoming_end = (today + timedelta(days=14)).isoformat()

    overdue_ca = conn.execute(
        select(contact_activities)
        .where(contact_activities.c.follow_up_date.isnot(None))
        .where(contact_activities.c.follow_up_date < today_str)
        .where(contact_activities.c.follow_up_done.is_(False))
    ).fetchall()

    upcoming_ca = conn.execute(
        select(contact_activities)
        .where(contact_activities.c.follow_up_date >= today_str)
        .where(contact_activities.c.follow_up_date <= upcoming_end)
        .where(contact_activities.c.follow_up_done.is_(False))
    ).fetchall()

    overdue_da = conn.execute(
        select(deal_activities)
        .where(deal_activities.c.follow_up_date.isnot(None))
        .where(deal_activities.c.follow_up_date < today_str)
        .where(deal_activities.c.follow_up_done.is_(False))
    ).fetchall()

    upcoming_da = conn.execute(
        select(deal_activities)
        .where(deal_activities.c.follow_up_date >= today_str)
        .where(deal_activities.c.follow_up_date <= upcoming_end)
        .where(deal_activities.c.follow_up_done.is_(False))
    ).fetchall()

    def _row_dict(r, source):
        d = dict(r._mapping)
        d["source"] = source
        return d

    return {
        "revenue_by_month": revenue_by_month,
        "won_by_month": won_by_month,
        "pipeline_by_stage": pipeline_by_stage,
        "recent_activity": recent_activity,
        "follow_ups": {
            "overdue": [_row_dict(r, "contact") for r in overdue_ca]
            + [_row_dict(r, "deal") for r in overdue_da],
            "upcoming": [_row_dict(r, "contact") for r in upcoming_ca]
            + [_row_dict(r, "deal") for r in upcoming_da],
        },
    }
