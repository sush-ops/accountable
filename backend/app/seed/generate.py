import random
from datetime import date, datetime, timedelta
from typing import Any

from app.deals.stages import default_probability
from app.seed.names import (
    ACTIVITY_NOTES,
    COMPANY_NAMES,
    DEAL_PREFIXES,
    DEAL_SUFFIXES,
    FIRST_NAMES,
    INDUSTRIES,
    JOB_TITLES,
    LAST_NAMES,
    WEBSITES,
)


def _rand_date_in_range(rng: random.Random, start: date, end: date) -> date:
    delta = (end - start).days
    if delta <= 0:
        return start
    return start + timedelta(days=rng.randint(0, delta))


def generate(now: datetime, seed: int = 42) -> dict[str, Any]:
    rng = random.Random(seed)
    today = now.date() if hasattr(now, "date") else now

    orgs = []
    for i in range(11):
        orgs.append(
            {
                "name": COMPANY_NAMES[i],
                "website": WEBSITES[i],
                "industry": INDUSTRIES[i % len(INDUSTRIES)],
                "notes": f"Key account in {INDUSTRIES[i % len(INDUSTRIES)]}.",
            }
        )

    contacts = []
    statuses = ["lead", "qualified", "customer"]
    for i in range(28):
        fname = FIRST_NAMES[i % len(FIRST_NAMES)]
        lname = LAST_NAMES[i % len(LAST_NAMES)]
        org_idx = i % len(orgs)
        # Distribute statuses: ~1/3 each
        status = statuses[i % 3]
        contacts.append(
            {
                "name": f"{fname} {lname}",
                "email": f"{fname.lower()}.{lname.lower()}@{WEBSITES[org_idx]}",
                "phone": f"+1-555-{100 + i:03d}-{1000 + i:04d}",
                "job_title": JOB_TITLES[i % len(JOB_TITLES)],
                "org_idx": org_idx,
                "status": status,
            }
        )

    # Build deals: ~32 total across 6 stages
    # 8-10 Won in past 12 months; 3-4 Lost; 4-5 late; close dates spread
    stage_plan = (
        ["new"] * 6
        + ["qualified"] * 5
        + ["proposal"] * 5
        + ["negotiation"] * 4
        + ["won"] * 9
        + ["lost"] * 3
    )

    deals = []
    stage_changes = []

    for i, stage in enumerate(stage_plan):
        prefix = DEAL_PREFIXES[i % len(DEAL_PREFIXES)]
        suffix = DEAL_SUFFIXES[i % len(DEAL_SUFFIXES)]
        name = f"{prefix} {suffix}"
        org_idx = i % len(orgs)
        contact_idx = i % len(contacts)
        value = rng.choice([5000, 10000, 15000, 25000, 50000, 75000, 100000])

        prob = default_probability(stage)
        overridden = False

        # Won deals: close date in past 12 months
        if stage == "won":
            months_back = rng.randint(1, 11)
            close_date = today - timedelta(days=months_back * 30 + rng.randint(0, 20))
        elif stage == "lost":
            close_date = today - timedelta(days=rng.randint(30, 180))
        else:
            # Open deals: mix of future and late
            if i < 4:
                # Late deals (past close date)
                close_date = today - timedelta(days=rng.randint(5, 60))
            else:
                # Future
                close_date = today + timedelta(days=rng.randint(14, 180))

        created_offset = rng.randint(60, 365)
        created_at = now - timedelta(days=created_offset)

        deals.append(
            {
                "name": name,
                "org_idx": org_idx,
                "contact_idx": contact_idx,
                "stage": stage,
                "value": float(value),
                "probability": prob,
                "probability_overridden": overridden,
                "expected_close_date": close_date,
                "pipeline_position": None,
                "created_at": created_at,
                "updated_at": created_at,
            }
        )

        # Stage changes: build history from "new" to current stage
        stage_path = ["new", "qualified", "proposal", "negotiation", "won", "lost"]
        if stage == "lost":
            path = ["new", "negotiation", "lost"]
        elif stage == "won":
            path = ["new", "qualified", "proposal", "negotiation", "won"]
        else:
            idx = stage_path.index(stage)
            path = stage_path[: idx + 1]

        for j in range(len(path) - 1):
            days_back = created_offset - j * 10 - rng.randint(1, 5)
            sc_at = now - timedelta(days=max(1, days_back))
            stage_changes.append(
                {
                    "deal_idx": i,
                    "from_stage": path[j],
                    "to_stage": path[j + 1],
                    "changed_at": sc_at,
                }
            )

    # Contact activities: 45 total
    contact_activities = []
    act_types = ["note", "call", "email"]

    # 3 overdue, 5 upcoming, rest done/no-followup
    overdue_indices = {0, 1, 2}
    upcoming_indices = {3, 4, 5, 6, 7}
    done_indices = {8, 9, 10, 11}

    for i in range(45):
        contact_idx = i % len(contacts)
        act_type = act_types[i % 3]
        days_back = rng.randint(1, 90)
        occurred_at = now - timedelta(days=days_back)
        note = ACTIVITY_NOTES[i % len(ACTIVITY_NOTES)]

        follow_up_date = None
        follow_up_done = False

        if i in overdue_indices:
            follow_up_date = today - timedelta(days=rng.randint(1, 10))
        elif i in upcoming_indices:
            follow_up_date = today + timedelta(days=rng.randint(0, 13))
        elif i in done_indices:
            follow_up_date = today - timedelta(days=rng.randint(5, 30))
            follow_up_done = True

        contact_activities.append(
            {
                "contact_idx": contact_idx,
                "type": act_type,
                "description": note,
                "occurred_at": occurred_at,
                "follow_up_date": follow_up_date,
                "follow_up_done": follow_up_done,
            }
        )

    # Deal activities: 45 total
    deal_activities = []

    for i in range(45):
        deal_idx = i % len(deals)
        act_type = act_types[i % 3]
        days_back = rng.randint(1, 90)
        occurred_at = now - timedelta(days=days_back)
        note = ACTIVITY_NOTES[(i + 5) % len(ACTIVITY_NOTES)]

        follow_up_date = None
        follow_up_done = False

        if i < 2:
            follow_up_date = today - timedelta(days=rng.randint(1, 10))
        elif i < 4:
            follow_up_date = today + timedelta(days=rng.randint(1, 13))
        elif i < 6:
            follow_up_date = today - timedelta(days=rng.randint(5, 30))
            follow_up_done = True

        deal_activities.append(
            {
                "deal_idx": deal_idx,
                "type": act_type,
                "description": note,
                "occurred_at": occurred_at,
                "follow_up_date": follow_up_date,
                "follow_up_done": follow_up_done,
            }
        )

    return {
        "organizations": orgs,
        "contacts": contacts,
        "deals": deals,
        "stage_changes": stage_changes,
        "contact_activities": contact_activities,
        "deal_activities": deal_activities,
    }


def load(data: dict[str, Any]) -> None:
    from app.core.clock import now as clock_now
    from app.core.db import get_connection
    from app.tables import (
        contact_activities,
        contacts,
        deal_activities,
        deals,
        organizations,
        stage_changes,
    )

    ts = clock_now().replace(tzinfo=None)

    with get_connection() as conn:
        # Insert orgs
        org_ids = []
        for org in data["organizations"]:
            r = conn.execute(
                organizations.insert().values(
                    name=org["name"],
                    website=org.get("website"),
                    industry=org.get("industry"),
                    notes=org.get("notes"),
                    created_at=ts,
                    updated_at=ts,
                )
            )
            org_ids.append(r.inserted_primary_key[0])

        # Insert contacts
        contact_ids = []
        for c in data["contacts"]:
            org_id = org_ids[c["org_idx"]] if c.get("org_idx") is not None else None
            r = conn.execute(
                contacts.insert().values(
                    name=c["name"],
                    email=c.get("email"),
                    phone=c.get("phone"),
                    job_title=c.get("job_title"),
                    organization_id=org_id,
                    status=c["status"],
                    created_at=ts,
                    updated_at=ts,
                )
            )
            contact_ids.append(r.inserted_primary_key[0])

        # Insert deals
        deal_ids = []
        for d in data["deals"]:
            org_id = org_ids[d["org_idx"]] if d.get("org_idx") is not None else None
            contact_id = contact_ids[d["contact_idx"]] if d.get("contact_idx") is not None else None
            created_at = d.get("created_at", ts)
            if hasattr(created_at, "replace"):
                created_at = created_at.replace(tzinfo=None)
            r = conn.execute(
                deals.insert().values(
                    name=d["name"],
                    organization_id=org_id,
                    contact_id=contact_id,
                    stage=d["stage"],
                    value=d["value"],
                    probability=d["probability"],
                    probability_overridden=d.get("probability_overridden", False),
                    expected_close_date=d.get("expected_close_date"),
                    pipeline_position=d.get("pipeline_position"),
                    created_at=created_at,
                    updated_at=created_at,
                )
            )
            deal_ids.append(r.inserted_primary_key[0])

        # Insert stage changes
        for sc in data["stage_changes"]:
            deal_id = deal_ids[sc["deal_idx"]]
            changed_at = sc["changed_at"]
            if hasattr(changed_at, "replace"):
                changed_at = changed_at.replace(tzinfo=None)
            conn.execute(
                stage_changes.insert().values(
                    deal_id=deal_id,
                    from_stage=sc["from_stage"],
                    to_stage=sc["to_stage"],
                    changed_at=changed_at,
                )
            )

        # Insert contact activities
        for ca in data["contact_activities"]:
            contact_id = contact_ids[ca["contact_idx"]]
            occurred_at = ca["occurred_at"]
            if hasattr(occurred_at, "replace"):
                occurred_at = occurred_at.replace(tzinfo=None)
            conn.execute(
                contact_activities.insert().values(
                    contact_id=contact_id,
                    type=ca["type"],
                    description=ca.get("description"),
                    occurred_at=occurred_at,
                    follow_up_date=ca.get("follow_up_date"),
                    follow_up_done=ca.get("follow_up_done", False),
                    created_at=ts,
                    updated_at=ts,
                )
            )

        # Insert deal activities
        for da in data["deal_activities"]:
            deal_id = deal_ids[da["deal_idx"]]
            occurred_at = da["occurred_at"]
            if hasattr(occurred_at, "replace"):
                occurred_at = occurred_at.replace(tzinfo=None)
            conn.execute(
                deal_activities.insert().values(
                    deal_id=deal_id,
                    type=da["type"],
                    description=da.get("description"),
                    occurred_at=occurred_at,
                    follow_up_date=da.get("follow_up_date"),
                    follow_up_done=da.get("follow_up_done", False),
                    created_at=ts,
                    updated_at=ts,
                )
            )


def reset() -> None:
    from sqlalchemy import delete

    from app.core.clock import now as clock_now
    from app.core.db import get_connection
    from app.tables import (
        contact_activities,
        contacts,
        deal_activities,
        deals,
        organizations,
    )
    from app.tables import stage_changes as sc_table

    with get_connection() as conn:
        conn.execute(delete(sc_table))
        conn.execute(delete(deal_activities))
        conn.execute(delete(contact_activities))
        conn.execute(delete(deals))
        conn.execute(delete(contacts))
        conn.execute(delete(organizations))

    data = generate(clock_now())
    load(data)
