import uuid
from sqlalchemy import Column, Integer, Numeric, DateTime, ForeignKey, CheckConstraint, Index, func
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class MonthlyLimit(Base):
    __tablename__ = "monthly_limits"
    __table_args__ = (
        CheckConstraint("month BETWEEN 1 AND 12", name="ck_monthly_limits_month"),
        CheckConstraint("limit_value >= 0", name="ck_monthly_limits_value"),
        Index("uq_monthly_limits_period", "department_id", "section_id", "fuel_type_id", "year", "month",
              unique=True, postgresql_nulls_not_distinct=True),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=func.gen_random_uuid())
    department_id = Column(UUID(as_uuid=True), ForeignKey("departments.id", ondelete="CASCADE"), nullable=False)
    section_id = Column(UUID(as_uuid=True), ForeignKey("sections.id", ondelete="CASCADE"), nullable=True)
    fuel_type_id = Column(UUID(as_uuid=True), ForeignKey("fuel_types.id", ondelete="CASCADE"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    limit_value = Column(Numeric(14, 2), nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
