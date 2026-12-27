"""domain (AD) login for users

Revision ID: c4d2a7e9f1b3
Revises: b7c1e5a9d2f0
"""
import secrets

from alembic import op
import sqlalchemy as sa
from passlib.hash import bcrypt
from sqlalchemy.dialects import postgresql

revision = "c4d2a7e9f1b3"
down_revision = "b7c1e5a9d2f0"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("ad_login", sa.String(64), nullable=True))
    op.add_column("users", sa.Column("ad_guid", postgresql.UUID(as_uuid=True), nullable=True))
    op.create_unique_constraint("users_ad_login_key", "users", ["ad_login"])
    op.create_unique_constraint("users_ad_guid_key", "users", ["ad_guid"])
    op.alter_column("users", "hashed_password", existing_type=sa.String(), nullable=True)
    op.create_check_constraint(
        "ck_users_has_credential", "users", "hashed_password IS NOT NULL OR ad_login IS NOT NULL"
    )


def downgrade() -> None:
    op.drop_constraint("ck_users_has_credential", "users")
    # Faqat domen orqali kirgan hisoblarga hech kim bilmaydigan tasodifiy parol qo'yiladi.
    op.execute(
        sa.text("UPDATE users SET hashed_password = :hash WHERE hashed_password IS NULL")
        .bindparams(hash=bcrypt.hash(secrets.token_urlsafe(32)))
    )
    op.alter_column("users", "hashed_password", existing_type=sa.String(), nullable=False)
    op.drop_constraint("users_ad_guid_key", "users")
    op.drop_constraint("users_ad_login_key", "users")
    op.drop_column("users", "ad_guid")
    op.drop_column("users", "ad_login")
