import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from './AuthContext';
import { PAPEIS_INICIAIS } from '../data/equipePapeis';
import { CONFIG_RODADAS } from '../data/rodadasKaonashi';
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
  EvidenciaAnexo,
} from '../types/exercicio';

interface EstadoPersistido {
  rodadaAtual: RodadaNumero;
  servicos: EstadoServicos;
  papeis: PapelEquipe[];
  agendamentos: Agendamento[];
  filaContingencia: ItemContingencia[];
  logsAuditoria: EventoLog[];
  evidenciasIds: string[];
  decisoes: Partial<Record<RodadaNumero, DecisaoRodada>>;
  linhaTempo: EventoLinhaTempo[];
  acoesCorretivas: AcaoCorretivaAta[];
  validacaoConsultaRodada4: boolean;
  criteriosRetomada: Record<string, boolean>;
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

interface NovoItemContingenciaInput extends NovoAgendamentoInput {
  responsavelPapel: PapelId;
  observacoes: string;
}

interface NovaAcaoCorretivaInput {
  descricao: string;
  papelResponsavel: PapelId;
  prazo: string;
  formaVerificacao: string;
}

interface ApiExerciseState extends Partial<Omit<EstadoPersistido, 'papeis'>> {
  papeis?: Array<{ id: PapelId; nomeIntegrante: string }>;
}

interface ExercicioContextValue {
  rodadaAtual: RodadaNumero;
  relogioSimulado: string;
  configRodadaAtual: (typeof CONFIG_RODADAS)[RodadaNumero];
  servicos: EstadoServicos;
  modoNavegacao: ModoNavegacao;
  setModoNavegacao: (modo: ModoNavegacao) => void;
  papeis: PapelEquipe[];
  atualizarNomeIntegrante: (papelId: PapelId, nome: string) => Promise<void>;
  agendamentos: Agendamento[];
  filaContingencia: ItemContingencia[];
  pendentesConciliacao: number;
  todosLogsDisponiveis: EventoLog[];
  evidenciasPreservadas: EventoLog[];
  decisoes: Partial<Record<RodadaNumero, DecisaoRodada>>;
  linhaTempo: EventoLinhaTempo[];
  acoesCorretivas: AcaoCorretivaAta[];
  validacaoConsultaRodada4: boolean;
  criteriosRetomada: Record<string, boolean>;
  podeConsultarLogs: boolean;
  carregando: boolean;
  erroApi: string;
  limparErroApi: () => void;
  irParaRodada: (rodada: RodadaNumero) => Promise<void>;
  ativarContingencia: (ativar: boolean, papel?: PapelId) => Promise<void>;
  validarConsultaSomenteLeitura: (papel?: PapelId) => Promise<void>;
  marcarCriterioRetomada: (criterionId: string, concluido: boolean) => Promise<void>;
  alternarNotificacoes: (disponivel: boolean, papel?: PapelId) => Promise<void>;
  salvarDecisaoRodada: (decisao: Omit<DecisaoRodada, 'registradoEm'>) => Promise<boolean>;
  aprovarDecisaoRodada: (rodada: RodadaNumero) => Promise<void>;
  anexarEvidencia: (logId: string, file: File) => Promise<boolean>;
  criarAgendamento: (input: NovoAgendamentoInput) => Promise<Agendamento | null>;
  atualizarAgendamento: (
    id: string,
    changes: Partial<Pick<Agendamento, 'data' | 'horario' | 'statusReserva' | 'statusConfirmacao' | 'observacaoConfirmacao'>>,
    motivoAuditoria?: string,
  ) => Promise<boolean>;
  registrarItemContingencia: (input: NovoItemContingenciaInput) => Promise<ItemContingencia | null>;
  confirmarVagaContingencia: (id: string) => Promise<void>;
  alternarMarcacaoConciliacao: (id: string) => Promise<void>;
  conciliarItemContingencia: (id: string) => Promise<Agendamento | null>;
  adicionarAcaoCorretiva: (input: NovaAcaoCorretivaInput) => Promise<boolean>;
  alternarConclusaoAcao: (id: string) => Promise<void>;
  removerAcaoCorretiva: (id: string) => Promise<void>;
  reiniciarExercicio: () => Promise<void>;
}

const ExercicioContext = createContext<ExercicioContextValue | null>(null);

function estadoVazio(): EstadoPersistido {
  return {
    rodadaAtual: 0,
    servicos: {
      consulta: 'disponivel',
      agendamento: 'disponivel',
      contingencia: 'inativa',
      notificacoes: 'disponivel',
    },
    papeis: PAPEIS_INICIAIS,
    agendamentos: [],
    filaContingencia: [],
    logsAuditoria: [],
    evidenciasIds: [],
    decisoes: {},
    linhaTempo: [],
    acoesCorretivas: [],
    validacaoConsultaRodada4: false,
    criteriosRetomada: {
      vetor_fechado: false,
      atacante_fora: false,
      identidade_limpa: false,
      evidencias_preservadas: false,
      backup_verificado: false,
      ambiente_novo: false,
      monitoramento_ativo: false,
      validacao_negocio: false,
    },
  };
}

function mapServerState(
  server: ApiExerciseState,
  currentState: EstadoPersistido = estadoVazio(),
): EstadoPersistido {
  // Respostas parciais preservam os campos que a API não enviou.
  const memberNames = new Map(
    (server.papeis || []).map((member) => [member.id, member.nomeIntegrante]),
  );
  return {
    rodadaAtual: server.rodadaAtual ?? currentState.rodadaAtual,
    servicos: server.servicos ?? currentState.servicos,
    papeis: server.papeis
      ? PAPEIS_INICIAIS.map((role) => ({
          ...role,
          nomeIntegrante: memberNames.get(role.id) || role.nomeIntegrante,
        }))
      : currentState.papeis,
    agendamentos: server.agendamentos ?? currentState.agendamentos,
    filaContingencia: server.filaContingencia ?? currentState.filaContingencia,
    logsAuditoria: server.logsAuditoria ?? currentState.logsAuditoria,
    evidenciasIds: server.evidenciasIds ?? currentState.evidenciasIds,
    decisoes: server.decisoes ?? currentState.decisoes,
    linhaTempo: server.linhaTempo ?? currentState.linhaTempo,
    acoesCorretivas: server.acoesCorretivas ?? currentState.acoesCorretivas,
    validacaoConsultaRodada4:
      server.validacaoConsultaRodada4 ?? currentState.validacaoConsultaRodada4,
    criteriosRetomada: server.criteriosRetomada ?? currentState.criteriosRetomada,
  };
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Falha ao comunicar com a API.';
}

export const ExercicioProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [estado, setEstado] = useState<EstadoPersistido>(estadoVazio);
  const [modoNavegacao, setModoNavegacao] = useState<ModoNavegacao>('central');
  const [carregando, setCarregando] = useState(true);
  const [erroApi, setErroApi] = useState('');
  const { estaAutenticado, usuarioAtual } = useAuth();
  const podeConsultarLogs =
    usuarioAtual?.papelAcesso === 'DEMO_TOTAL' ||
    usuarioAtual?.papelAcesso === 'COORDENADOR_TECNICO' ||
    (usuarioAtual?.papelAcesso === 'ESPECIALISTA' &&
      usuarioAtual.subpapelAcesso === 'TI');
  // Evita chamadas desnecessárias; a API também valida a permissão.
  const podeAcessarExercicio = usuarioAtual?.papelAcesso !== 'ADMIN';
  const [scenarioLogs, setScenarioLogs] = useState<EventoLog[]>([]);

  const aplicarEstadoApi = useCallback((server: ApiExerciseState) => {
    setEstado((current) => mapServerState(server, current));
    setErroApi('');
  }, []);

  const carregarEstado = useCallback(async () => {
    if (!estaAutenticado || !podeAcessarExercicio) {
      setEstado(estadoVazio());
      setCarregando(false);
      return;
    }
    setCarregando(true);
    try {
      const server = await apiRequest<ApiExerciseState>('/exercicios/estado');
      aplicarEstadoApi(server);
    } catch (error) {
      setErroApi(errorText(error));
    } finally {
      setCarregando(false);
    }
  }, [aplicarEstadoApi, estaAutenticado, podeAcessarExercicio]);

  useEffect(() => {
    void carregarEstado();
  }, [carregarEstado]);

  useEffect(() => {
    if (!estaAutenticado || !podeConsultarLogs) {
      setScenarioLogs([]);
      return;
    }

    let active = true;
    apiRequest<EventoLog[]>('/exercicios/logs')
      .then((logs) => {
        if (active) {
          setScenarioLogs(logs);
          setErroApi('');
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setScenarioLogs([]);
          setErroApi(errorText(error));
        }
      });

    return () => {
      active = false;
    };
  }, [
    estaAutenticado,
    podeConsultarLogs,
    estado.rodadaAtual,
    estado.evidenciasIds,
    estado.logsAuditoria.length,
  ]);

  const executarAcao = useCallback(
    async (action: string, payload: Record<string, unknown> = {}) => {
      try {
        const server = await apiRequest<ApiExerciseState>(
          '/exercicios/acoes',
          { method: 'POST', body: JSON.stringify({ action, payload }) },
          // O cliente da API anexa automaticamente o token da sessão ativa.
        );
        aplicarEstadoApi(server);
        return server;
      } catch (error) {
        setErroApi(errorText(error));
        return null;
      }
    },
    [aplicarEstadoApi],
  );

  const atualizarComResposta = useCallback(
    (server: ApiExerciseState) => aplicarEstadoApi(server),
    [aplicarEstadoApi],
  );

  const pendentesConciliacao = useMemo(
    () => estado.filaContingencia.filter((item) => item.estadoReserva !== 'Conciliado').length,
    [estado.filaContingencia],
  );

  const todosLogsDisponiveis = useMemo(() => {
    return scenarioLogs
      .sort((a, b) => b.rodada - a.rodada || b.timestamp.localeCompare(a.timestamp));
  }, [scenarioLogs]);

  const evidenciasPreservadas = useMemo(
    () => todosLogsDisponiveis.filter((log) => log.evidenciaPreservada),
    [todosLogsDisponiveis],
  );

  const atualizarNomeIntegrante = async (papelId: PapelId, nome: string) => {
    await executarAcao('set_member_name', { papelId, nome });
  };

  const irParaRodada = async (rodada: RodadaNumero) => {
    await executarAcao('advance_round', { rodada });
  };

  const ativarContingencia = async (ativar: boolean, papel: PapelId = 'continuidade') => {
    await executarAcao('activate_contingency', { ativar, papel });
  };

  const validarConsultaSomenteLeitura = async (papel: PapelId = 'grc') => {
    await executarAcao('validate_read_only', { papel });
  };

  const marcarCriterioRetomada = async (
    criterionId: string,
    concluido: boolean,
  ) => {
    await executarAcao('set_recovery_criterion', { criterionId, concluido });
  };

  const alternarNotificacoes = async (disponivel: boolean, papel: PapelId = 'infra_ti') => {
    await executarAcao('toggle_notifications', { disponivel, papel });
  };

  const salvarDecisaoRodada = async (
    decisao: Omit<DecisaoRodada, 'registradoEm'>,
  ): Promise<boolean> => {
    return (await executarAcao('save_decision', { decisao })) !== null;
  };

  const aprovarDecisaoRodada = async (rodada: RodadaNumero) => {
    await executarAcao('approve_decision', { rodada });
  };

  const anexarEvidencia = async (logId: string, file: File): Promise<boolean> => {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const attachment = await apiRequest<EvidenciaAnexo>(
        `/exercicios/logs/${encodeURIComponent(logId)}/evidencias`,
        { method: 'POST', body: formData },
      );
      setScenarioLogs((current) =>
        current.map((log) =>
          log.id === logId
            ? {
                ...log,
                evidenciaPreservada: true,
                anexos: [...(log.anexos || []), attachment],
              }
            : log,
        ),
      );
      setErroApi('');
      return true;
    } catch (error) {
      setErroApi(errorText(error));
      return false;
    }
  };

  const criarAgendamento = async (input: NovoAgendamentoInput): Promise<Agendamento | null> => {
    try {
      const response = await apiRequest<{ item: Agendamento }>(
        '/agendamentos/',
        { method: 'POST', body: JSON.stringify(input) },
      );
      setEstado((current) => ({
        ...current,
        agendamentos: [response.item, ...current.agendamentos],
      }));
      return response.item;
    } catch (error) {
      setErroApi(errorText(error));
      return null;
    }
  };

  const atualizarAgendamento = async (
    id: string,
    changes: Partial<Pick<Agendamento, 'data' | 'horario' | 'statusReserva' | 'statusConfirmacao' | 'observacaoConfirmacao'>>,
    _motivoAuditoria = 'Atualização de agendamento',
  ): Promise<boolean> => {
    try {
      const response = await apiRequest<{ item: Agendamento }>(
        `/agendamentos/${encodeURIComponent(id)}`,
        { method: 'PATCH', body: JSON.stringify(changes) },
      );
      setEstado((current) => ({
        ...current,
        agendamentos: current.agendamentos.map((appointment) =>
          appointment.id === id ? response.item : appointment,
        ),
      }));
      return true;
    } catch (error) {
      setErroApi(errorText(error));
      return false;
    }
  };

  const registrarItemContingencia = async (
    input: NovoItemContingenciaInput,
  ): Promise<ItemContingencia | null> => {
    try {
      const response = await apiRequest<{ item: ItemContingencia; state: ApiExerciseState }>(
        '/contingencia/',
        { method: 'POST', body: JSON.stringify(input) },
      );
      atualizarComResposta(response.state);
      return response.item;
    } catch (error) {
      setErroApi(errorText(error));
      return null;
    }
  };

  const atualizarContingencia = async (path: string, method: 'POST' | 'PATCH') => {
    try {
      const response = await apiRequest<{ state: ApiExerciseState }>(
        path, { method },
      );
      atualizarComResposta(response.state);
    } catch (error) {
      setErroApi(errorText(error));
      return null;
    }
  };

  const confirmarVagaContingencia = async (id: string) => {
    await atualizarContingencia(`/contingencia/${encodeURIComponent(id)}/confirmar`, 'POST');
  };

  const alternarMarcacaoConciliacao = async (id: string) => {
    await atualizarContingencia(`/contingencia/${encodeURIComponent(id)}/conciliacao`, 'PATCH');
  };

  const conciliarItemContingencia = async (id: string): Promise<Agendamento | null> => {
    try {
      const response = await apiRequest<{ item: Agendamento; state: ApiExerciseState }>(
        `/contingencia/${encodeURIComponent(id)}/conciliar`,
        { method: 'POST' },
      );
      atualizarComResposta(response.state);
      return response.item;
    } catch (error) {
      setErroApi(errorText(error));
      return null;
    }
  };

  const adicionarAcaoCorretiva = async (input: NovaAcaoCorretivaInput): Promise<boolean> => {
    return (await executarAcao('add_improvement', { input })) !== null;
  };

  const alternarConclusaoAcao = async (id: string) => {
    await executarAcao('toggle_improvement', { id });
  };

  const removerAcaoCorretiva = async (id: string) => {
    await executarAcao('remove_improvement', { id });
  };

  const reiniciarExercicio = async () => {
    await executarAcao('reset');
  };

  const limparErroApi = () => setErroApi('');
  const round = estado.rodadaAtual;

  return (
    <ExercicioContext.Provider
      value={{
        rodadaAtual: round,
        relogioSimulado: CONFIG_RODADAS[round].horario,
        configRodadaAtual: CONFIG_RODADAS[round],
        servicos: estado.servicos,
        modoNavegacao,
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
        criteriosRetomada: estado.criteriosRetomada,
        podeConsultarLogs,
        carregando,
        erroApi,
        limparErroApi,
        irParaRodada,
        ativarContingencia,
        validarConsultaSomenteLeitura,
        marcarCriterioRetomada,
        alternarNotificacoes,
        salvarDecisaoRodada,
        aprovarDecisaoRodada,
        anexarEvidencia,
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
  if (!ctx) throw new Error('useExercicio deve ser usado dentro de ExercicioProvider');
  return ctx;
}
