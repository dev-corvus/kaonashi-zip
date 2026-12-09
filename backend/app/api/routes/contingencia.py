from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import require_permission
from app.db.session import get_db
from app.schemas.auth import TokenPayload
from app.schemas.contingencia import ContingencyCreate
from app.services.exercicio_service import apply_action, read_state
from app.utils.enums import Permission

router = APIRouter()


def _contingency_state(state: dict) -> dict:
    return {
        "rodadaAtual": state["rodadaAtual"],
        "servicos": state["servicos"],
        "agendamentos": state["agendamentos"],
        "filaContingencia": state["filaContingencia"],
    }


@router.get("/")
def list_contingency(
    db: Session = Depends(get_db),
    _principal: TokenPayload = Depends(
        require_permission(Permission.APPOINTMENTS_CREATE)
    ),
) -> list[dict]:
    return read_state(db)["filaContingencia"]


@router.post("/", status_code=201)
def create_contingency(
    data: ContingencyCreate,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(
        require_permission(Permission.APPOINTMENTS_CREATE)
    ),
) -> dict:
    state = apply_action(
        db,
        int(principal.sub),
        "create_contingency",
        {"input": data.model_dump(mode="json")},
    )
    return {
        "item": state["filaContingencia"][0],
        "state": _contingency_state(state),
    }


@router.post("/{item_id}/confirmar")
def confirm_contingency(
    item_id: str,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(
        require_permission(Permission.APPOINTMENTS_UPDATE)
    ),
) -> dict:
    state = apply_action(
        db, int(principal.sub), "confirm_contingency", {"id": item_id}
    )
    return {"state": _contingency_state(state)}


@router.patch("/{item_id}/conciliacao")
def toggle_reconciliation(
    item_id: str,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(
        require_permission(Permission.APPOINTMENTS_UPDATE)
    ),
) -> dict:
    state = apply_action(
        db, int(principal.sub), "toggle_reconciliation", {"id": item_id}
    )
    return {"state": _contingency_state(state)}


@router.post("/{item_id}/conciliar")
def reconcile_contingency(
    item_id: str,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(
        require_permission(Permission.APPOINTMENTS_CREATE)
    ),
) -> dict:
    state = apply_action(
        db, int(principal.sub), "reconcile_contingency", {"id": item_id}
    )
    item = next(
        appointment
        for appointment in state["agendamentos"]
        if appointment.get("origemContingenciaId") == item_id
    )
    return {"item": item, "state": _contingency_state(state)}
