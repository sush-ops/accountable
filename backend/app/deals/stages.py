from datetime import date
from typing import Optional

STAGE_PROBABILITIES: dict[str, int] = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}

OPEN_STAGES = {"new", "qualified", "proposal", "negotiation"}


def default_probability(stage: str) -> int:
    return STAGE_PROBABILITIES[stage]


def is_late(stage: str, expected_close_date: Optional[date], today: date) -> bool:
    if stage in ("won", "lost"):
        return False
    if expected_close_date is None:
        return False
    return expected_close_date < today


def days_late(stage: str, expected_close_date: Optional[date], today: date) -> Optional[int]:
    if not is_late(stage, expected_close_date, today):
        return None
    return (today - expected_close_date).days


def expected_revenue(value: float, probability: int) -> int:
    return (int(value * probability) + 50) // 100


def total_expected_revenue(deals: list[tuple[float, int]]) -> int:
    total = sum(int(v * p) for v, p in deals)
    return (total + 50) // 100
