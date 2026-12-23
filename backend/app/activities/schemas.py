from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, model_validator


class ActivityBase(BaseModel):
    type: Literal["note", "call", "email"]
    description: Optional[str] = None
    occurred_at: datetime
    follow_up_date: Optional[date] = None
    follow_up_done: bool = False

    @model_validator(mode="after")
    def done_requires_date(self):
        if self.follow_up_done and self.follow_up_date is None:
            raise ValueError("follow_up_date is required when follow_up_done is true")
        return self


class ActivityCreate(ActivityBase):
    pass


class ActivityUpdate(ActivityBase):
    pass
