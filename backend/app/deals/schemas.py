from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel

STAGE_KEYS = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]


class DealBase(BaseModel):
    name: str
    organization_id: Optional[int] = None
    contact_id: Optional[int] = None
    stage: STAGE_KEYS = "new"
    value: float
    probability: Optional[int] = None
    probability_overridden: bool = False
    expected_close_date: Optional[date] = None


class DealCreate(DealBase):
    pass


class DealUpdate(DealBase):
    pass


class DealRow(BaseModel):
    id: int
    name: str
    organization_id: Optional[int]
    contact_id: Optional[int]
    stage: str
    value: float
    probability: int
    probability_overridden: bool
    expected_close_date: Optional[date]
    pipeline_position: Optional[float]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class StageChange(BaseModel):
    stage: STAGE_KEYS


class PositionChange(BaseModel):
    stage: STAGE_KEYS
    above_position: Optional[float] = None
    below_position: Optional[float] = None
