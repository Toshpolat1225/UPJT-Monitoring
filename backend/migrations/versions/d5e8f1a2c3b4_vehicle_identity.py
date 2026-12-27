"""one record per vehicle identity

Revision ID: d5e8f1a2c3b4
Revises: c4d2a7e9f1b3
"""
from alembic import op

revision = "d5e8f1a2c3b4"
down_revision = "c4d2a7e9f1b3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Yoqilg'i turi kalitda: ikki yoqilg'ili texnika ikkita yozuv sifatida yuritiladi.
    op.execute(
        "CREATE UNIQUE INDEX uq_vehicles_identity ON vehicles "
        "(department_id, lower(btrim(code)), lower(btrim(name_uz)), fuel_type_id)"
    )


def downgrade() -> None:
    op.execute("DROP INDEX uq_vehicles_identity")
