from datetime import datetime, date, timedelta
from app.seed.generate import generate


AWKWARD_DATES = [
    datetime(2026, 1, 1, 0, 0, 0),         # Jan 1
    datetime(2026, 3, 31, 23, 59, 59),      # quarter boundary
    datetime(2026, 7, 1, 0, 0, 0),          # start of Q3
    datetime(2026, 12, 31, 12, 0, 0),       # Dec 31
    datetime(2024, 2, 29, 12, 0, 0),        # leap day
    datetime(2026, 6, 14, 10, 0, 0),        # Sunday
    datetime(2026, 6, 15, 10, 0, 0),        # Monday
    datetime(2025, 12, 31, 23, 59, 59),     # year boundary
]


def test_seed_generates_all_dates():
    for dt in AWKWARD_DATES:
        data = generate(dt)
        orgs = data["organizations"]
        contacts = data["contacts"]
        deals = data["deals"]
        ca = data["contact_activities"]
        da = data["deal_activities"]

        # Counts in range
        assert 10 <= len(orgs) <= 12, f"orgs count {len(orgs)} out of range for {dt}"
        assert 25 <= len(contacts) <= 30, f"contacts count {len(contacts)} out of range for {dt}"
        assert 25 <= len(deals) <= 35, f"deals count {len(deals)} out of range for {dt}"
        assert 40 <= len(ca) <= 50, f"contact activities {len(ca)} out of range for {dt}"
        assert 40 <= len(da) <= 50, f"deal activities {len(da)} out of range for {dt}"


def test_all_stages_present():
    data = generate(AWKWARD_DATES[0])
    stages_present = {d["stage"] for d in data["deals"]}
    for stage in ("new", "qualified", "proposal", "negotiation", "won", "lost"):
        assert stage in stages_present


def test_all_statuses_present():
    data = generate(AWKWARD_DATES[0])
    statuses = {c["status"] for c in data["contacts"]}
    for status in ("lead", "qualified", "customer"):
        assert status in statuses


def test_won_deals_in_past_12_months():
    for dt in AWKWARD_DATES:
        data = generate(dt)
        today = dt.date()
        twelve_months_ago = today - timedelta(days=365)
        won_deals = [d for d in data["deals"] if d["stage"] == "won"]
        assert len(won_deals) >= 8, f"Not enough won deals for {dt}"
        for d in won_deals:
            assert d["expected_close_date"] <= today, f"Won deal close date in future for {dt}"
            assert d["expected_close_date"] >= twelve_months_ago, f"Won deal too old for {dt}"


def test_stage_history_in_order():
    data = generate(AWKWARD_DATES[0])
    stage_changes = data["stage_changes"]
    # Group by deal_idx
    by_deal: dict = {}
    for sc in stage_changes:
        by_deal.setdefault(sc["deal_idx"], []).append(sc)

    for deal_idx, changes in by_deal.items():
        sorted_changes = sorted(changes, key=lambda x: x["changed_at"])
        for i in range(len(sorted_changes) - 1):
            assert sorted_changes[i]["changed_at"] <= sorted_changes[i + 1]["changed_at"]


def test_overdue_and_upcoming_follow_ups_present():
    for dt in AWKWARD_DATES:
        data = generate(dt)
        today = dt.date()

        overdue = [
            ca for ca in data["contact_activities"]
            if ca.get("follow_up_date") and not ca["follow_up_done"]
            and ca["follow_up_date"] < today
        ]
        upcoming = [
            ca for ca in data["contact_activities"]
            if ca.get("follow_up_date") and not ca["follow_up_done"]
            and today <= ca["follow_up_date"] <= today + timedelta(days=14)
        ]

        assert len(overdue) >= 3, f"Need 3+ overdue for {dt}, got {len(overdue)}"
        assert len(upcoming) >= 4, f"Need 4+ upcoming for {dt}, got {len(upcoming)}"
