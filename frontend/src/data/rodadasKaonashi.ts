import {
  ConfigRodada,
  CopiaBackup,
  RodadaNumero,
} from '../types/exercicio';

export const CONFIG_RODADAS: Record<RodadaNumero, ConfigRodada> = {
  0: {
    rodada: 0,
    horario: '07h59',
    titulo: 'Preparação',
    subtitulo: 'Pré-incidente · Serviços ativos',
    resumoEvento:
      'Estado anterior ao primeiro sinal do incidente; o exercício usa exclusivamente dados fictícios.',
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
    horario: '08h00 · T+0',
    titulo: '1. Detecção',
    subtitulo: 'Ransomware confirmado · Acionamento S1',
    resumoEvento:
      'Recepção identifica a nota de resgate; arquivos de A1/A2 foram cifrados e o comitê é acionado como S1.',
    sinaisTecnicos: [
      'Nota de resgate e arquivos com extensão alterada em ativos críticos.',
      'EDR desativado em 40 servidores desde as 03h.',
      'Mensagem do grupo com prazo de 72 horas.',
      'VPN de fornecedor sem MFA como vetor presumido.',
    ],
    perguntasOrientadoras: [
      'Qual severidade e fluxo de acionamento adotar?',
      'O que isolar imediatamente sem perder evidências voláteis?',
    ],
    impactoOperacional: 'Agenda indisponível; ativação da contingência manual para exames prioritários.',
  },
  2: {
    rodada: 2,
    horario: '12h00 · T+4h',
    titulo: '2. Aumento do Impacto',
    subtitulo: 'Betim e RIS afetados · Exames prioritários',
    resumoEvento:
      'Estações de Betim são cifradas, o RIS perde a worklist e há publicação de registros fictícios.',
    sinaisTecnicos: [
      'Criptografia detectada em Betim e indisponibilidade do RIS.',
      '200 registros fictícios publicados pelo grupo.',
      'Jornal local solicita posicionamento; regulação SUS consulta vagas.',
    ],
    perguntasOrientadoras: [
      'Ativar a fila de Contingência manual agora?',
      'Como orientar recepções Centro e Jardins?',
    ],
    impactoOperacional: 'Atendimento prioritário manual; comunicação permanece em rascunho.',
  },
  3: {
    rodada: 3,
    horario: '20h00 · T+12h',
    titulo: '3. Suspeita sobre o Backup',
    subtitulo: 'Backups locais comprometidos · Cópia imutável',
    resumoEvento:
      'Os três backups locais mais recentes estão cifrados; a cópia imutável limpa exige 14 horas de download.',
    sinaisTecnicos: [
      'A entrada ocorreu pela VPN de fornecedor sem MFA.',
      'A conta de backup excluiu pontos de restauração; o appliance local vira evidência.',
      'A cópia imutável escolhida é anterior à intrusão, com perda potencial de 12 dias.',
    ],
    perguntasOrientadoras: [
      'Qual cópia de backup restaurar e com quais verificações?',
      'Como tratar a perda de até 12 dias de agenda e a extensão do modo manual?',
    ],
    impactoOperacional: 'Contingência estendida; retomada do PonteAgenda prevista para T+56h.',
  },
  4: {
    rodada: 4,
    horario: '08h00 · T+48h',
    titulo: '4. Retomada',
    subtitulo: 'Critérios de restauração · Retomada gradual',
    resumoEvento:
      'Após 24 horas sem atividade maliciosa, o grupo precisa explicar divergências e cumprir todos os critérios antes da liberação.',
    sinaisTecnicos: [
      'Três de 50 agendamentos divergem por serem posteriores ao ponto de restauração.',
      'AD liberado em T+40h; banco da agenda em T+52h.',
      'PonteAgenda liberado para a central em T+56h.',
    ],
    perguntasOrientadoras: [
      'Quais testes validam a liberação em somente leitura?',
      'Como confirmar pacientes enquanto notificações estão offline?',
    ],
    impactoOperacional: 'Retomada gradual, monitoração reforçada e conciliação manual com dupla conferência.',
  },
};

export const COPIAS_BACKUP_DISPONIVEIS: CopiaBackup[] = [
  {
    id: 'BKP-LOCAL-RECENTE',
    rotulo: 'Backups locais mais recentes (comprometidos)',
    dataHora: 'Últimos três backups',
    integridade: 'Suspeita',
    observacao: 'Os três backups locais mais recentes estão cifrados; o appliance é preservado como evidência.',
    hashSha256: 'Não informado no cenário',
  },
  {
    id: 'BKP-IMUTAVEL-PRE-INTRUSAO',
    rotulo: 'Cópia imutável anterior à entrada do atacante',
    dataHora: '12 dias antes da intrusão',
    integridade: 'Íntegra',
    observacao: 'Ponto de restauração escolhido; baixar e restaurar em rede isolada leva 14 horas.',
    hashSha256: 'Validar durante o exercício',
  },
  {
    id: 'BKP-IMUTAVEL-ALTERNATIVA',
    rotulo: 'Outra cópia imutável disponível para análise',
    dataHora: 'Ponto anterior não especificado',
    integridade: 'Íntegra (Fria)',
    observacao: 'Não selecionar sem confirmar que o ponto é anterior à intrusão e íntegro.',
    hashSha256: 'Validar durante o exercício',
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
