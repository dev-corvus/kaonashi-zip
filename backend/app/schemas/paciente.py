from pydantic import BaseModel, Field, field_validator


class PatientCreate(BaseModel):
    pacienteId: str = Field(min_length=1, max_length=40)
    pacienteIniciais: str = Field(min_length=1, max_length=30)

    @field_validator("pacienteId")
    @classmethod
    def normalize_record_number(cls, value: str) -> str:
        normalized = value.strip().upper()
        if not normalized:
            raise ValueError("Informe o número de prontuário.")
        return normalized

    @field_validator("pacienteIniciais")
    @classmethod
    def normalize_initials(cls, value: str) -> str:
        normalized = value.strip().upper()
        if not normalized:
            raise ValueError("Informe as iniciais do paciente.")
        return normalized


class PatientUpdate(BaseModel):
    pacienteIniciais: str = Field(min_length=1, max_length=30)

    @field_validator("pacienteIniciais")
    @classmethod
    def normalize_initials(cls, value: str) -> str:
        normalized = value.strip().upper()
        if not normalized:
            raise ValueError("Informe as iniciais do paciente.")
        return normalized


class PatientPublic(BaseModel):
    id: int
    pacienteId: str
    pacienteIniciais: str

