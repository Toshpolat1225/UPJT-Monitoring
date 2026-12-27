"""server sessions, login throttling and data integrity constraints

Revision ID: b7c1e5a9d2f0
Revises: 9d3e7a1b2c4f
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "b7c1e5a9d2f0"
down_revision = "9d3e7a1b2c4f"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "user_sessions",
        sa.Column("token_hash", sa.String(64), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True),
                  sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("last_seen_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_user_sessions_user_id", "user_sessions", ["user_id"])
    op.create_table(
        "login_attempts",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("login", sa.String(255), nullable=False),
        sa.Column("ip", sa.String(64), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_login_attempts_ip_login", "login_attempts", ["ip", "login"])

    op.add_column("daily_entries", sa.Column("request_id", postgresql.UUID(as_uuid=True), nullable=True))
    op.create_unique_constraint("daily_entries_request_id_key", "daily_entries", ["request_id"])
    op.create_check_constraint(
        "ck_daily_entries_non_negative",
        "daily_entries",
        "opening_balance >= 0 AND received_azs >= 0 AND transfer_in >= 0 AND transfer_out >= 0 "
        "AND consumption >= 0 AND closing_balance >= 0",
    )
    op.create_check_constraint("ck_monthly_limits_month", "monthly_limits", "month BETWEEN 1 AND 12")
    op.create_check_constraint("ck_monthly_limits_value", "monthly_limits", "limit_value >= 0")
    # NULLS NOT DISTINCT: section_id bo'sh bo'lganda ham takror limit kiritilmasin.
    op.execute(
        "CREATE UNIQUE INDEX uq_monthly_limits_period ON monthly_limits "
        "(department_id, section_id, fuel_type_id, year, month) NULLS NOT DISTINCT"
    )
    # Takroriy bosish yoki qayta yuborish ikkinchi korxona/bo'lim yaratmasin.
    op.create_unique_constraint("uq_companies_short_name", "companies", ["short_name"])
    op.create_unique_constraint("uq_sections_department_name", "sections", ["department_id", "name_uz"])


def downgrade() -> None:
    op.drop_constraint("uq_sections_department_name", "sections")
    op.drop_constraint("uq_companies_short_name", "companies")
    op.execute("DROP INDEX uq_monthly_limits_period")
    op.drop_constraint("ck_monthly_limits_value", "monthly_limits")
    op.drop_constraint("ck_monthly_limits_month", "monthly_limits")
    op.drop_constraint("ck_daily_entries_non_negative", "daily_entries")
    op.drop_constraint("daily_entries_request_id_key", "daily_entries")
    op.drop_column("daily_entries", "request_id")
    op.drop_table("login_attempts")
    op.drop_table("user_sessions")
