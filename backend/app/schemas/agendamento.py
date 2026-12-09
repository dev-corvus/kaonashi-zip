from datetime import date
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class AppointmentCreate(BaseModel):
    pacienteId: str = Field(min_length=1, max_length=40)
    pacienteIniciais: str = Field(min_length=1, max_length=30)
    exame: str = Field(min_length=1, max_length=120)
    unidade: str = Field(min_length=1, max_length=120)
    data: date
    horario: str = Field(pattern=r"^\d{2}:\d{2}$")
    prioridade: Literal["Rotina", "Urgente", "Prioritário"]

    @field_validator("horario")
    @classmethod
    def validate_time(cls, value: str) -> str:
        datetime.strptime(value, "%H:%M")
        return value


class AppointmentUpdate(BaseModel):
    data: date | None = None
    horario: str | None = Field(default=None, pattern=r"^\d{2}:\d{2}$")
    statusReserva: Literal[
        "Confirmado", "Aguardando confirmação", "Reagendado", "Cancelado",
        "Conciliado (Contingência)"
    ] | None = None
    statusConfirmacao: Literal[
        "Automática enviada", "Pendente (notificações offline)",
        "Confirmação manual registrada"
    ] | None = None
    observacaoConfirmacao: str | None = Field(default=None, max_length=2000)

    @field_validator("horario")
    @classmethod
    def validate_time(cls, value: str | None) -> str | None:
        if value is not None:
            datetime.strptime(value, "%H:%M")
        return value

