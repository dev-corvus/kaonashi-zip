import hashlib
import json
import os
import re
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.exercicio import AuditEvent, EvidenceFile, ExerciseLog
from app.repositories.exercicio_repository import get_current_run
from app.services.exercicio_service import ROUND_TIMES, SCENARIO_LOGS, _initial_state

MAX_EVIDENCE_BYTES = 25 * 1024 * 1024
ALLOWED_EVIDENCE_TYPES = {
    ".csv": "text/csv",
    ".json": "application/json",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".log": "text/plain",
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".txt": "text/plain",
}


async def store_evidence(
    db: Session,
    actor_id: int,
    log_public_id: str,
    upload: UploadFile,
) -> dict[str, str | int]:
    run = get_current_run(db, _initial_state(), ROUND_TIMES, SCENARIO_LOGS)
    log = db.scalar(
        select(ExerciseLog).where(
            ExerciseLog.exercise_run_id == run.id,
            ExerciseLog.public_id == log_public_id,
        )
    )
    # Evidências só podem ser anexadas a logs da execução atual já alcançada.
    if log is None or log.round_number > run.current_round:
        raise HTTPException(status_code=404, detail="Log não encontrado.")
    exercise_log_id = log.id
    db.commit()

    original_filename = _safe_original_filename(upload.filename)
    extension = Path(original_filename).suffix.lower()
    media_type = ALLOWED_EVIDENCE_TYPES.get(extension)
    if media_type is None:
        raise HTTPException(
            status_code=415,
            detail="Formato não permitido. Use PDF, PNG, JPEG, TXT, LOG, CSV ou JSON.",
        )

    file_id = str(uuid4())
    storage_key = f"{file_id}{extension}"
    storage_root = Path(get_settings().evidence_storage_dir).resolve()
    storage_root.mkdir(parents=True, exist_ok=True)
    temporary_path = storage_root / f".{file_id}.upload"
    final_path = storage_root / storage_key
    digest = hashlib.sha256()
    size_bytes = 0

    try:
        with temporary_path.open("xb") as destination:
            while chunk := await upload.read(1024 * 1024):
                size_bytes += len(chunk)
                if size_bytes > MAX_EVIDENCE_BYTES:
                    raise HTTPException(
                        status_code=413,
                        detail="O arquivo excede o limite de 25 MB.",
                    )
                digest.update(chunk)
                destination.write(chunk)
        if size_bytes == 0:
            raise HTTPException(status_code=422, detail="O arquivo está vazio.")
        _validate_content(temporary_path, extension)
        os.replace(temporary_path, final_path)
    except HTTPException:
        temporary_path.unlink(missing_ok=True)
        raise
    except OSError as error:
        temporary_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=500,
            detail="Não foi possível salvar o arquivo de evidência.",
        ) from error

    evidence = EvidenceFile(
        id=file_id,
        exercise_log_id=exercise_log_id,
        storage_key=storage_key,
        original_filename=original_filename,
        content_type=media_type,
        size_bytes=size_bytes,
        sha256=digest.hexdigest(),
        uploaded_by_id=actor_id,
    )
    log = db.get(ExerciseLog, exercise_log_id)
    if log is None:
        final_path.unlink(missing_ok=True)
        raise HTTPException(status_code=404, detail="Log não encontrado.")
    log.evidence_preserved = True
    db.add(evidence)
    db.add(
        AuditEvent(
            actor_id=actor_id,
            action="evidence.upload",
            resource_type="evidence",
            resource_id=file_id,
            details={
                "log_id": log_public_id,
                "sha256": evidence.sha256,
                "size_bytes": size_bytes,
            },
        )
    )
    try:
        db.commit()
        db.refresh(evidence)
    except SQLAlchemyError:
        db.rollback()
        final_path.unlink(missing_ok=True)
        raise
    return evidence_to_public(evidence)


def get_evidence_file(
    db: Session,
    evidence_id: str,
    actor_id: int,
) -> tuple[EvidenceFile, Path]:
    evidence = db.get(EvidenceFile, evidence_id)
    if evidence is None:
        raise HTTPException(status_code=404, detail="Evidência não encontrada.")
    storage_root = Path(get_settings().evidence_storage_dir).resolve()
    file_path = (storage_root / evidence.storage_key).resolve()
    if file_path.parent != storage_root or not file_path.is_file():
        raise HTTPException(
            status_code=503,
            detail="O arquivo de evidência está indisponível no armazenamento.",
        )
    with file_path.open("rb") as source:
        actual_sha256 = hashlib.file_digest(source, "sha256").hexdigest()
    # A divergência de hash impede a entrega e fica registrada na trilha de auditoria.
    if actual_sha256 != evidence.sha256:
        db.add(
            AuditEvent(
                actor_id=actor_id,
                action="evidence.integrity_failure",
                resource_type="evidence",
                resource_id=evidence.id,
                details={
                    "expected_sha256": evidence.sha256,
                    "actual_sha256": actual_sha256,
                },
            )
        )
        db.commit()
        raise HTTPException(
            status_code=503,
            detail="A integridade do arquivo de evidência não pôde ser confirmada.",
        )
    db.add(
        AuditEvent(
            actor_id=actor_id,
            action="evidence.download",
            resource_type="evidence",
            resource_id=evidence.id,
            details={"sha256": evidence.sha256},
        )
    )
    db.commit()
    return evidence, file_path


def evidence_to_public(evidence: EvidenceFile) -> dict[str, str | int]:
    return {
        "id": evidence.id,
        "nome": evidence.original_filename,
        "tipo": evidence.content_type,
        "tamanho": evidence.size_bytes,
        "sha256": evidence.sha256,
        "enviadoEm": evidence.uploaded_at.isoformat(),
        "downloadUrl": f"/exercicios/evidencias/{evidence.id}",
    }


def _safe_original_filename(filename: str | None) -> str:
    if not filename:
        raise HTTPException(status_code=422, detail="Informe o nome do arquivo.")
    basename = filename.replace("\\", "/").rsplit("/", 1)[-1]
    safe_name = re.sub(r"[\x00-\x1f\x7f]", "", basename).strip()
    if not safe_name or len(safe_name) > 255:
        raise HTTPException(status_code=422, detail="Nome de arquivo inválido.")
    return safe_name


def _validate_content(path: Path, extension: str) -> None:
    with path.open("rb") as source:
        header = source.read(16)
    if extension == ".pdf" and not header.startswith(b"%PDF-"):
        raise HTTPException(status_code=415, detail="O conteúdo não corresponde a um PDF.")
    if extension == ".png" and not header.startswith(b"\x89PNG\r\n\x1a\n"):
        raise HTTPException(status_code=415, detail="O conteúdo não corresponde a uma imagem PNG.")
    if extension in {".jpg", ".jpeg"} and not header.startswith(b"\xff\xd8\xff"):
        raise HTTPException(status_code=415, detail="O conteúdo não corresponde a uma imagem JPEG.")
    if extension in {".txt", ".log", ".csv", ".json"}:
        try:
            content = path.read_text(encoding="utf-8-sig")
            if "\x00" in content:
                raise ValueError("NUL byte")
            if extension == ".json":
                json.loads(content)
        except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as error:
            raise HTTPException(
                status_code=415,
                detail="O conteúdo não corresponde ao formato de texto informado.",
            ) from error
