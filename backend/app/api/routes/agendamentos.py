from fastapi import APIRouter
from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import (
    ensure_permission,
    get_current_principal,
    require_permission,
)
from app.db.session import get_db
from app.schemas.agendamento import AppointmentCreate, AppointmentUpdate
from app.schemas.auth import TokenPayload
from app.services.exercicio_service import apply_action, read_state
from app.utils.enums import Permission

router = APIRouter()


@router.get("/")
def list_appointments(
    db: Session = Depends(get_db),
    _principal: TokenPayload = Depends(require_permission(Permission.APPOINTMENTS_READ)),
) -> list[dict]:
    return read_state(db)["agendamentos"]


@router.post("/", status_code=201)
def create_appointment(
    data: AppointmentCreate,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(require_permission(Permission.APPOINTMENTS_CREATE)),
) -> dict:
    state = apply_action(db, int(principal.sub), "create_appointment", {"input": data.model_dump(mode="json")})
    item = next(
        (
            appointment
            for appointment in state["agendamentos"]
            if appointment["unidade"] == data.unidade
            and appointment["data"] == data.data.isoformat()
            and appointment["horario"] == data.horario
            and appointment["pacienteId"] == data.pacienteId.strip().upper()
            and appointment["exame"] == data.exame
            and appointment["statusReserva"] == "Confirmado"
        ),
        None,
    )
    if item is None:
        raise RuntimeError("O agendamento criado não foi encontrado no estado persistido.")
    return {"item": item}


@router.patch("/{appointment_id}")
def update_appointment(
    appointment_id: str,
    data: AppointmentUpdate,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(get_current_principal),
) -> dict:
    changes = data.model_dump(mode="json", exclude_unset=True, exclude_none=True)
    if not changes:
        raise HTTPException(status_code=422, detail="Informe ao menos um campo para atualizar.")
    if changes.get("statusReserva") == "Cancelado":
        ensure_permission(principal, Permission.APPOINTMENTS_CANCEL)
        if len(changes) > 1:
            ensure_permission(principal, Permission.APPOINTMENTS_UPDATE)
    else:
        ensure_permission(principal, Permission.APPOINTMENTS_UPDATE)
    state = apply_action(
        db, int(principal.sub), "update_appointment",
        {"id": appointment_id, "changes": changes},
    )
    return {
        "item": next(
            item for item in state["agendamentos"] if item["id"] == appointment_id
        )
    }

