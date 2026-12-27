import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from app.core.config import settings
from app.core.database import SessionLocal
from app.models.enums import AppRole
from app.models.user import Role
from app.routers import audit, auth, entries, fuel_matrix, limits, master_data, users, wialon

logger = logging.getLogger(__name__)
SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


def ensure_default_roles() -> None:
    required_roles = [role.value for role in AppRole]
    with SessionLocal() as db:
        existing = {row.name for row in db.query(Role).filter(Role.name.in_(required_roles)).all()}
        for role_name in required_roles:
            if role_name in existing:
                continue
            db.add(Role(name=role_name, description=f"Built-in {role_name} role"))
        db.commit()


app = FastAPI(
    title=settings.APP_NAME,
    description="Fuel & Transport Monitoring System API",
    version="1.0.0",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url=None,
    openapi_url="/openapi.json" if settings.DEBUG else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type", "X-Requested-With"],
)


@app.middleware("http")
async def require_xhr_header(request: Request, call_next):
    """CSRF: boshqa sayt formasi bu sarlavhani qo'sha olmaydi."""
    if request.method not in SAFE_METHODS and request.headers.get("x-requested-with") != "XMLHttpRequest":
        return JSONResponse({"detail": "CSRF check failed"}, status_code=403)
    return await call_next(request)


@app.exception_handler(IntegrityError)
async def integrity_error_handler(request: Request, error: IntegrityError):
    logger.warning("Integrity error on %s %s: %s", request.method, request.url.path, type(error.orig).__name__)
    return JSONResponse(
        {"detail": "Record conflicts with existing data or is still referenced"}, status_code=409
    )


for module in (auth, users, entries, limits, master_data, fuel_matrix, audit, wialon):
    app.include_router(module.router)


@app.on_event("startup")
def startup_event() -> None:
    ensure_default_roles()


@app.get("/api/health")
def health_check():
    return {"status": "healthy", "service": "Fuel Monitoring API"}
