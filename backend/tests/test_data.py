"""Ruxsatlar, kirish ma'lumotini tekshirish va ma'lumot yaxlitligi."""

import uuid

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.core.database import engine
from app.routers import users as users_router


def _count(table: str) -> int:
    with engine.connect() as connection:
        return connection.execute(text(f"SELECT count(*) FROM {table}")).scalar_one()


def test_models_match_the_migrated_schema():
    command.check(Config("alembic.ini"))


def test_master_sees_and_writes_only_own_department(as_role, entry_payload, data):
    admin, master = as_role("admin"), as_role("master")
    other = admin.post("/api/entries/", json=entry_payload("b"))
    assert other.status_code == 201, other.text

    assert master.get("/api/entries/").json() == []
    assert master.post("/api/entries/", json=entry_payload("b")).status_code == 403
    assert master.put(f"/api/entries/{other.json()['id']}", json={"consumption": 1}).status_code == 403
    assert master.post("/api/entries/", json=entry_payload("a")).status_code == 201
    listed = master.get("/api/entries/").json()
    assert {row["department_id"] for row in listed} == {data["department_a"]}


def test_management_cannot_create_entries_or_users(as_role, entry_payload):
    client = as_role("management")
    assert client.post("/api/entries/", json=entry_payload()).status_code == 403
    assert client.get("/api/users/").status_code == 403


@pytest.mark.parametrize("role", ["gsm", "master", "management"])
def test_reference_data_is_readable_but_not_writable(as_role, role):
    client = as_role(role)
    assert client.get("/api/master-data/departments").status_code == 200
    assert client.post("/api/master-data/companies", json={"short_name": "X", "full_name": "X"}).status_code == 403


def test_author_comes_from_the_session_not_the_body(as_role, entry_payload, data):
    client = as_role("operator")
    forged = client.post("/api/entries/", json=entry_payload(created_by=data["user_admin"]))
    assert forged.status_code == 422
    honest = client.post("/api/entries/", json=entry_payload())
    assert honest.json()["created_by"] == data["user_operator"]


def test_section_must_belong_to_department(as_role, entry_payload, data):
    response = as_role("admin").post("/api/entries/", json=entry_payload(section_id=data["section_b"]))
    assert response.status_code == 422


@pytest.mark.parametrize("field,value", [("consumption", -1), ("received_azs", 1e20), ("vehicle_id", "1 OR 1=1")])
def test_bad_input_is_a_validation_error(as_role, entry_payload, field, value):
    response = as_role("admin").post("/api/entries/", json=entry_payload(**{field: value}))
    assert response.status_code == 422


def test_bad_identifier_in_path_is_not_a_server_error(as_role):
    assert as_role("admin").delete("/api/entries/not-a-uuid").status_code == 422


def test_repeated_submit_creates_one_entry(as_role, entry_payload):
    client = as_role("admin")
    payload = entry_payload(request_id=str(uuid.uuid4()))
    first = client.post("/api/entries/", json=payload)
    second = client.post("/api/entries/", json=payload)
    assert first.status_code == 201, first.text
    assert second.json()["id"] == first.json()["id"]
    assert _count("daily_entries") == 1


@pytest.mark.parametrize("section", ["a", None])
def test_database_refuses_duplicate_and_negative_limits(data, section):
    insert = text(
        "INSERT INTO monthly_limits (id, department_id, section_id, fuel_type_id, year, month, limit_value)"
        " VALUES (gen_random_uuid(), :d, :s, :f, 2026, :m, :v)"
    )
    row = {"d": data["department_a"], "s": data[f"section_{section}"] if section else None,
           "f": data["fuel"], "m": 3, "v": 10}
    with engine.begin() as connection:
        connection.execute(insert, row)
    for bad in (row, {**row, "m": 13}, {**row, "m": 4, "v": -1}):
        with pytest.raises(IntegrityError), engine.begin() as connection:
            connection.execute(insert, bad)


def test_database_refuses_negative_quantities(as_role, entry_payload):
    assert as_role("admin").post("/api/entries/", json=entry_payload()).status_code == 201
    with pytest.raises(IntegrityError), engine.begin() as connection:
        connection.execute(text("UPDATE daily_entries SET consumption = -5"))


def test_user_is_not_created_when_the_audit_record_fails(as_role, monkeypatch):
    client = as_role("admin")
    before = _count("users")

    def broken_audit(*args, **kwargs):
        raise RuntimeError("audit is unavailable")

    monkeypatch.setattr(users_router, "_audit", broken_audit)
    response = client.post("/api/users", json={"email": "new@example.com", "password": "long-password-1", "roles": ["gsm"]})
    assert response.status_code == 500
    assert _count("users") == before


@pytest.mark.parametrize("role", ["admin", "gsm", "operator"])
def test_audit_log_is_usable_without_the_user_list(as_role, role, data):
    admin = as_role("admin")
    created = admin.post("/api/users", json={"email": "new@example.com", "password": "long-password-1", "roles": ["gsm"]})
    assert created.status_code == 201, created.text
    rows = as_role(role).get("/api/audit/audit-log").json()
    assert rows[0]["user_name"] == "Admin"
    assert rows[0]["user_roles"] == ["admin"]


def test_repeating_a_reference_record_is_refused(as_role, data):
    client = as_role("admin")
    company = {"short_name": "Twice", "full_name": "Twice"}
    section = {"department_id": data["department_a"], "name": "Twice", "name_uz": "Twice"}
    for path, payload in (("/api/master-data/companies", company), ("/api/master-data/sections", section)):
        assert client.post(path, json=payload).status_code in (200, 201)
        assert client.post(path, json=payload).status_code == 409


def _vehicle(data, **overrides):
    payload = {"code": "01A777", "name_uz": "Yuk mashina",
               "department_id": data["department_a"], "fuel_type_id": data["fuel"]}
    payload.update(overrides)
    return payload


def _count_vehicles(code):
    with engine.connect() as connection:
        return connection.execute(
            text("SELECT count(*) FROM vehicles WHERE lower(btrim(code)) = :c"), {"c": code.lower()}
        ).scalar_one()


def test_same_vehicle_cannot_be_added_twice(as_role, data):
    admin = as_role("admin")
    assert admin.post("/api/master-data/vehicles", json=_vehicle(data)).status_code == 200
    again = admin.post("/api/master-data/vehicles", json=_vehicle(data, code=" 01a777 ", name_uz="YUK MASHINA"))
    assert again.status_code == 409
    assert _count_vehicles("01A777") == 1


def test_same_vehicle_with_another_fuel_is_a_separate_record(as_role, data):
    admin = as_role("admin")
    gas = admin.post("/api/master-data/fuel-types", json={"code": "GAS", "name_uz": "Gaz", "unit": "m3"}).json()
    assert admin.post("/api/master-data/vehicles", json=_vehicle(data)).status_code == 200
    second = admin.post("/api/master-data/vehicles", json=_vehicle(data, fuel_type_id=gas["id"]))
    assert second.status_code == 200, second.text
    assert _count_vehicles("01A777") == 2


def test_edit_cannot_turn_a_vehicle_into_a_copy(as_role, data):
    admin = as_role("admin")
    admin.post("/api/master-data/vehicles", json=_vehicle(data))
    other = admin.post("/api/master-data/vehicles", json=_vehicle(data, code="01A888")).json()
    changed = admin.put(f"/api/master-data/vehicles/{other['id']}", json={"code": "01A777"})
    assert changed.status_code == 409
