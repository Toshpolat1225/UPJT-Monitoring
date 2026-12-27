from datetime import date, datetime, time, timedelta
from typing import List, Optional
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.access import AUDIT_READ
from app.core.database import get_db
from app.core.security import get_user_roles, require_role
from app.models.audit_log import AuditLog
from app.models.user import Profile, User
from app.schemas.audit_log import AuditLogRead

router = APIRouter(prefix="/api/audit", tags=["audit"])
TASHKENT = ZoneInfo("Asia/Tashkent")


def _day_start(day: date) -> datetime:
    return datetime.combine(day, time.min, tzinfo=TASHKENT)


@router.get("/audit-log", response_model=List[AuditLogRead])
def list_audit_logs(
    user_id: Optional[UUID] = Query(None),
    table_name: Optional[str] = Query(None, max_length=100),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    limit: int = Query(100, ge=1, le=2000),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*AUDIT_READ)),
):
    query = db.query(AuditLog)

    if user_id:
        query = query.filter(AuditLog.user_id == user_id)
    if table_name:
        query = query.filter(AuditLog.table_name == table_name)
    if date_from:
        query = query.filter(AuditLog.created_at >= _day_start(date_from))
    if date_to:
        query = query.filter(AuditLog.created_at < _day_start(date_to + timedelta(days=1)))

    rows = query.order_by(AuditLog.created_at.desc()).offset(offset).limit(limit).all()

    # Faqat jurnalda uchragan foydalanuvchilarning ismi, roli va sexi beriladi.
    actor_ids = {row.user_id for row in rows if row.user_id}
    actors = {
        actor_id: (full_name or email, department_id)
        for actor_id, email, full_name, department_id in db.query(
            User.id, User.email, Profile.full_name, Profile.department_id
        )
        .outerjoin(Profile, Profile.user_id == User.id)
        .filter(User.id.in_(actor_ids))
    }
    roles = {actor: get_user_roles(db, str(actor)) for actor in actor_ids}
    result = []
    for row in rows:
        item = AuditLogRead.model_validate(row)
        item.user_name, item.user_department_id = actors.get(row.user_id, (None, None))
        item.user_roles = roles.get(row.user_id, [])
        result.append(item)
    return result
