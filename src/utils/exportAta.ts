import { CONFIG_RODADAS } from '../data/rodadasKaonashi';
import {
  AcaoCorretivaAta,
  DecisaoRodada,
  EventoLinhaTempo,
  EventoLog,
  ItemContingencia,
  PapelEquipe,
  RodadaNumero,
} from '../types/exercicio';

function baixarArquivo(nome: string, conteudo: string, tipo: string): void {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportarAtaMarkdown(params: {
  papeis: PapelEquipe[];
  decisoes: Partial<Record<RodadaNumero, DecisaoRodada>>;
  evidenciasPreservadas: EventoLog[];
  acoesCorretivas: AcaoCorretivaAta[];
}): void {
  const { papeis, decisoes, evidenciasPreservadas, acoesCorretivas } = params;
  const linhas: string[] = [
    '# Ata do Exercício — Ponte Saúde (Kaonashi)',
    '',
    '## Equipe (5 Papéis)',
    ...papeis.map((p) => `- **${p.titulo}**: ${p.nomeIntegrante}`),
    '',
    '## Decisões por Rodada',
    ...([1, 2, 3, 4] as RodadaNumero[]).map((r) => {
      const d = decisoes[r];
      const cfg = CONFIG_RODADAS[r];
      if (!d) return `### ${cfg.titulo} (${cfg.horario})\n- Sem decisão registrada.\n`;
      const resp = papeis.find((p) => p.id === d.papelResponsavel);
      return [
        `### ${cfg.titulo} (${cfg.horario})`,
        `- **Decisão**: ${d.decisao}`,
        `- **Responsável**: ${resp?.sigla || d.papelResponsavel} (${resp?.nomeIntegrante || ''})`,
        d.justificativa ? `- **Justificativa**: ${d.justificativa}` : '',
        d.copiaBackupSelecionada
          ? `- **Backup**: ${d.copiaBackupSelecionada} | ${d.verificacoesExigidas || '—'} | ${d.tratamentoPosBackup || '—'}`
          : '',
        '',
      ]
        .filter(Boolean)
        .join('\n');
    }),
    '## Evidências Preservadas',
    ...(evidenciasPreservadas.length === 0
      ? ['- Nenhuma evidência marcada.']
      : evidenciasPreservadas.map(
          (ev) => `- [${ev.timestamp}] ${ev.id}: ${ev.resumo}`,
        )),
    '',
    '## Ações Corretivas',
    ...acoesCorretivas.map((ac) => {
      const resp = papeis.find((p) => p.id === ac.papelResponsavel);
      return `- [${ac.concluida ? 'x' : ' '}] **${ac.id}** (${resp?.sigla} · ${ac.prazo}): ${ac.descricao} — Verificação: ${ac.formaVerificacao}`;
    }),
  ];

  baixarArquivo(
    'ata-kaonashi-ponte-saude.md',
    linhas.join('\n'),
    'text/markdown;charset=utf-8',
  );
}

export function exportarAtaJson(params: {
  papeis: PapelEquipe[];
  decisoes: Partial<Record<RodadaNumero, DecisaoRodada>>;
  evidenciasPreservadas: EventoLog[];
  linhaTempo: EventoLinhaTempo[];
  filaContingencia: ItemContingencia[];
  acoesCorretivas: AcaoCorretivaAta[];
}): void {
  const payload = {
    organizacao: 'Ponte Saúde',
    incidente: 'Kaonashi',
    exportadoEm: new Date().toISOString(),
    equipe: params.papeis.map((p) => ({
      papel: p.titulo,
      integrante: p.nomeIntegrante,
    })),
    decisoes: params.decisoes,
    evidenciasPreservadas: params.evidenciasPreservadas,
    linhaTempo: params.linhaTempo,
    filaContingencia: params.filaContingencia,
    acoesCorretivas: params.acoesCorretivas,
  };

  baixarArquivo(
    'ata-kaonashi-ponte-saude.json',
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8',
  );
}
