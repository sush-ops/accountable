from datetime import datetime, date, timezone
from typing import Optional
from app.core.config import settings

_start_real: Optional[datetime] = None
_start_fixed: Optional[datetime] = None


def _init() -> None:
    global _start_real, _start_fixed
    if settings.accountable_now and _start_real is None:
        _start_fixed = datetime.fromisoformat(settings.accountable_now).replace(
            tzinfo=timezone.utc
        )
        _start_real = datetime.now(tz=timezone.utc)


def now() -> datetime:
    _init()
    if _start_fixed is not None and _start_real is not None:
        elapsed = datetime.now(tz=timezone.utc) - _start_real
        return _start_fixed + elapsed
    return datetime.now(tz=timezone.utc)


def today() -> date:
    return now().astimezone().date()
