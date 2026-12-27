"""Parol tekshiruvi va server tomonidagi sessiyalar.

Brauzerda faqat httpOnly cookie ichidagi tasodifiy token turadi, bazada esa
uning xeshi. Sessiyani istalgan payt serverdan bekor qilish mumkin.
"""

import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import Depends, HTTPException, Request, status
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models.session import UserSession
from app.models.user import Role, User, UserRole

SESSION_COOKIE = "fuel_session"
_LAST_SEEN_STEP = timedelta(seconds=60)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
# Mavjud bo'lmagan foydalanuvchi uchun ham bir xil vaqt sarflanadi.
_DUMMY_HASH = pwd_context.hash(secrets.token_urlsafe(16))


def verify_password(plain_password: str, hashed_password: str | None) -> bool:
    matches = pwd_context.verify(plain_password, hashed_password or _DUMMY_HASH)
    return matches and hashed_password is not None


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_session(db: Session, user_id) -> str:
    now = utcnow()
    token = secrets.token_urlsafe(32)
    db.query(UserSession).filter(UserSession.expires_at <= now).delete()
    db.add(UserSession(
        token_hash=_digest(token),
        user_id=user_id,
        created_at=now,
        last_seen_at=now,
        expires_at=now + timedelta(hours=settings.SESSION_MAX_HOURS),
    ))
    return token


def revoke_session(db: Session, token: str) -> None:
    db.query(UserSession).filter(UserSession.token_hash == _digest(token)).delete()


def revoke_user_sessions(db: Session, user_id) -> None:
    db.query(UserSession).filter(UserSession.user_id == user_id).delete()


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    unauthorized = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        raise unauthorized
    session = db.get(UserSession, _digest(token))
    if session is None:
        raise unauthorized
    now = utcnow()
    idle_limit = timedelta(minutes=settings.SESSION_IDLE_MINUTES)
    if session.expires_at <= now or now - session.last_seen_at >= idle_limit:
        db.delete(session)
        db.commit()
        raise unauthorized
    user_id = session.user_id
    if now - session.last_seen_at >= _LAST_SEEN_STEP:
        session.last_seen_at = now
        db.commit()
    user = db.query(User).filter(User.id == user_id, User.is_active.is_(True)).first()
    if user is None:
        raise unauthorized
    return user


def get_user_roles(db: Session, user_id: str) -> List[str]:
    query = db.query(Role.name).join(UserRole, UserRole.role_id == Role.id).filter(UserRole.user_id == user_id)
    return [role_name for (role_name,) in query.all()]


def require_role(*roles: str):
    def role_checker(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> User:
        if not set(get_user_roles(db, str(current_user.id))) & set(roles):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
        return current_user
    return role_checker
