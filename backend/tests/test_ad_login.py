"""Domen (AD) orqali kirish. AD'ning o'zi soxtalashtirilgan: parol tarmoqqa chiqmaydi."""

import uuid

import pytest
from sqlalchemy import text

from app.core.config import settings
from app.core.database import engine
from app.services import ad
from tests.conftest import CSRF, PASSWORD, make_client

AD_PASSWORD = "domain-password-1"
GUID = uuid.UUID("11111111-2222-3333-4444-555555555555")


class FakeDomain:
    def __init__(self):
        self.accounts = {"ivanov": GUID}
        self.calls = []
        self.down = False
        self.answers_as = None

    def authenticate(self, login, password):
        self.calls.append(login)
        if self.down:
            raise ad.DomainUnavailable()
        if password != AD_PASSWORD or login not in self.accounts:
            return None
        return ad.DomainIdentity(guid=self.accounts[login], login=self.answers_as or login)


@pytest.fixture
def domain(monkeypatch):
    fake = FakeDomain()
    monkeypatch.setattr(ad, "authenticate", fake.authenticate)
    return fake


def _sign_in(login, password, ip="10.0.0.1"):
    client = make_client()
    response = client.post(
        "/api/auth/login", json={"login": login, "password": password}, headers={**CSRF, "X-Real-IP": ip}
    )
    return client, response


def _new_user(admin, **overrides):
    payload = {"email": "ivanov@agmk.uz", "full_name": "Ivanov", "roles": ["gsm"], "ad_login": "Ivanov"}
    payload.update(overrides)
    return admin.post("/api/users", json=payload)


def _column(name, email="ivanov@agmk.uz"):
    with engine.connect() as connection:
        return connection.execute(text(f"SELECT {name} FROM users WHERE email = :e"), {"e": email}).scalar_one()


def test_domain_user_is_created_without_a_local_password(as_role, domain):
    created = _new_user(as_role("admin"))
    assert created.status_code == 201, created.text
    assert created.json()["ad_login"] == "ivanov"
    assert created.json()["has_password"] is False
    assert _column("hashed_password") is None


def test_user_needs_a_password_or_a_domain_login(as_role):
    assert _new_user(as_role("admin"), ad_login=None).status_code == 422


def test_domain_login_opens_a_session_and_binds_the_guid(as_role, domain):
    _new_user(as_role("admin"))
    client, response = _sign_in("IVANOV", AD_PASSWORD)
    assert response.status_code == 204, response.text
    assert client.get("/api/users/me").json()["roles"] == ["gsm"]
    assert _column("ad_guid") == GUID
    assert _column("hashed_password") is None  # domen paroli saqlanmaydi


def test_wrong_domain_password_looks_like_any_other_failure(as_role, domain):
    _new_user(as_role("admin"))
    _, wrong = _sign_in("ivanov", "not-it")
    _, unknown = _sign_in("nobody", "not-it")
    _, local = _sign_in("admin@example.com", "not-it")
    assert (wrong.status_code, wrong.text) == (unknown.status_code, unknown.text) == (local.status_code, local.text)
    assert wrong.status_code == 401


def test_unregistered_or_inactive_login_is_never_sent_to_the_domain(as_role, domain):
    admin = as_role("admin")
    user_id = _new_user(admin).json()["id"]
    admin.put(f"/api/users/{user_id}/status", json={"is_active": False})
    assert _sign_in("ivanov", AD_PASSWORD)[1].status_code == 401
    assert _sign_in("petrov", AD_PASSWORD)[1].status_code == 401
    assert domain.calls == []


def test_domain_account_is_not_locked_by_repeated_guesses(as_role, domain):
    _new_user(as_role("admin"))
    for number in range(settings.AD_LOGIN_MAX_FAILURES):
        assert _sign_in("ivanov", "not-it", ip=f"10.0.1.{number}")[1].status_code == 401
    assert _sign_in("ivanov", AD_PASSWORD, ip="10.0.9.9")[1].status_code == 429
    assert len(domain.calls) == settings.AD_LOGIN_MAX_FAILURES == 3


def test_unreachable_domain_is_not_counted_as_a_wrong_password(as_role, domain):
    _new_user(as_role("admin"))
    domain.down = True
    for _ in range(4):
        assert _sign_in("ivanov", AD_PASSWORD)[1].status_code == 503
    domain.down = False
    assert _sign_in("ivanov", AD_PASSWORD)[1].status_code == 204


def test_login_given_to_another_person_is_rejected(as_role, domain):
    _new_user(as_role("admin"))
    assert _sign_in("ivanov", AD_PASSWORD)[1].status_code == 204
    domain.accounts["ivanov"] = uuid.uuid4()
    assert _sign_in("ivanov", AD_PASSWORD)[1].status_code == 401


def test_password_that_opens_a_different_account_is_rejected(as_role, domain):
    _new_user(as_role("admin"))
    domain.answers_as = "someone.else"
    assert _sign_in("ivanov", AD_PASSWORD)[1].status_code == 401


def test_existing_user_keeps_local_password_and_can_also_use_the_domain(as_role, data, domain):
    linked = as_role("admin").put(f"/api/users/{data['user_gsm']}", json={"ad_login": "ivanov"})
    assert linked.status_code == 200, linked.text
    assert _sign_in("gsm@example.com", PASSWORD)[1].status_code == 204
    client, response = _sign_in("ivanov", AD_PASSWORD)
    assert response.status_code == 204
    assert client.get("/api/users/me").json()["id"] == data["user_gsm"]
    assert domain.calls == ["ivanov"]  # lokal parol domenga yuborilmaydi


def test_local_passwords_can_be_switched_off(as_role, domain, monkeypatch):
    _new_user(as_role("admin"))
    monkeypatch.setattr(settings, "LOCAL_LOGIN_ENABLED", False)
    assert _sign_in("admin@example.com", PASSWORD)[1].status_code == 401
    assert _sign_in("ivanov", AD_PASSWORD)[1].status_code == 204


def test_changing_the_domain_login_ends_sessions_and_rebinds(as_role, domain):
    admin = as_role("admin")
    user_id = _new_user(admin).json()["id"]
    client, _ = _sign_in("ivanov", AD_PASSWORD)
    assert admin.put(f"/api/users/{user_id}", json={"ad_login": "petrov"}).status_code == 200
    assert client.get("/api/users/me").status_code == 401
    assert _column("ad_guid") is None


def test_domain_login_is_unique(as_role, data, domain):
    admin = as_role("admin")
    _new_user(admin)
    assert admin.put(f"/api/users/{data['user_gsm']}", json={"ad_login": "IVANOV"}).status_code == 409


def test_domain_login_must_be_a_plain_account_name(as_role):
    assert _new_user(as_role("admin"), ad_login="AGMK\\ivanov").status_code == 422


def test_domain_only_user_cannot_be_left_without_any_way_in(as_role, domain):
    admin = as_role("admin")
    user_id = _new_user(admin).json()["id"]
    assert admin.put(f"/api/users/{user_id}", json={"ad_login": None}).status_code == 400
    assert admin.put(f"/api/users/{user_id}/password", json={"password": "new-password-1"}).status_code == 400
    assert _sign_in("ivanov@agmk.uz", AD_PASSWORD)[1].status_code == 401
