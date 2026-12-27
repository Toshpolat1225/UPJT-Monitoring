"""Ruxsatlar matritsasi: kim nima qila olishi faqat shu faylda."""

from typing import Optional
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_user_roles
from app.models.user import Profile, User

ADMIN_ONLY = ("admin",)
ALL_ROLES = ("admin", "gsm", "operator", "master", "management")
ENTRY_WRITE = ("admin", "gsm", "operator", "master")
LIMIT_WRITE = ("admin", "gsm", "management")
MATRIX_WRITE = ("admin", "gsm", "operator", "management")
MASTER_DATA_WRITE = ("admin", "operator")
AUDIT_READ = ("admin", "gsm", "operator")

# Bu rollardan biri bo'lsa, sex bo'yicha cheklov qo'llanmaydi.
_ALL_DEPARTMENTS_WRITE = {"admin", "gsm", "operator"}
_ALL_DEPARTMENTS_READ = _ALL_DEPARTMENTS_WRITE | {"management"}


def _master_department(db: Session, user: User, unrestricted: set[str]) -> Optional[UUID]:
    """``None`` - cheklov yo'q; aks holda master faqat shu sex bilan ishlaydi."""
    roles = set(get_user_roles(db, str(user.id)))
    if roles & unrestricted or "master" not in roles:
        return None
    profile = db.query(Profile).filter(Profile.user_id == user.id).first()
    if profile is None or profile.department_id is None:
        raise HTTPException(status_code=403, detail="Department is not assigned to this user")
    return profile.department_id


def read_scope(db: Session, user: User) -> Optional[UUID]:
    return _master_department(db, user, _ALL_DEPARTMENTS_READ)


def write_scope(db: Session, user: User) -> Optional[UUID]:
    return _master_department(db, user, _ALL_DEPARTMENTS_WRITE)


def ensure_department(scope: Optional[UUID], department_id) -> None:
    if scope is not None and str(department_id) != str(scope):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
