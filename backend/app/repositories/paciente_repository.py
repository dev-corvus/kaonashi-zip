from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.paciente import Patient


def get_patient_by_record_number(
    db: Session,
    medical_record_number: str,
) -> Patient | None:
    return db.scalar(
        select(Patient).where(
            Patient.medical_record_number == medical_record_number
        )
    )


def list_patients(
    db: Session,
    search: str | None = None,
    limit: int = 100,
) -> list[Patient]:
    statement = select(Patient).order_by(Patient.medical_record_number)
    if search:
        normalized = search.strip().upper()
        statement = statement.where(
            or_(
                Patient.medical_record_number.ilike(f"%{normalized}%"),
                Patient.initials.ilike(f"%{normalized}%"),
            )
        )
    return list(db.scalars(statement.limit(limit)))

