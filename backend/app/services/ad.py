"""AGMK Active Directory orqali login va parolni tekshirish (faqat LDAPS).

Parol saqlanmaydi va jurnalga yozilmaydi. Tartib YIT administratorining
"AGMK domeniga LDAPS orqali ulanish" qo'llanmasi bo'yicha.
"""

import logging
import re
import ssl
import uuid
from dataclasses import dataclass

import ldap3
from ldap3.core.exceptions import LDAPException
from ldap3.utils.conv import escape_filter_chars

from app.core.config import settings

logger = logging.getLogger(__name__)

AD_LOGIN_PATTERN = r"^[A-Za-z0-9._-]{1,64}$"
_LOGIN_RE = re.compile(AD_LOGIN_PATTERN)
_INVALID_CREDENTIALS = 49


class DomainUnavailable(Exception):
    """Hech bir domen kontrolleri javob bermadi: bu xato parol emas."""


@dataclass(frozen=True)
class DomainIdentity:
    guid: uuid.UUID
    login: str


def tls_config() -> ldap3.Tls:
    # ldap3 ning standart Tls() obyekti sertifikatni UMUMAN tekshirmaydi.
    return ldap3.Tls(
        validate=ssl.CERT_REQUIRED,
        ca_certs_file=settings.AD_CA_FILE,
        version=ssl.PROTOCOL_TLS_CLIENT,
    )


def authenticate(login: str, password: str) -> DomainIdentity | None:
    """Parol to'g'ri bo'lsa hisob ma'lumoti, rad etilsa None."""
    # Bo'sh parol bilan bind AD'da muvaffaqiyatli hisoblanadi (unauthenticated bind).
    if not _LOGIN_RE.fullmatch(login) or not password.strip():
        return None
    for host in settings.AD_SERVERS:
        try:
            return _authenticate_on(host, login, password)
        except (LDAPException, DomainUnavailable) as error:
            logger.error("Domain controller %s failed: %s", host, type(error).__name__)
    raise DomainUnavailable()


def _authenticate_on(host: str, login: str, password: str) -> DomainIdentity | None:
    server = ldap3.Server(
        host, port=settings.AD_PORT, use_ssl=True, tls=tls_config(),
        get_info=ldap3.NONE, connect_timeout=5,
    )
    connection = ldap3.Connection(
        server, user=f"{login}@{settings.AD_DOMAIN}", password=password,
        authentication=ldap3.SIMPLE, receive_timeout=10,  # butun son bo'lishi shart
        auto_referrals=False, raise_exceptions=False,
    )
    try:
        if not connection.bind():
            if connection.result.get("result") != _INVALID_CREDENTIALS:
                raise DomainUnavailable()
            code = re.search(r"data (\w+)", connection.result.get("message") or "")
            logger.warning("Domain rejected the password, AD code %s", code.group(1) if code else "unknown")
            return None
        # Parol aynan qaysi hisobni ochganini server aytadi: "u:AGMK\login".
        authzid = connection.extend.standard.who_am_i() or ""
        if not authzid.startswith("u:") or "\\" not in authzid:
            return None
        bound = authzid.rsplit("\\", 1)[1]
        connection.search(
            settings.AD_BASE_DN,
            f"(&(objectCategory=person)(objectClass=user)(sAMAccountName={escape_filter_chars(bound)}))",
            search_scope=ldap3.SUBTREE,
            attributes=["objectGUID", "sAMAccountName"],
            size_limit=2,
        )
        found = [item for item in connection.response or [] if item.get("type") == "searchResEntry"]
        if len(found) != 1:
            return None
        account = found[0]["attributes"]["sAMAccountName"]
        if isinstance(account, list):
            account = account[0]
        return DomainIdentity(
            guid=uuid.UUID(bytes_le=found[0]["raw_attributes"]["objectGUID"][0]),
            login=account.lower(),
        )
    finally:
        connection.unbind()
