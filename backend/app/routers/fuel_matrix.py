from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.access import ALL_ROLES, MATRIX_WRITE
from app.core.database import get_db
from app.core.security import require_role
from app.models.department_fuel_matrix import DepartmentFuelMatrix
from app.models.user import Profile
from app.schemas.department_fuel_matrix import DepartmentFuelMatrixCreate, DepartmentFuelMatrixRead

router = APIRouter(prefix="/api/fuel-matrix", tags=["fuel-matrix"])


@router.get("", response_model=List[DepartmentFuelMatrixRead])
def list_fuel_matrix(
    db: Session = Depends(get_db),
    current_user: Profile = Depends(require_role(*ALL_ROLES)),
):
    return db.query(DepartmentFuelMatrix).order_by(DepartmentFuelMatrix.created_at.desc()).all()


@router.post("", response_model=DepartmentFuelMatrixRead)
def upsert_fuel_matrix(
    item: DepartmentFuelMatrixCreate,
    db: Session = Depends(get_db),
    current_user: Profile = Depends(require_role(*MATRIX_WRITE)),
):
    existing = (
        db.query(DepartmentFuelMatrix)
        .filter(
            DepartmentFuelMatrix.department_id == item.department_id,
            DepartmentFuelMatrix.fuel_type_id == item.fuel_type_id,
        )
        .first()
    )

    if existing:
        existing.is_active = item.is_active
        existing.updated_at = func.now()
        db.commit()
        db.refresh(existing)
        return existing

    new_item = DepartmentFuelMatrix(
        department_id=item.department_id,
        fuel_type_id=item.fuel_type_id,
        is_active=item.is_active,
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    return new_item
