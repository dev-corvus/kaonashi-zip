export type PapelId =
  | 'ir_lead'
  | 'soc_csirt'
  | 'infra_ti'
  | 'continuidade'
  | 'grc';

export interface PapelEquipe {
  id: PapelId;
  titulo: string;
  sigla: string;
  responsabilidadeGeral: string;
  nomeIntegrante: string;
  focoPorRodada: Record<RodadaNumero, string>;
}

export type RodadaNumero = 0 | 1 | 2 | 3 | 4;

export type StatusConsulta = 'disponivel' | 'indisponivel' | 'somente_leitura';
export type StatusAgendamento = 'disponivel' | 'bloqueado' | 'aguardando_conciliacao';
export type StatusContingencia = 'inativa' | 'ativa';
export type StatusNotificacoes = 'disponivel' | 'indisponivel';

export interface EstadoServicos {
  consulta: StatusConsulta;
  agendamento: StatusAgendamento;
  contingencia: StatusContingencia;
  notificacoes: StatusNotificacoes;
}

export type PrioridadeExame = 'Rotina' | 'Urgente' | 'Prioritário';

export type StatusReserva =
  | 'Confirmado'
  | 'Aguardando confirmação'
  | 'Reagendado'
  | 'Cancelado'
  | 'Conciliado (Contingência)';

export type StatusConfirmacaoPaciente =
  | 'Automática enviada'
  | 'Pendente (notificações offline)'
  | 'Confirmação manual registrada';

export interface Agendamento {
  id: string;
  pacienteId: string;
  pacienteIniciais: string;
  exame: string;
  unidade: string;
  data: string; // YYYY-MM-DD
  horario: string; // HH:mm
  prioridade: PrioridadeExame;
  statusReserva: StatusReserva;
  statusConfirmacao: StatusConfirmacaoPaciente;
  observacaoConfirmacao?: string;
  origemContingenciaId?: string;
}

export type StatusItemContingencia =
  | 'Solicitado'
  | 'Confirmado com unidade'
  | 'Conciliado';

export interface ItemContingencia {
  id: string;
  pacienteId: string;
  pacienteIniciais: string;
  exame: string;
  unidade: string;
  data: string;
  horario: string;
  prioridade: PrioridadeExame;
  responsavelPapel: PapelId;
  responsavelNome: string;
  estadoReserva: StatusItemContingencia;
  marcadoParaConciliacao: boolean;
  observacoes: string;
  criadoEm: string;
  agendamentoOficialId?: string;
}

export type FonteLog =
  | 'EDR/SIEM'
  | 'Rede/AD'
  | 'Backup/VSS'
  | 'Aplicação/Agenda'
  | 'Auditoria';

export type SeveridadeLog = 'Info' | 'Alerta' | 'Crítico';

export interface EvidenciaAnexo {
  id: string;
  nome: string;
  tipo: string;
  tamanho: number;
  sha256: string;
  enviadoEm: string;
  downloadUrl: string;
}

export interface EventoLog {
  id: string;
  rodada: RodadaNumero;
  timestamp: string;
  fonte: FonteLog;
  severidade: SeveridadeLog;
  hostOuServico: string;
  unidade: string;
  resumo: string;
  detalheTecnico: string;
  atorOuConta: string;
  artefato?: string;
  papeisRelacionados: PapelId[];
  evidenciaPreservada: boolean;
  anexos?: EvidenciaAnexo[];
  origemDinamica?: boolean;
}

export interface CopiaBackup {
  id: string;
  rotulo: string;
  dataHora: string;
  integridade: 'Suspeita' | 'Íntegra' | 'Íntegra (Fria)';
  observacao: string;
  hashSha256: string;
}

export interface DecisaoRodada {
  rodada: RodadaNumero;
  decisao: string;
  justificativa: string;
  papelResponsavel: PapelId;
  comunicacao: string;
  pendencias: string;
  registradoEm: string;
  // Campos específicos da Rodada 3 (Suspeita sobre o backup)
  copiaBackupSelecionada?: string;
  verificacoesExigidas?: string;
  tratamentoPosBackup?: string;
  statusAprovacao?: 'pendente' | 'aprovada';
  responsavelConta?: string;
  aprovadoPor?: string;
}

export interface EventoLinhaTempo {
  id: string;
  rodada: RodadaNumero;
  horarioSimulado: string;
  titulo: string;
  descricao: string;
  tipo: 'cenario' | 'equipe' | 'sistema' | 'evidencia';
  papelRelacionado?: PapelId | null;
}

export interface AcaoCorretivaAta {
  id: string;
  descricao: string;
  papelResponsavel: PapelId;
  prazo: string;
  formaVerificacao: string;
  concluida: boolean;
}

export interface ConfigRodada {
  rodada: RodadaNumero;
  horario: string;
  titulo: string;
  subtitulo: string;
  resumoEvento: string;
  sinaisTecnicos: string[];
  perguntasOrientadoras: string[];
  impactoOperacional: string;
}

export type ModoNavegacao = 'central' | 'equipe';
