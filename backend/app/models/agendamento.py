from datetime import date, time

from sqlalchemy import (
    Date,
    ForeignKey,
    Index,
    String,
    Time,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Appointment(Base):
    __tablename__ = "appointments"
    __table_args__ = (
        Index(
            "uq_appointments_active_slot",
            "exercise_run_id",
            "unidade",
            "exam_date",
            "appointment_time",
            unique=True,
            postgresql_where=text("status_reserva <> 'Cancelado'"),
            sqlite_where=text("status_reserva <> 'Cancelado'"),
        ),
    )

    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    exercise_run_id: Mapped[int] = mapped_column(
        ForeignKey("exercise_runs.id", ondelete="RESTRICT"), index=True
    )
    patient_id: Mapped[int] = mapped_column(
        ForeignKey("patients.id", ondelete="RESTRICT"), index=True
    )
    exame: Mapped[str] = mapped_column(String(120))
    unidade: Mapped[str] = mapped_column(String(120))
    exam_date: Mapped[date] = mapped_column(Date)
    appointment_time: Mapped[time] = mapped_column(Time)
    prioridade: Mapped[str] = mapped_column(String(20))
    status_reserva: Mapped[str] = mapped_column(String(40))
    status_confirmacao: Mapped[str] = mapped_column(String(50))
    observacao_confirmacao: Mapped[str | None] = mapped_column(String(2000))
    source_contingency_id: Mapped[str | None] = mapped_column(String(50), index=True)

    patient: Mapped["Patient"] = relationship(back_populates="appointments")


from app.models.paciente import Patient  # noqa: E402
