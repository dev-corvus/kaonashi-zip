from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class ContingencyCreate(BaseModel):
    pacienteId: str = Field(min_length=1, max_length=40)
    pacienteIniciais: str = Field(min_length=1, max_length=30)
    exame: str = Field(min_length=1, max_length=120)
    unidade: str = Field(min_length=1, max_length=120)
    data: date
    horario: str = Field(pattern=r"^\d{2}:\d{2}$")
    prioridade: Literal["Rotina", "Urgente", "Prioritário"]
    responsavelPapel: str = Field(pattern="^(ir_lead|soc_csirt|infra_ti|continuidade|grc)$")
    observacoes: str = Field(default="", max_length=2000)

    @field_validator("horario")
    @classmethod
    def validate_time(cls, value: str) -> str:
        datetime.strptime(value, "%H:%M")
        return value

