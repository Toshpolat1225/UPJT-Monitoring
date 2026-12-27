from datetime import datetime

from pydantic import BaseModel, ConfigDict, UUID4
from typing import Literal

from app.schemas.base import Code, Name, RequestModel


class FuelTypeBase(BaseModel):
    code: str
    name_uz: str
    unit: str = "litr"


class FuelTypeCreate(FuelTypeBase, RequestModel):
    code: Code
    name_uz: Name
    unit: Literal["litr", "m3"] = "litr"


class FuelTypeUpdate(RequestModel):
    code: Code | None = None
    name_uz: Name | None = None
    unit: Literal["litr", "m3"] | None = None


class FuelTypeRead(FuelTypeBase):
    id: UUID4
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
