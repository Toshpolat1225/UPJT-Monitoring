"""LDAPS mijozining o'zi: ldap3 ulanishi soxtalashtiriladi."""

import ssl
import uuid

import ldap3
import pytest
from ldap3.core.exceptions import LDAPSocketOpenError

from app.services import ad

GUID = uuid.UUID("11111111-2222-3333-4444-555555555555")


class FakeConnection:
    """Har bir server uchun bitta ssenariy: "ok", "wrong", "busy", "down"."""

    scenario: dict = {}
    opened: list = []
    filters: list = []
    authzid = "u:AGMK\\ivanov"

    def __init__(self, server, **kwargs):
        self.server, self.kwargs = server, kwargs
        self.result, self.response = {}, []
        self.extend = self
        self.standard = self
        FakeConnection.opened.append((server.host, kwargs))

    def bind(self):
        mode = self.scenario.get(self.server.host, "ok")
        if mode == "down":
            raise LDAPSocketOpenError("unreachable")
        if mode == "wrong":
            self.result = {"result": 49, "message": "80090308: LdapErr: data 52e, v4563"}
            return False
        if mode == "busy":
            self.result = {"result": 51, "message": "busy"}
            return False
        return True

    def who_am_i(self):
        return self.authzid

    def search(self, base, search_filter, **kwargs):
        FakeConnection.filters.append(search_filter)
        self.response = [{
            "type": "searchResEntry",
            "raw_attributes": {"objectGUID": [GUID.bytes_le]},
            "attributes": {"sAMAccountName": "Ivanov"},
        }]

    def unbind(self):
        pass


@pytest.fixture(autouse=True)
def fake(monkeypatch):
    FakeConnection.scenario, FakeConnection.opened, FakeConnection.filters = {}, [], []
    FakeConnection.authzid = "u:AGMK\\ivanov"
    monkeypatch.setattr(ldap3, "Connection", FakeConnection)
    return FakeConnection


def test_success_returns_guid_and_lower_case_login(fake):
    assert ad.authenticate("ivanov", "secret") == ad.DomainIdentity(guid=GUID, login="ivanov")
    host, options = fake.opened[0]
    assert host == "dc-r.agmk.uz"
    assert options["user"] == "ivanov@agmk.uz"
    assert options["auto_referrals"] is False
    assert isinstance(options["receive_timeout"], int)


@pytest.mark.parametrize("login, password", [
    ("ivanov", ""), ("ivanov", "   "), ("ivanov@agmk.uz", "x"), ("AGMK\\ivanov", "x"), ("a*", "x"),
])
def test_empty_password_or_odd_login_never_reaches_the_server(fake, login, password):
    assert ad.authenticate(login, password) is None
    assert fake.opened == []


def test_wrong_password_is_not_retried_on_the_second_controller(fake):
    fake.scenario = {"dc-r.agmk.uz": "wrong"}
    assert ad.authenticate("ivanov", "bad") is None
    assert [host for host, _ in fake.opened] == ["dc-r.agmk.uz"]


@pytest.mark.parametrize("failure", ["down", "busy"])
def test_second_controller_is_used_when_the_first_fails(fake, failure):
    fake.scenario = {"dc-r.agmk.uz": failure}
    assert ad.authenticate("ivanov", "secret").guid == GUID
    assert [host for host, _ in fake.opened] == ["dc-r.agmk.uz", "dc.agmk.uz"]


def test_both_controllers_down_is_reported_as_unavailable(fake):
    fake.scenario = {"dc-r.agmk.uz": "down", "dc.agmk.uz": "down"}
    with pytest.raises(ad.DomainUnavailable):
        ad.authenticate("ivanov", "secret")


def test_name_from_the_server_is_escaped_in_the_filter(fake):
    fake.authzid = "u:AGMK\\a)(x=*"
    ad.authenticate("ivanov", "secret")
    assert "(sAMAccountName=a\\29\\28x=\\2a)" in fake.filters[0]


def test_certificate_is_mandatory():
    tls = ad.tls_config()
    assert tls.validate == ssl.CERT_REQUIRED
    assert tls.ca_certs_file.endswith("agmk-DC-R-CA-3.crt")
