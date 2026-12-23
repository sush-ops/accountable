from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class OrgBase(BaseModel):
    name: str
    website: Optional[str] = None
    industry: Optional[str] = None
    notes: Optional[str] = None


class OrgCreate(OrgBase):
    pass


class OrgUpdate(OrgBase):
    pass


class OrgRow(OrgBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class LinkedContact(BaseModel):
    id: int
    name: str


class LinkedDeal(BaseModel):
    id: int
    name: str


class OrgDetail(OrgRow):
    contacts: list[LinkedContact] = []
    deals: list[LinkedDeal] = []
