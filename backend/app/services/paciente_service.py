from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.exercicio import AuditEvent
from app.models.paciente import Patient
from app.repositories.paciente_repository import (
    get_patient_by_record_number,
    list_patients as repository_list_patients,
)
from app.schemas.paciente import PatientCreate, PatientUpdate


def list_patients(
    db: Session,
    search: str,
    actor_id: int,
) -> list[Patient]:
    patients = repository_list_patients(db, search)
    if patients:
        for patient in patients:
            _audit(db, actor_id, "patient.read", patient.id)
    else:
        db.add(
            AuditEvent(
                actor_id=actor_id,
                action="patient.search",
                resource_type="patient",
                details={"result_count": 0},
            )
        )
    db.commit()
    return patients


def create_patient(
    db: Session,
    data: PatientCreate,
    actor_id: int,
) -> Patient:
    existing = get_patient_by_record_number(db, data.pacienteId)
    if existing is not None:
        raise HTTPException(
            status_code=409,
            detail="Esse número de prontuário já está cadastrado. Busque e selecione o paciente existente.",
        )
    patient = Patient(
        medical_record_number=data.pacienteId,
        initials=data.pacienteIniciais,
    )
    db.add(patient)
    db.flush()
    _audit(db, actor_id, "patient.create", patient.id, ["initials"])
    db.commit()
    db.refresh(patient)
    return patient


def update_patient(
    db: Session,
    patient_id: int,
    data: PatientUpdate,
    actor_id: int,
) -> Patient:
    patient = db.get(Patient, patient_id)
    if patient is None:
        raise HTTPException(status_code=404, detail="Paciente não encontrado.")
    if patient.initials != data.pacienteIniciais:
        patient.initials = data.pacienteIniciais
        _audit(db, actor_id, "patient.update", patient.id, ["initials"])
        db.commit()
        db.refresh(patient)
    return patient


def patient_to_public(patient: Patient) -> dict[str, int | str]:
    return {
        "id": patient.id,
        "pacienteId": patient.medical_record_number,
        "pacienteIniciais": patient.initials,
    }


def _audit(
    db: Session,
    actor_id: int,
    action: str,
    patient_id: int,
    changed_fields: list[str] | None = None,
) -> None:
    db.add(
        AuditEvent(
            actor_id=actor_id,
            action=action,
            resource_type="patient",
            resource_id=str(patient_id),
            details={"changed_fields": changed_fields or []},
        )
    )
