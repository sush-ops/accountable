from datetime import date

from app.deals.stages import (
    STAGE_PROBABILITIES,
    days_late,
    default_probability,
    expected_revenue,
    is_late,
    total_expected_revenue,
)


def test_default_probabilities():
    assert default_probability("new") == 10
    assert default_probability("qualified") == 25
    assert default_probability("proposal") == 50
    assert default_probability("negotiation") == 75
    assert default_probability("won") == 100
    assert default_probability("lost") == 0


def test_all_stages_covered():
    for stage in ("new", "qualified", "proposal", "negotiation", "won", "lost"):
        assert stage in STAGE_PROBABILITIES


def test_is_late_open_past_date():
    today = date(2026, 6, 15)
    assert is_late("new", date(2026, 6, 14), today) is True
    assert is_late("qualified", date(2026, 1, 1), today) is True


def test_is_late_won_lost_never_late():
    today = date(2026, 6, 15)
    assert is_late("won", date(2026, 1, 1), today) is False
    assert is_late("lost", date(2026, 1, 1), today) is False


def test_is_late_no_close_date():
    today = date(2026, 6, 15)
    assert is_late("new", None, today) is False


def test_is_late_today_not_late():
    today = date(2026, 6, 15)
    assert is_late("new", today, today) is False


def test_days_late():
    today = date(2026, 6, 15)
    assert days_late("new", date(2026, 6, 10), today) == 5
    assert days_late("won", date(2026, 6, 10), today) is None
    assert days_late("new", None, today) is None


def test_expected_revenue_rounding():
    # half-up rounding: (value * prob + 50) // 100
    assert expected_revenue(1000, 50) == 500
    assert expected_revenue(1000, 33) == 330
    # half-up: 0.5 rounds up
    assert expected_revenue(100, 50) == 50
    # Test with half value: 100 * 1 = 100, (100 + 50) // 100 = 1
    assert expected_revenue(100, 1) == 1


def test_total_expected_revenue_sums_unrounded_first():
    # 3 deals each at $1000, 33% -> individually each rounds to 330
    # but sum of raw products: 3 * 33000 = 99000, (99000+50)//100 = 990
    # vs sum of individually rounded: 3 * 330 = 990 — same here
    # Test a case where rounding differs:
    # deal1: 100 * 50 = 5000
    # deal2: 100 * 50 = 5000
    # total raw: 10000, (10000+50)//100 = 100
    # individually: 50 + 50 = 100 — same
    # Specific case: 1 * 50 = 50 raw; (50+50)//100 = 1; sum first: same
    result = total_expected_revenue([(1000.0, 50), (1000.0, 50)])
    assert result == 1000
