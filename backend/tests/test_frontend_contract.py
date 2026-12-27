"""Qat'iy sxemalar (extra=forbid) interfeys yuboradigan so'rovlarni rad etmasligi kerak."""


def _ok(response):
    assert response.status_code in (200, 201), response.text
    return response.json()


def test_payloads_sent_by_the_interface_are_accepted(as_role, data):
    admin = as_role("admin")
    company = _ok(admin.post("/api/master-data/companies", json={"short_name": "N", "full_name": "New"}))
    department = _ok(admin.post("/api/master-data/departments",
                                json={"code": "D9", "name_uz": "Sex 9", "is_total": False, "company_id": company["id"]}))
    section = _ok(admin.post("/api/master-data/sections",
                             json={"department_id": department["id"], "name_uz": "B", "name": "B"}))
    fuel = _ok(admin.post("/api/master-data/fuel-types", json={"code": "DIESEL", "name_uz": "Dizel", "unit": "litr"}))
    vehicle = _ok(admin.post("/api/master-data/vehicles", json={
        "code": "T9", "name_uz": "T9", "department_id": department["id"], "fuel_type_id": fuel["id"]}))
    _ok(admin.put(f"/api/master-data/vehicles/{vehicle['id']}", json={
        "code": "T9", "name_uz": "T9a", "department_id": department["id"], "fuel_type_id": fuel["id"]}))
    _ok(admin.put(f"/api/master-data/sections/{section['id']}",
                  json={"department_id": department["id"], "name_uz": "B2", "name": "B2"}))
    _ok(admin.post("/api/fuel-matrix", json={"department_id": department["id"], "fuel_type_id": fuel["id"], "is_active": True}))

    limit = _ok(admin.post("/api/limits", json={
        "department_id": department["id"], "section_id": section["id"], "fuel_type_id": fuel["id"],
        "year": 2026, "month": 3, "limit_value": 120.5}))
    _ok(admin.put(f"/api/limits/{limit['id']}", json={"limit_value": 130}))

    entry = {
        "entry_date": "2026-03-10", "department_id": department["id"], "section_id": section["id"],
        "vehicle_id": vehicle["id"], "fuel_type_id": fuel["id"],
        "received_azs": 50, "transfer_in": 0, "transfer_out": 0, "consumption": 10,
    }
    created = _ok(admin.post("/api/entries/", json={**entry, "request_id": "3f2b8c1e-9a4d-4f6b-8c2e-1d5a7b9c0e11"}))
    _ok(admin.put(f"/api/entries/{created['id']}", json={**entry, "consumption": 20}))

    user = _ok(admin.post("/api/users", json={
        "full_name": "U", "email": "u@example.com", "department_id": department["id"],
        "company_id": company["id"], "roles": ["operator"], "password": "long-password-1"}))
    _ok(admin.put(f"/api/users/{user['id']}", json={
        "full_name": "U2", "email": "u@example.com", "department_id": department["id"],
        "company_id": company["id"], "roles": ["gsm"]}))
    _ok(admin.put(f"/api/users/{user['id']}/status", json={"is_active": False}))
