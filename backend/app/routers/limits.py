from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.access import ALL_ROLES, LIMIT_WRITE, read_scope
from app.core.database import get_db
from app.core.security import require_role
from app.models.monthly_limit import MonthlyLimit
from app.models.user import Profile
from app.schemas.monthly_limit import MonthlyLimitCreate, MonthlyLimitRead, MonthlyLimitUpdate

router = APIRouter(prefix="/api/limits", tags=["limits"])


@router.get("", response_model=List[MonthlyLimitRead])
def list_limits(
    department_id: Optional[UUID] = Query(None),
    fuel_type_id: Optional[UUID] = Query(None),
    year: Optional[int] = Query(None),
    month: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: Profile = Depends(require_role(*ALL_ROLES)),
):
    query = db.query(MonthlyLimit)

    scope = read_scope(db, current_user)
    if scope is not None:
        query = query.filter(MonthlyLimit.department_id == scope)
    if department_id:
        query = query.filter(MonthlyLimit.department_id == department_id)
    if fuel_type_id:
        query = query.filter(MonthlyLimit.fuel_type_id == fuel_type_id)
    if year is not None:
        query = query.filter(MonthlyLimit.year == year)
    if month is not None:
        query = query.filter(MonthlyLimit.month == month)

    return query.order_by(MonthlyLimit.created_at.desc()).all()


@router.post("", response_model=MonthlyLimitRead)
def create_limit(
    limit: MonthlyLimitCreate,
    db: Session = Depends(get_db),
    current_user: Profile = Depends(require_role(*LIMIT_WRITE)),
):
    existing = db.query(MonthlyLimit).filter(
        MonthlyLimit.department_id == limit.department_id,
        MonthlyLimit.section_id == limit.section_id,
        MonthlyLimit.fuel_type_id == limit.fuel_type_id,
        MonthlyLimit.year == limit.year,
        MonthlyLimit.month == limit.month,
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="Monthly limit already exists for this department/section/fuel/month")
    new_limit = MonthlyLimit(
        department_id=limit.department_id,
        section_id=limit.section_id,
        fuel_type_id=limit.fuel_type_id,
        year=limit.year,
        month=limit.month,
        limit_value=limit.limit_value,
    )
    db.add(new_limit)
    db.commit()
    db.refresh(new_limit)
    return new_limit


@router.put("/{limit_id}", response_model=MonthlyLimitRead)
def update_limit(
    limit_id: UUID,
    updates: MonthlyLimitUpdate,
    db: Session = Depends(get_db),
    current_user: Profile = Depends(require_role(*LIMIT_WRITE)),
):
    limit = db.query(MonthlyLimit).filter(MonthlyLimit.id == limit_id).first()
    if not limit:
        raise HTTPException(status_code=404, detail="Monthly limit not found")

    limit.limit_value = updates.limit_value
    limit.updated_at = func.now()

    db.commit()
    db.refresh(limit)
    return limit
