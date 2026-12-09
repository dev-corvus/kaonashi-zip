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
    contingency = [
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
        "filaContingencia": contingency,
        "logsAuditoria": [],
        "evidenciasIds": [],
        "decisoes": {},
        "linhaTempo": [{
            "id": "TL-001", "rodada": 0, "horarioSimulado": "07h59",
            "titulo": "Preparação — Operação normal",
            "descricao": "Estado anterior ao primeiro sinal do incidente; nenhum dado real de paciente é usado no exercício.",
            "tipo": "cenario",
        }],
        "acoesCorretivas": [
            {"id": "ACT-01", "descricao": "Testar a restauração de A2 e A1 a partir da cópia imutável, medir o download e atualizar as metas.",
             "papelResponsavel": "infra_ti", "prazo": "30 dias",
             "formaVerificacao": "Exercício de restauração cronometrado com registro dos resultados.", "concluida": False},
            {"id": "ACT-02", "descricao": "Retirar a conta de backup do domínio, exigir MFA e alertar exclusões de pontos de restauração.",
             "papelResponsavel": "infra_ti", "prazo": "30 dias",
             "formaVerificacao": "Revisão de identidade e teste de alerta para exclusão.", "concluida": False},
            {"id": "ACT-03", "descricao": "Exigir MFA, conta nominal e sessão acompanhada em todo acesso remoto de fornecedor.",
             "papelResponsavel": "soc_csirt", "prazo": "30 dias",
             "formaVerificacao": "Revisão de acessos de fornecedores e evidência de MFA.", "concluida": False},
            {"id": "ACT-04", "descricao": "Manter lista impressa de telefones do plantão e orientar a ligar primeiro, sem usar e-mail.",
             "papelResponsavel": "soc_csirt", "prazo": "15 dias",
             "formaVerificacao": "Simulação de acionamento fora do horário comercial.", "concluida": False},
            {"id": "ACT-05", "descricao": "Criar grupo de mensagens fora do domínio com gerentes e central e testá-lo trimestralmente.",
             "papelResponsavel": "ir_lead", "prazo": "15 dias",
             "formaVerificacao": "Teste trimestral documentado de comunicação fora do domínio.", "concluida": False},
            {"id": "ACT-06", "descricao": "Sinalizar o local do kit manual em cada unidade e conferir mensalmente.",
             "papelResponsavel": "continuidade", "prazo": "15 dias",
             "formaVerificacao": "Checklist mensal assinado pelas unidades.", "concluida": False},
            {"id": "ACT-07", "descricao": "Treinar recepção e central na política de não pagamento e de não resposta ao atacante.",
             "papelResponsavel": "ir_lead", "prazo": "30 dias",
             "formaVerificacao": "Registro de treinamento e exercício de abordagem.", "concluida": False},
            {"id": "ACT-08", "descricao": "Criar roteiro impresso para cadastro manual nos consoles de imagem.",
             "papelResponsavel": "continuidade", "prazo": "30 dias",
             "formaVerificacao": "Teste do roteiro com as equipes de imagem e gerentes.", "concluida": False},
            {"id": "ACT-09", "descricao": "Revisar com o jurídico os modelos de nota de espera e comunicações à ANPD e aos titulares.",
             "papelResponsavel": "grc", "prazo": "30 dias",
             "formaVerificacao": "Modelos revisados e aprovados pelo jurídico.", "concluida": False},
            {"id": "ACT-10", "descricao": "Ajustar a retenção de lembretes do A9 para 72 horas ou mais.",
             "papelResponsavel": "continuidade", "prazo": "30 dias",
             "formaVerificacao": "Evidência de retenção configurada e validada.", "concluida": False},
            {"id": "ACT-11", "descricao": "Planejar reforço de equipe para a reconciliação após a retomada.",
             "papelResponsavel": "ir_lead", "prazo": "60 dias",
             "formaVerificacao": "Plano de escala e capacidade aprovado.", "concluida": False},
            {"id": "ACT-12", "descricao": "Segmentar a rede entre unidades.",
             "papelResponsavel": "soc_csirt", "prazo": "90 dias",
             "formaVerificacao": "Teste de conectividade confirmando a segmentação planejada.", "concluida": False},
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
    0: "07h59",
    1: "08h00 (T+0)",
    2: "12h00 (T+4h)",
    3: "20h00 (T+12h)",
    4: "08h00 (T+48h)",
}

ROUND_SCENARIO_EVENTS: dict[int, list[tuple[str, str, str]]] = {
    1: [
        ("08h00", "Primeiro sinal: nota de resgate e arquivos cifrados", "A recepção identifica a nota; o plantão confirma arquivos alterados em A1/A2, alertas do EDR e contato com prazo de 72 horas."),
        ("08h18", "Incidente confirmado como S1", "Dois sinais decisivos atingem ativos críticos; o Coordenador confirma e classifica o incidente."),
        ("08h25", "Sala de crise acionada", "O Líder convoca o comitê e estabelece canal fora do domínio comprometido."),
        ("08h50", "Contingência manual ativada", "Kits são retirados nas seis unidades; o atendimento prioritário passa ao fluxo manual."),
        ("09h00", "Registro LGPD aberto", "A DPO inicia a avaliação de risco; o contato do atacante é preservado sem resposta."),
    ],
    2: [
        ("10h50", "Criptografia alcança outra unidade", "Estações de Betim são afetadas; o RIS fica indisponível e os tomógrafos perdem a worklist."),
        ("11h10", "Primeiro P1 agendado manualmente", "O Diretor Técnico Médico aprova a lista P1; o primeiro atendimento ocorre dentro do RTO de quatro horas."),
        ("11h40", "Exfiltração tratada como confirmada", "A publicação de registros fictícios exige iniciar rascunhos para a ANPD e titulares."),
        ("11h50", "Comunicação externa em rascunho", "O Líder aprova nota de espera e porta-voz único; nenhuma mensagem é enviada pelo sistema."),
        ("12h00", "Vagas SUS mantidas como P3", "A regulação é avisada; P4 das próximas 72 horas é remarcado."),
    ],
    3: [
        ("20h05", "Acesso inicial atribuído à VPN de fornecedor", "A investigação confirma a credencial sem MFA como vetor; a severidade S1 é mantida."),
        ("20h10", "Backup local descartado para restauração", "Exclusões de pontos de restauração são tratadas como evidência; o appliance sai do plano de recuperação."),
        ("20h20", "Cópia imutável anterior à intrusão selecionada", "A restauração usa a cópia anterior à entrada do atacante; o intervalo perdido será reconciliado."),
        ("20h40", "Download da cópia imutável iniciado", "A2 e depois A1 serão restaurados em rede isolada; a estimativa passa de seis para 14 horas."),
        ("21h00", "Contingência manual estendida", "A previsão de retomada do PonteAgenda passa de T+48h para T+56h; o prazo do atacante não altera o plano."),
    ],
    4: [
        ("08h05", "AD limpo liberado após validação", "A identidade é reconstruída, krbtgt redefinido duas vezes e a segunda onda de credenciais é iniciada."),
        ("08h20", "Divergências de agenda explicadas", "Três de 50 registros diferem por serem posteriores ao ponto de restauração; o teste é aprovado com justificativa."),
        ("08h35", "Acesso remoto de fornecedor condicionado", "RIS/PACS exige MFA, conta nominal, janela aprovada e sessão acompanhada."),
        ("08h40", "Reconexão de estações antigas negada", "O ambiente deve ser reconstruído; não se limpa e reutiliza uma máquina cifrada."),
        ("12h00", "Banco da agenda liberado em T+52h", "A liberação depende dos testes de integridade e da aprovação técnica e de negócio."),
        ("16h00", "PonteAgenda liberado para a central em T+56h", "O retorno é gradual, com monitoração reforçada por 24 horas."),
        ("16h20", "Reconciliação manual iniciada", "Formulários são lançados com dupla conferência de P1 e P2; a contingência só termina após conciliar todos."),
    ],
}

SCENARIO_LOGS: list[dict[str, Any]] = [
    {"id": "LOG-101", "rodada": 1, "timestamp": "08h00", "fonte": "Aplicação/Agenda", "severidade": "Crítico", "hostOuServico": "A1 / A2", "unidade": "Unidade Contagem", "resumo": "Recepção relata nota de resgate e arquivos que não abrem.", "detalheTecnico": "Sinal decisivo reportado às 08h00; estação isolada sem desligamento.", "atorOuConta": "Recepção", "papeisRelacionados": ["continuidade", "soc_csirt"]},
    {"id": "LOG-102", "rodada": 1, "timestamp": "08h18", "fonte": "EDR/SIEM", "severidade": "Crítico", "hostOuServico": "Ativos críticos", "unidade": "Datacenter da sede", "resumo": "Criptografia confirmada e severidade classificada como S1.", "detalheTecnico": "Dois sinais decisivos em ativos de criticidade 1; incidente confirmado pelo Coordenador.", "atorOuConta": "Coordenador do incidente", "papeisRelacionados": ["soc_csirt", "ir_lead"]},
    {"id": "LOG-103", "rodada": 1, "timestamp": "08h30", "fonte": "Backup/VSS", "severidade": "Alerta", "hostOuServico": "Appliance de backup", "unidade": "Datacenter da sede", "resumo": "Backup local desconectado e cópia imutável confirmada.", "detalheTecnico": "Jobs suspensos; a integridade do backup local permanece sob investigação.", "atorOuConta": "Infraestrutura e TI", "papeisRelacionados": ["infra_ti"]},
    {"id": "LOG-104", "rodada": 1, "timestamp": "08h35", "fonte": "Rede/AD", "severidade": "Alerta", "hostOuServico": "Active Directory", "unidade": "Datacenter da sede", "resumo": "Logs de segurança copiados para mídia fora do domínio.", "detalheTecnico": "A retenção disponível é inferior ao período estimado de presença do atacante.", "atorOuConta": "Segurança", "papeisRelacionados": ["soc_csirt", "infra_ti"]},
    {"id": "LOG-105", "rodada": 1, "timestamp": "08h50", "fonte": "Aplicação/Agenda", "severidade": "Alerta", "hostOuServico": "Fila clínica manual", "unidade": "Seis unidades", "resumo": "Líder ativa a contingência manual.", "detalheTecnico": "Kits impressos distribuídos; nenhum dado real de paciente é usado no exercício.", "atorOuConta": "Líder do comitê", "papeisRelacionados": ["ir_lead", "continuidade"]},
    {"id": "LOG-106", "rodada": 1, "timestamp": "09h00", "fonte": "Auditoria", "severidade": "Alerta", "hostOuServico": "Registro LGPD", "unidade": "Gestão", "resumo": "DPO abre o registro de incidente e inicia avaliação de risco.", "detalheTecnico": "Rascunhos de comunicação são preparados; nenhuma comunicação é enviada pela simulação.", "atorOuConta": "DPO", "papeisRelacionados": ["grc", "ir_lead"]},
    {"id": "LOG-201", "rodada": 2, "timestamp": "10h50", "fonte": "EDR/SIEM", "severidade": "Crítico", "hostOuServico": "RIS / estações", "unidade": "Betim", "resumo": "Novas estações são afetadas e a worklist do RIS fica indisponível.", "detalheTecnico": "A propagação exige ampliar o isolamento; equipamentos médicos permanecem isolados.", "atorOuConta": "Infraestrutura e TI", "papeisRelacionados": ["soc_csirt", "infra_ti", "continuidade"]},
    {"id": "LOG-202", "rodada": 2, "timestamp": "11h10", "fonte": "Aplicação/Agenda", "severidade": "Alerta", "hostOuServico": "Fila clínica manual", "unidade": "Central", "resumo": "Primeiro exame P1 é agendado manualmente dentro do RTO.", "detalheTecnico": "A lista P1 foi aprovada pelo Diretor Técnico Médico; marco em T+3h10.", "atorOuConta": "Diretor Técnico Médico", "papeisRelacionados": ["continuidade", "ir_lead"]},
    {"id": "LOG-203", "rodada": 2, "timestamp": "11h40", "fonte": "Auditoria", "severidade": "Crítico", "hostOuServico": "Exposição de dados", "unidade": "Externa", "resumo": "Exfiltração passa a ser tratada como confirmada.", "detalheTecnico": "A publicação simulada de registros inicia a avaliação LGPD e rascunhos de comunicação.", "atorOuConta": "DPO", "papeisRelacionados": ["grc", "ir_lead"]},
    {"id": "LOG-204", "rodada": 2, "timestamp": "11h50", "fonte": "Auditoria", "severidade": "Alerta", "hostOuServico": "Comunicação externa", "unidade": "Gestão", "resumo": "Nota de espera preparada e porta-voz único definido.", "detalheTecnico": "Conteúdo permanece como rascunho; não há envio nem negociação com o atacante.", "atorOuConta": "Líder do comitê", "papeisRelacionados": ["ir_lead", "grc"]},
    {"id": "LOG-205", "rodada": 2, "timestamp": "12h00", "fonte": "Aplicação/Agenda", "severidade": "Info", "hostOuServico": "Regulação SUS", "unidade": "Central", "resumo": "Vagas SUS do dia mantidas como P3 e P4 remarcados.", "detalheTecnico": "A central preserva as vagas reguladas e libera capacidade para pacientes prioritários.", "atorOuConta": "Coordenação de atendimento", "papeisRelacionados": ["continuidade"]},
    {"id": "LOG-301", "rodada": 3, "timestamp": "20h05", "fonte": "Rede/AD", "severidade": "Crítico", "hostOuServico": "VPN de fornecedor", "unidade": "Acesso remoto", "resumo": "Investigação confirma a credencial de fornecedor sem MFA como vetor.", "detalheTecnico": "A entrada ocorreu onze dias antes da descoberta; severidade S1 mantida.", "atorOuConta": "Coordenador do incidente", "papeisRelacionados": ["soc_csirt", "infra_ti"]},
    {"id": "LOG-302", "rodada": 3, "timestamp": "20h10", "fonte": "Backup/VSS", "severidade": "Crítico", "hostOuServico": "Appliance local", "unidade": "Datacenter da sede", "resumo": "Três backups locais mais recentes são considerados comprometidos.", "detalheTecnico": "Exclusões de pontos de restauração levam o appliance a ser preservado como evidência.", "atorOuConta": "Infraestrutura e TI", "papeisRelacionados": ["infra_ti", "soc_csirt"]},
    {"id": "LOG-303", "rodada": 3, "timestamp": "20h20", "fonte": "Backup/VSS", "severidade": "Alerta", "hostOuServico": "Cópia imutável", "unidade": "Nuvem", "resumo": "Ponto anterior à intrusão escolhido para restauração isolada.", "detalheTecnico": "A decisão reconhece lacuna potencial de doze dias e requer reconciliação.", "atorOuConta": "Coordenador do incidente", "papeisRelacionados": ["soc_csirt", "infra_ti", "continuidade"]},
    {"id": "LOG-304", "rodada": 3, "timestamp": "20h40", "fonte": "Backup/VSS", "severidade": "Alerta", "hostOuServico": "A2 e A1", "unidade": "Rede isolada", "resumo": "Download da cópia imutável iniciado; estimativa sobe para 14 horas.", "detalheTecnico": "A restauração ocorre em rede isolada, primeiro A2 e depois A1.", "atorOuConta": "Infraestrutura e TI", "papeisRelacionados": ["infra_ti"]},
    {"id": "LOG-305", "rodada": 3, "timestamp": "21h00", "fonte": "Auditoria", "severidade": "Info", "hostOuServico": "Plano de continuidade", "unidade": "Central", "resumo": "Operação manual estendida e previsão de retorno alterada para T+56h.", "detalheTecnico": "O prazo reduzido pelo atacante não altera a política de não pagamento.", "atorOuConta": "Líder do comitê", "papeisRelacionados": ["ir_lead", "continuidade"]},
    {"id": "LOG-401", "rodada": 4, "timestamp": "08h05", "fonte": "Rede/AD", "severidade": "Info", "hostOuServico": "Active Directory", "unidade": "Datacenter da sede", "resumo": "AD reconstruído liberado após validação técnica e autorização do Líder.", "detalheTecnico": "Krbtgt redefinido duas vezes; segunda onda de credenciais iniciada.", "atorOuConta": "Coordenador do incidente", "papeisRelacionados": ["soc_csirt", "infra_ti", "ir_lead"]},
    {"id": "LOG-402", "rodada": 4, "timestamp": "08h20", "fonte": "Aplicação/Agenda", "severidade": "Alerta", "hostOuServico": "Banco da agenda", "unidade": "Central", "resumo": "Três de 50 divergências são explicadas por registros posteriores ao backup.", "detalheTecnico": "A divergência é documentada e o teste é aprovado sem pular critérios.", "atorOuConta": "Coordenação da central", "papeisRelacionados": ["continuidade", "grc"]},
    {"id": "LOG-403", "rodada": 4, "timestamp": "08h35", "fonte": "Auditoria", "severidade": "Info", "hostOuServico": "Acesso remoto RIS/PACS", "unidade": "Fornecedor", "resumo": "Reconexão condicionada a MFA, conta nominal e sessão acompanhada.", "detalheTecnico": "A janela deve ser aprovada e o acesso monitorado.", "atorOuConta": "Coordenador do incidente", "papeisRelacionados": ["soc_csirt", "infra_ti"]},
    {"id": "LOG-404", "rodada": 4, "timestamp": "08h40", "fonte": "Auditoria", "severidade": "Info", "hostOuServico": "Estações antigas", "unidade": "Unidades clínicas", "resumo": "Pedido para religar estações antigas é negado.", "detalheTecnico": "Equipamentos cifrados não são limpos e reutilizados; a reconstrução é mantida.", "atorOuConta": "Líder de TI", "papeisRelacionados": ["infra_ti", "ir_lead"]},
    {"id": "LOG-405", "rodada": 4, "timestamp": "12h00", "fonte": "Aplicação/Agenda", "severidade": "Info", "hostOuServico": "Banco da agenda", "unidade": "Central", "resumo": "Banco liberado em T+52h após os oito testes de integridade.", "detalheTecnico": "Liberação depende de critérios técnicos e aprovação de negócio.", "atorOuConta": "Coordenador e Líder", "papeisRelacionados": ["soc_csirt", "ir_lead", "grc"]},
    {"id": "LOG-406", "rodada": 4, "timestamp": "16h00", "fonte": "Aplicação/Agenda", "severidade": "Info", "hostOuServico": "PonteAgenda", "unidade": "Central", "resumo": "PonteAgenda liberado para a central em T+56h.", "detalheTecnico": "Retomada gradual com monitoração reforçada por 24 horas.", "atorOuConta": "Líder do comitê", "papeisRelacionados": ["ir_lead", "infra_ti"]},
    {"id": "LOG-407", "rodada": 4, "timestamp": "16h20", "fonte": "Aplicação/Agenda", "severidade": "Info", "hostOuServico": "Fila de contingência", "unidade": "Central", "resumo": "Reconciliação iniciada com dupla conferência de P1 e P2.", "detalheTecnico": "A contingência só termina após lançamento e conferência de todos os formulários.", "atorOuConta": "Coordenação da central", "papeisRelacionados": ["continuidade"]},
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

