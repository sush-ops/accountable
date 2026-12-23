from datetime import date, timedelta

from app.dashboard.periods import is_overdue, is_upcoming, overdue_range, upcoming_range


def test_today_in_upcoming_not_overdue():
    today = date(2026, 6, 15)
    assert is_upcoming(today, today) is True
    assert is_overdue(today, today) is False


def test_yesterday_is_overdue():
    today = date(2026, 6, 15)
    yesterday = today - timedelta(days=1)
    assert is_overdue(yesterday, today) is True
    assert is_upcoming(yesterday, today) is False


def test_14_days_out_is_upcoming():
    today = date(2026, 6, 15)
    in_14 = today + timedelta(days=14)
    assert is_upcoming(in_14, today) is True
    assert is_overdue(in_14, today) is False


def test_15_days_out_not_upcoming():
    today = date(2026, 6, 15)
    in_15 = today + timedelta(days=15)
    assert is_upcoming(in_15, today) is False


def test_overdue_range():
    today = date(2026, 6, 15)
    lo, hi = overdue_range(today)
    assert lo is None
    assert hi == today


def test_upcoming_range():
    today = date(2026, 6, 15)
    lo, hi = upcoming_range(today)
    assert lo == today
    assert hi == today + timedelta(days=14)


def test_sunday():
    sunday = date(2026, 6, 14)
    assert is_upcoming(sunday, sunday) is True
    assert is_overdue(sunday - timedelta(days=1), sunday) is True


def test_jan_1():
    jan1 = date(2026, 1, 1)
    assert is_upcoming(jan1, jan1) is True


def test_dec_31():
    dec31 = date(2026, 12, 31)
    assert is_overdue(date(2026, 12, 30), dec31) is True


def test_quarter_boundary():
    q_start = date(2026, 7, 1)
    assert is_upcoming(q_start, q_start) is True
    assert is_overdue(date(2026, 6, 30), q_start) is True
