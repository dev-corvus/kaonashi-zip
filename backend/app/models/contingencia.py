from datetime import date, datetime, time

from sqlalchemy import (
    Date,
    DateTime,
    ForeignKey,
    Index,
    String,
    Time,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class ContingencyRequest(Base):
    __tablename__ = "contingency_requests"
    __table_args__ = (
        Index(
            "uq_contingencies_active_slot",
            "exercise_run_id",
            "unidade",
            "request_date",
            "request_time",
            unique=True,
            postgresql_where=text("estado_reserva <> 'Conciliado'"),
            sqlite_where=text("estado_reserva <> 'Conciliado'"),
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
    request_date: Mapped[date] = mapped_column(Date)
    request_time: Mapped[time] = mapped_column(Time)
    prioridade: Mapped[str] = mapped_column(String(20))
    responsavel_papel: Mapped[str] = mapped_column(String(30))
    responsavel_nome: Mapped[str] = mapped_column(String(200))
    estado_reserva: Mapped[str] = mapped_column(String(40))
    marcado_para_conciliacao: Mapped[bool] = mapped_column(default=True)
    observacoes: Mapped[str] = mapped_column(String(2000), default="")
    created_simulated_at: Mapped[str] = mapped_column(String(40))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    created_by_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    official_appointment_id: Mapped[str | None] = mapped_column(
        ForeignKey("appointments.id", ondelete="RESTRICT"), nullable=True
    )

    patient: Mapped["Patient"] = relationship(back_populates="contingencies")
