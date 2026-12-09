"""Remove MFA account authentication fields and challenges."""

from alembic import op
import sqlalchemy as sa

revision = "0006_remove_mfa"
down_revision = "0005_optional_exercise_role"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_table("mfa_challenges")
    with op.batch_alter_table("users") as batch_op:
        batch_op.drop_column("mfa_active")


def downgrade() -> None:
    with op.batch_alter_table("users") as batch_op:
        batch_op.add_column(
            sa.Column(
                "mfa_active",
                sa.Boolean(),
                server_default=sa.false(),
                nullable=False,
            )
        )
    op.create_table(
        "mfa_challenges",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column(
            "user_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("code_hash", sa.String(length=255), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("used_at", sa.DateTime(timezone=True), nullable=True),
    )
