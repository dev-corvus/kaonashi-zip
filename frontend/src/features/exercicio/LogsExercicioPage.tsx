import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Download,
  FileSearch,
  FilterX,
  Info,
  Search,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useExercicio } from '../../contexts/ExercicioContext';
import { ModalNotaKaonashi } from '../../components/common/ModalNotaKaonashi';
import { downloadApiFile } from '../../api/client';
import {
  EvidenciaAnexo,
  FonteLog,
  PapelId,
  SeveridadeLog,
} from '../../types/exercicio';

export const LogsExercicioPage: React.FC = () => {
  const {
    rodadaAtual,
    papeis,
    todosLogsDisponiveis,
    evidenciasPreservadas,
    podeConsultarLogs,
    anexarEvidencia,
  } = useExercicio();

  const [searchParams] = useSearchParams();
  const [fonteFiltro, setFonteFiltro] = useState<string>('todas');
  const [severidadeFiltro, setSeveridadeFiltro] = useState<string>('todas');
  const [papelFiltro, setPapelFiltro] = useState<string>('todos');
  const [somenteEvidencias, setSomenteEvidencias] = useState(false);
  const [busca, setBusca] = useState('');
  const [logSelecionadoId, setLogSelecionadoId] = useState<string>(
    searchParams.get('log') || todosLogsDisponiveis[0]?.id || '',
  );
  const [uploadingEvidence, setUploadingEvidence] = useState(false);
  const [attachmentError, setAttachmentError] = useState('');
  const [notaAberta, setNotaAberta] = useState(false);

  const logsFiltrados = useMemo(() => {
    return todosLogsDisponiveis.filter((log) => {
      if (fonteFiltro !== 'todas' && log.fonte !== fonteFiltro) return false;
      if (severidadeFiltro !== 'todas' && log.severidade !== severidadeFiltro)
        return false;
      if (
        papelFiltro !== 'todos' &&
        !log.papeisRelacionados.includes(papelFiltro as PapelId)
      )
        return false;
      if (somenteEvidencias && !log.evidenciaPreservada) return false;
      if (busca.trim()) {
        const q = busca.trim().toLowerCase();
        const bate =
          log.resumo.toLowerCase().includes(q) ||
          log.detalheTecnico.toLowerCase().includes(q) ||
          log.hostOuServico.toLowerCase().includes(q) ||
          log.unidade.toLowerCase().includes(q) ||
          log.atorOuConta.toLowerCase().includes(q) ||
          log.id.toLowerCase().includes(q);
        if (!bate) return false;
      }
      return true;
    });
  }, [
    todosLogsDisponiveis,
    fonteFiltro,
    severidadeFiltro,
    papelFiltro,
    somenteEvidencias,
    busca,
  ]);

  const logSelecionado =
    logsFiltrados.find((l) => l.id === logSelecionadoId) ||
    logsFiltrados[0] ||
    null;

  const fontes: FonteLog[] = [
    'EDR/SIEM',
    'Rede/AD',
    'Backup/VSS',
    'Aplicação/Agenda',
    'Auditoria',
  ];

  const severidades: SeveridadeLog[] = ['Crítico', 'Alerta', 'Info'];

  if (!podeConsultarLogs) {
    return (
      <div className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5 text-sm">
        A matriz de acesso não permite consultar logs para este perfil.
      </div>
    );
  }

  const limparFiltros = () => {
    setFonteFiltro('todas');
    setSeveridadeFiltro('todas');
    setPapelFiltro('todos');
    setSomenteEvidencias(false);
    setBusca('');
  };

  const handleEvidenceUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file || !logSelecionado) return;
    setUploadingEvidence(true);
    setAttachmentError('');
    await anexarEvidencia(logSelecionado.id, file);
    setUploadingEvidence(false);
    event.target.value = '';
  };

  const handleEvidenceDownload = async (attachment: EvidenciaAnexo) => {
    try {
      setAttachmentError('');
      await downloadApiFile(attachment.downloadUrl, attachment.nome);
    } catch (error) {
      setAttachmentError(
        error instanceof Error ? error.message : 'Falha ao baixar evidência.',
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-marca text-2xl font-extrabold tracking-tight text-[var(--cor-texto)]">
          Logs e Evidências
        </h1>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {rodadaAtual >= 1 && (
            <button
              type="button"
              onClick={() => setNotaAberta(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-3 py-1.5 text-xs font-medium text-[var(--cor-critica)]"
            >
              <FileSearch className="h-3.5 w-3.5" />
              <span>LEIA_KAONASHI.txt</span>
            </button>
          )}
          <span className="text-xs text-[var(--cor-texto-suave)] tabular-nums">
            Evidências: <strong>{evidenciasPreservadas.length}</strong>
          </span>
        </div>
      </div>

      {/* Filtros responsivos */}
      <section className="space-y-3 rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-3.5">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cor-texto-suave)]" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar host, conta, .kaonashi..."
              className="w-full rounded-md border border-[var(--cor-borda)] bg-white py-2 pl-9 pr-3 text-sm"
            />
          </div>

          <select
            aria-label="Fonte"
            value={fonteFiltro}
            onChange={(e) => setFonteFiltro(e.target.value)}
            className="rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
          >
            <option value="todas">Todas as fontes</option>
            {fontes.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <select
            aria-label="Severidade"
            value={severidadeFiltro}
            onChange={(e) => setSeveridadeFiltro(e.target.value)}
            className="rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
          >
            <option value="todas">Todas severidades</option>
            {severidades.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Papel"
            value={papelFiltro}
            onChange={(e) => setPapelFiltro(e.target.value)}
            className="rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
          >
            <option value="todos">Todos os papéis</option>
            {papeis.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sigla}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={somenteEvidencias}
              onChange={(e) => setSomenteEvidencias(e.target.checked)}
              className="accent-[var(--cor-primaria)]"
            />
            <span>Somente evidências ({evidenciasPreservadas.length})</span>
          </label>

          <button
            type="button"
            onClick={limparFiltros}
            className="inline-flex items-center gap-1 text-[var(--cor-texto-suave)] hover:text-[var(--cor-texto)]"
          >
            <FilterX className="h-3.5 w-3.5" />
            <span>Limpar</span>
          </button>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="overflow-x-auto rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] lg:col-span-7">
          {logsFiltrados.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--cor-texto-suave)]">
              Nenhum log encontrado.
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--cor-borda)] bg-[var(--cor-fundo)] font-medium text-[var(--cor-texto-suave)]">
                  <th className="px-3 py-2.5">Hora</th>
                  <th className="px-3 py-2.5">Nível</th>
                  <th className="px-3 py-2.5">Fonte / Host</th>
                  <th className="px-3 py-2.5">Evento</th>
                  <th className="px-3 py-2.5 text-right">Evid.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cor-borda)]">
                {logsFiltrados.map((log) => {
                  const selecionado = logSelecionado?.id === log.id;
                  return (
                    <tr
                      key={log.id}
                      onClick={() => setLogSelecionadoId(log.id)}
                      className={`cursor-pointer ${
                        selecionado
                          ? 'bg-[var(--cor-fundo)]'
                          : 'hover:bg-[var(--cor-fundo)]/50'
                      }`}
                    >
                      <td className="font-mono-tabular px-3 py-2.5 whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <SeveridadeLabel severidade={log.severidade} />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium">{log.fonte}</div>
                        <div className="font-mono-tabular text-[11px] text-[var(--cor-texto-suave)]">
                          {log.hostOuServico}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-sm">{log.resumo}</td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        {log.evidenciaPreservada ? (
                          <BookmarkCheck className="inline h-4 w-4 text-[var(--cor-primaria)]" />
                        ) : (
                          <span className="text-[var(--cor-texto-suave)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <aside className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5 lg:col-span-5">
          {!logSelecionado ? (
            <p className="text-sm text-[var(--cor-texto-suave)]">
              Selecione um evento para inspecionar.
            </p>
          ) : (
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-2 border-b border-[var(--cor-borda)] pb-2.5">
                <div>
                  <div className="font-mono-tabular text-xs text-[var(--cor-texto-suave)]">
                    {logSelecionado.id} · R{logSelecionado.rodada} · {logSelecionado.timestamp}
                  </div>
                  <h2 className="font-marca mt-0.5 text-base font-extrabold">
                    {logSelecionado.resumo}
                  </h2>
                </div>
                <SeveridadeLabel severidade={logSelecionado.severidade} />
              </div>

              <dl className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <dt className="text-[var(--cor-texto-suave)]">Host / Serviço</dt>
                  <dd className="font-mono-tabular font-medium">
                    {logSelecionado.hostOuServico}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--cor-texto-suave)]">Conta / Processo</dt>
                  <dd className="font-mono-tabular font-medium">
                    {logSelecionado.atorOuConta}
                  </dd>
                </div>
              </dl>

              {logSelecionado.artefato && (
                <div className="font-mono-tabular text-xs font-medium text-[var(--cor-critica)]">
                  {logSelecionado.artefato}
                </div>
              )}

              <pre className="font-mono-tabular overflow-x-auto whitespace-pre-wrap rounded-md border border-[var(--cor-borda)] bg-[#1f2f36] p-3 text-xs leading-relaxed text-[#f3f8fa]">
                {logSelecionado.detalheTecnico}
              </pre>

              <div className="space-y-3 border-t border-[var(--cor-borda)] pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold">
                    Arquivos de evidência ({logSelecionado.anexos?.length || 0})
                  </h3>
                  {podeConsultarLogs && (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[var(--cor-primaria)] px-3.5 py-2 text-xs font-medium text-white">
                      <Upload className="h-4 w-4" />
                      <span>{uploadingEvidence ? 'Enviando...' : 'Anexar arquivo'}</span>
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.txt,.log,.csv,.json"
                        className="sr-only"
                        onChange={(event) => void handleEvidenceUpload(event)}
                        disabled={uploadingEvidence}
                      />
                    </label>
                  )}
                </div>
                {attachmentError && (
                  <p role="alert" className="text-xs text-[var(--cor-critica)]">
                    {attachmentError}
                  </p>
                )}
                {logSelecionado.anexos?.length ? (
                  <ul className="space-y-2">
                    {logSelecionado.anexos.map((attachment) => (
                      <li
                        key={attachment.id}
                        className="flex items-start justify-between gap-3 rounded-md border border-[var(--cor-borda)] p-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="break-all font-medium">{attachment.nome}</p>
                          <p className="text-[var(--cor-texto-suave)]">
                            {(attachment.tamanho / 1024).toFixed(1)} KB · SHA-256{' '}
                            <span title={attachment.sha256}>
                              {attachment.sha256.slice(0, 16)}…
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleEvidenceDownload(attachment)}
                          className="inline-flex shrink-0 items-center gap-1 text-[var(--cor-primaria)] hover:underline"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Baixar
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[var(--cor-texto-suave)]">
                    Nenhum arquivo anexado a este evento.
                  </p>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      <ModalNotaKaonashi
        aberto={notaAberta}
        onFechar={() => setNotaAberta(false)}
      />
    </div>
  );
};

const SeveridadeLabel: React.FC<{ severidade: SeveridadeLog }> = ({
  severidade,
}) => {
  if (severidade === 'Crítico') {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-[var(--cor-critica)]">
        <ShieldAlert className="h-3.5 w-3.5" />
        <span>Crítico</span>
      </span>
    );
  }
  if (severidade === 'Alerta') {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-[var(--cor-alerta)]">
        <AlertTriangle className="h-3.5 w-3.5" />
        <span>Alerta</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 font-medium text-[var(--cor-primaria)]">
      <Info className="h-3.5 w-3.5" />
      <span>Info</span>
    </span>
  );
};
