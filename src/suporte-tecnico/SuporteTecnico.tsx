import React, { useMemo, useState } from 'react';
import {
  Activity,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  FileCheck2,
  Moon,
  RotateCcw,
  Search,
  ServerCrash,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Terminal,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  CardMembro,
  EtapaId,
  FrenteAtuacao,
  MembroEquipe,
  ModoOperacao,
} from './CardMembro';
import './SuporteTecnico.css';

type FiltroFrente = 'TODOS' | FrenteAtuacao;

interface EtapaSimulacao {
  id: EtapaId;
  etiqueta: string;
  titulo: string;
  participantesTexto: string;
  membrosIds: string[];
  resumo: string;
  sinaisChave: string[];
}

interface ChamadoRapido {
  id: string;
  titulo: string;
  membroId: string;
  frenteLabel: string;
  acaoNormal: string;
  acaoCrise: string;
  critico?: boolean;
}

interface EventoFeed {
  id: string;
  codigo: string;
  modo: ModoOperacao;
  horario: string;
  data: string;
  tituloEvento: string;
  membro: MembroEquipe;
  etapaLabel: string;
  acaoExecutada: string;
}

const FRENTES_FILTRO: FiltroFrente[] = [
  'TODOS',
  'IR LEAD',
  'SISTEMAS / GRC',
  'SOC / CSIRT',
  'CONTINUIDADE',
  'INFRA / TI',
];

const ROTINAS_DIA_A_DIA: EtapaSimulacao[] = [
  {
    id: 1,
    etiqueta: 'Rotina 01 · 07h00',
    titulo: 'Abertura de Turno & Saúde dos Sistemas',
    participantesTexto: 'Leandro Gois & Joana Geronimo',
    membrosIds: ['leandro-gois', 'joana-geronimo'],
    resumo:
      'Checagem de disponibilidade do portal de agendamento de exames nas 4 unidades assistenciais, conferência da fila matinal e verificação de integridade dos backups noturnos.',
    sinaisChave: [
      'Portal de Agendamento Online',
      '4 Unidades Assistenciais Ativas',
      'Fila Matinal Sincronizada',
      'Backup Noturno Íntegro',
    ],
  },
  {
    id: 2,
    etiqueta: 'Rotina 02 · Contínuo',
    titulo: 'Monitoramento Preventivo & Triagem SOC',
    participantesTexto: 'Eutico Setes',
    membrosIds: ['eutico-setes'],
    resumo:
      'Acompanhamento contínuo de alertas SIEM/EDR, correlação de tentativas de acesso anômalo e aplicação de bloqueio preventivo em endpoints e VPN.',
    sinaisChave: [
      'Telemetria SIEM/EDR Nominal',
      'Monitoramento de Acessos VPN',
      'Bloqueio Preventivo de IOCs',
      'Zero Movimento Lateral',
    ],
  },
  {
    id: 3,
    etiqueta: 'Rotina 03 · Diária',
    titulo: 'Governança, Acessos & Conformidade LGPD',
    participantesTexto: 'Eliane Lunguinho',
    membrosIds: ['eliane-lunguinho'],
    resumo:
      'Revisão periódica de permissões de contas de serviço, validação de trilhas de auditoria de dados clínicos e manutenção dos registros de conformidade LGPD.',
    sinaisChave: [
      'Revisão de Contas de Serviço',
      'Trilhas de Auditoria Ativas',
      'Registros de Conformidade LGPD',
      'Gestão de Riscos & Políticas',
    ],
  },
  {
    id: 4,
    etiqueta: 'Rotina 04 · Turno',
    titulo: 'Gestão Operacional & Escalonamento',
    participantesTexto: 'Alex Furukawa',
    membrosIds: ['alex-furukawa'],
    resumo:
      'Acompanhamento dos indicadores de SLA entre TI e recepção clínica das 4 unidades, aprovação de janela de mudanças e prontidão de escalonamento.',
    sinaisChave: [
      'Indicadores de SLA Dentro da Meta',
      'Alinhamento TI & Recepção Clínica',
      'Gestão de Mudanças Controlada',
      'Prontidão para Escalonamento S1',
    ],
  },
];

const RODADAS_CRISE: EtapaSimulacao[] = [
  {
    id: 1,
    etiqueta: '08h00–08h30',
    titulo: 'Detecção & Sala de Crise S1',
    participantesTexto: 'Alex Furukawa & Eutico Setes',
    membrosIds: ['alex-furukawa', 'eutico-setes'],
    resumo:
      'Detecção da criptografia .kaonashi em SRV-AGD-01, análise da nota LEIA_KAONASHI.txt e classificação imediata de severidade S1 com abertura de sala de crise fora do domínio.',
    sinaisChave: [
      'Extensão .kaonashi em SRV-AGD-01',
      'Tentativa vssadmin delete shadows',
      'Conta anômala svc_backup_sync',
      'Sala de Crise S1 aberta',
    ],
  },
  {
    id: 2,
    etiqueta: '08h30–09h15',
    titulo: 'Contenção & Contingência Clínica',
    participantesTexto: 'Leandro Gois, Eutico Setes & Joana Geronimo',
    membrosIds: ['leandro-gois', 'eutico-setes', 'joana-geronimo'],
    resumo:
      'Bloqueio do movimento lateral SMB (445/TCP) entre unidades, isolamento de VLANs, revogação da conta svc_backup_sync e ativação do agendamento manual de contingência.',
    sinaisChave: [
      'Bloqueio SMB 445/TCP',
      'Isolamento VLAN Clínica',
      'Contingência ativa <= 30 min',
      'Priorização nas 4 unidades',
    ],
  },
  {
    id: 3,
    etiqueta: '09h15–10h15',
    titulo: 'Evidências, LGPD & Auditoria de Backup',
    participantesTexto: 'Eliane Lunguinho & Leandro Gois',
    membrosIds: ['eliane-lunguinho', 'leandro-gois'],
    resumo:
      'Preservação da cadeia de custódia (AD, SIEM/EDR, hashes SHA-256), avaliação de impacto LGPD, descarte do snapshot suspeito das 06h00 e validação do backup íntegro das 22h00.',
    sinaisChave: [
      'Cadeia de custódia SHA-256',
      'Conformidade LGPD',
      'Snapshot 06h00 comprometido',
      'Restore íntegro 22h00 aprovado',
    ],
  },
  {
    id: 4,
    etiqueta: '10h15–11h00',
    titulo: 'Retomada Controlada & Plano ACT-01 a ACT-04',
    participantesTexto: 'Alex Furukawa, Joana Geronimo & Eliane Lunguinho',
    membrosIds: ['alex-furukawa', 'joana-geronimo', 'eliane-lunguinho'],
    resumo:
      'Validação da Agenda em somente leitura segura, conciliação da fila manual de pacientes nas unidades e fechamento da Ata das 4 rodadas com ações corretivas ACT-01 a ACT-04.',
    sinaisChave: [
      'Leitura segura validada',
      'Conciliação pós-contingência',
      'Ata das 4 rodadas',
      'Plano ACT-01 a ACT-04',
    ],
  },
];

const CHAMADOS_RAPIDOS: ChamadoRapido[] = [
  {
    id: 'pico-agendamentos',
    titulo: 'Pico de Agendamentos na Recepção',
    membroId: 'joana-geronimo',
    frenteLabel: 'Continuidade · Joana Geronimo',
    acaoNormal:
      'Protocolo de fluxo prioritário ativado: redistribuição de guichês nas 4 unidades e priorização de exames urgentes na agenda.',
    acaoCrise:
      'Protocolo de contingência prioritária ativado: absorção do pico na fila manual compartilhada com confirmação direta às unidades.',
  },
  {
    id: 'lentidao-unidade',
    titulo: 'Lentidão ou Falha em Unidade',
    membroId: 'leandro-gois',
    frenteLabel: 'Infra / TI · Leandro Gois',
    acaoNormal:
      'Verificação imediata de links, switches de borda, latência da VLAN clínica e saúde dos servidores de aplicação da unidade.',
    acaoCrise:
      'Isolamento preventivo da VLAN afetada, bloqueio de tráfego SMB (445/TCP) e redirecionamento para instância limpa validada.',
  },
  {
    id: 'alerta-suspeito',
    titulo: 'Alerta Suspeito de Arquivo / Acesso',
    membroId: 'eutico-setes',
    frenteLabel: 'SOC / CSIRT · Eutico Setes',
    acaoNormal:
      'Triagem imediata no EDR/SIEM, quarentena preventiva do arquivo suspeito e análise de origem da sessão de acesso.',
    acaoCrise:
      'Caça de IOCs (.kaonashi, vssadmin), contenção do host no EDR e correlação forense com a conta svc_backup_sync.',
  },
  {
    id: 'auditoria-lgpd',
    titulo: 'Solicitação de Auditoria / LGPD',
    membroId: 'eliane-lunguinho',
    frenteLabel: 'Sistemas / GRC · Eliane Lunguinho',
    acaoNormal:
      'Extração de logs de auditoria, revisão de permissões de acesso a dados clínicos e emissão de evidência de conformidade LGPD.',
    acaoCrise:
      'Preservação formal da cadeia de custódia (AD, SIEM/EDR, hashes SHA-256), registro de impacto LGPD e atualização da Ata S1.',
  },
  {
    id: 'escalonamento-s1',
    titulo: 'Escalonamento Crítico S1',
    membroId: 'alex-furukawa',
    frenteLabel: 'IR Lead · Alex Furukawa',
    acaoNormal:
      'Abertura preventiva de sala de coordenação S1, convocação dos líderes de frente e avaliação imediata de impacto assistencial.',
    acaoCrise:
      'Comando unificado da Sala de Crise S1 fora do domínio, decisão executiva de contenção e validação Go/No-Go das 4 unidades.',
    critico: true,
  },
];

const EQUIPE_SUPORTE: MembroEquipe[] = [
  {
    id: 'alex-furukawa',
    nome: 'Alex Furukawa',
    frente: 'IR LEAD',
    cargo: 'IR Lead · Gestão Operacional e Coordenação S1',
    foto: '/assets/equipe_tecnica/Alex.jpeg',
    resumo:
      'Coordenação operacional entre TI e recepção clínica, gestão de indicadores de SLA e comando executivo de crise S1 desde as 08h00 até a validação da retomada às 11h00.',
    slaTags: ['SLA Acionamento: <= 5 min', 'Severidade S1', 'Plantão Crise 24/7'],
    termosTecnicos: ['Sala de Crise', 'Indicadores SLA', 'Gestão de Mudanças', 'ACT-01..ACT-04'],
    linkedinUrl: 'https://www.linkedin.com/in/lexkawa/',
    githubUrl: 'https://github.com/dev-corvus/',
    acoesDiaADia: {
      1: 'Validar prontidão das lideranças técnicas na abertura do turno matinal das 4 unidades.',
      2: 'Acompanhar alertas preventivos escalados pelo SOC sem impacto à operação clínica.',
      3: 'Revisar janelas de mudança programadas e indicadores de conformidade de acessos.',
      4: 'Consolidar indicadores diários de SLA, alinhamento TI-recepção e escalonamento preventivo.',
    },
    acoesPorRodada: {
      1: 'Declarar incidente S1 às 08h00, abrir sala de crise fora do domínio e autorizar contenção sem perda de evidências.',
      2: 'Alinhar diretoria clínica e aprovar comunicado unificado às unidades afetadas.',
      3: 'Decidir janela de RPO com base na auditoria de backup (22h00 íntegro vs. 06h00 suspeito).',
      4: 'Validar checklist de retorno controlado às 11h00 e aprovar o plano corretivo ACT-01 a ACT-04.',
    },
  },
  {
    id: 'eliane-lunguinho',
    nome: 'Eliane Lunguinho',
    frente: 'SISTEMAS / GRC',
    cargo: 'Sistemas / GRC · Governança, LGPD e Custódia',
    foto: '/assets/equipe_tecnica/Eliane.jpeg',
    resumo:
      'Revisão contínua de contas de serviço e trilhas de auditoria LGPD no dia a dia; na crise, lidera a cadeia de custódia (AD, SIEM/EDR, hashes), a Ata das 4 rodadas e o plano ACT-01 a ACT-04.',
    slaTags: ['SLA Registro: <= 15 min', 'Custódia LGPD', 'Ata & Auditoria'],
    termosTecnicos: ['Cadeia de Custódia', 'LGPD', 'SIEM/EDR Logs', 'SHA-256', 'ACT-01 a ACT-04'],
    githubUrl: 'https://github.com/ElianeLunguinho',
    acoesDiaADia: {
      1: 'Conferir logs de auditoria noturnos e integridade das trilhas de acesso do portal.',
      2: 'Acompanhar eventuais exceções de acesso registradas pelo monitoramento preventivo.',
      3: 'Executar revisão diária de permissões de contas de serviço, trilhas de auditoria e conformidade LGPD.',
      4: 'Reportar status de governança e pendências de auditoria no fechamento operacional.',
    },
    acoesPorRodada: {
      1: 'Iniciar registro formal da linha do tempo, preservar nota LEIA_KAONASHI.txt e mapear ativos críticos.',
      2: 'Documentar impacto assistencial nas unidades afetadas e registrar decisões de contingência.',
      3: 'Formalizar cadeia de custódia (AD, SIEM/EDR, hashes SHA-256) e parecer de risco LGPD sobre o backup.',
      4: 'Consolidar a Ata final das 4 rodadas e publicar o plano de ação corretiva ACT-01 a ACT-04.',
    },
  },
  {
    id: 'eutico-setes',
    nome: 'Eutico Setes',
    frente: 'SOC / CSIRT',
    cargo: 'SOC / CSIRT · Monitoramento, Triagem e Contenção',
    foto: '/assets/equipe_tecnica/Eutico.jpeg',
    resumo:
      'Monitoramento preventivo SIEM/EDR e bloqueio de acessos anômalos na operação normal; durante a crise, triagem de IOCs (.kaonashi, vssadmin), detecção de movimento lateral SMB (445/TCP) e contenção.',
    slaTags: ['SLA Triagem: <= 10 min', 'Monitoramento EDR', 'IOC Hunting'],
    termosTecnicos: ['EDR/SIEM', '.kaonashi', 'vssadmin', 'SMB 445/TCP', 'Forense'],
    acoesDiaADia: {
      1: 'Validar saúde dos coletores SIEM/EDR na virada de turno das 4 unidades.',
      2: 'Executar monitoramento preventivo contínuo, triar alertas de acesso anômalo e aplicar bloqueios preventivos.',
      3: 'Fornecer evidências de telemetria de autenticação para revisão de contas de serviço.',
      4: 'Atualizar regras de correlação e passar o bastão de alertas preventivos para o próximo turno.',
    },
    acoesPorRodada: {
      1: 'Triar alertas .kaonashi e vssadmin em SRV-AGD-01, correlacionar logon de svc_backup_sync e escalar S1.',
      2: 'Rastrear propagação lateral SMB (445/TCP) para unidades e isolar endpoints comprometidos.',
      3: 'Confirmar presença de kaonashi_upd.exe no snapshot das 06h00 e validar ausência de IOCs no backup das 22h00.',
      4: 'Monitorar telemetria EDR após subida em somente leitura para garantir erradicação completa.',
    },
  },
  {
    id: 'joana-geronimo',
    nome: 'Joana Geronimo',
    frente: 'CONTINUIDADE',
    cargo: 'Continuidade · Operações Clínicas e Contingência',
    foto: '/assets/equipe_tecnica/joana.jpeg',
    resumo:
      'Gestão diária da fila de exames e fluxo das 4 unidades assistenciais; em incidentes, ativa o agendamento manual de contingência em até 30 min para exames prioritários e concilia pós-retomada.',
    slaTags: ['SLA Contingência: <= 30 min', '4 Unidades Clínicas', 'Fila Prioritária'],
    termosTecnicos: ['Contingência Manual', 'Exames Prioritários', 'Conciliação', 'Recepção'],
    linkedinUrl: 'https://www.linkedin.com/in/joana-geronimo-b47776186/',
    githubUrl: 'https://github.com/JoanaGeronimo',
    acoesDiaADia: {
      1: 'Checar fila matinal de exames, confirmações automáticas e capacidade de atendimento nas 4 unidades.',
      2: 'Monitorar demanda da recepção clínica e equilibrar encaixes prioritários ao longo do dia.',
      3: 'Validar atualização cadastral mínima e conformidade operacional no atendimento presencial.',
      4: 'Alinhar indicadores de tempo de espera e fluxo de exames junto à coordenação operacional.',
    },
    acoesPorRodada: {
      1: 'Mapear agendas críticas da manhã e preparar protocolos de contingência com as recepções.',
      2: 'Ativar fila manual compartilhada em até 30 min e priorizar exames urgentes nas 4 unidades.',
      3: 'Inventariar agendamentos realizados após o último backup limpo (22h00) para futura conciliação.',
      4: 'Executar conciliação das reservas da contingência com a Agenda restaurada e confirmar pacientes.',
    },
  },
  {
    id: 'leandro-gois',
    nome: 'Leandro Gois',
    frente: 'INFRA / TI',
    cargo: 'Infra / TI · Disponibilidade, Redes e Backups',
    foto: '/assets/equipe_tecnica/Leandro.jpeg',
    resumo:
      'Garantia de disponibilidade do portal de agendamento e integridade dos backups noturnos na rotina diária; na crise, isola VLANs, bloqueia SMB (445/TCP), revoga svc_backup_sync e restaura backup íntegro das 22h00.',
    slaTags: ['SLA Contenção Rede: <= 15 min', 'RPO Alvo: 22h00', 'Restore Limpo'],
    termosTecnicos: ['VLAN Isolation', 'SMB 445/TCP', 'svc_backup_sync', 'Backup 22h00', 'Active Directory'],
    linkedinUrl: 'https://www.linkedin.com/in/leandro-gois/',
    githubUrl: 'https://github.com/leandro-gois',
    acoesDiaADia: {
      1: 'Checar disponibilidade do portal de agendamento, servidores das 4 unidades e integridade dos backups noturnos.',
      2: 'Acompanhar latência de rede e apoiar bloqueios preventivos de portas ou contas suspeitas.',
      3: 'Validar restrições de contas de serviço no Active Directory junto à frente de Governança/GRC.',
      4: 'Executar janelas de manutenção aprovadas sem interromper o atendimento clínico.',
    },
    acoesPorRodada: {
      1: 'Preparar isolamento de rede do SRV-AGD-01 e inventariar sessões ativas de svc_backup_sync.',
      2: 'Isolar VLAN clínica, bloquear tráfego SMB (445/TCP) entre unidades e revogar svc_backup_sync.',
      3: 'Auditar integridade do snapshot de 06h00 vs. 22h00 e executar restore limpo em ambiente isolado.',
      4: 'Liberar servidor em somente leitura validada e aplicar endurecimento de MFA e acessos (ACT-01).',
    },
  },
];

function gerarCodigoProtocolo(modo: ModoOperacao): string {
  const numero = Math.floor(1000 + Math.random() * 9000);
  return modo === 'normal' ? `PS-OPS-${numero}` : `PS-S1-${numero}`;
}

async function copiarParaAreaTransferencia(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
    const textarea = document.createElement('textarea');
    textarea.value = texto;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const SuporteTecnico: React.FC = () => {
  const [temaEscuro, setTemaEscuro] = useState(false);
  const [modoOperacao, setModoOperacao] = useState<ModoOperacao>('normal');
  const [etapaAtiva, setEtapaAtiva] = useState<EtapaId>(1);
  const [frenteSelecionada, setFrenteSelecionada] = useState<FiltroFrente>('TODOS');
  const [busca, setBusca] = useState('');
  const [feedEventos, setFeedEventos] = useState<EventoFeed[]>([]);
  const [eventoCopiadoId, setEventoCopiadoId] = useState<string | null>(null);

  const etapasAtuais = modoOperacao === 'normal' ? ROTINAS_DIA_A_DIA : RODADAS_CRISE;

  const configEtapaAtiva = useMemo(
    () => etapasAtuais.find((item) => item.id === etapaAtiva) ?? etapasAtuais[0],
    [etapasAtuais, etapaAtiva],
  );

  const membrosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return EQUIPE_SUPORTE.filter((membro) => {
      if (frenteSelecionada !== 'TODOS' && membro.frente !== frenteSelecionada) {
        return false;
      }

      if (!termo) return true;

      const camposBusca = [
        membro.nome,
        membro.frente,
        membro.cargo,
        membro.resumo,
        ...membro.slaTags,
        ...membro.termosTecnicos,
        membro.acoesDiaADia[etapaAtiva],
        membro.acoesPorRodada[etapaAtiva],
      ]
        .join(' ')
        .toLowerCase();

      return camposBusca.includes(termo);
    });
  }, [frenteSelecionada, busca, etapaAtiva]);

  const registrarEvento = (params: {
    membro: MembroEquipe;
    tituloEvento: string;
    acaoExecutada: string;
  }) => {
    const agora = new Date();
    const horario = agora.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const data = agora.toLocaleDateString('pt-BR');
    const codigo = gerarCodigoProtocolo(modoOperacao);
    const etapaLabel =
      modoOperacao === 'normal'
        ? `Rotina ${configEtapaAtiva.id} (${configEtapaAtiva.etiqueta})`
        : `Rodada ${configEtapaAtiva.id} (${configEtapaAtiva.etiqueta})`;

    const novoEvento: EventoFeed = {
      id: `${codigo}-${agora.getTime()}`,
      codigo,
      modo: modoOperacao,
      horario,
      data,
      tituloEvento: params.tituloEvento,
      membro: params.membro,
      etapaLabel,
      acaoExecutada: params.acaoExecutada,
    };

    setFeedEventos((prev) => [novoEvento, ...prev]);
    setEventoCopiadoId(null);
  };

  const handleAcionarPlantao = (membro: MembroEquipe) => {
    const acao =
      modoOperacao === 'normal'
        ? membro.acoesDiaADia[etapaAtiva]
        : membro.acoesPorRodada[etapaAtiva];

    registrarEvento({
      membro,
      tituloEvento:
        modoOperacao === 'normal'
          ? `Acionamento Operacional — ${membro.frente}`
          : `Acionamento de Crise S1 — ${membro.frente}`,
      acaoExecutada: acao,
    });
  };

  const handleDispararChamado = (chamado: ChamadoRapido) => {
    const membro = EQUIPE_SUPORTE.find((m) => m.id === chamado.membroId);
    if (!membro) return;

    registrarEvento({
      membro,
      tituloEvento: chamado.titulo,
      acaoExecutada: modoOperacao === 'normal' ? chamado.acaoNormal : chamado.acaoCrise,
    });
  };

  const handleCopiarEvento = async (evento: EventoFeed) => {
    const modoTexto =
      evento.modo === 'normal'
        ? 'Rotina Dia a Dia (Operação Normal)'
        : 'Janela de Crise (08h00–11h00 · Kaonashi)';

    const texto = [
      `REGISTRO DE ATENDIMENTO — PONTE SAÚDE`,
      `Protocolo: ${evento.codigo}`,
      `Modo: ${modoTexto}`,
      `Data/Hora: ${evento.data} às ${evento.horario}`,
      `Evento / Chamado: ${evento.tituloEvento}`,
      `Responsável: ${evento.membro.nome} (${evento.membro.frente})`,
      `Etapa Ativa: ${evento.etapaLabel}`,
      `Ação Executada: ${evento.acaoExecutada}`,
    ].join('\n');

    const ok = await copiarParaAreaTransferencia(texto);
    if (ok) {
      setEventoCopiadoId(evento.id);
      window.setTimeout(() => {
        setEventoCopiadoId((atual) => (atual === evento.id ? null : atual));
      }, 2500);
    }
  };

  const handleAlternarModo = (novoModo: ModoOperacao) => {
    setModoOperacao(novoModo);
    setEtapaAtiva(1);
  };

  const limparFiltros = () => {
    setFrenteSelecionada('TODOS');
    setBusca('');
  };

  const ultimoEvento = feedEventos[0] ?? null;

  return (
    <section
      id="suporte-tecnico"
      className="ps-suporte-section no-print"
      data-theme={temaEscuro ? 'dark' : 'light'}
      aria-labelledby="ps-suporte-titulo"
    >
      <div className="ps-suporte-container">
        {/* Cabeçalho + Seletor de Modo + Modo Claro/Escuro */}
        <header className="ps-suporte-header">
          <div className="ps-suporte-header__topo">
            <div className="ps-suporte-header__info">
              <span
                className={`ps-suporte-kicker ${
                  modoOperacao === 'normal'
                    ? 'ps-suporte-kicker--normal'
                    : 'ps-suporte-kicker--crise'
                }`}
              >
                {modoOperacao === 'normal' ? (
                  <>
                    <ShieldCheck size={14} aria-hidden="true" />
                    <span>Operação Normal · 4 Unidades Assistenciais</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert size={14} aria-hidden="true" />
                    <span>Janela de Crise · 08h00–11h00 · Kaonashi</span>
                  </>
                )}
              </span>

              <h2 id="ps-suporte-titulo" className="ps-suporte-titulo">
                Suporte Técnico Ponte Saúde — Operação Diária &amp; Resposta à Crise
              </h2>

              <p className="ps-suporte-subtitulo">
                Alterne entre a rotina operacional das 4 unidades assistenciais e a janela crítica
                do incidente Kaonashi, dispare chamados rápidos e registre protocolos de atendimento
                com o time completo.
              </p>
            </div>

            <div className="ps-suporte-header__acoes">
              <span className="ps-status-pill">
                <Users size={14} aria-hidden="true" />
                <span>5 Especialistas · Plantão Ativo</span>
              </span>

              <button
                type="button"
                onClick={() => setTemaEscuro((prev) => !prev)}
                className="ps-theme-toggle"
                aria-pressed={temaEscuro}
                aria-label={temaEscuro ? 'Ativar Modo Claro' : 'Ativar Modo Escuro'}
              >
                {temaEscuro ? (
                  <>
                    <Sun size={16} aria-hidden="true" />
                    <span>Modo Claro</span>
                  </>
                ) : (
                  <>
                    <Moon size={16} aria-hidden="true" />
                    <span>Modo Escuro</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div
            className="ps-modo-seletor"
            role="group"
            aria-label="Seletor de modo de operação"
          >
            <button
              type="button"
              onClick={() => handleAlternarModo('normal')}
              aria-pressed={modoOperacao === 'normal'}
              className={`ps-modo-btn ${
                modoOperacao === 'normal' ? 'ps-modo-btn--ativo-normal' : ''
              }`}
            >
              <div className="ps-modo-btn__conteudo">
                <Activity size={18} aria-hidden="true" />
                <div>
                  <span className="ps-modo-btn__titulo">
                    Rotina Dia a Dia (Operação Normal)
                  </span>
                  <span className="ps-modo-btn__desc">
                    4 rotinas diárias das unidades assistenciais e do portal de exames
                  </span>
                </div>
              </div>
              <span className="ps-modo-btn__tag">PS-OPS</span>
            </button>

            <button
              type="button"
              onClick={() => handleAlternarModo('crise')}
              aria-pressed={modoOperacao === 'crise'}
              className={`ps-modo-btn ${
                modoOperacao === 'crise' ? 'ps-modo-btn--ativo-crise' : ''
              }`}
            >
              <div className="ps-modo-btn__conteudo">
                <ServerCrash size={18} aria-hidden="true" />
                <div>
                  <span className="ps-modo-btn__titulo">
                    Janela de Crise (08h00 – 11h00 · Kaonashi)
                  </span>
                  <span className="ps-modo-btn__desc">
                    4 rodadas de detecção, contenção, auditoria de backup e retomada
                  </span>
                </div>
              </div>
              <span className="ps-modo-btn__tag">PS-S1</span>
            </button>
          </div>
        </header>

        {/* Simulador das 4 Etapas (Rotinas Diárias ou Rodadas de Crise) */}
        <section
          className="ps-simulacao-box"
          aria-label={
            modoOperacao === 'normal'
              ? 'Simulação das 4 rotinas diárias'
              : 'Simulação das 4 rodadas da janela crítica'
          }
        >
          <div className="ps-simulacao-topo">
            <div className="ps-simulacao-titulo-wrap">
              <h3 className="ps-simulacao-titulo">
                <Clock size={18} aria-hidden="true" />
                <span>
                  {modoOperacao === 'normal'
                    ? 'Simulação · Rotina Dia a Dia (4 Unidades & Portal de Exames)'
                    : 'Simulação · Janela Crítica (08h00–11h00 · Incidente Kaonashi)'}
                </span>
              </h3>
              <p className="ps-simulacao-desc">
                {modoOperacao === 'normal'
                  ? 'Selecione uma rotina para visualizar os responsáveis de turno e os controles preventivos ativos.'
                  : 'Selecione uma rodada para destacar os especialistas em atuação e suas ações técnicas de resposta.'}
              </p>
            </div>

            <div className="ps-simulacao-controles">
              <button
                type="button"
                className="ps-btn-step"
                disabled={etapaAtiva === 1}
                onClick={() => setEtapaAtiva((e) => Math.max(1, e - 1) as EtapaId)}
              >
                <ChevronLeft size={15} aria-hidden="true" />
                <span>Anterior</span>
              </button>

              <button
                type="button"
                className="ps-btn-step ps-btn-step--primario"
                disabled={etapaAtiva === 4}
                onClick={() => setEtapaAtiva((e) => Math.min(4, e + 1) as EtapaId)}
              >
                <span>{modoOperacao === 'normal' ? 'Próxima Rotina' : 'Próxima Rodada'}</span>
                <ChevronRight size={15} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="ps-btn-step"
                onClick={() => setEtapaAtiva(1)}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Início</span>
              </button>
            </div>
          </div>

          <div
            className="ps-rodadas-grid"
            role="tablist"
            aria-label="Etapas da simulação"
          >
            {etapasAtuais.map((etapa) => {
              const ativa = etapa.id === etapaAtiva;
              return (
                <button
                  key={etapa.id}
                  type="button"
                  role="tab"
                  aria-selected={ativa}
                  onClick={() => setEtapaAtiva(etapa.id)}
                  className={`ps-rodada-btn ${ativa ? 'ps-rodada-btn--ativa' : ''}`}
                >
                  <div className="ps-rodada-btn__topo">
                    <span className="ps-rodada-btn__hora">{etapa.etiqueta}</span>
                    <span className="ps-rodada-btn__num">
                      {modoOperacao === 'normal' ? `Rotina ${etapa.id}` : `Rodada ${etapa.id}`}
                    </span>
                  </div>
                  <span className="ps-rodada-btn__titulo">{etapa.titulo}</span>
                  <span className="ps-rodada-btn__equipe">{etapa.participantesTexto}</span>
                </button>
              );
            })}
          </div>

          <div className="ps-rodada-detalhe" aria-live="polite">
            <div className="ps-rodada-detalhe__cabecalho">
              <h4 className="ps-rodada-detalhe__titulo">
                {configEtapaAtiva.etiqueta} — {configEtapaAtiva.titulo}
              </h4>
              <span className="ps-rodada-detalhe__foco">
                Responsáveis: {configEtapaAtiva.participantesTexto}
              </span>
            </div>
            <p className="ps-rodada-detalhe__resumo">{configEtapaAtiva.resumo}</p>
            <div className="ps-rodada-sinais">
              {configEtapaAtiva.sinaisChave.map((sinal) => (
                <span key={sinal} className="ps-rodada-sinal-chip">
                  <FileCheck2 size={13} aria-hidden="true" />
                  <span>{sinal}</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Simulador de Eventos / Chamados Rápidos */}
        <section
          className="ps-chamados-box"
          aria-label="Simulador de eventos e chamados rápidos"
        >
          <div className="ps-simulacao-titulo-wrap">
            <h3 className="ps-simulacao-titulo">
              <Zap size={18} aria-hidden="true" />
              <span>Simulador de Eventos / Chamados Rápidos</span>
            </h3>
            <p className="ps-simulacao-desc">
              Dispare situações operacionais ou incidentes para acionar automaticamente a frente
              responsável e gerar protocolo no feed ({modoOperacao === 'normal' ? 'PS-OPS-XXXX' : 'PS-S1-XXXX'}).
            </p>
          </div>

          <div className="ps-chamados-grid">
            {CHAMADOS_RAPIDOS.map((chamado) => (
              <button
                key={chamado.id}
                type="button"
                onClick={() => handleDispararChamado(chamado)}
                className={`ps-chamado-btn ${
                  chamado.critico ? 'ps-chamado-btn--critico' : ''
                }`}
              >
                <div className="ps-chamado-btn__topo">
                  <span>{chamado.titulo}</span>
                  <Zap size={14} aria-hidden="true" />
                </div>
                <span className="ps-chamado-btn__meta">{chamado.frenteLabel}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Feed / Histórico de Eventos da Simulação */}
        <section
          className="ps-feed-box"
          aria-live="polite"
          aria-label="Feed e histórico de eventos da simulação"
        >
          <div className="ps-feed-topo">
            <h3 className="ps-feed-topo__titulo">
              <Terminal size={18} aria-hidden="true" />
              <span>
                Feed &amp; Histórico de Eventos ({feedEventos.length})
              </span>
            </h3>

            <div className="ps-feed-topo__acoes">
              {ultimoEvento && (
                <button
                  type="button"
                  onClick={() => handleCopiarEvento(ultimoEvento)}
                  className="ps-btn-copiar"
                >
                  {eventoCopiadoId === ultimoEvento.id ? (
                    <>
                      <Check size={15} aria-hidden="true" />
                      <span>Registro Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy size={15} aria-hidden="true" />
                      <span>Copiar Registro ({ultimoEvento.codigo})</span>
                    </>
                  )}
                </button>
              )}

              {feedEventos.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFeedEventos([]);
                    setEventoCopiadoId(null);
                  }}
                  className="ps-btn-limpar-feed"
                >
                  <Trash2 size={14} aria-hidden="true" />
                  <span>Limpar Histórico</span>
                </button>
              )}
            </div>
          </div>

          {feedEventos.length > 0 ? (
            <div className="ps-feed-lista">
              {feedEventos.map((evento, index) => (
                <article
                  key={evento.id}
                  className={`ps-feed-item ${index === 0 ? 'ps-feed-item--destaque' : ''}`}
                >
                  <div className="ps-feed-item__cabecalho">
                    <div className="ps-feed-item__badges">
                      <span
                        className={`ps-protocolo-codigo ${
                          evento.modo === 'crise' ? 'ps-protocolo-codigo--crise' : ''
                        }`}
                      >
                        {evento.codigo}
                      </span>
                      <span className="ps-protocolo-horario">
                        <Clock size={12} aria-hidden="true" />
                        <span>
                          {evento.horario} · {evento.data}
                        </span>
                      </span>
                      <span className="ps-protocolo-horario">{evento.etapaLabel}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopiarEvento(evento)}
                      className="ps-btn-step"
                    >
                      {eventoCopiadoId === evento.id ? (
                        <>
                          <Check size={13} aria-hidden="true" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} aria-hidden="true" />
                          <span>Copiar Registro</span>
                        </>
                      )}
                    </button>
                  </div>

                  <h4 className="ps-feed-item__evento">{evento.tituloEvento}</h4>
                  <p className="ps-feed-item__responsavel">
                    Responsável: {evento.membro.nome} ({evento.membro.frente})
                  </p>
                  <p className="ps-feed-item__acao">{evento.acaoExecutada}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="ps-feed-vazio">
              Nenhum evento registrado ainda nesta sessão. Dispare um <strong>Chamado Rápido</strong> acima
              ou clique em <strong>Acionar Plantão</strong> em qualquer card da equipe para gerar o
              protocolo ({modoOperacao === 'normal' ? 'PS-OPS-XXXX' : 'PS-S1-XXXX'}).
            </div>
          )}
        </section>

        {/* Barra de Filtros por Frente e Busca em Tempo Real */}
        <section className="ps-filtros-bar" aria-label="Filtros e busca de especialistas">
          <div className="ps-filtros-frentes" role="group" aria-label="Filtrar por frente">
            {FRENTES_FILTRO.map((frente) => {
              const ativo = frenteSelecionada === frente;
              return (
                <button
                  key={frente}
                  type="button"
                  onClick={() => setFrenteSelecionada(frente)}
                  aria-pressed={ativo}
                  className={`ps-filtro-btn ${ativo ? 'ps-filtro-btn--ativo' : ''}`}
                >
                  {frente}
                </button>
              );
            })}
          </div>

          <div className="ps-busca-linha">
            <div className="ps-busca-input-wrap">
              <Search size={16} className="ps-busca-icone" aria-hidden="true" />
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por nome, cargo ou termo técnico (ex: backup, LGPD, vssadmin, 445/TCP, SLA)..."
                aria-label="Buscar especialista por nome, cargo ou termo técnico"
                className="ps-busca-input"
              />
              {busca && (
                <button
                  type="button"
                  onClick={() => setBusca('')}
                  className="ps-busca-limpar"
                  aria-label="Limpar busca"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="ps-resultados-meta">
              <span>
                Exibindo <strong>{membrosFiltrados.length}</strong> de{' '}
                <strong>{EQUIPE_SUPORTE.length}</strong> especialistas
              </span>
              {(frenteSelecionada !== 'TODOS' || busca.trim() !== '') && (
                <button type="button" onClick={limparFiltros} className="ps-btn-step">
                  Limpar filtros
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Diretório Responsivo dos 5 Especialistas */}
        {membrosFiltrados.length > 0 ? (
          <div className="ps-equipe-grid">
            {membrosFiltrados.map((membro) => (
              <CardMembro
                key={membro.id}
                membro={membro}
                modoOperacao={modoOperacao}
                etapaAtiva={etapaAtiva}
                ativoNaEtapa={configEtapaAtiva.membrosIds.includes(membro.id)}
                selecionadoNoProtocolo={ultimoEvento?.membro.id === membro.id}
                onAcionarPlantao={handleAcionarPlantao}
              />
            ))}
          </div>
        ) : (
          <div className="ps-estado-vazio" role="status">
            <p>
              Nenhum integrante encontrado para os critérios selecionados (frente{' '}
              <strong>{frenteSelecionada}</strong>
              {busca ? ` e termo "${busca}"` : ''}).
            </p>
            <button
              type="button"
              onClick={limparFiltros}
              className="ps-btn-step ps-btn-step--primario"
            >
              Mostrar toda a equipe
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
