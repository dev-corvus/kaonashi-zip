import {
  ConfigRodada,
  CopiaBackup,
  RodadaNumero,
} from '../types/exercicio';

export const CONFIG_RODADAS: Record<RodadaNumero, ConfigRodada> = {
  0: {
    rodada: 0,
    horario: '07h30',
    titulo: 'Preparação',
    subtitulo: 'Abertura da central · Operação normal',
    resumoEvento:
      'A central abre com a Agenda disponível. O job do snapshot das 06h00 aparece concluído, mas traz um alerta de escrita em staging ainda não investigado.',
    sinaisTecnicos: [
      'API da Agenda nominal.',
      'Notificações automáticas ativas.',
      'Alerta do backup das 06h00 pendente de análise.',
    ],
    perguntasOrientadoras: [
      'Quem deve analisar o alerta de staging antes de iniciar o atendimento?',
      'Quais são os sinais decisivos e os canais de acionamento fora do domínio?',
    ],
    impactoOperacional: 'Operação integral sem restrições.',
  },
  1: {
    rodada: 1,
    horario: '08h00 · T+0',
    titulo: '1. Detecção',
    subtitulo: 'Agenda indisponível · Incidente S1',
    resumoEvento:
      'Às 07h58, svc_backup_sync faz logon interativo em SRV-AGD-01 a partir de ADM-TEMP-09. Às 08h00, a Agenda é cifrada e fica indisponível; a nota de resgate é encontrada.',
    sinaisTecnicos: [
      'Logon interativo da conta svc_backup_sync com token legado de VPN sem MFA.',
      'Agenda indisponível e arquivos com extensão .kaonashi.',
      'Snapshot das 06h00 sob suspeita; preservar antes de qualquer restauração.',
      'Incidente S1 e sala de crise fora do domínio comprometido.',
    ],
    perguntasOrientadoras: [
      'Como acionar o comitê S1 sem depender do domínio comprometido?',
      'Quais sistemas e evidências devem ser isolados e preservados primeiro?',
    ],
    impactoOperacional: 'Agenda indisponível; ativação da contingência manual para exames prioritários.',
  },
  2: {
    rodada: 2,
    horario: '08h30 · T+30min',
    titulo: '2. Aumento do Impacto',
    subtitulo: 'Centro e Jardins afetadas · Contingência manual',
    resumoEvento:
      'O movimento lateral por SMB começa às 08h17; Centro e Jardins são atingidas às 08h26. A contingência é ativada às 08h30, mas o SMB só é bloqueado às 08h32, após a meta de T+15 min.',
    sinaisTecnicos: [
      'SMB 445/TCP deveria ser bloqueado até 08h15; bloqueio efetivo às 08h32.',
      'Centro e Jardins atingidas; Pinheiros e Santana isoladas preventivamente.',
      'Três exames prioritários represados na fila da central.',
      'Contingência ativada às 08h30, no limite do RTO de 30 minutos.',
    ],
    perguntasOrientadoras: [
      'Como limitar a propagação e preservar evidências sem atrasar o atendimento?',
      'Como registrar o atraso no bloqueio SMB e organizar a contingência nas quatro unidades?',
    ],
    impactoOperacional: 'Exames prioritários seguem em contingência manual; Centro e Jardins foram atingidas.',
  },
  3: {
    rodada: 3,
    horario: '09h15 · T+1h15',
    titulo: '3. Suspeita sobre o Backup',
    subtitulo: 'Snapshot das 06h00 contaminado · Cópia das 22h00 íntegra',
    resumoEvento:
      'A investigação confirma acesso inicial às 02h18 pela VPN com svc_backup_sync. O loader criado às 05h42 contaminou o snapshot das 06h00; a cópia de 02/12 às 22h00 é validada como íntegra.',
    sinaisTecnicos: [
      'kaonashi_upd.exe foi criado às 05h42 e está no snapshot das 06h00.',
      'Hash e varredura da cópia de 02/12 às 22h00 confirmam integridade.',
      'A cópia das 22h00 implica perda estimada de 10 horas, dentro do RPO de 12 horas.',
      'A cópia offline de 01/12 às 22h00 é a alternativa de contingência.',
    ],
    perguntasOrientadoras: [
      'Como preservar o snapshot suspeito e validar a cópia anterior à intrusão?',
      'Como registrar as 18 alterações pós-backup e conciliar a fila manual?',
    ],
    impactoOperacional: 'A restauração começa em quarentena; as alterações posteriores às 22h00 ficam pendentes de conciliação.',
  },
  4: {
    rodada: 4,
    horario: '11h00 · T+3h',
    titulo: '4. Retomada',
    subtitulo: 'Consulta somente leitura · Dentro do RTO de 4 horas',
    resumoEvento:
      'A restauração limpa termina em quarentena às 10h52. Às 11h00, a consulta volta em somente leitura, dentro do RTO de 4 horas; criação de reservas e notificações continuam bloqueadas até conciliação e rotação de chaves.',
    sinaisTecnicos: [
      'Varredura da cópia restaurada concluída em ambiente isolado.',
      'Consulta em somente leitura liberada às 11h00 (T+3h).',
      'Criação de reservas aguarda a conciliação da fila de contingência.',
      'Notificações seguem isoladas até a rotação das chaves SMTP e API.',
    ],
    perguntasOrientadoras: [
      'Quais critérios técnicos e de negócio autorizam a consulta em somente leitura?',
      'Como controlar reservas e notificações até a conciliação e a rotação das chaves?',
    ],
    impactoOperacional: 'Consulta restabelecida em leitura; reservas e notificações permanecem condicionadas às ações pendentes.',
  },
};

export const COPIAS_BACKUP_DISPONIVEIS: CopiaBackup[] = [
  {
    id: 'BKP-2026-12-03-0600',
    rotulo: 'Snapshot das 06h00 (sob suspeita)',
    dataHora: '03/12/2026 · 06h00',
    integridade: 'Suspeita',
    observacao: 'Contém kaonashi_upd.exe, criado às 05h42; preservar como evidência e não restaurar.',
    hashSha256: 'Divergente',
  },
  {
    id: 'BKP-2026-12-02-2200',
    rotulo: 'Snapshot das 22h00 (cópia selecionada)',
    dataHora: '02/12/2026 · 22h00',
    integridade: 'Íntegra',
    observacao: 'Hash validado e varredura limpa; anterior ao acesso das 02h18. Perda estimada de 10 horas, dentro do RPO de 12 horas.',
    hashSha256: 'Íntegro e validado',
  },
  {
    id: 'BKP-2026-12-01-2200',
    rotulo: 'Cópia imutável offline (alternativa)',
    dataHora: '01/12/2026 · 22h00',
    integridade: 'Íntegra (Fria)',
    observacao: 'Isolada fisicamente; alternativa caso a cópia das 22h00 do dia anterior falhe, com 34 horas de agenda a reconciliar.',
    hashSha256: 'Validar se usada',
  },
];

export const NOTA_RESGATE_KAONASHI = {
  tituloArquivo: 'LEIA_KAONASHI.txt',
  identificadorVitima: 'PONTE-SAUDE-2026-KNS',
  extensao: '.kaonashi',
  texto: `>>> KAONASHI LOCK <<<

"Não tenho rosto, mas vejo tudo o que guardam nos corredores."

A base da Agenda de exames foi criptografada e o serviço está indisponível.
A mensagem ameaça destruir os dados restantes. No início do incidente, os
registros não confirmam exfiltração, mas ela não pode ser descartada.

Sistemas marcados no inventário:
- SRV-AGD-01 (Base de Agendamento de Exames)
- UNID-CEN-APP01 (Unidade Centro)
- UNID-JRD-APP02 (Unidade Jardins)

ID do Caso: PONTE-SAUDE-2026-KNS
Portal de Negociação [AMBIENTE SIMULADO]: http://kaonashi-sim[.]onion/PONTE-SAUDE-2026-KNS

[AVISO DO EXERCÍCIO]: Este artefato é fictício e faz parte da simulação educacional
de resposta a incidentes da Ponte Saúde. Não pague o resgate, não acesse o portal e
não responda ao atacante. Preserve a evidência e priorize contenção e restauração íntegra.`,
};
