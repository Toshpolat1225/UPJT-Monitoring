"""Kiruvchi so'rovlar uchun umumiy qoidalar: ortiqcha maydon - rad."""

from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field


class RequestModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


# Numeric(14, 2) sig'imi.
Quantity = Annotated[Decimal, Field(ge=0, le=Decimal("999999999999.99"))]
Code = Annotated[str, Field(min_length=1, max_length=50)]
Name = Annotated[str, Field(min_length=1, max_length=255)]
Year = Annotated[int, Field(ge=2000, le=2100)]
Month = Annotated[int, Field(ge=1, le=12)]
