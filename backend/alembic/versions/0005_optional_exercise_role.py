"""Allow users to have no exercise role."""

from alembic import op
import sqlalchemy as sa

revision = "0005_optional_exercise_role"
down_revision = "0004_normalized_persistence"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("users") as batch_op:
        batch_op.alter_column(
            "exercise_role",
            existing_type=sa.String(length=30),
            nullable=True,
        )


def downgrade() -> None:
    with op.batch_alter_table("users") as batch_op:
        batch_op.alter_column(
            "exercise_role",
            existing_type=sa.String(length=30),
            nullable=False,
        )
