from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.dependencies import (
    ensure_permission,
    get_current_principal,
    require_permission,
)
from app.db.session import get_db
from app.schemas.auth import TokenPayload
from app.schemas.paciente import PatientCreate, PatientPublic, PatientUpdate
from app.services.paciente_service import (
    create_patient,
    list_patients,
    patient_to_public,
    update_patient,
)
from app.utils.enums import Permission

router = APIRouter()


@router.get("/", response_model=list[PatientPublic])
def get_patients(
    busca: str = Query(min_length=2, max_length=80),
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(
        require_permission(Permission.APPOINTMENTS_READ)
    ),
) -> list[dict[str, int | str]]:
    return [
        patient_to_public(patient)
        for patient in list_patients(db, busca, int(principal.sub))
    ]


@router.post("/", response_model=PatientPublic, status_code=201)
def post_patient(
    data: PatientCreate,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(get_current_principal),
) -> dict[str, int | str]:
    ensure_permission(principal, Permission.APPOINTMENTS_CREATE)
    try:
        patient = create_patient(db, data, int(principal.sub))
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Esse número de prontuário já está cadastrado. Busque e selecione o paciente existente.",
        ) from None
    return patient_to_public(patient)


@router.patch("/{patient_id}", response_model=PatientPublic)
def patch_patient(
    patient_id: int,
    data: PatientUpdate,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(get_current_principal),
) -> dict[str, int | str]:
    ensure_permission(principal, Permission.APPOINTMENTS_UPDATE)
    return patient_to_public(
        update_patient(db, patient_id, data, int(principal.sub))
    )

