"""Qoldiq zanjiri va tashqi tizim (Wialon) nosozligi."""

from pydantic import SecretStr

from app.core.config import settings
from app.routers import wialon


def _rows(client):
    return sorted(client.get("/api/entries/").json(), key=lambda row: row["entry_date"])


def test_balance_chain_is_recalculated_and_never_negative(as_role, entry_payload):
    client = as_role("admin")
    first = client.post("/api/entries/", json=entry_payload(entry_date="2026-03-10"))
    second = client.post("/api/entries/", json=entry_payload(entry_date="2026-03-11", opening_balance=999))
    assert first.status_code == second.status_code == 201
    assert first.json()["closing_balance"] == 130
    assert (second.json()["opening_balance"], second.json()["closing_balance"]) == (130, 160)

    updated = client.put(f"/api/entries/{first.json()['id']}", json={"consumption": 70})
    assert updated.status_code == 200, updated.text
    assert [(r["opening_balance"], r["closing_balance"]) for r in _rows(client)] == [(100, 80), (80, 110)]

    overspent = client.put(f"/api/entries/{first.json()['id']}", json={"consumption": 500})
    assert overspent.status_code == 422
    assert _rows(client)[0]["closing_balance"] == 80


def test_wialon_failure_is_an_error_not_an_empty_list(as_role, monkeypatch):
    def unavailable(self, *args, **kwargs):
        raise wialon.WialonApiError("token/login", "unavailable")

    monkeypatch.setattr(settings, "WIALON_TOKEN", SecretStr("test"))
    monkeypatch.setattr(wialon.WialonClient, "call", unavailable)
    monkeypatch.setattr(wialon.WialonClient, "login", unavailable, raising=False)
    response = as_role("admin").get("/api/wialon/units")
    assert response.status_code == 502
