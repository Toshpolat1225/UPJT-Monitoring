from datetime import datetime

from pydantic import BaseModel, ConfigDict, UUID4

from app.schemas.base import Name, RequestModel


class SectionBase(BaseModel):
    department_id: UUID4
    name: str
    name_uz: str


class SectionCreate(SectionBase, RequestModel):
    name: Name
    name_uz: Name


class SectionUpdate(RequestModel):
    department_id: UUID4 | None = None
    name: Name | None = None
    name_uz: Name | None = None


class SectionRead(SectionBase):
    id: UUID4
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
