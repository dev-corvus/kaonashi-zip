import React, { useState } from 'react';
import {
  CheckSquare,
  Download,
  FileJson,
  Plus,
  Printer,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { useExercicio } from '../../contexts/ExercicioContext';
import { CONFIG_RODADAS } from '../../data/rodadasKaonashi';
import { PapelId, RodadaNumero } from '../../types/exercicio';
import { exportarAtaJson, exportarAtaMarkdown } from '../../utils/exportAta';

export const AtaExercicioPage: React.FC = () => {
  const {
    papeis,
    decisoes,
    linhaTempo,
    evidenciasPreservadas,
    acoesCorretivas,
    filaContingencia,
    aprovarDecisaoRodada,
    adicionarAcaoCorretiva,
    alternarConclusaoAcao,
    removerAcaoCorretiva,
    reiniciarExercicio,
  } = useExercicio();

  const [descricaoAcao, setDescricaoAcao] = useState('');
  const [papelAcao, setPapelAcao] = useState<PapelId>('grc');
  const [prazoAcao, setPrazoAcao] = useState('2026-12-12');
  const [verificacaoAcao, setVerificacaoAcao] = useState('');
  const [confirmandoReset, setConfirmandoReset] = useState(false);

  const handleAdicionarAcao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricaoAcao.trim() || !verificacaoAcao.trim()) return;
    const adicionada = await adicionarAcaoCorretiva({
      descricao: descricaoAcao.trim(),
      papelResponsavel: papelAcao,
      prazo: prazoAcao,
      formaVerificacao: verificacaoAcao.trim(),
    });
    if (adicionada) {
      setDescricaoAcao('');
      setVerificacaoAcao('');
    }
  };

  const exportarMarkdown = () => {
    exportarAtaMarkdown({
      papeis,
      decisoes,
      evidenciasPreservadas,
      acoesCorretivas,
    });
  };

  const exportarJson = () => {
    exportarAtaJson({
      papeis,
      decisoes,
      evidenciasPreservadas,
      linhaTempo,
      filaContingencia,
      acoesCorretivas,
    });
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-marca text-2xl font-extrabold tracking-tight text-[var(--cor-texto)]">
          Ata do Exercício
        </h1>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--cor-primaria)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--cor-primaria-hover)]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Imprimir / PDF</span>
          </button>

          <button
            type="button"
            onClick={exportarMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-xs font-medium"
          >
            <Download className="h-3.5 w-3.5" />
            <span>.md</span>
          </button>

          <button
            type="button"
            onClick={exportarJson}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-xs font-medium"
          >
            <FileJson className="h-3.5 w-3.5" />
            <span>.json</span>
          </button>

          {!confirmandoReset ? (
            <button
              type="button"
              onClick={() => setConfirmandoReset(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--cor-borda-critica)] bg-white px-3 py-2 text-xs font-medium text-[var(--cor-critica)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reiniciar</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-2.5 py-1">
              <span className="text-xs font-medium text-[var(--cor-critica)]">
                Resetar?
              </span>
              <button
                type="button"
                onClick={() => {
                  reiniciarExercicio();
                  setConfirmandoReset(false);
                }}
                className="rounded bg-[var(--cor-critica)] px-2 py-1 text-xs font-medium text-white"
              >
                Sim
              </button>
              <button
                type="button"
                onClick={() => setConfirmandoReset(false)}
                className="rounded bg-white px-2 py-1 text-xs font-medium"
              >
                Não
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="hidden print-only border-b border-gray-300 pb-3">
        <h1 className="text-xl font-bold">Ponte Saúde — Ata do Exercício Kaonashi</h1>
      </div>

      {/* Equipe */}
      <section className="print-avoid-break rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
        <h2 className="font-marca text-base font-extrabold">Equipe (5 Papéis)</h2>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {papeis.map((p) => (
            <div
              key={p.id}
              className="rounded border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-xs"
            >
              <div className="font-bold text-[var(--cor-primaria)]">{p.sigla}</div>
              <div className="mt-0.5 font-medium">{p.nomeIntegrante}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Decisões */}
      <section className="grid gap-4 md:grid-cols-2">
        {([1, 2, 3, 4] as RodadaNumero[]).map((num) => {
          const cfg = CONFIG_RODADAS[num];
          const dec = decisoes[num];
          const papelInfo = dec
            ? papeis.find((p) => p.id === dec.papelResponsavel)
            : null;
          return (
            <div
              key={num}
              className="print-avoid-break rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4"
            >
              <div className="flex items-baseline justify-between border-b border-[var(--cor-borda)] pb-2">
                <h3 className="font-marca text-sm font-extrabold">{cfg.titulo}</h3>
                <span className="font-mono-tabular text-xs font-semibold text-[var(--cor-primaria)]">
                  {cfg.horario}
                </span>
              </div>
              {!dec ? (
                <p className="mt-2.5 text-xs text-[var(--cor-texto-suave)]">
                  Sem decisão registrada.
                </p>
              ) : (
                <div className="mt-2.5 space-y-1.5 text-xs">
                  <p className="text-sm text-[var(--cor-texto)]">{dec.decisao}</p>
                  {dec.copiaBackupSelecionada && (
                    <p className="font-mono-tabular text-[var(--cor-texto-suave)]">
                      Backup: {dec.copiaBackupSelecionada}
                    </p>
                  )}
                  <p className="text-[var(--cor-texto-suave)]">
                    Responsável: <strong>{papelInfo?.sigla}</strong>
                    {dec.comunicacao ? ` · ${dec.comunicacao}` : ''}
                  </p>
                  {dec.statusAprovacao === 'aprovada' ? (
                    <p className="text-[var(--cor-primaria)]">
                      Aprovada por <strong>{dec.aprovadoPor}</strong>
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void aprovarDecisaoRodada(num)}
                      className="rounded border border-[var(--cor-primaria)] px-2.5 py-1 text-xs font-medium text-[var(--cor-primaria)]"
                    >
                      Aprovar decisão
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Evidências + Linha do Tempo */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="print-avoid-break rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
          <h2 className="font-marca text-base font-extrabold">
            Evidências Preservadas ({evidenciasPreservadas.length})
          </h2>
          {evidenciasPreservadas.length === 0 ? (
            <p className="mt-2.5 text-xs text-[var(--cor-texto-suave)]">
              Nenhuma evidência marcada nos logs.
            </p>
          ) : (
            <ul className="mt-2.5 divide-y divide-[var(--cor-borda)] text-xs">
              {evidenciasPreservadas.map((ev) => (
                <li key={ev.id} className="py-2">
                  <span className="font-mono-tabular font-semibold text-[var(--cor-primaria)]">
                    {ev.id} · {ev.timestamp}
                  </span>{' '}
                  — {ev.resumo}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="print-avoid-break rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
          <h2 className="font-marca text-base font-extrabold">
            Linha do Tempo ({linhaTempo.length})
          </h2>
          <ol className="mt-2.5 max-h-56 space-y-1.5 overflow-y-auto text-xs">
            {linhaTempo.map((item) => (
              <li key={item.id} className="flex items-start gap-2.5">
                <span className="font-mono-tabular w-11 shrink-0 font-semibold text-[var(--cor-primaria)]">
                  {item.horarioSimulado}
                </span>
                <span>{item.titulo}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Ações Corretivas */}
      <section className="print-avoid-break space-y-4 rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
        <h2 className="font-marca text-base font-extrabold">
          Ações Corretivas
        </h2>

        <div className="overflow-x-auto rounded-md border border-[var(--cor-borda)]">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--cor-borda)] bg-[var(--cor-fundo)] text-xs font-medium text-[var(--cor-texto-suave)]">
                <th className="px-3 py-2.5">ID</th>
                <th className="px-3 py-2.5">Ação</th>
                <th className="px-3 py-2.5">Responsável</th>
                <th className="px-3 py-2.5">Prazo</th>
                <th className="px-3 py-2.5">Verificação</th>
                <th className="no-print px-3 py-2.5 text-right">Remover</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cor-borda)]">
              {acoesCorretivas.map((ac) => {
                const resp = papeis.find((p) => p.id === ac.papelResponsavel);
                return (
                  <tr key={ac.id}>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => alternarConclusaoAcao(ac.id)}
                        className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-medium text-[var(--cor-primaria)]"
                      >
                        {ac.concluida ? (
                          <CheckSquare className="h-4 w-4" />
                        ) : (
                          <Square className="h-4 w-4 text-[var(--cor-texto-suave)]" />
                        )}
                        <span>{ac.id}</span>
                      </button>
                    </td>
                    <td className={`px-3 py-2.5 ${ac.concluida ? 'line-through opacity-60' : ''}`}>
                      {ac.descricao}
                    </td>
                    <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                      {resp?.sigla}
                    </td>
                    <td className="font-mono-tabular px-3 py-2.5 text-xs whitespace-nowrap">
                      {ac.prazo}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[var(--cor-texto-suave)]">
                      {ac.formaVerificacao}
                    </td>
                    <td className="no-print px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => removerAcaoCorretiva(ac.id)}
                        className="rounded p-1 text-[var(--cor-texto-suave)] hover:text-[var(--cor-critica)]"
                        aria-label={`Remover ${ac.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <form
          onSubmit={handleAdicionarAcao}
          className="no-print grid gap-2.5 border-t border-[var(--cor-borda)] pt-3 sm:grid-cols-2 lg:grid-cols-12"
        >
          <input
            type="text"
            required
            value={descricaoAcao}
            onChange={(e) => setDescricaoAcao(e.target.value)}
            placeholder="Nova ação corretiva..."
            className="rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm lg:col-span-4"
          />
          <select
            value={papelAcao}
            onChange={(e) => setPapelAcao(e.target.value as PapelId)}
            className="rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm lg:col-span-3"
          >
            {papeis.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sigla}
              </option>
            ))}
          </select>
          <input
            type="date"
            required
            value={prazoAcao}
            onChange={(e) => setPrazoAcao(e.target.value)}
            className="font-mono-tabular rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm lg:col-span-2"
          />
          <div className="flex gap-2 lg:col-span-3">
            <input
              type="text"
              required
              value={verificacaoAcao}
              onChange={(e) => setVerificacaoAcao(e.target.value)}
              placeholder="Verificação..."
              className="w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-md bg-[var(--cor-primaria)] px-3 py-2 text-sm font-medium text-white shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Incluir</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
