from datetime import datetime
from typing import Any

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class ExerciseRun(Base):
    __tablename__ = "exercise_runs"
    __table_args__ = (
        Index(
            "uq_exercise_runs_current",
            "is_current",
            unique=True,
            postgresql_where=text("is_current = true"),
            sqlite_where=text("is_current = 1"),
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    current_round: Mapped[int] = mapped_column(Integer, default=0)
    consultation_status: Mapped[str] = mapped_column(String(30))
    appointment_status: Mapped[str] = mapped_column(String(30))
    contingency_status: Mapped[str] = mapped_column(String(30))
    notifications_status: Mapped[str] = mapped_column(String(30))
    read_only_validated: Mapped[bool] = mapped_column(Boolean, default=False)
    no_payment_policy: Mapped[bool] = mapped_column(Boolean, default=True)
    is_current: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    closed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class ExerciseRunControl(Base):
    __tablename__ = "exercise_run_control"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    active_run_id: Mapped[int | None] = mapped_column(
        ForeignKey("exercise_runs.id", ondelete="RESTRICT"), nullable=True
    )


class LegacyExerciseSnapshot(Base):
    __tablename__ = "legacy_exercise_snapshots"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    payload: Mapped[dict[str, Any]] = mapped_column(JSON)


class ExerciseRound(Base):
    __tablename__ = "exercise_rounds"
    __table_args__ = (
        UniqueConstraint("exercise_run_id", "round_number"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    exercise_run_id: Mapped[int] = mapped_column(
        ForeignKey("exercise_runs.id", ondelete="CASCADE"), index=True
    )
    round_number: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(20), default="pending")
    simulation_time: Mapped[str] = mapped_column(String(40))
    started_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class ExerciseTeamMember(Base):
    __tablename__ = "exercise_team_members"
    __table_args__ = (
        UniqueConstraint("exercise_run_id", "role_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    exercise_run_id: Mapped[int] = mapped_column(
        ForeignKey("exercise_runs.id", ondelete="CASCADE"), index=True
    )
    role_id: Mapped[str] = mapped_column(String(30))
    full_name: Mapped[str] = mapped_column(String(200))


class RecoveryCriterion(Base):
    __tablename__ = "recovery_criteria"
    __table_args__ = (
        UniqueConstraint("exercise_run_id", "criterion_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    exercise_run_id: Mapped[int] = mapped_column(
        ForeignKey("exercise_runs.id", ondelete="CASCADE"), index=True
    )
    criterion_id: Mapped[str] = mapped_column(String(60))
    completed: Mapped[bool] = mapped_column(Boolean, default=False)


class ExerciseDecision(Base):
    __tablename__ = "exercise_decisions"
    __table_args__ = (
        UniqueConstraint("exercise_run_id", "round_number"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    exercise_run_id: Mapped[int] = mapped_column(
        ForeignKey("exercise_runs.id", ondelete="CASCADE"), index=True
    )
    round_number: Mapped[int] = mapped_column(Integer)
    decision: Mapped[str] = mapped_column(Text)
    justification: Mapped[str] = mapped_column(Text)
    responsible_role: Mapped[str] = mapped_column(String(30))
    communication: Mapped[str] = mapped_column(Text, default="")
    pending_items: Mapped[str] = mapped_column(Text, default="")
    recorded_at: Mapped[str] = mapped_column(String(40))
    approval_status: Mapped[str] = mapped_column(String(20), default="pendente")
    responsible_name: Mapped[str] = mapped_column(String(200))
    approved_by: Mapped[str | None] = mapped_column(String(200), nullable=True)
    approved_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    selected_backup: Mapped[str | None] = mapped_column(String(200), nullable=True)
    required_checks: Mapped[str | None] = mapped_column(Text, nullable=True)
    post_backup_treatment: Mapped[str | None] = mapped_column(Text, nullable=True)


class ExerciseTimelineEvent(Base):
    __tablename__ = "exercise_timeline_events"
    __table_args__ = (
        UniqueConstraint("exercise_run_id", "public_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    exercise_run_id: Mapped[int] = mapped_column(
        ForeignKey("exercise_runs.id", ondelete="CASCADE"), index=True
    )
    public_id: Mapped[str] = mapped_column(String(80))
    round_number: Mapped[int] = mapped_column(Integer)
    simulated_time: Mapped[str] = mapped_column(String(40))
    title: Mapped[str] = mapped_column(String(300))
    description: Mapped[str] = mapped_column(Text)
    event_type: Mapped[str] = mapped_column(String(30))
    related_role: Mapped[str | None] = mapped_column(String(30), nullable=True)


class ExerciseLog(Base):
    __tablename__ = "exercise_logs"
    __table_args__ = (
        UniqueConstraint("exercise_run_id", "public_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    exercise_run_id: Mapped[int] = mapped_column(
        ForeignKey("exercise_runs.id", ondelete="CASCADE"), index=True
    )
    public_id: Mapped[str] = mapped_column(String(80))
    round_number: Mapped[int] = mapped_column(Integer)
    timestamp: Mapped[str] = mapped_column(String(40))
    source: Mapped[str] = mapped_column(String(60))
    severity: Mapped[str] = mapped_column(String(30))
    host_or_service: Mapped[str] = mapped_column(String(200))
    unit: Mapped[str] = mapped_column(String(200))
    summary: Mapped[str] = mapped_column(String(500))
    technical_detail: Mapped[str] = mapped_column(Text)
    actor_or_account: Mapped[str] = mapped_column(String(200))
    artifact: Mapped[str | None] = mapped_column(String(500), nullable=True)
    related_roles: Mapped[list[str]] = mapped_column(JSON, default=list)
    evidence_preserved: Mapped[bool] = mapped_column(Boolean, default=False)
    is_dynamic: Mapped[bool] = mapped_column(Boolean, default=False)
    evidence_files: Mapped[list["EvidenceFile"]] = relationship(
        back_populates="exercise_log"
    )


class CorrectiveAction(Base):
    __tablename__ = "corrective_actions"
    __table_args__ = (
        UniqueConstraint("exercise_run_id", "public_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    exercise_run_id: Mapped[int] = mapped_column(
        ForeignKey("exercise_runs.id", ondelete="CASCADE"), index=True
    )
    public_id: Mapped[str] = mapped_column(String(50))
    description: Mapped[str] = mapped_column(Text)
    responsible_role: Mapped[str] = mapped_column(String(30))
    deadline: Mapped[str] = mapped_column(String(80))
    verification_method: Mapped[str] = mapped_column(Text)
    completed: Mapped[bool] = mapped_column(Boolean, default=False)


class EvidenceFile(Base):
    __tablename__ = "evidence_files"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    exercise_log_id: Mapped[int] = mapped_column(
        ForeignKey("exercise_logs.id", ondelete="RESTRICT"), index=True
    )
    storage_key: Mapped[str] = mapped_column(String(100), unique=True)
    original_filename: Mapped[str] = mapped_column(String(255))
    content_type: Mapped[str] = mapped_column(String(100))
    size_bytes: Mapped[int] = mapped_column(Integer)
    sha256: Mapped[str] = mapped_column(String(64), index=True)
    uploaded_by_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), index=True
    )
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )
    exercise_log: Mapped["ExerciseLog"] = relationship(
        back_populates="evidence_files"
    )


class AuditEvent(Base):
    __tablename__ = "audit_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    actor_id: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(100))
    resource_type: Mapped[str] = mapped_column(String(100))
    resource_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    details: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    occurred_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )
