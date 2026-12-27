from sqlalchemy import BigInteger, Column, DateTime, ForeignKey, Index, String, func
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class UserSession(Base):
    __tablename__ = "user_sessions"

    token_hash = Column(String(64), primary_key=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    last_seen_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=False)


class LoginAttempt(Base):
    """Faqat muvaffaqiyatsiz urinishlar; oyna o'tgach o'chiriladi."""

    __tablename__ = "login_attempts"
    __table_args__ = (Index("ix_login_attempts_ip_login", "ip", "login"),)

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    login = Column(String(255), nullable=False)
    ip = Column(String(64), nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
