"""Track whether an account is active."""

from alembic import op
import sqlalchemy as sa

revision = "0003_user_activation"
down_revision = "0002_documented_rbac"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("is_active", sa.Boolean(), server_default=sa.true(), nullable=False),
    )


def downgrade() -> None:
    op.drop_column("users", "is_active")
