import uuid
from sqlalchemy import Column, Boolean, DateTime, ForeignKey, func, String
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class Department(Base):
    __tablename__ = "departments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=func.gen_random_uuid())
    code = Column(String(50), nullable=False, unique=True, index=True)
    name_uz = Column(String(255), nullable=False, default="")
    is_total = Column(Boolean, nullable=False, default=False)
    company_id = Column(UUID(as_uuid=True), ForeignKey("companies.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    # Bazada bor, ilova hozircha ishlatmaydi (model sxema bilan mos bo'lishi uchun).
    deleted_at = Column(DateTime(timezone=True))
    created_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    updated_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    company = relationship("Company", back_populates="departments")
