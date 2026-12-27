from datetime import datetime

from pydantic import BaseModel, ConfigDict, UUID4

from app.schemas.base import Name, RequestModel


class CompanyBase(BaseModel):
    short_name: str
    full_name: str


class CompanyCreate(CompanyBase, RequestModel):
    short_name: Name
    full_name: Name


class CompanyUpdate(RequestModel):
    short_name: Name | None = None
    full_name: Name | None = None


class CompanyRead(CompanyBase):
    id: UUID4
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
