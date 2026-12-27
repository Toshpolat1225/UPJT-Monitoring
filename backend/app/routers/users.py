from typing import List
from uuid import UUID, uuid4

from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.access import ADMIN_ONLY
from app.core.database import get_db
from app.core.security import get_current_user, get_user_roles, hash_password, require_role, revoke_user_sessions
from app.models.user import Profile, Role, User, UserRole
from app.models.audit_log import AuditLog
from app.schemas.schemas import ProfileResponse, UserCreate, UserUpdate, UserPasswordReset, UserStatusUpdate

router = APIRouter(prefix="/api/users", tags=["users"])


def _profile_response(db: Session, user: User) -> ProfileResponse:
    profile = db.query(Profile).filter(Profile.user_id == user.id).first()
    return ProfileResponse(
        id=str(user.id),
        full_name=profile.full_name if profile else None,
        email=user.email,
        ad_login=user.ad_login,
        has_password=user.hashed_password is not None,
        department_id=str(profile.department_id) if profile and profile.department_id else None,
        company_id=str(profile.company_id) if profile and profile.company_id else None,
        roles=get_user_roles(db, str(user.id)),
        is_active=user.is_active,
        created_at=user.created_at,
    )


def _audit(db: Session, actor: User, action: str, target: User, details: dict | None = None) -> None:
    """Log user-management metadata only; never passwords or hashes."""
    db.add(AuditLog(user_id=actor.id, action=action, table_name="users", row_id=target.id, details=details))


def _ensure_ad_login_free(db: Session, ad_login: str, user_id=None) -> None:
    owner = db.query(User).filter(User.ad_login == ad_login, User.id != user_id).first()
    if owner:
        raise HTTPException(status_code=409, detail="Domain login is already linked to another user")


def _is_admin(db: Session, user: User) -> bool:
    return "admin" in get_user_roles(db, str(user.id))


def _admin_count(db: Session) -> int:
    return db.query(User).join(UserRole).join(Role).filter(Role.name == "admin", User.is_active.is_(True)).count()


def _ensure_admin_survives(db: Session, target: User, *, will_be_active: bool, will_be_admin: bool, actor: User) -> None:
    db.execute(text("SELECT pg_advisory_xact_lock(hashtext('admin-guard'))"))
    removing_active_admin = _is_admin(db, target) and (not will_be_active or not will_be_admin)
    if not removing_active_admin:
        return
    if target.id == actor.id:
        raise HTTPException(status_code=400, detail="You cannot deactivate yourself or remove your own admin role")
    if _admin_count(db) <= 1:
        raise HTTPException(status_code=400, detail="At least one active admin must remain")


@router.post("", response_model=ProfileResponse, status_code=201)
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*ADMIN_ONLY)),
):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=409, detail="Email already exists")
    if payload.ad_login:
        _ensure_ad_login_free(db, payload.ad_login)

    user = User(
        id=uuid4(),
        email=payload.email,
        hashed_password=hash_password(payload.password) if payload.password else None,
        ad_login=payload.ad_login,
        is_active=True,
        is_superuser="admin" in payload.roles,
    )
    db.add(user)
    db.flush()
    db.add(Profile(id=uuid4(), user_id=user.id, full_name=payload.full_name or None,
                   department_id=payload.department_id, company_id=payload.company_id))
    role_rows = {role.name: role for role in db.query(Role).filter(Role.name.in_(payload.roles)).all()}
    for role_name in payload.roles:
        role = role_rows.get(role_name)
        if role is None:
            raise HTTPException(status_code=400, detail=f"Role is not configured: {role_name}")
        db.add(UserRole(user_id=user.id, role_id=role.id))
    _audit(db, current_user, "user_created", user, {"roles": payload.roles})
    db.commit()
    db.refresh(user)
    return _profile_response(db, user)


@router.get("/me", response_model=ProfileResponse)
def get_me(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _profile_response(db, current_user)


@router.put("/{user_id}", response_model=ProfileResponse)
def update_profile(
    user_id: UUID,
    updates: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*ADMIN_ONLY)),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    values = updates.model_dump(exclude_unset=True)
    if "email" in values:
        duplicate = db.query(User).filter(User.email == values["email"], User.id != user.id).first()
        if duplicate:
            raise HTTPException(status_code=409, detail="Email already exists")
        user.email = values["email"]
    if "ad_login" in values and values["ad_login"] != user.ad_login:
        ad_login = values["ad_login"]
        if ad_login is None and user.hashed_password is None:
            raise HTTPException(status_code=400, detail="User would have no way to sign in")
        if user.id == current_user.id and user.hashed_password is None:
            raise HTTPException(status_code=400, detail="You cannot change your own domain login")
        if ad_login is not None:
            _ensure_ad_login_free(db, ad_login, user.id)
        user.ad_login = ad_login
        user.ad_guid = None
        revoke_user_sessions(db, user.id)
    profile = db.query(Profile).filter(Profile.user_id == user.id).first()
    if profile is None:
        profile = Profile(id=uuid4(), user_id=user.id)
        db.add(profile)
    for field in ("full_name", "department_id", "company_id"):
        if field in values:
            setattr(profile, field, values[field])
    if "roles" in values and values["roles"] is not None:
        new_roles = values["roles"]
        _ensure_admin_survives(
            db, user, will_be_active=user.is_active, will_be_admin="admin" in new_roles, actor=current_user
        )
        db.query(UserRole).filter(UserRole.user_id == user.id).delete()
        role_rows = {role.name: role for role in db.query(Role).filter(Role.name.in_(new_roles)).all()}
        for role_name in new_roles:
            role = role_rows.get(role_name)
            if role is None:
                raise HTTPException(status_code=400, detail=f"Role is not configured: {role_name}")
            db.add(UserRole(user_id=user.id, role_id=role.id))
        user.is_superuser = "admin" in new_roles
    _audit(db, current_user, "user_updated", user, {"fields": sorted(values.keys())})
    db.commit()
    db.refresh(user)
    return _profile_response(db, user)


@router.put("/{user_id}/status", response_model=ProfileResponse)
def update_user_status(
    user_id: UUID,
    payload: UserStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*ADMIN_ONLY)),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    _ensure_admin_survives(db, user, will_be_active=payload.is_active, will_be_admin=_is_admin(db, user), actor=current_user)
    user.is_active = payload.is_active
    if not payload.is_active:
        revoke_user_sessions(db, user.id)
    _audit(db, current_user, "user_activated" if payload.is_active else "user_deactivated", user)
    db.commit()
    return _profile_response(db, user)


@router.put("/{user_id}/password")
def reset_user_password(
    user_id: UUID,
    payload: UserPasswordReset,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*ADMIN_ONLY)),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.hashed_password is None:
        raise HTTPException(status_code=400, detail="Domain users have no local password")
    user.hashed_password = hash_password(payload.password)
    revoke_user_sessions(db, user.id)
    _audit(db, current_user, "user_password_reset", user)
    db.commit()
    return {"detail": "Password updated"}


@router.delete("/{user_id}")
def delete_profile(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*ADMIN_ONLY)),
):
    if current_user.id == user_id:
        raise HTTPException(status_code=400, detail="Cannot delete the current user")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    _ensure_admin_survives(db, user, will_be_active=False, will_be_admin=False, actor=current_user)
    _audit(db, current_user, "user_deleted", user)
    db.delete(user)
    db.commit()
    return {"detail": "User deleted"}


@router.get("", response_model=List[ProfileResponse])
@router.get("/", response_model=List[ProfileResponse])
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*ADMIN_ONLY)),
):
    return [_profile_response(db, user) for user in db.query(User).order_by(User.created_at.desc()).all()]
