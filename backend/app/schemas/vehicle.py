from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, UUID4

from app.schemas.base import Code, Name, RequestModel


class VehicleBase(BaseModel):
    code: str
    name_uz: str
    department_id: UUID4
    fuel_type_id: UUID4
    allowed_fuel_type_ids: list[UUID4] = Field(default_factory=list)


class VehicleCreate(VehicleBase, RequestModel):
    code: Code
    name_uz: Name


class VehicleUpdate(RequestModel):
    code: Code | None = None
    name_uz: Name | None = None
    department_id: UUID4 | None = None
    fuel_type_id: UUID4 | None = None
    allowed_fuel_type_ids: list[UUID4] | None = None


class VehicleRead(VehicleBase):
    id: UUID4
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
