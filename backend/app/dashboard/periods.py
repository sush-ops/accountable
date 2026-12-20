from datetime import date, timedelta


def overdue_range(today: date) -> tuple[None, date]:
    return None, today


def upcoming_range(today: date) -> tuple[date, date]:
    return today, today + timedelta(days=14)


def is_overdue(follow_up_date: date, today: date) -> bool:
    return follow_up_date < today


def is_upcoming(follow_up_date: date, today: date) -> bool:
    return today <= follow_up_date <= today + timedelta(days=14)
