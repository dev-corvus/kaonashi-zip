import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AGENDAMENTOS_INICIAIS,
  DATA_HOJE,
  FILA_CONTINGENCIA_INICIAL,
} from '../data/agendamentos';
import { PAPEIS_INICIAIS } from '../data/equipePapeis';
import { LOGS_SIMULADOS_CENARIO } from '../data/logsSimulados';
import {
  ACOES_CORRETIVAS_INICIAIS,
  CONFIG_RODADAS,
  LINHA_TEMPO_INICIAL,
} from '../data/rodadasKaonashi';
import {
  AcaoCorretivaAta,
  Agendamento,
  DecisaoRodada,
  EstadoServicos,
  EventoLinhaTempo,
  EventoLog,
  ItemContingencia,
  ModoNavegacao,
  PapelEquipe,
  PapelId,
  PrioridadeExame,
  RodadaNumero,
  StatusConfirmacaoPaciente,
  StatusReserva,
} from '../types/exercicio';

const STORAGE_KEY = 'ponte-saude-kaonashi-state-v1';

interface EstadoPersistido {
  rodadaAtual: RodadaNumero;
  servicos: EstadoServicos;
  modoNavegacao: ModoNavegacao;
  papeis: PapelEquipe[];
  agendamentos: Agendamento[];
  filaContingencia: ItemContingencia[];
  logsAuditoria: EventoLog[];
  evidenciasIds: string[];
  decisoes: Partial<Record<RodadaNumero, DecisaoRodada>>;
  linhaTempo: EventoLinhaTempo[];
  acoesCorretivas: AcaoCorretivaAta[];
  validacaoConsultaRodada4: boolean;
}

const criarEstadoInicial = (): EstadoPersistido => ({
  rodadaAtual: 0,
  servicos: {
    consulta: 'disponivel',
    agendamento: 'disponivel',
    contingencia: 'inativa',
    notificacoes: 'disponivel',
  },
  modoNavegacao: 'central',
  papeis: PAPEIS_INICIAIS,
  agendamentos: AGENDAMENTOS_INICIAIS,
  filaContingencia: FILA_CONTINGENCIA_INICIAL,
  logsAuditoria: [],
  evidenciasIds: [],
  decisoes: {},
  linhaTempo: LINHA_TEMPO_INICIAL,
  acoesCorretivas: ACOES_CORRETIVAS_INICIAIS,
  validacaoConsultaRodada4: false,
});

function calcularServicosParaRodada(
  rodada: RodadaNumero,
  atual: EstadoServicos,
  pendentesConciliacao: number,
  validacaoConsultaRodada4: boolean,
): EstadoServicos {
  if (rodada === 0) {
    return {
      consulta: 'disponivel',
      agendamento: 'disponivel',
      contingencia: 'inativa',
      notificacoes: 'disponivel',
    };
  }
  if (rodada === 1) {
    return {
      consulta: 'indisponivel',
      agendamento: 'bloqueado',
      contingencia: 'inativa',
      notificacoes: 'indisponivel',
    };
  }
  if (rodada === 2) {
    return {
      consulta: 'indisponivel',
      agendamento: 'bloqueado',
      contingencia: atual.contingencia === 'ativa' ? 'ativa' : 'inativa',
      notificacoes: 'indisponivel',
    };
  }
  if (rodada === 3) {
    return {
      consulta: 'indisponivel',
      agendamento: 'bloqueado',
      contingencia: 'ativa',
      notificacoes: 'indisponivel',
    };
  }
  return {
    consulta: validacaoConsultaRodada4 ? 'somente_leitura' : 'indisponivel',
    agendamento:
      validacaoConsultaRodada4 && pendentesConciliacao === 0
        ? 'disponivel'
        : 'aguardando_conciliacao',
    contingencia: pendentesConciliacao > 0 ? 'ativa' : 'inativa',
    notificacoes: atual.notificacoes,
  };
}

interface NovoAgendamentoInput {
  pacienteId: string;
  pacienteIniciais: string;
  exame: string;
  unidade: string;
  data: string;
  horario: string;
  prioridade: PrioridadeExame;
}

interface NovoItemContingenciaInput {
  pacienteId: string;
  pacienteIniciais: string;
  exame: string;
  unidade: string;
  data: string;
  horario: string;
  prioridade: PrioridadeExame;
  responsavelPapel: PapelId;
  observacoes: string;
}

interface NovaAcaoCorretivaInput {
  descricao: string;
  papelResponsavel: PapelId;
  prazo: string;
  formaVerificacao: string;
}

interface ExercicioContextValue {
  rodadaAtual: RodadaNumero;
  relogioSimulado: string;
  configRodadaAtual: (typeof CONFIG_RODADAS)[RodadaNumero];
  servicos: EstadoServicos;
  modoNavegacao: ModoNavegacao;
  setModoNavegacao: (modo: ModoNavegacao) => void;
  papeis: PapelEquipe[];
  atualizarNomeIntegrante: (papelId: PapelId, nome: string) => void;
  agendamentos: Agendamento[];
  filaContingencia: ItemContingencia[];
  pendentesConciliacao: number;
  todosLogsDisponiveis: EventoLog[];
  evidenciasPreservadas: EventoLog[];
  decisoes: Partial<Record<RodadaNumero, DecisaoRodada>>;
  linhaTempo: EventoLinhaTempo[];
  acoesCorretivas: AcaoCorretivaAta[];
  validacaoConsultaRodada4: boolean;
  irParaRodada: (rodada: RodadaNumero) => void;
  ativarContingencia: (ativar: boolean, papel?: PapelId) => void;
  validarConsultaSomenteLeitura: (papel?: PapelId) => void;
  alternarNotificacoes: (disponivel: boolean, papel?: PapelId) => void;
  salvarDecisaoRodada: (decisao: Omit<DecisaoRodada, 'registradoEm'>) => void;
  alternarEvidenciaLog: (logId: string, papel?: PapelId) => void;
  criarAgendamento: (input: NovoAgendamentoInput) => Agendamento | null;
  atualizarAgendamento: (
    id: string,
    changes: Partial<Pick<Agendamento, 'data' | 'horario' | 'statusReserva' | 'statusConfirmacao' | 'observacaoConfirmacao'>>,
    motivoAuditoria?: string,
  ) => void;
  registrarItemContingencia: (input: NovoItemContingenciaInput) => ItemContingencia;
  confirmarVagaContingencia: (id: string) => void;
  alternarMarcacaoConciliacao: (id: string) => void;
  conciliarItemContingencia: (id: string) => Agendamento | null;
  adicionarAcaoCorretiva: (input: NovaAcaoCorretivaInput) => void;
  alternarConclusaoAcao: (id: string) => void;
  removerAcaoCorretiva: (id: string) => void;
  reiniciarExercicio: () => void;
}

const ExercicioContext = createContext<ExercicioContextValue | null>(null);

export const ExercicioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [estado, setEstado] = useState<EstadoPersistido>(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_KEY);
      if (salvo) {
        return JSON.parse(salvo) as EstadoPersistido;
      }
    } catch {
      // Fallback para estado inicial
    }
    return criarEstadoInicial();
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
    } catch {
      // Ignora erro de quota
    }
  }, [estado]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          setEstado(JSON.parse(event.newValue) as EstadoPersistido);
        } catch {
          // Ignora payload inválido
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const relogioSimulado = CONFIG_RODADAS[estado.rodadaAtual].horario;
  const configRodadaAtual = CONFIG_RODADAS[estado.rodadaAtual];

  const pendentesConciliacao = useMemo(
    () =>
      estado.filaContingencia.filter((item) => item.estadoReserva !== 'Conciliado').length,
    [estado.filaContingencia],
  );

  const todosLogsDisponiveis = useMemo(() => {
    const logsCenario = LOGS_SIMULADOS_CENARIO.filter(
      (log) => log.rodada <= estado.rodadaAtual,
    );
    const combinados = [...logsCenario, ...estado.logsAuditoria].map((log) => ({
      ...log,
      evidenciaPreservada: estado.evidenciasIds.includes(log.id),
    }));
    return combinados.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [estado.rodadaAtual, estado.logsAuditoria, estado.evidenciasIds]);

  const evidenciasPreservadas = useMemo(
    () => todosLogsDisponiveis.filter((l) => l.evidenciaPreservada),
    [todosLogsDisponiveis],
  );

  const agoraHorarioLog = (rodada: RodadaNumero) => {
    const base = CONFIG_RODADAS[rodada].horario.replace('h', ':');
    const sec = String(new Date().getSeconds()).padStart(2, '0');
    return `${base}:${sec}`;
  };

  const setModoNavegacao = (modo: ModoNavegacao) => {
    setEstado((prev) => ({ ...prev, modoNavegacao: modo }));
  };

  const atualizarNomeIntegrante = (papelId: PapelId, nome: string) => {
    setEstado((prev) => ({
      ...prev,
      papeis: prev.papeis.map((p) =>
        p.id === papelId ? { ...p, nomeIntegrante: nome } : p,
      ),
    }));
  };

  const irParaRodada = (rodada: RodadaNumero) => {
    setEstado((prev) => {
      const pendentes = prev.filaContingencia.filter(
        (i) => i.estadoReserva !== 'Conciliado',
      ).length;
      const validacao = rodada === 4 ? prev.validacaoConsultaRodada4 : false;
      const novosServicos = calcularServicosParaRodada(
        rodada,
        prev.servicos,
        pendentes,
        validacao,
      );
      const cfg = CONFIG_RODADAS[rodada];
      const jaRegistrado = prev.linhaTempo.some(
        (t) => t.rodada === rodada && t.tipo === 'cenario',
      );
      const novoEventoTimeline: EventoLinhaTempo[] = jaRegistrado
        ? prev.linhaTempo
        : [
            ...prev.linhaTempo,
            {
              id: `TL-R${rodada}-${Date.now()}`,
              rodada,
              horarioSimulado: cfg.horario,
              titulo: cfg.titulo,
              descricao: cfg.resumoEvento,
              tipo: 'cenario',
            },
          ];

      const logTransicao: EventoLog = {
        id: `LOG-AUD-${Date.now()}`,
        rodada,
        timestamp: agoraHorarioLog(rodada),
        fonte: 'Auditoria',
        severidade: rodada >= 1 && rodada <= 3 ? 'Alerta' : 'Info',
        hostOuServico: 'PAINEL-EXERCICIO',
        unidade: 'Coordenação da Crise',
        resumo: `Simulação avançada para ${cfg.titulo} (${cfg.horario}).`,
        detalheTecnico: `Services snapshot: consulta=${novosServicos.consulta}, agendamento=${novosServicos.agendamento}, contingencia=${novosServicos.contingencia}, notificacoes=${novosServicos.notificacoes}`,
        atorOuConta: 'Facilitador / IR Lead',
        papeisRelacionados: ['ir_lead', 'grc'],
        evidenciaPreservada: false,
        origemDinamica: true,
      };

      return {
        ...prev,
        rodadaAtual: rodada,
        validacaoConsultaRodada4: validacao,
        servicos: novosServicos,
        linhaTempo: novoEventoTimeline,
        logsAuditoria: [...prev.logsAuditoria, logTransicao],
      };
    });
  };

  const ativarContingencia = (ativar: boolean, papel: PapelId = 'continuidade') => {
    setEstado((prev) => {
      const status = ativar ? 'ativa' : 'inativa';
      const papelInfo = prev.papeis.find((p) => p.id === papel);
      const novoLog: EventoLog = {
        id: `LOG-AUD-${Date.now()}`,
        rodada: prev.rodadaAtual,
        timestamp: agoraHorarioLog(prev.rodadaAtual),
        fonte: 'Auditoria',
        severidade: ativar ? 'Alerta' : 'Info',
        hostOuServico: 'MODULO-CONTINGENCIA',
        unidade: 'Central de Atendimento',
        resumo: ativar
          ? 'Contingência manual ativada para exames prioritários.'
          : 'Contingência manual encerrada.',
        detalheTecnico: `Action=${ativar ? 'ENABLE_CONTINGENCY' : 'DISABLE_CONTINGENCY'} · ActorRole=${papel}`,
        atorOuConta: papelInfo?.nomeIntegrante || 'Continuidade Clínica',
        papeisRelacionados: ['continuidade', 'ir_lead'],
        evidenciaPreservada: false,
        origemDinamica: true,
      };
      const novoTimeline: EventoLinhaTempo = {
        id: `TL-CTG-${Date.now()}`,
        rodada: prev.rodadaAtual,
        horarioSimulado: CONFIG_RODADAS[prev.rodadaAtual].horario,
        titulo: ativar ? 'Contingência manual ativada' : 'Contingência manual desativada',
        descricao: ativar
          ? 'Central habilitada para registrar exames prioritários na fila compartilhada.'
          : 'Registro de novos itens na fila manual encerrado.',
        tipo: 'equipe',
        papelRelacionado: papel,
      };
      return {
        ...prev,
        servicos: { ...prev.servicos, contingencia: status },
        logsAuditoria: [...prev.logsAuditoria, novoLog],
        linhaTempo: [...prev.linhaTempo, novoTimeline],
      };
    });
  };

  const validarConsultaSomenteLeitura = (papel: PapelId = 'grc') => {
    setEstado((prev) => {
      const pendentes = prev.filaContingencia.filter(
        (i) => i.estadoReserva !== 'Conciliado',
      ).length;
      const papelInfo = prev.papeis.find((p) => p.id === papel);
      const novosServicos = calcularServicosParaRodada(
        4,
        prev.servicos,
        pendentes,
        true,
      );
      const novoLog: EventoLog = {
        id: `LOG-AUD-${Date.now()}`,
        rodada: prev.rodadaAtual,
        timestamp: agoraHorarioLog(prev.rodadaAtual),
        fonte: 'Aplicação/Agenda',
        severidade: 'Info',
        hostOuServico: 'API-AGENDA-PROD',
        unidade: 'Datacenter Central',
        resumo: 'Consulta da Agenda validada e liberada em modo somente leitura.',
        detalheTecnico: `ValidationActor=${papelInfo?.nomeIntegrante || 'GRC'} · ReadOnly=true · PendingReconciliation=${pendentes}`,
        atorOuConta: papelInfo?.nomeIntegrante || 'GRC / Infraestrutura',
        papeisRelacionados: ['grc', 'infra_ti'],
        evidenciaPreservada: false,
        origemDinamica: true,
      };
      const novoTimeline: EventoLinhaTempo = {
        id: `TL-VAL-${Date.now()}`,
        rodada: prev.rodadaAtual,
        horarioSimulado: CONFIG_RODADAS[prev.rodadaAtual].horario,
        titulo: 'Consulta liberada em modo somente leitura',
        descricao:
          'Equipe validou integridade da cópia restaurada. Criação de novos exames aguarda conciliação manual.',
        tipo: 'sistema',
        papelRelacionado: papel,
      };
      return {
        ...prev,
        validacaoConsultaRodada4: true,
        servicos: novosServicos,
        logsAuditoria: [...prev.logsAuditoria, novoLog],
        linhaTempo: [...prev.linhaTempo, novoTimeline],
      };
    });
  };

  const alternarNotificacoes = (disponivel: boolean, papel: PapelId = 'infra_ti') => {
    setEstado((prev) => {
      const papelInfo = prev.papeis.find((p) => p.id === papel);
      const novoLog: EventoLog = {
        id: `LOG-AUD-${Date.now()}`,
        rodada: prev.rodadaAtual,
        timestamp: agoraHorarioLog(prev.rodadaAtual),
        fonte: 'Aplicação/Agenda',
        severidade: disponivel ? 'Info' : 'Alerta',
        hostOuServico: 'NOTIF-GW-01',
        unidade: 'Serviço de Mensageria',
        resumo: disponivel
          ? 'Notificações automáticas aos pacientes restauradas após rotação de chaves.'
          : 'Notificações automáticas mantidas indisponíveis durante retomada parcial.',
        detalheTecnico: `GatewayStatus=${disponivel ? 'ONLINE' : 'ISOLATED'} · ChangedBy=${papel}`,
        atorOuConta: papelInfo?.nomeIntegrante || 'Infraestrutura / TI',
        papeisRelacionados: ['infra_ti', 'continuidade'],
        evidenciaPreservada: false,
        origemDinamica: true,
      };
      return {
        ...prev,
        servicos: {
          ...prev.servicos,
          notificacoes: disponivel ? 'disponivel' : 'indisponivel',
        },
        logsAuditoria: [...prev.logsAuditoria, novoLog],
      };
    });
  };

  const salvarDecisaoRodada = (decisao: Omit<DecisaoRodada, 'registradoEm'>) => {
    setEstado((prev) => {
      const papelInfo = prev.papeis.find((p) => p.id === decisao.papelResponsavel);
      const registroCompleto: DecisaoRodada = {
        ...decisao,
        registradoEm: CONFIG_RODADAS[decisao.rodada].horario,
      };
      const novoLog: EventoLog = {
        id: `LOG-DEC-${Date.now()}`,
        rodada: decisao.rodada,
        timestamp: agoraHorarioLog(decisao.rodada),
        fonte: 'Auditoria',
        severidade: 'Info',
        hostOuServico: 'ATA-DECISOES',
        unidade: 'Sala de Crise',
        resumo: `Decisão da Rodada ${decisao.rodada} registrada por ${papelInfo?.sigla || 'Equipe'}.`,
        detalheTecnico: `Decisao="${decisao.decisao.slice(0, 120)}" · Comunicacao="${decisao.comunicacao.slice(0, 80)}"`,
        atorOuConta: papelInfo?.nomeIntegrante || 'Equipe',
        papeisRelacionados: [decisao.papelResponsavel, 'grc'],
        evidenciaPreservada: false,
        origemDinamica: true,
      };
      const novoTimeline: EventoLinhaTempo = {
        id: `TL-DEC-R${decisao.rodada}-${Date.now()}`,
        rodada: decisao.rodada,
        horarioSimulado: CONFIG_RODADAS[decisao.rodada].horario,
        titulo: `Decisão registrada (${papelInfo?.sigla || 'Equipe'})`,
        descricao: decisao.decisao,
        tipo: 'equipe',
        papelRelacionado: decisao.papelResponsavel,
      };
      return {
        ...prev,
        decisoes: { ...prev.decisoes, [decisao.rodada]: registroCompleto },
        logsAuditoria: [...prev.logsAuditoria, novoLog],
        linhaTempo: [...prev.linhaTempo, novoTimeline],
      };
    });
  };

  const alternarEvidenciaLog = (logId: string, papel: PapelId = 'soc_csirt') => {
    setEstado((prev) => {
      const jaMarcado = prev.evidenciasIds.includes(logId);
      const evidenciasIds = jaMarcado
        ? prev.evidenciasIds.filter((id) => id !== logId)
        : [...prev.evidenciasIds, logId];

      const logAlvo = [...LOGS_SIMULADOS_CENARIO, ...prev.logsAuditoria].find(
        (l) => l.id === logId,
      );
      const papelInfo = prev.papeis.find((p) => p.id === papel);

      const novoTimeline = !jaMarcado && logAlvo
        ? [
            ...prev.linhaTempo,
            {
              id: `TL-EVD-${Date.now()}`,
              rodada: prev.rodadaAtual,
              horarioSimulado: CONFIG_RODADAS[prev.rodadaAtual].horario,
              titulo: `Evidência preservada (${logAlvo.id})`,
              descricao: `${papelInfo?.sigla || 'SOC / CSIRT'} preservou o evento "${logAlvo.resumo}".`,
              tipo: 'evidencia' as const,
              papelRelacionado: papel,
            },
          ]
        : prev.linhaTempo;

      return {
        ...prev,
        evidenciasIds,
        linhaTempo: novoTimeline,
      };
    });
  };

  const criarAgendamento = (input: NovoAgendamentoInput): Agendamento | null => {
    if (estado.servicos.agendamento !== 'disponivel') {
      return null;
    }
    const statusConfirmacao: StatusConfirmacaoPaciente =
      estado.servicos.notificacoes === 'disponivel'
        ? 'Automática enviada'
        : 'Pendente (notificações offline)';

    const novo: Agendamento = {
      id: `AGD-${1010 + estado.agendamentos.length}`,
      pacienteId: input.pacienteId.trim().toUpperCase(),
      pacienteIniciais: input.pacienteIniciais.trim().toUpperCase(),
      exame: input.exame,
      unidade: input.unidade,
      data: input.data || DATA_HOJE,
      horario: input.horario,
      prioridade: input.prioridade,
      statusReserva: 'Confirmado',
      statusConfirmacao,
    };

    const novoLog: EventoLog = {
      id: `LOG-AGD-${Date.now()}`,
      rodada: estado.rodadaAtual,
      timestamp: agoraHorarioLog(estado.rodadaAtual),
      fonte: 'Aplicação/Agenda',
      severidade: 'Info',
      hostOuServico: 'API-AGENDA-PROD',
      unidade: input.unidade,
      resumo: `Novo agendamento ${novo.id} (${novo.exame}) criado para ${novo.pacienteId}.`,
      detalheTecnico: `POST /api/v1/agendamentos -> 201 Created · Horario=${novo.data} ${novo.horario} · Notificacao=${statusConfirmacao}`,
      atorOuConta: 'central_atendimento',
      papeisRelacionados: ['continuidade'],
      evidenciaPreservada: false,
      origemDinamica: true,
    };

    setEstado((prev) => ({
      ...prev,
      agendamentos: [novo, ...prev.agendamentos],
      logsAuditoria: [...prev.logsAuditoria, novoLog],
    }));
    return novo;
  };

  const atualizarAgendamento = (
    id: string,
    changes: Partial<
      Pick<
        Agendamento,
        'data' | 'horario' | 'statusReserva' | 'statusConfirmacao' | 'observacaoConfirmacao'
      >
    >,
    motivoAuditoria = 'Atualização de agendamento',
  ) => {
    setEstado((prev) => {
      const novoLog: EventoLog = {
        id: `LOG-UPD-${Date.now()}`,
        rodada: prev.rodadaAtual,
        timestamp: agoraHorarioLog(prev.rodadaAtual),
        fonte: 'Auditoria',
        severidade: 'Info',
        hostOuServico: 'API-AGENDA-PROD',
        unidade: 'Central de Atendimento',
        resumo: `${motivoAuditoria} (${id}).`,
        detalheTecnico: JSON.stringify(changes),
        atorOuConta: 'central_atendimento',
        papeisRelacionados: ['continuidade', 'grc'],
        evidenciaPreservada: false,
        origemDinamica: true,
      };
      return {
        ...prev,
        agendamentos: prev.agendamentos.map((ag) =>
          ag.id === id ? { ...ag, ...changes } : ag,
        ),
        logsAuditoria: [...prev.logsAuditoria, novoLog],
      };
    });
  };

  const registrarItemContingencia = (
    input: NovoItemContingenciaInput,
  ): ItemContingencia => {
    const papelInfo = estado.papeis.find((p) => p.id === input.responsavelPapel);
    const novoItem: ItemContingencia = {
      id: `CTG-${203 + estado.filaContingencia.length}`,
      pacienteId: input.pacienteId.trim().toUpperCase(),
      pacienteIniciais: input.pacienteIniciais.trim().toUpperCase(),
      exame: input.exame,
      unidade: input.unidade,
      data: input.data || DATA_HOJE,
      horario: input.horario,
      prioridade: input.prioridade,
      responsavelPapel: input.responsavelPapel,
      responsavelNome: papelInfo?.nomeIntegrante || 'Continuidade Clínica',
      estadoReserva: 'Solicitado',
      marcadoParaConciliacao: true,
      observacoes: input.observacoes,
      criadoEm: CONFIG_RODADAS[estado.rodadaAtual].horario,
    };

    const novoLog: EventoLog = {
      id: `LOG-CTG-${Date.now()}`,
      rodada: estado.rodadaAtual,
      timestamp: agoraHorarioLog(estado.rodadaAtual),
      fonte: 'Auditoria',
      severidade: 'Alerta',
      hostOuServico: 'MODULO-CONTINGENCIA',
      unidade: input.unidade,
      resumo: `Reserva manual ${novoItem.id} registrada para ${novoItem.pacienteId} (${novoItem.exame}).`,
      detalheTecnico: `Prioridade=${novoItem.prioridade} · Horario=${novoItem.horario} · Responsavel=${novoItem.responsavelNome}`,
      atorOuConta: novoItem.responsavelNome,
      papeisRelacionados: ['continuidade', input.responsavelPapel],
      evidenciaPreservada: false,
      origemDinamica: true,
    };

    setEstado((prev) => ({
      ...prev,
      filaContingencia: [novoItem, ...prev.filaContingencia],
      logsAuditoria: [...prev.logsAuditoria, novoLog],
    }));
    return novoItem;
  };

  const confirmarVagaContingencia = (id: string) => {
    setEstado((prev) => ({
      ...prev,
      filaContingencia: prev.filaContingencia.map((item) =>
        item.id === id
          ? { ...item, estadoReserva: 'Confirmado com unidade', marcadoParaConciliacao: true }
          : item,
      ),
    }));
  };

  const alternarMarcacaoConciliacao = (id: string) => {
    setEstado((prev) => ({
      ...prev,
      filaContingencia: prev.filaContingencia.map((item) =>
        item.id === id
          ? { ...item, marcadoParaConciliacao: !item.marcadoParaConciliacao }
          : item,
      ),
    }));
  };

  const conciliarItemContingencia = (id: string): Agendamento | null => {
    const alvo = estado.filaContingencia.find((item) => item.id === id);
    if (!alvo || alvo.estadoReserva === 'Conciliado') return null;

    const novoAgendamentoId = `AGD-${1010 + estado.agendamentos.length}`;
    const novoAgendamento: Agendamento = {
      id: novoAgendamentoId,
      pacienteId: alvo.pacienteId,
      pacienteIniciais: alvo.pacienteIniciais,
      exame: alvo.exame,
      unidade: alvo.unidade,
      data: alvo.data,
      horario: alvo.horario,
      prioridade: alvo.prioridade,
      statusReserva: 'Conciliado (Contingência)' as StatusReserva,
      statusConfirmacao:
        estado.servicos.notificacoes === 'disponivel'
          ? 'Automática enviada'
          : 'Confirmação manual registrada',
      observacaoConfirmacao: `Conciliado a partir da fila manual ${alvo.id}.`,
      origemContingenciaId: alvo.id,
    };

    setEstado((prev) => {
      const novaFila = prev.filaContingencia.map((item) =>
        item.id === id
          ? {
              ...item,
              estadoReserva: 'Conciliado' as const,
              marcadoParaConciliacao: false,
              agendamentoOficialId: novoAgendamentoId,
            }
          : item,
      );
      const restantes = novaFila.filter(
        (item) => item.estadoReserva !== 'Conciliado',
      ).length;
      const novosServicos = calcularServicosParaRodada(
        prev.rodadaAtual,
        prev.servicos,
        restantes,
        prev.validacaoConsultaRodada4,
      );
      const novoLog: EventoLog = {
        id: `LOG-CNC-${Date.now()}`,
        rodada: prev.rodadaAtual,
        timestamp: agoraHorarioLog(prev.rodadaAtual),
        fonte: 'Auditoria',
        severidade: 'Info',
        hostOuServico: 'MODULO-CONCILIACAO',
        unidade: alvo.unidade,
        resumo: `Registro ${alvo.id} conciliado na Agenda oficial como ${novoAgendamentoId}.`,
        detalheTecnico: `PendingRemaining=${restantes} · AgendamentoService=${novosServicos.agendamento}`,
        atorOuConta: 'Continuidade Clínica / Central',
        papeisRelacionados: ['continuidade', 'grc'],
        evidenciaPreservada: false,
        origemDinamica: true,
      };
      return {
        ...prev,
        filaContingencia: novaFila,
        agendamentos: [novoAgendamento, ...prev.agendamentos],
        servicos: novosServicos,
        logsAuditoria: [...prev.logsAuditoria, novoLog],
      };
    });

    return novoAgendamento;
  };

  const adicionarAcaoCorretiva = (input: NovaAcaoCorretivaInput) => {
    setEstado((prev) => ({
      ...prev,
      acoesCorretivas: [
        ...prev.acoesCorretivas,
        {
          id: `ACT-${String(prev.acoesCorretivas.length + 1).padStart(2, '0')}`,
          ...input,
          concluida: false,
        },
      ],
    }));
  };

  const alternarConclusaoAcao = (id: string) => {
    setEstado((prev) => ({
      ...prev,
      acoesCorretivas: prev.acoesCorretivas.map((a) =>
        a.id === id ? { ...a, concluida: !a.concluida } : a,
      ),
    }));
  };

  const removerAcaoCorretiva = (id: string) => {
    setEstado((prev) => ({
      ...prev,
      acoesCorretivas: prev.acoesCorretivas.filter((a) => a.id !== id),
    }));
  };

  const reiniciarExercicio = () => {
    const inicial = criarEstadoInicial();
    setEstado(inicial);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inicial));
    } catch {
      // Ignora erro
    }
  };

  return (
    <ExercicioContext.Provider
      value={{
        rodadaAtual: estado.rodadaAtual,
        relogioSimulado,
        configRodadaAtual,
        servicos: estado.servicos,
        modoNavegacao: estado.modoNavegacao,
        setModoNavegacao,
        papeis: estado.papeis,
        atualizarNomeIntegrante,
        agendamentos: estado.agendamentos,
        filaContingencia: estado.filaContingencia,
        pendentesConciliacao,
        todosLogsDisponiveis,
        evidenciasPreservadas,
        decisoes: estado.decisoes,
        linhaTempo: estado.linhaTempo,
        acoesCorretivas: estado.acoesCorretivas,
        validacaoConsultaRodada4: estado.validacaoConsultaRodada4,
        irParaRodada,
        ativarContingencia,
        validarConsultaSomenteLeitura,
        alternarNotificacoes,
        salvarDecisaoRodada,
        alternarEvidenciaLog,
        criarAgendamento,
        atualizarAgendamento,
        registrarItemContingencia,
        confirmarVagaContingencia,
        alternarMarcacaoConciliacao,
        conciliarItemContingencia,
        adicionarAcaoCorretiva,
        alternarConclusaoAcao,
        removerAcaoCorretiva,
        reiniciarExercicio,
      }}
    >
      {children}
    </ExercicioContext.Provider>
  );
};

export function useExercicio(): ExercicioContextValue {
  const ctx = useContext(ExercicioContext);
  if (!ctx) {
    throw new Error('useExercicio deve ser usado dentro de ExercicioProvider');
  }
  return ctx;
}
