from typing import List

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Muhit sozlamalari. Sirlar uchun kodda standart qiymat yo'q."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "Fuel & Transport Monitoring System"
    DATABASE_URL: str
    DEBUG: bool = False
    CORS_ORIGINS: List[str] = ["http://localhost:5173"]

    # Sessiya (httpOnly cookie + bazadagi xesh)
    SESSION_IDLE_MINUTES: int = 60
    SESSION_MAX_HOURS: int = 12
    COOKIE_SECURE: bool = True

    # Kirishni cheklash. IP chegarasi kattaroq: VPN foydalanuvchilari bitta NAT IP ortida.
    LOGIN_MAX_FAILURES: int = 5
    LOGIN_MAX_FAILURES_PER_IP: int = 50
    LOGIN_WINDOW_MINUTES: int = 15

    # Email va lokal parol bilan kirish. Hamma domenga o'tgach False qilinadi (CODEX AUTH-01).
    LOCAL_LOGIN_ENABLED: bool = True

    # Active Directory (faqat LDAPS). Server nomlari sertifikatdagidek bo'lishi shart, IP emas.
    AD_SERVERS: List[str] = ["dc-r.agmk.uz", "dc.agmk.uz"]
    AD_PORT: int = 636
    AD_DOMAIN: str = "agmk.uz"
    AD_BASE_DN: str = "DC=agmk,DC=uz"
    AD_CA_FILE: str = "certs/agmk-DC-R-CA-3.crt"
    # AD hisobni 5 xatodan keyin qulflaydi: bizning chegara undan past bo'lishi shart.
    AD_LOGIN_MAX_FAILURES: int = Field(default=3, ge=1, le=4)

    WIALON_BASE_URL: str = "https://gps.agmk.uz/wialon/ajax.html"
    WIALON_TOKEN: SecretStr | None = None


settings = Settings()
