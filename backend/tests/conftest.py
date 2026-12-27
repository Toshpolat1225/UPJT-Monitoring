"""Testlar bo'sh, vaqtinchalik PostgreSQL bazasida ishlaydi (docker-compose.test.yml)."""

import os
import uuid

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.database import SessionLocal, engine
from app.core.security import hash_password
from app.main import app
from app.models import (
    Company, Department, FuelType, Profile, Role, Section, User, UserRole, Vehicle,
)

PASSWORD = "test-password-123"
ROLES = ("admin", "gsm", "operator", "master", "management")
CSRF = {"X-Requested-With": "XMLHttpRequest"}


def _guard_database() -> None:
    # Jadvallar tozalanadi: faqat test bazasida ishlashga ruxsat.
    if not os.environ.get("DATABASE_URL", "").endswith("/fuel_test"):
        raise RuntimeError("Testlar faqat fuel_test bazasida ishga tushiriladi")


@pytest.fixture(scope="session", autouse=True)
def schema():
    _guard_database()
    with engine.begin() as connection:
        connection.execute(text("DROP SCHEMA public CASCADE; CREATE SCHEMA public"))
    command.upgrade(Config("alembic.ini"), "head")


@pytest.fixture(autouse=True)
def data(schema):
    """Har bir testga bir xil boshlang'ich ma'lumot."""
    tables = (
        "audit_log, daily_entries, monthly_limits, department_fuel_matrix, vehicle_fuel_types, vehicles,"
        " sections, profiles, user_roles, users, roles, departments, companies, fuel_types"
    )
    existing = set(engine.dialect.get_table_names(engine.connect()))
    extra = ", ".join(t for t in ("user_sessions", "login_attempts") if t in existing)
    with engine.begin() as connection:
        connection.execute(text(f"TRUNCATE {tables}{', ' + extra if extra else ''} CASCADE"))

    ids = {}
    with SessionLocal() as db:
        company = Company(id=uuid.uuid4(), short_name="C", full_name="Company")
        fuel = FuelType(id=uuid.uuid4(), code="AI92", name_uz="AI-92", unit="litr")
        db.add_all([company, fuel])
        db.flush()
        for key in ("a", "b"):
            department = Department(id=uuid.uuid4(), code=f"D{key}", name_uz=f"Sex {key}", company_id=company.id)
            db.add(department)
            db.flush()
            section = Section(id=uuid.uuid4(), department_id=department.id, name=f"S{key}", name_uz=f"S{key}")
            vehicle = Vehicle(
                id=uuid.uuid4(), code=f"V{key}", name_uz=f"Texnika {key}",
                department_id=department.id, fuel_type_id=fuel.id,
            )
            db.add_all([section, vehicle])
            db.flush()
            ids.update({f"department_{key}": str(department.id), f"section_{key}": str(section.id),
                        f"vehicle_{key}": str(vehicle.id)})
        ids.update(fuel=str(fuel.id), company=str(company.id))

        role_ids = {}
        for name in ROLES:
            role = Role(id=uuid.uuid4(), name=name)
            db.add(role)
            role_ids[name] = role.id
        db.flush()
        for name in ROLES:
            user = User(id=uuid.uuid4(), email=f"{name}@example.com", hashed_password=hash_password(PASSWORD))
            db.add(user)
            db.flush()
            db.add(UserRole(user_id=user.id, role_id=role_ids[name]))
            db.add(Profile(
                id=uuid.uuid4(), user_id=user.id, full_name=name.title(),
                department_id=uuid.UUID(ids["department_a"]) if name == "master" else None,
            ))
            ids[f"user_{name}"] = str(user.id)
        db.commit()
    return ids


def make_client() -> TestClient:
    return TestClient(app, base_url="https://testserver", raise_server_exceptions=False)


def login(email: str, password: str = PASSWORD) -> TestClient:
    client = make_client()
    client.headers.update(CSRF)
    response = client.post("/api/auth/login", json={"login": email, "password": password})
    assert response.status_code in (200, 204), response.text
    # Eski kod (JWT) bilan taqqoslash uchun: token javobda kelsa, sarlavhaga qo'yiladi.
    if response.content and "access_token" in response.json():
        client.headers["Authorization"] = f"Bearer {response.json()['access_token']}"
    return client


@pytest.fixture
def as_role(data):
    return lambda role: login(f"{role}@example.com")


@pytest.fixture
def entry_payload(data):
    def build(key: str = "a", **overrides):
        payload = {
            "entry_date": "2026-03-10",
            "department_id": data[f"department_{key}"],
            "section_id": data[f"section_{key}"],
            "vehicle_id": data[f"vehicle_{key}"],
            "fuel_type_id": data["fuel"],
            "opening_balance": 100,
            "received_azs": 50,
            "consumption": 20,
        }
        payload.update(overrides)
        return payload
    return build
