"""Move business records out of the exercise JSON snapshot."""

from alembic import op
import sqlalchemy as sa

revision = "0004_normalized_persistence"
down_revision = "0003_user_activation"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "patients",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("medical_record_number", sa.String(length=40), nullable=False),
        sa.Column("initials", sa.String(length=30), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("medical_record_number", name="uq_patients_medical_record_number"),
    )
    op.create_table(
        "exercise_runs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("current_round", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("consultation_status", sa.String(length=30), nullable=False),
        sa.Column("appointment_status", sa.String(length=30), nullable=False),
        sa.Column("contingency_status", sa.String(length=30), nullable=False),
        sa.Column("notifications_status", sa.String(length=30), nullable=False),
        sa.Column("read_only_validated", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("no_payment_policy", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("is_current", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("closed_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index(
        "uq_exercise_runs_current",
        "exercise_runs",
        ["is_current"],
        unique=True,
        postgresql_where=sa.text("is_current = true"),
        sqlite_where=sa.text("is_current = 1"),
    )
    op.create_index("ix_exercise_runs_is_current", "exercise_runs", ["is_current"])
    op.create_table(
        "exercise_run_control",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("active_run_id", sa.Integer(), sa.ForeignKey("exercise_runs.id", ondelete="RESTRICT"), nullable=True),
    )
    op.create_table(
        "legacy_exercise_snapshots",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("payload", sa.JSON(), nullable=False),
    )

    op.create_table(
        "exercise_rounds",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("exercise_run_id", sa.Integer(), sa.ForeignKey("exercise_runs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("round_number", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="pending"),
        sa.Column("simulation_time", sa.String(length=40), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint("exercise_run_id", "round_number"),
    )
    op.create_index("ix_exercise_rounds_exercise_run_id", "exercise_rounds", ["exercise_run_id"])
    op.create_table(
        "exercise_team_members",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("exercise_run_id", sa.Integer(), sa.ForeignKey("exercise_runs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("role_id", sa.String(length=30), nullable=False),
        sa.Column("full_name", sa.String(length=200), nullable=False),
        sa.UniqueConstraint("exercise_run_id", "role_id"),
    )
    op.create_index("ix_exercise_team_members_exercise_run_id", "exercise_team_members", ["exercise_run_id"])
    op.create_table(
        "recovery_criteria",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("exercise_run_id", sa.Integer(), sa.ForeignKey("exercise_runs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("criterion_id", sa.String(length=60), nullable=False),
        sa.Column("completed", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.UniqueConstraint("exercise_run_id", "criterion_id"),
    )
    op.create_index("ix_recovery_criteria_exercise_run_id", "recovery_criteria", ["exercise_run_id"])
    op.create_table(
        "exercise_decisions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("exercise_run_id", sa.Integer(), sa.ForeignKey("exercise_runs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("round_number", sa.Integer(), nullable=False),
        sa.Column("decision", sa.Text(), nullable=False),
        sa.Column("justification", sa.Text(), nullable=False),
        sa.Column("responsible_role", sa.String(length=30), nullable=False),
        sa.Column("communication", sa.Text(), nullable=False, server_default=""),
        sa.Column("pending_items", sa.Text(), nullable=False, server_default=""),
        sa.Column("recorded_at", sa.String(length=40), nullable=False),
        sa.Column("approval_status", sa.String(length=20), nullable=False, server_default="pendente"),
        sa.Column("responsible_name", sa.String(length=200), nullable=False),
        sa.Column("approved_by", sa.String(length=200), nullable=True),
        sa.Column("approved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("selected_backup", sa.String(length=200), nullable=True),
        sa.Column("required_checks", sa.Text(), nullable=True),
        sa.Column("post_backup_treatment", sa.Text(), nullable=True),
        sa.UniqueConstraint("exercise_run_id", "round_number"),
    )
    op.create_index("ix_exercise_decisions_exercise_run_id", "exercise_decisions", ["exercise_run_id"])
    op.create_table(
        "exercise_timeline_events",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("exercise_run_id", sa.Integer(), sa.ForeignKey("exercise_runs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("public_id", sa.String(length=80), nullable=False),
        sa.Column("round_number", sa.Integer(), nullable=False),
        sa.Column("simulated_time", sa.String(length=40), nullable=False),
        sa.Column("title", sa.String(length=300), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("event_type", sa.String(length=30), nullable=False),
        sa.Column("related_role", sa.String(length=30), nullable=True),
        sa.UniqueConstraint("exercise_run_id", "public_id"),
    )
    op.create_index("ix_exercise_timeline_events_exercise_run_id", "exercise_timeline_events", ["exercise_run_id"])
    op.create_table(
        "exercise_logs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("exercise_run_id", sa.Integer(), sa.ForeignKey("exercise_runs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("public_id", sa.String(length=80), nullable=False),
        sa.Column("round_number", sa.Integer(), nullable=False),
        sa.Column("timestamp", sa.String(length=40), nullable=False),
        sa.Column("source", sa.String(length=60), nullable=False),
        sa.Column("severity", sa.String(length=30), nullable=False),
        sa.Column("host_or_service", sa.String(length=200), nullable=False),
        sa.Column("unit", sa.String(length=200), nullable=False),
        sa.Column("summary", sa.String(length=500), nullable=False),
        sa.Column("technical_detail", sa.Text(), nullable=False),
        sa.Column("actor_or_account", sa.String(length=200), nullable=False),
        sa.Column("artifact", sa.String(length=500), nullable=True),
        sa.Column("related_roles", sa.JSON(), nullable=False),
        sa.Column("evidence_preserved", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("is_dynamic", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.UniqueConstraint("exercise_run_id", "public_id"),
    )
    op.create_index("ix_exercise_logs_exercise_run_id", "exercise_logs", ["exercise_run_id"])
    op.create_table(
        "corrective_actions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("exercise_run_id", sa.Integer(), sa.ForeignKey("exercise_runs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("public_id", sa.String(length=50), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("responsible_role", sa.String(length=30), nullable=False),
        sa.Column("deadline", sa.String(length=80), nullable=False),
        sa.Column("verification_method", sa.Text(), nullable=False),
        sa.Column("completed", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.UniqueConstraint("exercise_run_id", "public_id"),
    )
    op.create_index("ix_corrective_actions_exercise_run_id", "corrective_actions", ["exercise_run_id"])

    op.create_table(
        "appointments",
        sa.Column("id", sa.String(length=50), primary_key=True),
        sa.Column("exercise_run_id", sa.Integer(), sa.ForeignKey("exercise_runs.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("patient_id", sa.Integer(), sa.ForeignKey("patients.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("exame", sa.String(length=120), nullable=False),
        sa.Column("unidade", sa.String(length=120), nullable=False),
        sa.Column("exam_date", sa.Date(), nullable=False),
        sa.Column("appointment_time", sa.Time(), nullable=False),
        sa.Column("prioridade", sa.String(length=20), nullable=False),
        sa.Column("status_reserva", sa.String(length=40), nullable=False),
        sa.Column("status_confirmacao", sa.String(length=50), nullable=False),
        sa.Column("observacao_confirmacao", sa.String(length=2000), nullable=True),
        sa.Column("source_contingency_id", sa.String(length=50), nullable=True),
    )
    op.create_index("ix_appointments_exercise_run_id", "appointments", ["exercise_run_id"])
    op.create_index("ix_appointments_patient_id", "appointments", ["patient_id"])
    op.create_index("ix_appointments_source_contingency_id", "appointments", ["source_contingency_id"])
    op.create_index(
        "uq_appointments_active_slot",
        "appointments",
        ["exercise_run_id", "unidade", "exam_date", "appointment_time"],
        unique=True,
        postgresql_where=sa.text("status_reserva <> 'Cancelado'"),
        sqlite_where=sa.text("status_reserva <> 'Cancelado'"),
    )
    op.create_table(
        "contingency_requests",
        sa.Column("id", sa.String(length=50), primary_key=True),
        sa.Column("exercise_run_id", sa.Integer(), sa.ForeignKey("exercise_runs.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("patient_id", sa.Integer(), sa.ForeignKey("patients.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("exame", sa.String(length=120), nullable=False),
        sa.Column("unidade", sa.String(length=120), nullable=False),
        sa.Column("request_date", sa.Date(), nullable=False),
        sa.Column("request_time", sa.Time(), nullable=False),
        sa.Column("prioridade", sa.String(length=20), nullable=False),
        sa.Column("responsavel_papel", sa.String(length=30), nullable=False),
        sa.Column("responsavel_nome", sa.String(length=200), nullable=False),
        sa.Column("estado_reserva", sa.String(length=40), nullable=False),
        sa.Column("marcado_para_conciliacao", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("observacoes", sa.String(length=2000), nullable=False, server_default=""),
        sa.Column("created_simulated_at", sa.String(length=40), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("created_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("official_appointment_id", sa.String(length=50), sa.ForeignKey("appointments.id", ondelete="RESTRICT"), nullable=True),
    )
    op.create_index("ix_contingency_requests_exercise_run_id", "contingency_requests", ["exercise_run_id"])
    op.create_index("ix_contingency_requests_patient_id", "contingency_requests", ["patient_id"])
    op.create_index(
        "uq_contingencies_active_slot",
        "contingency_requests",
        ["exercise_run_id", "unidade", "request_date", "request_time"],
        unique=True,
        postgresql_where=sa.text("estado_reserva <> 'Conciliado'"),
        sqlite_where=sa.text("estado_reserva <> 'Conciliado'"),
    )
    op.create_table(
        "evidence_files",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("exercise_log_id", sa.Integer(), sa.ForeignKey("exercise_logs.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("storage_key", sa.String(length=100), nullable=False, unique=True),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("content_type", sa.String(length=100), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("sha256", sa.String(length=64), nullable=False),
        sa.Column("uploaded_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("uploaded_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_evidence_files_exercise_log_id", "evidence_files", ["exercise_log_id"])
    op.create_index("ix_evidence_files_sha256", "evidence_files", ["sha256"])
    op.create_index("ix_evidence_files_uploaded_by_id", "evidence_files", ["uploaded_by_id"])
    op.create_index("ix_evidence_files_uploaded_at", "evidence_files", ["uploaded_at"])

    bind = op.get_bind()
    old_state = sa.table(
        "exercise_state",
        sa.column("id", sa.Integer()),
        sa.column("payload", sa.JSON()),
    )
    new_snapshots = sa.table(
        "legacy_exercise_snapshots",
        sa.column("id", sa.Integer()),
        sa.column("payload", sa.JSON()),
    )
    snapshots = bind.execute(sa.select(old_state.c.id, old_state.c.payload)).mappings().all()
    if snapshots:
        bind.execute(
            sa.insert(new_snapshots),
            [{"id": row["id"], "payload": row["payload"]} for row in snapshots],
        )
    op.drop_table("exercise_state")
    bind.execute(
        sa.text(
            "INSERT INTO exercise_run_control (id, active_run_id) VALUES (1, NULL)"
        )
    )


def downgrade() -> None:
    bind = op.get_bind()
    new_snapshots = sa.table(
        "legacy_exercise_snapshots",
        sa.column("id", sa.Integer()),
        sa.column("payload", sa.JSON()),
    )
    pending = bind.execute(
        sa.select(new_snapshots.c.id, new_snapshots.c.payload)
    ).mappings().all()
    run_count = bind.execute(sa.text("SELECT COUNT(*) FROM exercise_runs")).scalar_one()
    if run_count and not pending:
        raise RuntimeError(
            "The normalized exercise data has changed since migration; restore a backup before downgrading."
        )

    op.create_table(
        "exercise_state",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("payload", sa.JSON(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    for snapshot in pending:
        bind.execute(
            sa.insert(
                sa.table(
                    "exercise_state",
                    sa.column("id", sa.Integer()),
                    sa.column("payload", sa.JSON()),
                )
            ).values(id=snapshot["id"], payload=snapshot["payload"])
        )

    for table_name in (
        "evidence_files",
        "contingency_requests",
        "appointments",
        "corrective_actions",
        "exercise_logs",
        "exercise_timeline_events",
        "exercise_decisions",
        "recovery_criteria",
        "exercise_team_members",
        "exercise_rounds",
        "legacy_exercise_snapshots",
        "exercise_run_control",
        "exercise_runs",
        "patients",
    ):
        op.drop_table(table_name)
