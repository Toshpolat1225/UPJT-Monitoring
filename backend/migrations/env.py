import os
import sys
from logging.config import fileConfig

from sqlalchemy import engine_from_config
from sqlalchemy import pool

from alembic import context

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# backend/migrations/env.py -> backend/ ni sys.path ga qo'shamiz
sys.path.insert(0, os.path.realpath(os.path.join(os.path.dirname(__file__), '..')))

from app.core.database import Base
from app.core.config import settings
import app.models  # noqa: F401 - barcha modellarni Base.metadata ga ro'yxatga oladi

config.set_main_option('sqlalchemy.url', settings.DATABASE_URL)

target_metadata = Base.metadata

# Ilova ishlatmaydigan eski jadvallar: ma'lumot saqlanadi, autogenerate ularni o'chirmaydi.
LEGACY_TABLES = {"permissions", "permission_matrix", "role_permissions", "refresh_tokens"}


def include_name(name, type_, parent_names) -> bool:
    return not (type_ == "table" and name in LEGACY_TABLES)


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata, include_name=include_name
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
