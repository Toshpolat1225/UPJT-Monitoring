from datetime import date, datetime
from typing import Annotated, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints, UUID4, model_validator

from app.schemas.base import Name, Quantity, RequestModel
from app.services.ad import AD_LOGIN_PATTERN

RoleName = Literal["admin", "gsm", "operator", "master", "management"]


# ---- Users ----
# AD login katta-kichik harfni farqlamaydi.
AdLogin = Annotated[str, StringConstraints(pattern=AD_LOGIN_PATTERN, to_lower=True)]

class UserCreate(RequestModel):
    email: EmailStr
    password: Optional[str] = Field(default=None, min_length=8, max_length=72)
    ad_login: Optional[AdLogin] = None
    full_name: str = Field(default="", max_length=255)
    department_id: Optional[UUID4] = None
    company_id: Optional[UUID4] = None
    roles: List[RoleName] = []

    @model_validator(mode="after")
    def has_a_way_in(self):
        if self.password is None and self.ad_login is None:
            raise ValueError("password or ad_login is required")
        return self


class UserUpdate(RequestModel):
    email: Optional[EmailStr] = None
    ad_login: Optional[AdLogin] = None
    full_name: Optional[str] = Field(default=None, max_length=255)
    department_id: Optional[UUID4] = None
    company_id: Optional[UUID4] = None
    roles: Optional[List[RoleName]] = None


class UserLogin(RequestModel):
    # "@" bo'lsa email (lokal parol), bo'lmasa domen logini.
    login: str = Field(min_length=1, max_length=255)
    password: str = Field(min_length=1, max_length=128)


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    full_name: Optional[str]
    email: Optional[str]
    ad_login: Optional[str] = None
    has_password: bool = True
    department_id: Optional[str]
    company_id: Optional[str]
    roles: List[str] = []
    is_active: bool
    created_at: datetime


class UserPasswordReset(RequestModel):
    password: str = Field(min_length=8, max_length=72)


class UserStatusUpdate(RequestModel):
    is_active: bool


# ---- Daily Entries ----
#
# Numeric response fields are declared as ``float`` on purpose: FastAPI serializes
# pydantic ``Decimal`` fields as JSON *strings* ("250.00"), which the frontend
# type contract (``number``) and the table renderer cannot consume. The database
# keeps Decimal values (Numeric(14, 2)).

class _Ref(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID4


class EntryVehicleRef(_Ref):
    code: str
    name_uz: str


class EntryCompanyRef(_Ref):
    short_name: str


class EntryDepartmentRef(_Ref):
    code: str
    name_uz: str
    is_total: bool
    company: Optional[EntryCompanyRef] = None


class EntrySectionRef(_Ref):
    name: str
    name_uz: str


class EntryFuelTypeRef(_Ref):
    code: str
    name_uz: str
    unit: str


class DailyEntryCreate(RequestModel):
    """Yakuniy qoldiqni server hisoblaydi, mijoz yubormaydi."""

    entry_date: date
    department_id: UUID4
    section_id: Optional[UUID4] = None
    vehicle_id: UUID4
    fuel_type_id: UUID4
    # Faqat zanjirning birinchi yozuvida ishlatiladi.
    opening_balance: Quantity = 0
    received_azs: Quantity = 0
    transfer_in: Quantity = 0
    transfer_out: Quantity = 0
    consumption: Quantity = 0
    # Takroriy yuborishda ikkinchi yozuv yaratilmasligi uchun.
    request_id: Optional[UUID4] = None


class DailyEntryUpdate(RequestModel):
    entry_date: Optional[date] = None
    department_id: Optional[UUID4] = None
    section_id: Optional[UUID4] = None
    vehicle_id: Optional[UUID4] = None
    fuel_type_id: Optional[UUID4] = None
    received_azs: Optional[Quantity] = None
    transfer_in: Optional[Quantity] = None
    transfer_out: Optional[Quantity] = None
    consumption: Optional[Quantity] = None


class DailyEntryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID4
    entry_date: date
    department_id: UUID4
    section_id: Optional[UUID4] = None
    vehicle_id: UUID4
    fuel_type_id: UUID4
    opening_balance: float
    received_azs: float
    transfer_in: float
    transfer_out: float
    consumption: float
    closing_balance: float
    created_by: Optional[UUID4] = None
    created_at: datetime
    updated_at: datetime

    department: Optional[EntryDepartmentRef] = None
    section: Optional[EntrySectionRef] = None
    vehicle: Optional[EntryVehicleRef] = None
    fuel_type: Optional[EntryFuelTypeRef] = None
