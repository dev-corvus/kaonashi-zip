from typing import Any

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session
from starlette.responses import FileResponse

from app.core.dependencies import (
    deny_undocumented_operation,
    ensure_permission,
    get_current_principal,
    require_any_permission,
)
from app.db.session import get_db
from app.schemas.auth import TokenPayload
from app.schemas.exercicio import ExerciseAction
from app.services.exercicio_service import apply_action, read_exercise_logs, read_state
from app.services.evidence_service import get_evidence_file, store_evidence
from app.utils.enums import Permission
from app.utils.permissions import has_permission

router = APIRouter()

ACTION_PERMISSIONS = {
    "set_member_name": Permission.EXERCISE_FACILITATE,
    "advance_round": Permission.EXERCISE_FACILITATE,
    "reset": Permission.EXERCISE_FACILITATE,
    "activate_contingency": Permission.CONTINGENCY_ACTIVATE,
    "validate_read_only": Permission.PRODUCTION_AUTHORIZE_RETURN,
    "set_recovery_criterion": Permission.RECOVERY_TRACK,
    "toggle_notifications": Permission.RECOVERY_UPDATE_TECH,
    "save_decision": Permission.DECISIONS_CREATE,
    "approve_decision": Permission.DECISIONS_APPROVE,
    "add_improvement": Permission.CORRECTIVE_ACTIONS_MANAGE,
    "toggle_improvement": Permission.CORRECTIVE_ACTIONS_MANAGE,
    "remove_improvement": Permission.CORRECTIVE_ACTIONS_MANAGE,
}


def project_exercise_state(
    state: dict[str, Any],
    principal: TokenPayload,
) -> dict[str, Any]:
    if not has_permission(
        principal.role,
        Permission.EXERCISE_READ,
        principal.specialist_subrole,
    ):
        limited_state = {
            "rodadaAtual": state["rodadaAtual"],
            "servicos": state["servicos"],
        }
        if has_permission(
            principal.role,
            Permission.APPOINTMENTS_READ,
            principal.specialist_subrole,
        ):
            limited_state["agendamentos"] = state["agendamentos"]
        if has_permission(
            principal.role,
            Permission.APPOINTMENTS_CREATE,
            principal.specialist_subrole,
        ):
            limited_state["filaContingencia"] = state["filaContingencia"]
        return limited_state

    visible_state = dict(state)
    if not has_permission(
        principal.role,
        Permission.APPOINTMENTS_READ,
        principal.specialist_subrole,
    ):
        visible_state.pop("agendamentos", None)
    if not has_permission(
        principal.role,
        Permission.APPOINTMENTS_CREATE,
        principal.specialist_subrole,
    ):
        visible_state.pop("filaContingencia", None)
    if not has_permission(
        principal.role,
        Permission.DECISIONS_CREATE,
        principal.specialist_subrole,
    ) and not has_permission(
        principal.role,
        Permission.DECISIONS_APPROVE,
        principal.specialist_subrole,
    ):
        visible_state.pop("decisoes", None)
    if not has_permission(
        principal.role,
        Permission.CORRECTIVE_ACTIONS_MANAGE,
        principal.specialist_subrole,
    ):
        visible_state.pop("acoesCorretivas", None)

    if not has_permission(
        principal.role,
        Permission.LOGS_READ,
        principal.specialist_subrole,
    ):
        visible_state.pop("logsAuditoria", None)
    if not has_permission(
        principal.role,
        Permission.EVIDENCE_CREATE,
        principal.specialist_subrole,
    ):
        visible_state.pop("evidenciasIds", None)
    if not (
        has_permission(
            principal.role,
            Permission.RECOVERY_TRACK,
            principal.specialist_subrole,
        )
        or has_permission(
            principal.role,
            Permission.PRODUCTION_AUTHORIZE_RETURN,
            principal.specialist_subrole,
        )
    ):
        visible_state.pop("criteriosRetomada", None)
    return visible_state


@router.get("/estado")
def get_exercise_state(
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(
        require_any_permission(
            Permission.EXERCISE_READ,
            Permission.EXERCISE_READ_LIMITED,
        )
    ),
) -> dict:
    return project_exercise_state(read_state(db), principal)


@router.get("/logs")
def get_exercise_logs(
    db: Session = Depends(get_db),
    _principal: TokenPayload = Depends(require_any_permission(Permission.LOGS_READ)),
) -> list[dict[str, Any]]:
    return read_exercise_logs(db)


@router.post("/logs/{log_id}/evidencias", status_code=201)
async def upload_exercise_evidence(
    log_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(get_current_principal),
) -> dict[str, str | int]:
    ensure_permission(principal, Permission.EVIDENCE_CREATE)
    return await store_evidence(db, int(principal.sub), log_id, file)


@router.get("/evidencias/{evidence_id}")
def download_exercise_evidence(
    evidence_id: str,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(
        require_any_permission(Permission.LOGS_READ)
    ),
) -> FileResponse:
    evidence, path = get_evidence_file(
        db,
        evidence_id,
        int(principal.sub),
    )
    return FileResponse(
        path,
        media_type=evidence.content_type,
        filename=evidence.original_filename,
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.post("/acoes")
def exercise_action(
    action: ExerciseAction,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(get_current_principal),
) -> dict:
    permission = ACTION_PERMISSIONS.get(action.action)
    if permission is None:
        deny_undocumented_operation()
    ensure_permission(principal, permission)
    try:
        state = apply_action(db, int(principal.sub), action.action, action.payload)
        return project_exercise_state(state, principal)
    except (KeyError, TypeError, ValueError) as error:
        raise HTTPException(status_code=422, detail="Dados inválidos para esta ação.") from error

