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
      2: 'Aprovar contingência e comunicado às unidades afetadas.',
      3: 'Decidir RPO/janela de restauração frente ao backup suspeito.',
      4: 'Validar retorno gradual e fechamento da crise.',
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
      1: 'Triar alertas .kaonashi e preservar evidências nos logs.',
      2: 'Rastrear movimento lateral para Centro e Jardins.',
      3: 'Analisar IOCs no snapshot das 06h00 vs. 22h00.',
      4: 'Confirmar erradicação antes de liberar leitura.',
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
      1: 'Isolar VLAN clínica e revogar svc_backup_sync.',
      2: 'Bloquear tráfego SMB lateral entre unidades.',
      3: 'Auditar hashes e preparar restore da cópia íntegra.',
      4: 'Subir leitura segura e estabilizar mensageria.',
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
      1: 'Orientar recepção e triar exames urgentes da manhã.',
      2: 'Ativar fila compartilhada para exames prioritários.',
      3: 'Mapear agendamentos realizados após o último backup limpo.',
      4: 'Conciliar reservas manuais e confirmações aos pacientes.',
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
      2: 'Documentar impacto em duas unidades e pendências.',
      3: 'Avaliar risco de reinfecção vs. perda de dados (RPO).',
      4: 'Validar testes em leitura e fechar a Ata.',
    },
  },
];
