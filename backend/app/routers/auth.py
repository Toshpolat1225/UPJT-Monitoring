import logging
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    SESSION_COOKIE,
    create_session,
    revoke_session,
    utcnow,
    verify_password,
)
from app.models.session import LoginAttempt
from app.models.user import User
from app.schemas.schemas import UserLogin
from app.services import ad

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/auth", tags=["auth"])

_COOKIE_PATH = "/api"


def _client_ip(request: Request) -> str:
    # X-Real-IP ni nginx qo'yadi; backend porti tashqariga ochilmaydi.
    return request.headers.get("x-real-ip") or (request.client.host if request.client else "unknown")


_REJECTED = HTTPException(status_code=401, detail="Invalid email or password")
_THROTTLED = HTTPException(status_code=429, detail="Too many attempts, try again later")


def _lock(db: Session, key: str) -> None:
    # Parallel so'rovlar chegarani aylanib o'tmasligi uchun.
    db.execute(text("SELECT pg_advisory_xact_lock(hashtext(:key))"), {"key": key})


def _recent_failures(db: Session, ip: str):
    """Eskirgan urinishlarni o'chiradi va shu IP bo'yicha qolganlarini qaytaradi."""
    window_start = utcnow() - timedelta(minutes=settings.LOGIN_WINDOW_MINUTES)
    db.query(LoginAttempt).filter(LoginAttempt.created_at < window_start).delete()
    by_ip = db.query(LoginAttempt).filter(LoginAttempt.ip == ip)
    if by_ip.count() >= settings.LOGIN_MAX_FAILURES_PER_IP:
        db.commit()
        raise _THROTTLED
    return by_ip


def _local_login(db: Session, email: str, password: str, ip: str) -> User:
    login_key = email.lower()
    _lock(db, f"login:{ip}")
    by_login = _recent_failures(db, ip).filter(LoginAttempt.login == login_key)
    if by_login.count() >= settings.LOGIN_MAX_FAILURES:
        db.commit()
        raise _THROTTLED

    user = db.query(User).filter(User.email == email).first()
    password_ok = verify_password(password, user.hashed_password if user else None)
    if not password_ok or not user.is_active or not settings.LOCAL_LOGIN_ENABLED:
        db.add(LoginAttempt(login=login_key, ip=ip))
        db.commit()
        reason = "bad credentials" if not password_ok else "inactive account or local login disabled"
        logger.warning("Login rejected from %s: %s", ip, reason)
        raise _REJECTED

    by_login.delete()
    return user


def _domain_login(db: Session, ad_login: str, password: str, ip: str) -> User:
    """Urinish AD'ga so'rovdan OLDIN yozib qo'yiladi, so'rov vaqtida qulf ushlab turilmaydi."""
    login_key = ad_login.lower()
    _lock(db, f"login:{ip}")
    _lock(db, f"ad:{login_key}")
    _recent_failures(db, ip)
    # Domen hisobi umumiy, shuning uchun chegara barcha IP manzillar bo'yicha.
    attempts = db.query(LoginAttempt).filter(LoginAttempt.login == login_key)
    if attempts.count() >= settings.AD_LOGIN_MAX_FAILURES:
        db.commit()
        raise _THROTTLED
    attempt = LoginAttempt(login=login_key, ip=ip)
    db.add(attempt)
    user = db.query(User).filter(User.ad_login == login_key, User.is_active.is_(True)).first()
    db.commit()
    # Ro'yxatda yo'q login domenga yuborilmaydi: begona hisobni bu tizim orqali qulflab bo'lmaydi.
    if user is None:
        logger.warning("Login rejected from %s: unknown domain login", ip)
        raise _REJECTED

    try:
        identity = ad.authenticate(login_key, password)
    except ad.DomainUnavailable:
        db.delete(attempt)
        db.commit()
        raise HTTPException(status_code=503, detail="Domain server is unavailable") from None
    if identity is None or identity.login != login_key:
        logger.warning("Login rejected from %s: domain check failed for user %s", ip, user.id)
        raise _REJECTED

    if user.ad_guid is None:
        user.ad_guid = identity.guid
    elif user.ad_guid != identity.guid:
        logger.warning("Login rejected from %s: domain account changed for user %s", ip, user.id)
        raise _REJECTED
    attempts.delete()
    return user


@router.post("/login", status_code=204)
def login(credentials: UserLogin, request: Request, response: Response, db: Session = Depends(get_db)):
    ip = _client_ip(request)
    check = _local_login if "@" in credentials.login else _domain_login
    user = check(db, credentials.login, credentials.password, ip)
    token = create_session(db, user.id)
    db.commit()
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=settings.SESSION_MAX_HOURS * 3600,
        path=_COOKIE_PATH,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="strict",
    )


@router.post("/logout", status_code=204)
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        revoke_session(db, token)
        db.commit()
    response.delete_cookie(SESSION_COOKIE, path=_COOKIE_PATH)
