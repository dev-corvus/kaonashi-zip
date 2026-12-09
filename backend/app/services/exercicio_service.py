from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.exercicio import AuditEvent
from app.models.usuario import User
from app.repositories.exercicio_repository import (
    create_new_run,
    get_current_run,
    list_run_logs,
    persist_run_state,
    state_for_run,
)


def _initial_state() -> dict[str, Any]:
    """Cria o cenário inicial com dados fictícios, sem dados reais de pacientes."""
    appointments = [
        ("1001", "4082", "M.S.O.", "Ressonância Magnética", "Unidade Centro", "2026-12-03", "08:00", "Prioritário"),
        ("1002", "4119", "J.R.A.", "Tomografia Computadorizada", "Unidade Jardins", "2026-12-03", "08:30", "Urgente"),
        ("1003", "4150", "A.C.F.", "Ecocardiograma Doppler", "Unidade Centro", "2026-12-03", "09:00", "Prioritário"),
        ("1004", "4188", "R.P.L.", "Ultrassonografia Obstétrica", "Unidade Pinheiros", "2026-12-03", "09:30", "Rotina"),
        ("1005", "4204", "C.M.B.", "Mamografia Digital", "Unidade Santana", "2026-12-03", "10:00", "Rotina"),
        ("1006", "4231", "F.T.N.", "Endoscopia Digestiva", "Unidade Jardins", "2026-12-03", "10:30", "Urgente"),
        ("1007", "4267", "L.V.S.", "Raio-X Tórax", "Unidade Pinheiros", "2026-12-03", "11:30", "Rotina"),
        ("1008", "4290", "E.G.M.", "Ressonância Magnética", "Unidade Centro", "2026-12-04", "08:30", "Prioritário"),
        ("1009", "4312", "H.D.K.", "Eletrocardiograma", "Unidade Santana", "2026-12-04", "10:00", "Rotina"),
    ]
    initial_appointments = [
        {
            "id": f"AGD-{id_}", "pacienteId": f"PAC-{patient}", "pacienteIniciais": initials,
            "exame": exam, "unidade": unit, "data": date, "horario": time, "prioridade": priority,
            "statusReserva": "Aguardando confirmação" if id_ == "1006" else "Confirmado",
            "statusConfirmacao": "Pendente (notificações offline)" if id_ == "1006" else "Automática enviada",
        }
        for id_, patient, initials, exam, unit, date, time, priority in appointments
    ]
    return {
        "rodadaAtual": 0,
        "servicos": {"consulta": "disponivel", "agendamento": "disponivel",
                     "contingencia": "inativa", "notificacoes": "disponivel"},
        "papeis": [
            {"id": "ir_lead", "nomeIntegrante": "Integrante 1 (IR Lead)"},
            {"id": "soc_csirt", "nomeIntegrante": "Integrante 2 (SOC / CSIRT)"},
            {"id": "infra_ti", "nomeIntegrante": "Integrante 3 (Infra / TI)"},
            {"id": "continuidade", "nomeIntegrante": "Integrante 4 (Continuidade)"},
            {"id": "grc", "nomeIntegrante": "Integrante 5 (Sistemas / GRC)"},
        ],
        "agendamentos": initial_appointments,
        "filaContingencia": [],
        "logsAuditoria": [],
        "evidenciasIds": [],
        "decisoes": {},
        "linhaTempo": [{
            "id": "TL-001", "rodada": 0, "horarioSimulado": "07h30",
            "titulo": "Preparação — Operação normal",
            "descricao": "A central abre com a Agenda disponível; o exercício usa somente dados fictícios.",
            "tipo": "cenario",
        }],
        "acoesCorretivas": [
            {"id": "ACT-01", "descricao": "Implantar MFA obrigatório na VPN e restringir o logon interativo da conta svc_backup_sync.",
             "papelResponsavel": "infra_ti", "prazo": "10/12/2026",
             "formaVerificacao": "Auditoria das políticas no AD e teste de bloqueio de acesso sem MFA.", "concluida": False},
            {"id": "ACT-02", "descricao": "Criar regra de bloqueio automático no EDR para exclusão de cópias de sombra por vssadmin.",
             "papelResponsavel": "soc_csirt", "prazo": "08/12/2026",
             "formaVerificacao": "Simulação controlada em host de homologação e registro do bloqueio no SIEM.", "concluida": False},
            {"id": "ACT-03", "descricao": "Formalizar protocolo impresso e digital para conciliação da fila entre recepção e central.",
             "papelResponsavel": "continuidade", "prazo": "15/12/2026",
             "formaVerificacao": "Teste simulado de conciliação com as unidades Centro e Jardins.", "concluida": False},
            {"id": "ACT-04", "descricao": "Bloquear SMB (445/TCP) entre datacenter e unidades por padrão e inventariar todas as estações com acesso ao domínio.",
             "papelResponsavel": "infra_ti", "prazo": "17/12/2026",
             "formaVerificacao": "Teste de conexão SMB a partir de SRV-AGD-01 e conferência do inventário com o AD.", "concluida": False},
        ],
        "validacaoConsultaRodada4": False,
        "criteriosRetomada": {
            "vetor_fechado": False,
            "atacante_fora": False,
            "identidade_limpa": False,
            "evidencias_preservadas": False,
            "backup_verificado": False,
            "ambiente_novo": False,
            "monitoramento_ativo": False,
            "validacao_negocio": False,
        },
        "politicaNaoPagamento": True,
    }


ROUND_TIMES = {
    0: "07h30",
    1: "08h00 (T+0)",
    2: "08h30 (T+30min)",
    3: "09h15 (T+1h15)",
    4: "11h00 (T+3h)",
}

ROUND_SCENARIO_EVENTS: dict[int, list[tuple[str, str, str]]] = {
    1: [
        ("07h58", "Logon interativo da conta de backup", "A conta svc_backup_sync usa token legado sem MFA para acessar SRV-AGD-01 a partir da estação ADM-TEMP-09."),
        ("08h00", "Agenda indisponível e ransomware identificado", "A Agenda é cifrada; consulta, criação de reservas e notificações ficam indisponíveis. A nota de resgate é preservada."),
        ("08h20", "Incidente classificado como S1", "A IR Lead mantém a severidade S1, aciona o comitê e inicia o registro do incidente fora do domínio comprometido."),
    ],
    2: [
        ("08h17", "Movimento lateral por SMB detectado", "O firewall registra tráfego SMB (445/TCP) de SRV-AGD-01 para as aplicações das unidades Centro e Jardins; a meta era bloquear até 08h15."),
        ("08h26", "Centro e Jardins atingidas", "Os dois endpoints exibem a extensão .kaonashi; Pinheiros e Santana são isoladas preventivamente."),
        ("08h30", "Contingência manual ativada", "A fila manual para exames prioritários é ativada 30 minutos após a detecção, dentro do RTO de 30 minutos."),
        ("08h32", "Bloqueio SMB realizado com atraso", "O bloqueio ocorre em T+32 min, 17 minutos após a meta de T+15 min e depois da criptografia em Centro e Jardins."),
        ("08h33", "Endpoints das unidades isolados", "UNID-CEN-APP01 e UNID-JRD-APP02 são isoladas; Pinheiros e Santana permanecem em isolamento preventivo."),
        ("08h45", "Orientação enviada às recepções", "Centro e Jardins recebem instruções para etiquetas manuais e confirmação por telefone."),
        ("08h34", "Solicitação prioritária CTG-201 registrada", "Exame urgente da Unidade Centro entra na fila manual para conciliação."),
        ("08h41", "Vaga prioritária CTG-202 confirmada", "A Unidade Jardins confirma a vaga por telefone antes de avisar a paciente."),
    ],
    3: [
        ("09h12", "Alerta do backup das 06h00 investigado", "O alerta de escrita em staging não foi analisado antes; o snapshot das 06h00 é preservado para investigação."),
        ("09h14", "Snapshot das 22h00 validado", "A cópia de 02/12 às 22h00 tem hash íntegro e varredura limpa; é anterior ao acesso inicial das 02h18."),
        ("09h15", "Backup suspeito e severidade S1", "O snapshot das 06h00 é retirado do plano de restauração e preservado como evidência."),
        ("09h22", "Cópias comparadas", "A equipe compara os snapshots das 06h00 e das 22h00 e seleciona a cópia íntegra das 22h00."),
        ("09h35", "Restauração em quarentena iniciada", "A restauração usa a cópia íntegra de 02/12 às 22h00; a perda estimada de 10 horas está dentro do RPO de 12 horas."),
        ("09h45", "Alterações pós-backup mapeadas", "Os 18 agendamentos ou alterações feitos depois das 22h00 são registrados para conciliação com a fila manual."),
    ],
    4: [
        ("10h52", "Restauração limpa concluída em quarentena", "A cópia das 22h00 passa pela varredura e permanece em modo somente leitura até a validação."),
        ("10h59", "Notificações seguem isoladas", "O gateway aguarda a rotação das chaves SMTP e API; não se reativam notificações antes da validação."),
        ("11h00", "Consulta liberada em somente leitura", "A liberação ocorre em T+3h, dentro do RTO de 4 horas. A criação de reservas aguarda a conciliação da fila de contingência."),
    ],
}

SCENARIO_LOGS: list[dict[str, Any]] = [
    {"id": "LOG-001", "rodada": 0, "timestamp": "07h30", "fonte": "Backup/VSS", "severidade": "Alerta", "hostOuServico": "Job do snapshot das 06h00", "unidade": "Datacenter", "resumo": "Job das 06h00 concluído com alerta de escrita em staging.", "detalheTecnico": "A Agenda está saudável; o alerta do backup ainda não foi investigado.", "atorOuConta": "Monitoramento", "papeisRelacionados": ["infra_ti", "soc_csirt"]},
    {"id": "LOG-101", "rodada": 1, "timestamp": "07h58", "fonte": "Rede/AD", "severidade": "Crítico", "hostOuServico": "SRV-AGD-01", "unidade": "Datacenter", "resumo": "svc_backup_sync faz logon interativo a partir de ADM-TEMP-09.", "detalheTecnico": "Conta de serviço usa token legado de VPN sem MFA.", "atorOuConta": "svc_backup_sync", "papeisRelacionados": ["soc_csirt", "infra_ti"]},
    {"id": "LOG-102", "rodada": 1, "timestamp": "08h00", "fonte": "Aplicação/Agenda", "severidade": "Crítico", "hostOuServico": "SRV-AGD-01 / Agenda", "unidade": "Central", "resumo": "Agenda exibe Sistema indisponível e a nota LEIA_KAONASHI.txt é localizada.", "detalheTecnico": "Arquivos foram cifrados; consulta, criação de reservas e notificações ficam indisponíveis.", "atorOuConta": "Recepção", "papeisRelacionados": ["continuidade", "soc_csirt"]},
    {"id": "LOG-103", "rodada": 1, "timestamp": "08h20", "fonte": "Auditoria", "severidade": "Crítico", "hostOuServico": "Sala de crise S1", "unidade": "Gestão", "resumo": "Incidente classificado como S1 e comitê acionado.", "detalheTecnico": "Canal de coordenação fora do domínio comprometido; comunicação externa permanece em rascunho.", "atorOuConta": "IR Lead", "papeisRelacionados": ["ir_lead", "grc"]},
    {"id": "LOG-201", "rodada": 2, "timestamp": "08h17", "fonte": "Rede/AD", "severidade": "Crítico", "hostOuServico": "SMB 445/TCP", "unidade": "Centro e Jardins", "resumo": "Firewall registra movimento lateral a partir de SRV-AGD-01.", "detalheTecnico": "A meta de bloqueio era 08h15 (T+15 min); o bloqueio efetivo ocorre às 08h32.", "atorOuConta": "Firewall", "papeisRelacionados": ["soc_csirt", "infra_ti"]},
    {"id": "LOG-202", "rodada": 2, "timestamp": "08h26", "fonte": "EDR/SIEM", "severidade": "Crítico", "hostOuServico": "UNID-CEN-APP01 / UNID-JRD-APP02", "unidade": "Centro e Jardins", "resumo": "Endpoints das duas unidades exibem a extensão .kaonashi.", "detalheTecnico": "Pinheiros e Santana são isoladas preventivamente; Centro e Jardins já foram atingidas.", "atorOuConta": "EDR", "papeisRelacionados": ["soc_csirt", "infra_ti"]},
    {"id": "LOG-203", "rodada": 2, "timestamp": "08h30", "fonte": "Aplicação/Agenda", "severidade": "Alerta", "hostOuServico": "Fila de contingência", "unidade": "Quatro unidades", "resumo": "Contingência manual ativada para exames prioritários.", "detalheTecnico": "Ativação em T+30 min, dentro do RTO de 30 minutos; três exames prioritários estão represados.", "atorOuConta": "IR Lead e Continuidade", "papeisRelacionados": ["ir_lead", "continuidade"]},
    {"id": "LOG-204", "rodada": 2, "timestamp": "08h32", "fonte": "Rede/AD", "severidade": "Alerta", "hostOuServico": "SMB 445/TCP", "unidade": "Datacenter e unidades", "resumo": "Tráfego SMB bloqueado após o prazo de T+15 min.", "detalheTecnico": "Bloqueio em T+32 min; a contenção tardia permitiu a criptografia em Centro e Jardins.", "atorOuConta": "Infra / TI", "papeisRelacionados": ["infra_ti", "soc_csirt"]},
    {"id": "LOG-205", "rodada": 2, "timestamp": "08h33", "fonte": "Rede/AD", "severidade": "Info", "hostOuServico": "Aplicações das unidades", "unidade": "Quatro unidades", "resumo": "Centro e Jardins isoladas; Pinheiros e Santana seguem isoladas por precaução.", "detalheTecnico": "As duas primeiras unidades sofreram criptografia; as demais foram contidas preventivamente.", "atorOuConta": "Infra / TI", "papeisRelacionados": ["infra_ti", "continuidade"]},
    {"id": "LOG-301", "rodada": 3, "timestamp": "09h12", "fonte": "Backup/VSS", "severidade": "Alerta", "hostOuServico": "Snapshot das 06h00", "unidade": "Cofre de backup", "resumo": "Alerta de escrita em staging investigado após o início do incidente.", "detalheTecnico": "O snapshot das 06h00 é preservado como evidência e não deve ser restaurado.", "atorOuConta": "Infra / TI", "papeisRelacionados": ["infra_ti", "soc_csirt"]},
    {"id": "LOG-302", "rodada": 3, "timestamp": "09h14", "fonte": "Backup/VSS", "severidade": "Info", "hostOuServico": "Snapshot de 02/12 às 22h00", "unidade": "Cofre de backup", "resumo": "Cópia das 22h00 validada com hash íntegro e varredura limpa.", "detalheTecnico": "Cópia anterior ao acesso inicial das 02h18; perda estimada de 10 horas, dentro do RPO de 12 horas.", "atorOuConta": "Infra / TI e SOC / CSIRT", "papeisRelacionados": ["infra_ti", "soc_csirt"]},
    {"id": "LOG-303", "rodada": 3, "timestamp": "09h15", "fonte": "Rede/AD", "severidade": "Crítico", "hostOuServico": "VPN / svc_backup_sync", "unidade": "Acesso remoto", "resumo": "Acesso inicial às 02h18 confirmado como vetor de entrada.", "detalheTecnico": "VPN com token legado sem MFA; loader kaonashi_upd.exe criado às 05h42 contaminou o snapshot das 06h00.", "atorOuConta": "SOC / CSIRT", "papeisRelacionados": ["soc_csirt", "infra_ti"]},
    {"id": "LOG-304", "rodada": 3, "timestamp": "09h22", "fonte": "Backup/VSS", "severidade": "Alerta", "hostOuServico": "Snapshots das 06h00 e 22h00", "unidade": "Cofre de backup", "resumo": "Hashes e integridade das cópias comparados.", "detalheTecnico": "Snapshot das 06h00 retirado do plano de restauração; cópia de 02/12 às 22h00 selecionada.", "atorOuConta": "SOC / CSIRT", "papeisRelacionados": ["soc_csirt", "infra_ti"]},
    {"id": "LOG-305", "rodada": 3, "timestamp": "09h35", "fonte": "Backup/VSS", "severidade": "Info", "hostOuServico": "Agenda", "unidade": "Quarentena", "resumo": "Restauração iniciada em ambiente isolado.", "detalheTecnico": "A cópia das 22h00 é a mais recente íntegra anterior à intrusão; a cópia offline de 01/12 às 22h00 é o plano alternativo.", "atorOuConta": "Infra / TI", "papeisRelacionados": ["infra_ti"]},
    {"id": "LOG-306", "rodada": 3, "timestamp": "09h45", "fonte": "Aplicação/Agenda", "severidade": "Info", "hostOuServico": "Fila de contingência", "unidade": "Central e unidades", "resumo": "18 agendamentos ou alterações pós-backup mapeados para conciliação.", "detalheTecnico": "Reservas posteriores a 02/12 às 22h00 serão comparadas com a fila manual antes de liberar novas criações.", "atorOuConta": "Sistemas / GRC", "papeisRelacionados": ["grc", "continuidade"]},
    {"id": "LOG-401", "rodada": 4, "timestamp": "10h52", "fonte": "Backup/VSS", "severidade": "Info", "hostOuServico": "Agenda restaurada", "unidade": "Quarentena", "resumo": "Restauração da cópia das 22h00 concluída com varredura limpa.", "detalheTecnico": "Ambiente permanece em somente leitura até validação e autorização da IR Lead.", "atorOuConta": "Infra / TI", "papeisRelacionados": ["infra_ti", "ir_lead"]},
    {"id": "LOG-402", "rodada": 4, "timestamp": "10h59", "fonte": "Auditoria", "severidade": "Info", "hostOuServico": "Gateway de notificações", "unidade": "Central", "resumo": "Notificações continuam isoladas até a rotação das chaves SMTP e API.", "detalheTecnico": "Não reativar notificações antes da troca e validação das credenciais.", "atorOuConta": "Infra / TI", "papeisRelacionados": ["infra_ti", "soc_csirt"]},
    {"id": "LOG-403", "rodada": 4, "timestamp": "11h00", "fonte": "Aplicação/Agenda", "severidade": "Info", "hostOuServico": "Consulta da Agenda", "unidade": "Central", "resumo": "Consulta liberada em somente leitura em T+3h.", "detalheTecnico": "Retorno dentro do RTO de 4 horas; criação de reservas segue condicionada à conciliação da fila.", "atorOuConta": "IR Lead", "papeisRelacionados": ["ir_lead", "continuidade", "grc"]},
]


def read_state(db: Session) -> dict[str, Any]:
    run = get_current_run(db, _initial_state(), ROUND_TIMES, SCENARIO_LOGS)
    state = state_for_run(db, run)
    db.commit()
    return state


def read_exercise_logs(db: Session) -> list[dict[str, Any]]:
    run = get_current_run(db, _initial_state(), ROUND_TIMES, SCENARIO_LOGS)
    logs = list_run_logs(db, run)
    db.commit()
    return logs


def _append_audit(
    db: Session,
    actor_id: int,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    details: dict[str, Any] | None = None,
) -> None:
    db.add(AuditEvent(
        actor_id=actor_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details=details or {},
    ))


def _services_for_round(state: dict[str, Any], round_number: int) -> None:
    services = state["servicos"]
    pending = sum(item["estadoReserva"] != "Conciliado" for item in state["filaContingencia"])
    contingency = services["contingencia"]
    if round_number == 0:
        state["servicos"] = {"consulta": "disponivel", "agendamento": "disponivel",
                             "contingencia": "inativa", "notificacoes": "disponivel"}
    elif round_number in (1, 2, 3):
        state["servicos"] = {"consulta": "indisponivel", "agendamento": "bloqueado",
                             "contingencia": contingency, "notificacoes": "indisponivel"}
    else:
        criteria_complete = all(state["criteriosRetomada"].values())
        read_only_validated = state["validacaoConsultaRodada4"] and criteria_complete
        state["servicos"] = {
            "consulta": "somente_leitura" if read_only_validated else "indisponivel",
            "agendamento": "disponivel" if read_only_validated and pending == 0 else "aguardando_conciliacao",
            "contingencia": "ativa" if pending > 0 else "inativa",
            "notificacoes": services["notificacoes"],
        }


def apply_action(
    db: Session, actor_id: int, action: str, payload: dict[str, Any]
) -> dict[str, Any]:
    run = get_current_run(db, _initial_state(), ROUND_TIMES, SCENARIO_LOGS)
    if action == "reset":
        run = create_new_run(
            db,
            run,
            _initial_state(),
            ROUND_TIMES,
            SCENARIO_LOGS,
        )
    state = state_for_run(db, run)
    round_number = int(state["rodadaAtual"])
    now_id = uuid4().hex[:12]
    audit_type = "exercise"
    resource_id: str | None = None

    if action == "reset":
        pass
    elif action == "set_member_name":
        role_id = payload["papelId"]
        state["papeis"] = [
            {**member, "nomeIntegrante": payload["nome"]}
            if member["id"] == role_id else member
            for member in state["papeis"]
        ]
    elif action == "advance_round":
        new_round = int(payload["rodada"])
        if new_round < 0 or new_round > 4:
            raise HTTPException(status_code=422, detail="Rodada inválida.")
        state["rodadaAtual"] = new_round
        _services_for_round(state, new_round)
        if new_round == 2 and not any(
            item.get("id") == "CTG-201" for item in state["filaContingencia"]
        ):
            state["filaContingencia"].extend([
                {
                    "id": "CTG-201", "pacienteId": "PAC-4901", "pacienteIniciais": "D.A.P.",
                    "exame": "Tomografia Computadorizada", "unidade": "Unidade Centro",
                    "data": "2026-12-03", "horario": "10:00", "prioridade": "Urgente",
                    "responsavelPapel": "continuidade", "responsavelNome": "Integrante 4 (Continuidade)",
                    "estadoReserva": "Solicitado", "marcadoParaConciliacao": True,
                    "observacoes": "Paciente em protocolo oncológico; aguarda retorno da recepção Centro.",
                    "criadoEm": "08:34",
                },
                {
                    "id": "CTG-202", "pacienteId": "PAC-4908", "pacienteIniciais": "S.M.R.",
                    "exame": "Ecocardiograma Doppler", "unidade": "Unidade Jardins",
                    "data": "2026-12-03", "horario": "11:00", "prioridade": "Prioritário",
                    "responsavelPapel": "continuidade", "responsavelNome": "Integrante 4 (Continuidade)",
                    "estadoReserva": "Confirmado com unidade", "marcadoParaConciliacao": True,
                    "observacoes": "Vaga confirmada por telefone com supervisão de enfermagem Jardins.",
                    "criadoEm": "08:41",
                },
            ])
        if not any(item.get("id") == f"TL-ROUND-{new_round}" for item in state["linhaTempo"]):
            state["linhaTempo"].extend(
                {
                    "id": f"TL-ROUND-{new_round}-{index + 1}",
                    "rodada": new_round,
                    "horarioSimulado": event_time,
                    "titulo": title,
                    "descricao": description,
                    "tipo": "cenario",
                }
                for index, (event_time, title, description) in enumerate(
                    ROUND_SCENARIO_EVENTS.get(new_round, [])
                )
            )
            state["linhaTempo"].append({
                "id": f"TL-ROUND-{new_round}",
                "rodada": new_round,
                "horarioSimulado": ROUND_TIMES[new_round],
                "titulo": f"Rodada {new_round} iniciada",
                "descricao": "Fatos simulados injetados pelo facilitador conforme o plano do exercício.",
                "tipo": "cenario",
            })
    elif action == "activate_contingency":
        if round_number not in (1, 2, 3):
            raise HTTPException(status_code=409, detail="A contingência só pode ser ativada durante a resposta ao incidente.")
        state["servicos"]["contingencia"] = "ativa" if payload["ativar"] else "inativa"
    elif action == "validate_read_only":
        if round_number != 4:
            raise HTTPException(status_code=409, detail="A validação somente ocorre na rodada 4.")
        if not all(state["criteriosRetomada"].values()):
            raise HTTPException(
                status_code=409,
                detail="Todos os critérios documentados de restauração devem ser registrados antes da liberação.",
            )
        state["validacaoConsultaRodada4"] = True
        _services_for_round(state, 4)
    elif action == "set_recovery_criterion":
        if round_number != 4:
            raise HTTPException(status_code=409, detail="Os critérios de retomada são registrados na rodada 4.")
        criterion_id = payload["criterionId"]
        if criterion_id not in state["criteriosRetomada"]:
            raise HTTPException(status_code=422, detail="Critério de retomada desconhecido.")
        if not isinstance(payload.get("concluido"), bool):
            raise HTTPException(status_code=422, detail="O estado do critério deve ser verdadeiro ou falso.")
        state["criteriosRetomada"][criterion_id] = payload["concluido"]
        state["validacaoConsultaRodada4"] = False
        _services_for_round(state, 4)
    elif action == "toggle_notifications":
        state["servicos"]["notificacoes"] = "disponivel" if payload["disponivel"] else "indisponivel"
    elif action == "save_decision":
        decision = payload["decisao"]
        if int(decision["rodada"]) != round_number:
            raise HTTPException(status_code=409, detail="A decisão deve pertencer à rodada selecionada.")
        if not str(decision.get("justificativa", "")).strip():
            raise HTTPException(status_code=422, detail="A justificativa é obrigatória para registrar a decisão.")
        state["decisoes"][str(decision["rodada"])] = {
            **decision,
            "registradoEm": ROUND_TIMES[int(decision["rodada"])],
            "responsavelConta": (
                db.get(User, actor_id).full_name
                if db.get(User, actor_id)
                else f"user:{actor_id}"
            ),
            "statusAprovacao": "pendente",
        }
    elif action == "approve_decision":
        decision_round = str(int(payload["rodada"]))
        decision = state["decisoes"].get(decision_round)
        if decision is None:
            raise HTTPException(status_code=404, detail="Não há decisão registrada para essa rodada.")
        if decision.get("statusAprovacao") == "aprovada":
            raise HTTPException(status_code=409, detail="A decisão já foi aprovada.")
        decision["statusAprovacao"] = "aprovada"
        approver = db.get(User, actor_id)
        decision["aprovadoPor"] = approver.full_name if approver else f"user:{actor_id}"
        decision["aprovadoEm"] = datetime.now(timezone.utc).isoformat()
    elif action == "create_appointment":
        if state["servicos"]["agendamento"] != "disponivel":
            raise HTTPException(status_code=409, detail="Agendamentos indisponíveis nesta rodada.")
        data = payload["input"]
        if any(
            item["unidade"] == data["unidade"] and item["data"] == data["data"]
            and item["horario"] == data["horario"] and item["statusReserva"] != "Cancelado"
            for item in state["agendamentos"]
        ):
            raise HTTPException(status_code=409, detail="Horário já ocupado nesta unidade.")
        appointment_id = f"AGD-{uuid4().hex[:12].upper()}"
        confirmation = "Automática enviada" if state["servicos"]["notificacoes"] == "disponivel" else "Pendente (notificações offline)"
        created = {
            **data, "id": appointment_id,
            "pacienteId": data["pacienteId"].strip().upper(),
            "pacienteIniciais": data["pacienteIniciais"].strip().upper(),
            "statusReserva": "Confirmado", "statusConfirmacao": confirmation,
        }
        state["agendamentos"].insert(0, created)
        resource_id, audit_type = appointment_id, "appointment"
    elif action == "update_appointment":
        resource_id = payload["id"]
        target = next((item for item in state["agendamentos"] if item["id"] == resource_id), None)
        if target is None:
            raise HTTPException(status_code=404, detail="Agendamento não encontrado.")
        changes = payload["changes"]
        new_unit = changes.get("unidade", target["unidade"])
        new_date = changes.get("data", target["data"])
        new_time = changes.get("horario", target["horario"])
        if any(
            item["id"] != resource_id and item["unidade"] == new_unit
            and item["data"] == new_date and item["horario"] == new_time
            and item["statusReserva"] != "Cancelado"
            for item in state["agendamentos"]
        ):
            raise HTTPException(status_code=409, detail="Horário já ocupado nesta unidade.")
        target.update(changes)
        audit_type = "appointment"
    elif action == "create_contingency":
        if state["servicos"]["contingencia"] != "ativa":
            raise HTTPException(status_code=409, detail="A contingência não está ativa.")
        data = payload["input"]
        item_id = f"CTG-{uuid4().hex[:12].upper()}"
        roles = {member["id"]: member["nomeIntegrante"] for member in state["papeis"]}
        created = {
            **data, "id": item_id,
            "pacienteId": data["pacienteId"].strip().upper(),
            "pacienteIniciais": data["pacienteIniciais"].strip().upper(),
            "responsavelNome": roles.get(data["responsavelPapel"], "Continuidade Clínica"),
            "estadoReserva": "Solicitado", "marcadoParaConciliacao": True,
            "criadoEm": ROUND_TIMES[round_number],
            "criadoPorId": actor_id,
        }
        state["filaContingencia"].insert(0, created)
        resource_id, audit_type = item_id, "contingency"
    elif action in {"confirm_contingency", "toggle_reconciliation"}:
        resource_id = payload["id"]
        target = next((item for item in state["filaContingencia"] if item["id"] == resource_id), None)
        if target is None:
            raise HTTPException(status_code=404, detail="Registro de contingência não encontrado.")
        if action == "confirm_contingency":
            target.update(estadoReserva="Confirmado com unidade", marcadoParaConciliacao=True)
        else:
            if target["estadoReserva"] == "Conciliado":
                raise HTTPException(status_code=409, detail="Registro já conciliado.")
            target["marcadoParaConciliacao"] = not target["marcadoParaConciliacao"]
        audit_type = "contingency"
    elif action == "reconcile_contingency":
        if round_number != 4 or state["servicos"]["consulta"] == "indisponivel":
            raise HTTPException(status_code=409, detail="A conciliação ainda não está liberada.")
        resource_id = payload["id"]
        target = next((item for item in state["filaContingencia"] if item["id"] == resource_id), None)
        if target is None or target["estadoReserva"] != "Confirmado com unidade":
            raise HTTPException(status_code=409, detail="Registro inválido ou já conciliado.")
        if not target["marcadoParaConciliacao"]:
            raise HTTPException(status_code=409, detail="Marque o registro para conciliação antes de processá-lo.")
        if any(
            appointment["unidade"] == target["unidade"]
            and appointment["data"] == target["data"]
            and appointment["horario"] == target["horario"]
            and appointment["statusReserva"] != "Cancelado"
            for appointment in state["agendamentos"]
        ):
            raise HTTPException(status_code=409, detail="O horário já está ocupado na agenda oficial.")
        appointment_id = f"AGD-{uuid4().hex[:12].upper()}"
        state["agendamentos"].insert(0, {
            "id": appointment_id, "pacienteId": target["pacienteId"],
            "pacienteIniciais": target["pacienteIniciais"], "exame": target["exame"],
            "unidade": target["unidade"], "data": target["data"], "horario": target["horario"],
            "prioridade": target["prioridade"], "statusReserva": "Conciliado (Contingência)",
            "statusConfirmacao": "Automática enviada" if state["servicos"]["notificacoes"] == "disponivel" else "Confirmação manual registrada",
            "observacaoConfirmacao": f"Conciliado a partir da fila manual {target['id']}.",
            "origemContingenciaId": target["id"],
        })
        target.update(estadoReserva="Conciliado", marcadoParaConciliacao=False,
                      agendamentoOficialId=appointment_id)
        _services_for_round(state, round_number)
        audit_type = "contingency"
    elif action == "add_improvement":
        improvement = payload["input"]
        state["acoesCorretivas"].append({
            "id": f"ACT-{len(state['acoesCorretivas']) + 1:02d}",
            **improvement, "concluida": False,
        })
    elif action in {"toggle_improvement", "remove_improvement"}:
        resource_id = payload["id"]
        target = next((item for item in state["acoesCorretivas"] if item["id"] == resource_id), None)
        if target is None:
            raise HTTPException(status_code=404, detail="Ação de melhoria não encontrada.")
        state["acoesCorretivas"] = [
            ({**item, "concluida": not item["concluida"]}
             if action == "toggle_improvement" and item["id"] == resource_id else item)
            for item in state["acoesCorretivas"]
            if not (action == "remove_improvement" and item["id"] == resource_id)
        ]
    else:
        raise HTTPException(status_code=422, detail="Ação não suportada.")

    actor = db.get(User, actor_id)
    exercise_role = actor.exercise_role if actor else None
    related_roles = [exercise_role] if exercise_role else []
    role_description = (
        f"Ação registrada pelo papel {exercise_role}."
        if exercise_role
        else "Ação registrada por usuário sem papel no exercício."
    )
    event_time = datetime.now(timezone.utc).isoformat()
    event_id = f"LOG-AUD-{now_id}"
    action_labels = {
        "reset": "Exercício reiniciado.",
        "set_member_name": "Integrante da equipe atualizado.",
        "advance_round": f"Rodada {state['rodadaAtual']} iniciada.",
        "activate_contingency": "Estado da contingência atualizado.",
        "validate_read_only": "Consulta validada em modo somente leitura.",
        "set_recovery_criterion": "Critério de restauração atualizado.",
        "toggle_notifications": "Disponibilidade de notificações atualizada.",
        "save_decision": "Decisão da rodada registrada.",
        "approve_decision": "Decisão da rodada aprovada.",
        "create_appointment": "Novo agendamento criado.",
        "update_appointment": "Agendamento atualizado.",
        "create_contingency": "Solicitação registrada em contingência.",
        "confirm_contingency": "Vaga de contingência confirmada.",
        "toggle_reconciliation": "Marcador de conciliação atualizado.",
        "reconcile_contingency": "Solicitação de contingência conciliada.",
        "add_improvement": "Ação de melhoria adicionada.",
        "toggle_improvement": "Status de ação de melhoria alterado.",
        "remove_improvement": "Ação de melhoria removida.",
    }
    summary = action_labels[action]
    state["logsAuditoria"].append({
        "id": event_id,
        "rodada": state["rodadaAtual"],
        "timestamp": event_time,
        "fonte": "Auditoria",
        "severidade": "Info",
        "hostOuServico": "PONTE-SAUDE-API",
        "unidade": "Sistema Ponte Saúde",
        "resumo": summary,
        "detalheTecnico": f"Action={action}; Resource={audit_type}; ResourceId={resource_id or 'n/a'}",
        "atorOuConta": actor.full_name if actor else f"user:{actor_id}",
        "papeisRelacionados": related_roles,
        "evidenciaPreservada": False,
        "origemDinamica": True,
    })
    state["linhaTempo"].append({
        "id": f"TL-{now_id}",
        "rodada": state["rodadaAtual"],
        "horarioSimulado": ROUND_TIMES[state["rodadaAtual"]],
        "titulo": summary,
        "descricao": role_description,
        "tipo": "equipe",
        "papelRelacionado": exercise_role,
    })

    state["linhaTempo"].sort(key=lambda event: event["horarioSimulado"][:5])
    persist_run_state(db, run, state, ROUND_TIMES)
    _append_audit(
        db,
        actor_id,
        action,
        audit_type,
        resource_id,
        {
            "rodada": state["rodadaAtual"],
            "horarioSimulado": ROUND_TIMES[state["rodadaAtual"]],
        },
    )
    db.commit()
    return state_for_run(db, run)

