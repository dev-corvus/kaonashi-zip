"""Use the documented RBAC roles and specialist subroles."""

from alembic import op
import sqlalchemy as sa

revision = "0002_documented_rbac"
down_revision = "0001_initial_backend"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("specialist_subrole", sa.String(length=30), nullable=True),
    )
    op.execute("UPDATE users SET role = 'CONSULTA'")


def downgrade() -> None:
    op.execute(
        "UPDATE users SET role = CASE "
        "WHEN role = 'ADMIN' THEN 'administrador' "
        "WHEN role IN ('GESTOR_CRISE', 'COORDENADOR_TECNICO') THEN 'coordenador' "
        "ELSE 'visualizador' END"
    )
    op.drop_column("users", "specialist_subrole")
