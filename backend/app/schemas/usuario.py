from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator

from app.schemas.auth import UserPublic
from app.utils.enums import Role, SpecialistSubrole

ExerciseRole = Literal["ir_lead", "soc_csirt", "infra_ti", "continuidade", "grc"]


class UserAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    full_name: str = Field(min_length=2, max_length=200)
    password: str = Field(min_length=1, max_length=1024)
    role: Role = Role.CONSULTA
    specialist_subrole: SpecialistSubrole | None = None
    exercise_role: ExerciseRole | None = None

    @model_validator(mode="after")
    def validate_specialist_subrole(self) -> "UserAdminCreate":
        _validate_subrole(self.role, self.specialist_subrole)
        if (
            self.role is Role.DEMO_TOTAL
            and str(self.email).casefold() != "teste@ponte-saude.com.br"
        ):
            raise ValueError(
                "O perfil de demonstração total só pode ser atribuído à conta de teste autorizada."
            )
        return self


class UserAdminUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr | None = None
    full_name: str | None = Field(default=None, min_length=2, max_length=200)
    exercise_role: ExerciseRole | None = None
    password: str | None = Field(default=None, min_length=1, max_length=1024)


class UserRoleUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Role
    specialist_subrole: SpecialistSubrole | None = None

    @model_validator(mode="after")
    def validate_specialist_subrole(self) -> "UserRoleUpdate":
        _validate_subrole(self.role, self.specialist_subrole)
        return self


class UserStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_active: bool


def _validate_subrole(
    role: Role,
    specialist_subrole: SpecialistSubrole | None,
) -> None:
    if role is Role.ESPECIALISTA and specialist_subrole is None:
        raise ValueError("Especialista exige a definição de um subpapel.")
    if role is not Role.ESPECIALISTA and specialist_subrole is not None:
        raise ValueError("Subpapel só pode ser atribuído ao perfil Especialista.")


__all__ = [
    "ExerciseRole",
    "UserAdminCreate",
    "UserAdminUpdate",
    "UserPublic",
    "UserRoleUpdate",
    "UserStatusUpdate",
]
