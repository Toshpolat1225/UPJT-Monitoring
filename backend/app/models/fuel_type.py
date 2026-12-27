import uuid
from sqlalchemy import Column, DateTime, func, String, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class FuelType(Base):
    __tablename__ = "fuel_types"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=func.gen_random_uuid())
    code = Column(String(50), nullable=False, unique=True, index=True)
    name_uz = Column(String(255), nullable=False, default="")
    unit = Column(String(20), nullable=False, default="litr")
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    # Bazada bor, ilova hozircha ishlatmaydi (model sxema bilan mos bo'lishi uchun).
    deleted_at = Column(DateTime(timezone=True))
    created_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    updated_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
