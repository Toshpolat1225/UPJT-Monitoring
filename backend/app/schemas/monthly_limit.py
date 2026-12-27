from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, UUID4

from app.schemas.base import Quantity, RequestModel, Year


class MonthlyLimitBase(BaseModel):
    department_id: UUID4
    section_id: UUID4 | None = None
    fuel_type_id: UUID4
    year: int
    month: int = Field(ge=1, le=12)
    limit_value: Decimal = Field(default=Decimal("0"), ge=0)


class MonthlyLimitCreate(MonthlyLimitBase, RequestModel):
    year: Year
    limit_value: Quantity = Decimal("0")


class MonthlyLimitUpdate(RequestModel):
    limit_value: Quantity


class MonthlyLimitRead(MonthlyLimitBase):
    id: UUID4
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
