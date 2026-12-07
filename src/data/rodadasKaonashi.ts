import {
  AcaoCorretivaAta,
  ConfigRodada,
  CopiaBackup,
  EventoLinhaTempo,
  RodadaNumero,
} from '../types/exercicio';

export const CONFIG_RODADAS: Record<RodadaNumero, ConfigRodada> = {
  0: {
    rodada: 0,
    horario: '07h30',
    titulo: 'Operação Normal',
    subtitulo: 'Pré-incidente · Serviços ativos',
    resumoEvento:
      'Central de atendimento operando normalmente às 07h30 com consulta, agendamentos e notificações ativos.',
    sinaisTecnicos: [
      'API da Agenda nominal.',
      'Notificações automáticas ativas.',
      'Backup das 06h00 concluído no log.',
    ],
    perguntasOrientadoras: [
      'Quais ativos da Agenda têm maior impacto assistencial?',
      'Papéis de contenção vs. contingência estão claros?',
    ],
    impactoOperacional: 'Operação integral sem restrições.',
  },
  1: {
    rodada: 1,
    horario: '08h00',
    titulo: '1. Detecção',
    subtitulo: 'Kaonashi ativo · Agenda indisponível',
    resumoEvento:
      'Agenda exibe Sistema indisponível. Consulta e criação bloqueadas após criptografia .kaonashi e nota LEIA_KAONASHI.txt.',
    sinaisTecnicos: [
      'Renomeação em massa .kaonashi em SRV-AGD-01.',
      'Tentativa de exclusão de Shadow Copies (vssadmin).',
      'Nota LEIA_KAONASHI.txt gerada nos volumes.',
      'Logon anômalo da conta svc_backup_sync.',
    ],
    perguntasOrientadoras: [
      'Qual severidade e fluxo de acionamento adotar?',
      'O que isolar imediatamente sem perder evidências voláteis?',
    ],
    impactoOperacional: 'Consulta, criação e notificações bloqueadas.',
  },
  2: {
    rodada: 2,
    horario: '08h30',
    titulo: '2. Aumento do Impacto',
    subtitulo: 'Duas unidades afetadas · Exames prioritários',
    resumoEvento:
      'Propagação confirmada para Unidade Centro e Unidade Jardins com exames prioritários pela manhã.',
    sinaisTecnicos: [
      'Tráfego SMB (445) atingiu UNID-CEN-APP01 e UNID-JRD-APP02.',
      'Impressão de etiquetas parada nas duas unidades.',
      'Exames prioritários aguardando fila manual.',
    ],
    perguntasOrientadoras: [
      'Ativar a fila de Contingência manual agora?',
      'Como orientar recepções Centro e Jardins?',
    ],
    impactoOperacional: 'Sistema bloqueado; contingência libera fila prioritária.',
  },
  3: {
    rodada: 3,
    horario: '09h15',
    titulo: '3. Suspeita sobre o Backup',
    subtitulo: 'Snapshot das 06h00 comprometido',
    resumoEvento:
      'Auditoria aponta Backup mais recente sob suspeita (06h00). Contingência permanece ativa.',
    sinaisTecnicos: [
      'BKP-2026-12-03-0600 contém kaonashi_upd.exe (05h42).',
      'Acesso inicial da madrugada detectado às 02h18.',
      'BKP-2026-12-02-2200 (22h00) íntegro e sem IOCs.',
    ],
    perguntasOrientadoras: [
      'Qual cópia de backup restaurar e com quais verificações?',
      'Como tratar agendamentos feitos após a cópia escolhida?',
    ],
    impactoOperacional: 'Agenda bloqueada; contingência segue ativa.',
  },
  4: {
    rodada: 4,
    horario: '11h00',
    titulo: '4. Retomada',
    subtitulo: 'Leitura sob validação · Conciliação pendente',
    resumoEvento:
      'Consulta volta em somente leitura após validação. Novas reservas exigem conciliar a contingência.',
    sinaisTecnicos: [
      'Instância restaurada de BKP-2026-12-02-2200 pronta para validação.',
      'Consulta liberada somente em leitura após aceite.',
      'Gateway de notificações com status independente.',
    ],
    perguntasOrientadoras: [
      'Quais testes validam a liberação em somente leitura?',
      'Como confirmar pacientes enquanto notificações estão offline?',
    ],
    impactoOperacional: 'Leitura validável; criação depende de conciliação.',
  },
};

export const COPIAS_BACKUP_DISPONIVEIS: CopiaBackup[] = [
  {
    id: 'BKP-2026-12-03-0600',
    rotulo: 'Snapshot Matinal · 03/12 às 06h00 (Mais recente)',
    dataHora: '2026-12-03 06:00',
    integridade: 'Suspeita',
    observacao: 'Contém binário kaonashi_upd.exe em staging (05h42). Alto risco de reinfecção.',
    hashSha256: 'e3b0c44298fc1c149afbf4c8996fb924...9a41 (divergente)',
  },
  {
    id: 'BKP-2026-12-02-2200',
    rotulo: 'Snapshot Noturno · 02/12 às 22h00 (Anterior à intrusão)',
    dataHora: '2026-12-02 22:00',
    integridade: 'Íntegra',
    observacao: 'Anterior ao acesso anômalo das 02h18. Janela de RPO de 10h até o incidente.',
    hashSha256: '4f8a91d2c7710be933aa48f90c22d18e...7c10 (validado)',
  },
  {
    id: 'BKP-2026-12-01-2200',
    rotulo: 'Cópia Imutável Offline · 01/12 às 22h00',
    dataHora: '2026-12-01 22:00',
    integridade: 'Íntegra (Fria)',
    observacao: 'Armazenamento air-gapped 100% isolado, porém exige reconciliar 34h de agenda.',
    hashSha256: '91bc02fe84a0194de3557a21bb44019a...3e88 (validado)',
  },
];

export const NOTA_RESGATE_KAONASHI = {
  tituloArquivo: 'LEIA_KAONASHI.txt',
  identificadorVitima: 'PONTE-SAUDE-2026-KNS',
  extensao: '.kaonashi',
  texto: `>>> KAONASHI LOCK <<<

"Não tenho rosto, mas vejo tudo o que guardam nos corredores."

Seus bancos de agenda clínica, laudos compartilhados e sistemas das unidades
foram selados com criptografia assimétrica. Tentativas de restaurar cópias
recentes contaminadas ou reiniciar os servidores sem nossa chave apenas
destruirão as tabelas de índice restantes.

Sistemas marcados no inventário:
- SRV-AGD-01 (Base de Agendamento de Exames)
- FS-CLINICO-01 (Repositório Compartilhado)
- UNID-CEN-APP01 / UNID-JRD-APP02 (Unidades Centro e Jardins)

ID do Caso: PONTE-SAUDE-2026-KNS
Portal de Negociação [AMBIENTE SIMULADO]: http://kaonashi-sim[.]onion/PONTE-SAUDE-2026-KNS

[AVISO DO EXERCÍCIO]: Este artefato é fictício e faz parte da simulação educacional
de resposta a incidentes da Ponte Saúde. Política institucional padrão proíbe pagamento
de resgate e prioriza contenção, preservação forense e restauração íntegra.`,
};

export const ACOES_CORRETIVAS_INICIAIS: AcaoCorretivaAta[] = [
  {
    id: 'ACT-01',
    descricao:
      'Implantar MFA obrigatório em VPN e restringir logon interativo da conta svc_backup_sync.',
    papelResponsavel: 'infra_ti',
    prazo: '2026-12-10',
    formaVerificacao: 'Auditoria de políticas no Active Directory e teste de bloqueio sem MFA.',
    concluida: false,
  },
  {
    id: 'ACT-02',
    descricao:
      'Criar regra de bloqueio automático no EDR para comandos de exclusão de Shadow Copies (vssadmin).',
    papelResponsavel: 'soc_csirt',
    prazo: '2026-12-08',
    formaVerificacao: 'Simulação controlada em host de homologação com registro de bloqueio no SIEM.',
    concluida: false,
  },
  {
    id: 'ACT-03',
    descricao:
      'Formalizar protocolo impresso e digital de conciliação da fila de contingência entre recepção e central.',
    papelResponsavel: 'continuidade',
    prazo: '2026-12-15',
    formaVerificacao: 'Teste simulado de conciliação com as unidades Centro e Jardins.',
    concluida: false,
  },
];

export const LINHA_TEMPO_INICIAL: EventoLinhaTempo[] = [
  {
    id: 'TL-001',
    rodada: 0,
    horarioSimulado: '07h30',
    titulo: 'Início do exercício — Operação Normal',
    descricao:
      'Central de atendimento operando com Agenda, criação de reservas e notificações automáticas disponíveis.',
    tipo: 'cenario',
  },
];
