from copy import deepcopy
from datetime import date, datetime, time, timezone
from typing import Any

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.agendamento import Appointment
from app.models.contingencia import ContingencyRequest
from app.models.exercicio import (
    CorrectiveAction,
    ExerciseDecision,
    ExerciseLog,
    ExerciseRound,
    ExerciseRun,
    ExerciseRunControl,
    ExerciseTeamMember,
    ExerciseTimelineEvent,
    EvidenceFile,
    LegacyExerciseSnapshot,
    RecoveryCriterion,
)
from app.models.paciente import Patient


def get_current_run(
    db: Session,
    initial_state: dict[str, Any],
    round_times: dict[int, str],
    scenario_logs: list[dict[str, Any]],
) -> ExerciseRun:
    control = db.scalar(
        select(ExerciseRunControl)
        .where(ExerciseRunControl.id == 1)
        .with_for_update()
    )
    if control is None:
        control = ExerciseRunControl(id=1)
        db.add(control)
        db.flush()
    if control.active_run_id is not None:
        current = db.get(ExerciseRun, control.active_run_id)
        if current is not None and current.is_current:
            return current

    legacy = db.get(LegacyExerciseSnapshot, 1)
    if legacy is None:
        state = initial_state
    else:
        state = deepcopy(initial_state)
        state.update(legacy.payload)
        state["criteriosRetomada"] = {
            **initial_state["criteriosRetomada"],
            **legacy.payload.get("criteriosRetomada", {}),
        }
        state.setdefault("politicaNaoPagamento", True)
        existing_action_ids = {
            item.get("id") for item in state.get("acoesCorretivas", [])
        }
        state.setdefault("acoesCorretivas", [])
        state["acoesCorretivas"].extend(
            item
            for item in initial_state["acoesCorretivas"]
            if item["id"] not in existing_action_ids
        )
    run = _create_run(db, state, round_times, scenario_logs)
    control.active_run_id = run.id
    if legacy is not None:
        db.delete(legacy)
    db.flush()
    return run


def create_new_run(
    db: Session,
    current: ExerciseRun,
    initial_state: dict[str, Any],
    round_times: dict[int, str],
    scenario_logs: list[dict[str, Any]],
) -> ExerciseRun:
    control = db.scalar(
        select(ExerciseRunControl)
        .where(ExerciseRunControl.id == 1)
        .with_for_update()
    )
    if control is None:
        raise RuntimeError("O controle do exercício não foi inicializado.")
    current.is_current = False
    current.closed_at = datetime.now(timezone.utc)
    db.flush()
    run = _create_run(db, initial_state, round_times, scenario_logs)
    control.active_run_id = run.id
    db.flush()
    return run


def state_for_run(db: Session, run: ExerciseRun) -> dict[str, Any]:
    # Todas as consultas usam o identificador da execução para manter estados isolados.
    members = db.scalars(
        select(ExerciseTeamMember)
        .where(ExerciseTeamMember.exercise_run_id == run.id)
        .order_by(ExerciseTeamMember.id)
    )
    appointments = db.scalars(
        select(Appointment)
        .where(Appointment.exercise_run_id == run.id)
        .options(selectinload(Appointment.patient))
        .order_by(Appointment.exam_date, Appointment.appointment_time, Appointment.id)
    )
    contingencies = db.scalars(
        select(ContingencyRequest)
        .where(ContingencyRequest.exercise_run_id == run.id)
        .options(selectinload(ContingencyRequest.patient))
        .order_by(ContingencyRequest.created_at, ContingencyRequest.id)
    )
    dynamic_logs = db.scalars(
        select(ExerciseLog)
        .where(
            ExerciseLog.exercise_run_id == run.id,
            ExerciseLog.is_dynamic.is_(True),
        )
        .options(selectinload(ExerciseLog.evidence_files))
        .order_by(ExerciseLog.id)
    )
    decisions = db.scalars(
        select(ExerciseDecision)
        .where(ExerciseDecision.exercise_run_id == run.id)
        .order_by(ExerciseDecision.round_number)
    )
    timeline = db.scalars(
        select(ExerciseTimelineEvent)
        .where(ExerciseTimelineEvent.exercise_run_id == run.id)
        .order_by(ExerciseTimelineEvent.id)
    )
    improvements = db.scalars(
        select(CorrectiveAction)
        .where(CorrectiveAction.exercise_run_id == run.id)
        .order_by(CorrectiveAction.id)
    )
    criteria = db.scalars(
        select(RecoveryCriterion)
        .where(RecoveryCriterion.exercise_run_id == run.id)
    )
    evidence_ids = list(
        db.scalars(
            select(ExerciseLog.public_id)
            .join(EvidenceFile, EvidenceFile.exercise_log_id == ExerciseLog.id)
            .where(
                ExerciseLog.exercise_run_id == run.id,
            )
            .distinct()
        )
    )
    return {
        "rodadaAtual": run.current_round,
        "servicos": {
            "consulta": run.consultation_status,
            "agendamento": run.appointment_status,
            "contingencia": run.contingency_status,
            "notificacoes": run.notifications_status,
        },
        "papeis": [
            {"id": member.role_id, "nomeIntegrante": member.full_name}
            for member in members
        ],
        "agendamentos": [_appointment_to_dict(item) for item in appointments],
        "filaContingencia": [_contingency_to_dict(item) for item in contingencies],
        "logsAuditoria": [
            _log_to_dict(item, include_files=True) for item in dynamic_logs
        ],
        "evidenciasIds": evidence_ids,
        "decisoes": {
            str(item.round_number): _decision_to_dict(item) for item in decisions
        },
        "linhaTempo": [_timeline_to_dict(item) for item in timeline],
        "acoesCorretivas": [_improvement_to_dict(item) for item in improvements],
        "validacaoConsultaRodada4": run.read_only_validated,
        "criteriosRetomada": {
            criterion.criterion_id: criterion.completed for criterion in criteria
        },
        "politicaNaoPagamento": run.no_payment_policy,
    }


def persist_run_state(
    db: Session,
    run: ExerciseRun,
    state: dict[str, Any],
    round_times: dict[int, str],
) -> None:
    run.current_round = int(state["rodadaAtual"])
    services = state["servicos"]
    run.consultation_status = services["consulta"]
    run.appointment_status = services["agendamento"]
    run.contingency_status = services["contingencia"]
    run.notifications_status = services["notificacoes"]
    run.read_only_validated = bool(state["validacaoConsultaRodada4"])
    run.no_payment_policy = bool(state.get("politicaNaoPagamento", True))

    for member_data in state["papeis"]:
        member = db.scalar(
            select(ExerciseTeamMember).where(
                ExerciseTeamMember.exercise_run_id == run.id,
                ExerciseTeamMember.role_id == member_data["id"],
            )
        )
        if member is None:
            member = ExerciseTeamMember(
                exercise_run_id=run.id,
                role_id=member_data["id"],
                full_name=member_data["nomeIntegrante"],
            )
            db.add(member)
        else:
            member.full_name = member_data["nomeIntegrante"]

    for number, simulated_time in round_times.items():
        round_row = db.scalar(
            select(ExerciseRound).where(
                ExerciseRound.exercise_run_id == run.id,
                ExerciseRound.round_number == number,
            )
        )
        if round_row is None:
            round_row = ExerciseRound(
                exercise_run_id=run.id,
                round_number=number,
                simulation_time=simulated_time,
                status="pending",
            )
            db.add(round_row)
        round_row.status = (
            "active" if number == run.current_round
            else "completed" if number < run.current_round
            else "pending"
        )
        if number == run.current_round and round_row.started_at is None:
            round_row.started_at = datetime.now(timezone.utc)

    for criterion_id, completed in state["criteriosRetomada"].items():
        criterion = db.scalar(
            select(RecoveryCriterion).where(
                RecoveryCriterion.exercise_run_id == run.id,
                RecoveryCriterion.criterion_id == criterion_id,
            )
        )
        if criterion is None:
            criterion = RecoveryCriterion(
                exercise_run_id=run.id,
                criterion_id=criterion_id,
                completed=completed,
            )
            db.add(criterion)
        else:
            criterion.completed = bool(completed)

    for item in state["agendamentos"]:
        patient = _get_patient(db, item["pacienteId"])
        if item.get("pacienteIniciais") and patient.initials != item["pacienteIniciais"]:
            raise HTTPException(
                status_code=409,
                detail="As iniciais não correspondem ao prontuário selecionado.",
            )
        appointment = db.get(Appointment, item["id"])
        if appointment is None:
            appointment = Appointment(id=item["id"])
            db.add(appointment)
        appointment.exercise_run_id = run.id
        appointment.patient_id = patient.id
        appointment.exame = item["exame"]
        appointment.unidade = item["unidade"]
        appointment.exam_date = _parse_date(item["data"])
        appointment.appointment_time = _parse_time(item["horario"])
        appointment.prioridade = item["prioridade"]
        appointment.status_reserva = item["statusReserva"]
        appointment.status_confirmacao = item["statusConfirmacao"]
        appointment.observacao_confirmacao = item.get("observacaoConfirmacao")
        appointment.source_contingency_id = item.get("origemContingenciaId")

    db.flush()
    for item in state["filaContingencia"]:
        patient = _get_patient(db, item["pacienteId"])
        if item.get("pacienteIniciais") and patient.initials != item["pacienteIniciais"]:
            raise HTTPException(
                status_code=409,
                detail="As iniciais não correspondem ao prontuário selecionado.",
            )
        contingency = db.get(ContingencyRequest, item["id"])
        if contingency is None:
            contingency = ContingencyRequest(id=item["id"])
            db.add(contingency)
        contingency.exercise_run_id = run.id
        contingency.patient_id = patient.id
        contingency.exame = item["exame"]
        contingency.unidade = item["unidade"]
        contingency.request_date = _parse_date(item["data"])
        contingency.request_time = _parse_time(item["horario"])
        contingency.prioridade = item["prioridade"]
        contingency.responsavel_papel = item["responsavelPapel"]
        contingency.responsavel_nome = item["responsavelNome"]
        contingency.estado_reserva = item["estadoReserva"]
        contingency.marcado_para_conciliacao = bool(item["marcadoParaConciliacao"])
        contingency.observacoes = item.get("observacoes", "")
        contingency.created_simulated_at = item.get("criadoEm", "")
        contingency.created_by_id = item.get("criadoPorId")
        contingency.official_appointment_id = item.get("agendamentoOficialId")

    evidence_ids = set(state["evidenciasIds"])
    for existing_log in db.scalars(
        select(ExerciseLog).where(ExerciseLog.exercise_run_id == run.id)
    ):
        existing_log.evidence_preserved = existing_log.public_id in evidence_ids
    for log_data in [*state.get("scenarioLogs", []), *state["logsAuditoria"]]:
        existing = db.scalar(
            select(ExerciseLog).where(
                ExerciseLog.exercise_run_id == run.id,
                ExerciseLog.public_id == log_data["id"],
            )
        )
        if existing is None:
            existing = ExerciseLog(
                exercise_run_id=run.id,
                public_id=log_data["id"],
                round_number=int(log_data["rodada"]),
                timestamp=log_data["timestamp"],
                source=log_data["fonte"],
                severity=log_data["severidade"],
                host_or_service=log_data["hostOuServico"],
                unit=log_data["unidade"],
                summary=log_data["resumo"],
                technical_detail=log_data["detalheTecnico"],
                actor_or_account=log_data["atorOuConta"],
                artifact=log_data.get("artefato"),
                related_roles=log_data["papeisRelacionados"],
                is_dynamic=bool(log_data.get("origemDinamica")),
            )
            db.add(existing)
        existing.evidence_preserved = log_data["id"] in evidence_ids

    for round_key, decision_data in state["decisoes"].items():
        round_number = int(round_key)
        decision = db.scalar(
            select(ExerciseDecision).where(
                ExerciseDecision.exercise_run_id == run.id,
                ExerciseDecision.round_number == round_number,
            )
        )
        if decision is None:
            decision = ExerciseDecision(
                exercise_run_id=run.id,
                round_number=round_number,
                decision=decision_data["decisao"],
                justification=decision_data["justificativa"],
                responsible_role=decision_data["papelResponsavel"],
                communication=decision_data.get("comunicacao", ""),
                pending_items=decision_data.get("pendencias", ""),
                recorded_at=decision_data["registradoEm"],
                approval_status=decision_data.get("statusAprovacao", "pendente"),
                responsible_name=decision_data.get("responsavelConta", ""),
            )
            db.add(decision)
        decision.decision = decision_data["decisao"]
        decision.justification = decision_data["justificativa"]
        decision.responsible_role = decision_data["papelResponsavel"]
        decision.communication = decision_data.get("comunicacao", "")
        decision.pending_items = decision_data.get("pendencias", "")
        decision.recorded_at = decision_data["registradoEm"]
        decision.approval_status = decision_data.get("statusAprovacao", "pendente")
        decision.responsible_name = decision_data.get("responsavelConta", "")
        decision.approved_by = decision_data.get("aprovadoPor")
        decision.approved_at = _parse_datetime(decision_data.get("aprovadoEm"))
        decision.selected_backup = decision_data.get("copiaBackupSelecionada")
        decision.required_checks = decision_data.get("verificacoesExigidas")
        decision.post_backup_treatment = decision_data.get("tratamentoPosBackup")

    for item in state["linhaTempo"]:
        event = db.scalar(
            select(ExerciseTimelineEvent).where(
                ExerciseTimelineEvent.exercise_run_id == run.id,
                ExerciseTimelineEvent.public_id == item["id"],
            )
        )
        if event is None:
            event = ExerciseTimelineEvent(
                exercise_run_id=run.id,
                public_id=item["id"],
                round_number=int(item["rodada"]),
                simulated_time=item["horarioSimulado"],
                title=item["titulo"],
                description=item["descricao"],
                event_type=item["tipo"],
                related_role=item.get("papelRelacionado"),
            )
            db.add(event)
        else:
            event.round_number = int(item["rodada"])
            event.simulated_time = item["horarioSimulado"]
            event.title = item["titulo"]
            event.description = item["descricao"]
            event.event_type = item["tipo"]
            event.related_role = item.get("papelRelacionado")

    existing_actions = {
        item.public_id: item
        for item in db.scalars(
            select(CorrectiveAction).where(
                CorrectiveAction.exercise_run_id == run.id
            )
        )
    }
    state_action_ids = {item["id"] for item in state["acoesCorretivas"]}
    for public_id, action_row in existing_actions.items():
        if public_id not in state_action_ids:
            db.delete(action_row)
    for item in state["acoesCorretivas"]:
        action_row = existing_actions.get(item["id"])
        if action_row is None:
            action_row = CorrectiveAction(
                exercise_run_id=run.id,
                public_id=item["id"],
                description=item["descricao"],
                responsible_role=item["papelResponsavel"],
                deadline=item["prazo"],
                verification_method=item["formaVerificacao"],
                completed=bool(item["concluida"]),
            )
            db.add(action_row)
        else:
            action_row.description = item["descricao"]
            action_row.responsible_role = item["papelResponsavel"]
            action_row.deadline = item["prazo"]
            action_row.verification_method = item["formaVerificacao"]
            action_row.completed = bool(item["concluida"])

    db.flush()


def list_run_logs(db: Session, run: ExerciseRun) -> list[dict[str, Any]]:
    entries = db.scalars(
        select(ExerciseLog)
        .where(
            ExerciseLog.exercise_run_id == run.id,
            ExerciseLog.round_number <= run.current_round,
        )
        .options(selectinload(ExerciseLog.evidence_files))
        .order_by(ExerciseLog.round_number.desc(), ExerciseLog.id.desc())
    )
    return [_log_to_dict(item, include_files=True) for item in entries]


def _create_run(
    db: Session,
    state: dict[str, Any],
    round_times: dict[int, str],
    scenario_logs: list[dict[str, Any]],
) -> ExerciseRun:
    state = {
        **state,
        "agendamentos": [dict(item) for item in state["agendamentos"]],
        "filaContingencia": [dict(item) for item in state["filaContingencia"]],
    }
    services = state["servicos"]
    run = ExerciseRun(
        current_round=int(state["rodadaAtual"]),
        consultation_status=services["consulta"],
        appointment_status=services["agendamento"],
        contingency_status=services["contingencia"],
        notifications_status=services["notificacoes"],
        read_only_validated=bool(state["validacaoConsultaRodada4"]),
        no_payment_policy=bool(state.get("politicaNaoPagamento", True)),
        is_current=True,
    )
    db.add(run)
    db.flush()
    patient_records: dict[str, str] = {}
    for item in [*state["agendamentos"], *state["filaContingencia"]]:
        record_number = item["pacienteId"].strip().upper()
        patient_records.setdefault(
            record_number,
            item["pacienteIniciais"].strip().upper(),
        )
    for record_number, initials in patient_records.items():
        existing_patient = db.scalar(
            select(Patient).where(
                Patient.medical_record_number == record_number
            )
        )
        if existing_patient is None:
            db.add(
                Patient(
                    medical_record_number=record_number,
                    initials=initials,
                )
            )
    db.flush()
    for item in [*state["agendamentos"], *state["filaContingencia"]]:
        existing_patient = _get_patient(db, item["pacienteId"])
        item["pacienteIniciais"] = existing_patient.initials
        if db.get(Appointment, item["id"]) is not None:
            item["id"] = f"{item['id']}-R{run.id}"
        if db.get(ContingencyRequest, item["id"]) is not None:
            item["id"] = f"{item['id']}-R{run.id}"
    initial_state = dict(state)
    initial_state["scenarioLogs"] = scenario_logs
    persist_run_state(db, run, initial_state, round_times)
    return run


def _get_patient(db: Session, record_number: str) -> Patient:
    normalized = record_number.strip().upper()
    patient = db.scalar(
        select(Patient).where(Patient.medical_record_number == normalized)
    )
    if patient is None:
        raise HTTPException(
            status_code=422,
            detail="Paciente não cadastrado. Cadastre ou selecione um prontuário existente.",
        )
    return patient


def _appointment_to_dict(item: Appointment) -> dict[str, Any]:
    return {
        "id": item.id,
        "pacienteId": item.patient.medical_record_number,
        "pacienteIniciais": item.patient.initials,
        "exame": item.exame,
        "unidade": item.unidade,
        "data": item.exam_date.isoformat(),
        "horario": item.appointment_time.strftime("%H:%M"),
        "prioridade": item.prioridade,
        "statusReserva": item.status_reserva,
        "statusConfirmacao": item.status_confirmacao,
        "observacaoConfirmacao": item.observacao_confirmacao,
        "origemContingenciaId": item.source_contingency_id,
    }


def _contingency_to_dict(item: ContingencyRequest) -> dict[str, Any]:
    return {
        "id": item.id,
        "pacienteId": item.patient.medical_record_number,
        "pacienteIniciais": item.patient.initials,
        "exame": item.exame,
        "unidade": item.unidade,
        "data": item.request_date.isoformat(),
        "horario": item.request_time.strftime("%H:%M"),
        "prioridade": item.prioridade,
        "responsavelPapel": item.responsavel_papel,
        "responsavelNome": item.responsavel_nome,
        "estadoReserva": item.estado_reserva,
        "marcadoParaConciliacao": item.marcado_para_conciliacao,
        "observacoes": item.observacoes,
        "criadoEm": item.created_simulated_at,
        "agendamentoOficialId": item.official_appointment_id,
    }


def _log_to_dict(
    item: ExerciseLog,
    include_files: bool = False,
) -> dict[str, Any]:
    result: dict[str, Any] = {
        "id": item.public_id,
        "rodada": item.round_number,
        "timestamp": item.timestamp,
        "fonte": item.source,
        "severidade": item.severity,
        "hostOuServico": item.host_or_service,
        "unidade": item.unit,
        "resumo": item.summary,
        "detalheTecnico": item.technical_detail,
        "atorOuConta": item.actor_or_account,
        "artefato": item.artifact,
        "papeisRelacionados": item.related_roles or [],
        "evidenciaPreservada": (
            bool(item.evidence_files) if include_files else item.evidence_preserved
        ),
        "origemDinamica": item.is_dynamic,
    }
    if include_files:
        result["anexos"] = [
            {
                "id": file.id,
                "nome": file.original_filename,
                "tipo": file.content_type,
                "tamanho": file.size_bytes,
                "sha256": file.sha256,
                "enviadoEm": file.uploaded_at.isoformat(),
                "downloadUrl": f"/exercicios/evidencias/{file.id}",
            }
            for file in item.evidence_files
        ]
    return result


def _decision_to_dict(item: ExerciseDecision) -> dict[str, Any]:
    result: dict[str, Any] = {
        "rodada": item.round_number,
        "decisao": item.decision,
        "justificativa": item.justification,
        "papelResponsavel": item.responsible_role,
        "comunicacao": item.communication,
        "pendencias": item.pending_items,
        "registradoEm": item.recorded_at,
        "statusAprovacao": item.approval_status,
        "responsavelConta": item.responsible_name,
        "aprovadoPor": item.approved_by,
        "aprovadoEm": item.approved_at.isoformat() if item.approved_at else None,
    }
    if item.selected_backup is not None:
        result["copiaBackupSelecionada"] = item.selected_backup
    if item.required_checks is not None:
        result["verificacoesExigidas"] = item.required_checks
    if item.post_backup_treatment is not None:
        result["tratamentoPosBackup"] = item.post_backup_treatment
    return result


def _timeline_to_dict(item: ExerciseTimelineEvent) -> dict[str, Any]:
    return {
        "id": item.public_id,
        "rodada": item.round_number,
        "horarioSimulado": item.simulated_time,
        "titulo": item.title,
        "descricao": item.description,
        "tipo": item.event_type,
        "papelRelacionado": item.related_role,
    }


def _improvement_to_dict(item: CorrectiveAction) -> dict[str, Any]:
    return {
        "id": item.public_id,
        "descricao": item.description,
        "papelResponsavel": item.responsible_role,
        "prazo": item.deadline,
        "formaVerificacao": item.verification_method,
        "concluida": item.completed,
    }


def _parse_date(value: str | date) -> date:
    return value if isinstance(value, date) else date.fromisoformat(value)


def _parse_time(value: str | time) -> time:
    return value if isinstance(value, time) else time.fromisoformat(value)


def _parse_datetime(value: str | datetime | None) -> datetime | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value
    return datetime.fromisoformat(value.replace("Z", "+00:00"))

