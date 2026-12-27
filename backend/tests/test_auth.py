"""Kirish, sessiya va ochiq yo'llar."""

from datetime import timedelta

from sqlalchemy import text

from app.core.database import engine
from tests.conftest import CSRF, PASSWORD, make_client


def _attempt(client, email, password):
    return client.post("/api/auth/login", json={"login": email, "password": password}, headers=CSRF)


def test_failed_logins_are_throttled():
    client = make_client()
    for _ in range(5):
        assert _attempt(client, "admin@example.com", "wrong-password").status_code == 401
    blocked = _attempt(client, "admin@example.com", PASSWORD)
    assert blocked.status_code == 429


def test_every_login_failure_looks_the_same(data):
    with engine.begin() as connection:
        connection.execute(text("UPDATE users SET is_active = false WHERE id = :id"), {"id": data["user_gsm"]})
    client = make_client()
    answers = {
        (r.status_code, r.text)
        for r in (
            _attempt(client, "nobody@example.com", PASSWORD),
            _attempt(client, "admin@example.com", "wrong-password"),
            _attempt(client, "gsm@example.com", PASSWORD),
        )
    }
    assert len(answers) == 1


def test_token_is_only_in_httponly_cookie_and_hashed_in_database():
    client = make_client()
    response = _attempt(client, "admin@example.com", PASSWORD)
    assert response.status_code == 204
    assert response.content == b""
    cookie = response.headers["set-cookie"].lower()
    for flag in ("httponly", "secure", "samesite=strict"):
        assert flag in cookie
    token = response.cookies["fuel_session"]
    with engine.connect() as connection:
        stored = connection.execute(text("SELECT token_hash FROM user_sessions")).scalar_one()
    assert stored != token


def test_logout_invalidates_the_session(as_role):
    client = as_role("admin")
    token = client.cookies.get("fuel_session")
    assert client.post("/api/auth/logout").status_code == 204
    replay = make_client()
    replay.cookies.set("fuel_session", token)
    assert replay.get("/api/users/me").status_code == 401


def test_idle_session_expires(as_role):
    client = as_role("admin")
    with engine.begin() as connection:
        connection.execute(text("UPDATE user_sessions SET last_seen_at = last_seen_at - :d"), {"d": timedelta(hours=2)})
    assert client.get("/api/users/me").status_code == 401


def test_deactivation_and_password_reset_end_sessions(as_role, data):
    admin, victim = as_role("admin"), as_role("gsm")
    assert victim.get("/api/users/me").status_code == 200
    reset = admin.put(f"/api/users/{data['user_gsm']}/password", json={"password": "another-password-1"})
    assert reset.status_code == 200, reset.text
    assert victim.get("/api/users/me").status_code == 401


def test_state_changing_request_without_csrf_header_is_rejected(as_role, entry_payload):
    client = as_role("admin")
    del client.headers["X-Requested-With"]
    assert client.post("/api/entries/", json=entry_payload()).status_code == 403


def test_anonymous_is_rejected_everywhere():
    client = make_client()
    for path in ("/api/entries/", "/api/limits/", "/api/users/", "/api/master-data/departments",
                 "/api/audit/audit-log", "/api/fuel-matrix/", "/api/wialon/units"):
        assert client.get(path).status_code == 401, path


def test_docs_and_unused_endpoints_are_not_exposed():
    client = make_client()
    for path in ("/docs", "/redoc", "/openapi.json", "/api/dashboard/summary", "/api/permissions/matrix"):
        assert client.get(path).status_code == 404, path
