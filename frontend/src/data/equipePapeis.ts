import { PapelEquipe } from '../types/exercicio';

export const PAPEIS_INICIAIS: PapelEquipe[] = [
  {
    id: 'ir_lead',
    titulo: 'Gestora de Crise / Coordenadora de Resposta a Incidentes (IR Lead)',
    sigla: 'IR Lead',
    responsabilidadeGeral:
      'Aciona a equipe, define severidade, alinha comunicação e valida decisões críticas.',
    nomeIntegrante: 'Integrante 1 (IR Lead)',
    focoPorRodada: {
      0: 'Alinhar prontidão da equipe antes do pico matinal.',
      1: 'Definir severidade crítica e autorizar contenção imediata.',
      2: 'Aprovar a contingência às 08h30 e registrar o atraso no bloqueio SMB.',
      3: 'Decidir a restauração pela cópia íntegra das 22h00 dentro do RPO.',
      4: 'Autorizar consulta somente leitura às 11h00 e acompanhar pendências.',
    },
  },
  {
    id: 'soc_csirt',
    titulo: 'Analista de Segurança / Resposta a Incidentes (SOC / CSIRT)',
    sigla: 'SOC / CSIRT',
    responsabilidadeGeral:
      'Triagem, análise forense, preservação de evidências, causa raiz e erradicação.',
    nomeIntegrante: 'Integrante 2 (SOC / CSIRT)',
    focoPorRodada: {
      0: 'Monitorar linha de base no EDR e autenticações.',
      1: 'Investigar o logon de svc_backup_sync e preservar os sinais .kaonashi.',
      2: 'Correlacionar o movimento SMB que atingiu Centro e Jardins.',
      3: 'Confirmar o loader no snapshot das 06h00 e validar o das 22h00.',
      4: 'Confirmar varredura limpa antes de liberar consulta em leitura.',
    },
  },
  {
    id: 'infra_ti',
    titulo: 'Especialista de Infraestrutura e Redes (TI)',
    sigla: 'Infra / TI',
    responsabilidadeGeral:
      'Isolamento de rede/servidores, revogação de credenciais e restauração limpa.',
    nomeIntegrante: 'Integrante 3 (Infra / TI)',
    focoPorRodada: {
      0: 'Verificar saúde dos servidores e jobs de backup.',
      1: 'Isolar a rede, revogar svc_backup_sync e preservar evidências.',
      2: 'Conter SMB 445/TCP e isolar as quatro unidades conforme o impacto.',
      3: 'Preservar o snapshot suspeito e preparar restauração das 22h00.',
      4: 'Manter notificações isoladas até a rotação das chaves SMTP e API.',
    },
  },
  {
    id: 'continuidade',
    titulo: 'Coordenadora de Continuidade de Negócios e Operações Clínicas',
    sigla: 'Continuidade',
    responsabilidadeGeral:
      'Aciona contingência manual, prioriza exames e coordena a recepção.',
    nomeIntegrante: 'Integrante 4 (Continuidade)',
    focoPorRodada: {
      0: 'Acompanhar fluxo normal de atendimento.',
      1: 'Orientar recepções e identificar exames prioritários represados.',
      2: 'Ativar a fila manual até 08h30 e coordenar as quatro unidades.',
      3: 'Mapear as 18 alterações posteriores ao backup das 22h00.',
      4: 'Conciliar a fila antes de liberar novas reservas.',
    },
  },
  {
    id: 'grc',
    titulo: 'Especialista de Sistemas e Governança / Riscos (GRC)',
    sigla: 'Sistemas / GRC',
    responsabilidadeGeral:
      'Mapeia riscos/ativos, valida testes funcionais, linha do tempo e Ata final.',
    nomeIntegrante: 'Integrante 5 (Sistemas / GRC)',
    focoPorRodada: {
      0: 'Manter matriz de dependências da Agenda.',
      1: 'Registrar detecção, riscos e decisões iniciais.',
      2: 'Documentar o impacto em Centro e Jardins e o atraso SMB T+32.',
      3: 'Registrar a perda de 10 horas e sua aderência ao RPO de 12 horas.',
      4: 'Registrar consulta em leitura e pendências de conciliação e notificações.',
    },
  },
];
