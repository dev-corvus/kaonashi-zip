import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellOff,
  CheckCircle2,
  ChevronRight,
  DatabaseBackup,
  Eye,
  FileSearch,
  FileText,
  HardDrive,
  ScrollText,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useExercicio } from '../../contexts/ExercicioContext';
import { ModalNotaKaonashi } from '../../components/common/ModalNotaKaonashi';
import {
  CONFIG_RODADAS,
  COPIAS_BACKUP_DISPONIVEIS,
} from '../../data/rodadasKaonashi';
import { PapelId, RodadaNumero } from '../../types/exercicio';
import { useAuth } from '../../contexts/AuthContext';

export const PainelExercicioPage: React.FC = () => {
  const { usuarioAtual } = useAuth();
  const podeFacilitar =
    usuarioAtual?.papelAcesso === 'FACILITADOR' ||
    usuarioAtual?.papelAcesso === 'DEMO_TOTAL';
  const {
    rodadaAtual,
    relogioSimulado,
    configRodadaAtual,
    servicos,
    papeis,
    atualizarNomeIntegrante,
    todosLogsDisponiveis,
    podeConsultarLogs,
    decisoes,
    linhaTempo,
    pendentesConciliacao,
    validacaoConsultaRodada4,
    criteriosRetomada,
    irParaRodada,
    ativarContingencia,
    validarConsultaSomenteLeitura,
    marcarCriterioRetomada,
    alternarNotificacoes,
    salvarDecisaoRodada,
  } = useExercicio();

  const [papelSelecionadoGuia, setPapelSelecionadoGuia] =
    useState<PapelId>('ir_lead');
  const [editandoEquipe, setEditandoEquipe] = useState(false);
  const [notaAberta, setNotaAberta] = useState(false);

  const decisaoAtual = decisoes[rodadaAtual];
  const [decisaoTexto, setDecisaoTexto] = useState(decisaoAtual?.decisao || '');
  const [justificativa, setJustificativa] = useState(
    decisaoAtual?.justificativa || '',
  );
  const [papelResponsavel, setPapelResponsavel] = useState<PapelId>(
    decisaoAtual?.papelResponsavel || 'ir_lead',
  );
  const [comunicacao, setComunicacao] = useState(
    decisaoAtual?.comunicacao || '',
  );
  const [pendencias, setPendencias] = useState(decisaoAtual?.pendencias || '');
  const [copiaBackupSelecionada, setCopiaBackupSelecionada] = useState(
    decisaoAtual?.copiaBackupSelecionada || COPIAS_BACKUP_DISPONIVEIS[1].id,
  );
  const [verificacoesExigidas, setVerificacoesExigidas] = useState(
    decisaoAtual?.verificacoesExigidas || '',
  );
  const [tratamentoPosBackup, setTratamentoPosBackup] = useState(
    decisaoAtual?.tratamentoPosBackup || '',
  );
  const [feedbackDecisao, setFeedbackDecisao] = useState('');

  useEffect(() => {
    const d = decisoes[rodadaAtual];
    setDecisaoTexto(d?.decisao || '');
    setJustificativa(d?.justificativa || '');
    setPapelResponsavel(d?.papelResponsavel || 'ir_lead');
    setComunicacao(d?.comunicacao || '');
    setPendencias(d?.pendencias || '');
    setCopiaBackupSelecionada(
      d?.copiaBackupSelecionada || COPIAS_BACKUP_DISPONIVEIS[1].id,
    );
    setVerificacoesExigidas(d?.verificacoesExigidas || '');
    setTratamentoPosBackup(d?.tratamentoPosBackup || '');
    setFeedbackDecisao('');
  }, [rodadaAtual, decisoes]);

  const logsRodada = todosLogsDisponiveis
    .filter((l) => l.rodada === rodadaAtual)
    .slice(0, 3);

  const papelGuiaAtivo =
    papeis.find((p) => p.id === papelSelecionadoGuia) || papeis[0];
  const criteriosCompletos = Object.values(criteriosRetomada).every(Boolean);

  const handleSalvarDecisao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisaoTexto.trim()) return;

    const salvo = await salvarDecisaoRodada({
      rodada: rodadaAtual,
      decisao: decisaoTexto.trim(),
      justificativa: justificativa.trim(),
      papelResponsavel,
      comunicacao: comunicacao.trim(),
      pendencias: pendencias.trim(),
      ...(rodadaAtual === 3
        ? {
            copiaBackupSelecionada,
            verificacoesExigidas: verificacoesExigidas.trim(),
            tratamentoPosBackup: tratamentoPosBackup.trim(),
          }
        : {}),
    });
    if (salvo) setFeedbackDecisao(`Decisão da Rodada ${rodadaAtual} salva.`);
  };

  const rodadasDisponiveis: { num: RodadaNumero; rotulo: string; hora: string }[] = [
    { num: 0, rotulo: 'Preparação', hora: CONFIG_RODADAS[0].horario },
    { num: 1, rotulo: '1. Detecção', hora: CONFIG_RODADAS[1].horario },
    { num: 2, rotulo: '2. Impacto', hora: CONFIG_RODADAS[2].horario },
    { num: 3, rotulo: '3. Suspeita sobre backup', hora: CONFIG_RODADAS[3].horario },
    { num: 4, rotulo: '4. Retomada', hora: CONFIG_RODADAS[4].horario },
  ];

  return (
    <div className="space-y-5">
      {/* Cabeçalho e seletor de rodadas */}
      <section className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-marca text-2xl font-extrabold text-[var(--cor-texto)]">
              {configRodadaAtual.titulo}
            </h1>
            <p className="text-xs text-[var(--cor-texto-suave)]">
              {configRodadaAtual.subtitulo} · Relógio{' '}
              <span className="font-mono-tabular font-semibold text-[var(--cor-primaria)]">
                {relogioSimulado}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {rodadaAtual >= 1 && (
              <button
                type="button"
                onClick={() => setNotaAberta(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-3 py-2 text-xs font-medium text-[var(--cor-critica)] hover:bg-white"
              >
                <FileSearch className="h-3.5 w-3.5" />
                <span>Nota Kaonashi</span>
              </button>
            )}

            {podeFacilitar && rodadaAtual < 4 ? (
              <button
                type="button"
                onClick={() => irParaRodada((rodadaAtual + 1) as RodadaNumero)}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium text-white ${
                  rodadaAtual === 0
                    ? 'bg-[var(--cor-critica)] hover:bg-[#8b2f39]'
                    : 'bg-[var(--cor-primaria)] hover:bg-[var(--cor-primaria-hover)]'
                }`}
              >
                <span>
                  {rodadaAtual === 0
                    ? 'Iniciar Kaonashi (08h00)'
                    : `Rodada ${rodadaAtual + 1}`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : rodadaAtual === 4 ? (
              <Link
                to="/exercicio/ata"
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-hover)]"
              >
                <FileText className="h-4 w-4" />
                <span>Ver Ata</span>
              </Link>
            ) : null}
          </div>
        </div>

        <div
          className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5"
          role="group"
          aria-label="Rodadas"
        >
          {rodadasDisponiveis.map((r) => {
            const ativa = rodadaAtual === r.num;
            const className = `rounded-md border px-3 py-2 text-left transition-colors ${
                  ativa
                    ? 'border-[var(--cor-primaria)] bg-[var(--cor-primaria)] text-white'
                    : 'border-[var(--cor-borda)] bg-[var(--cor-fundo)] text-[var(--cor-texto)] hover:border-[var(--cor-primaria)]'
                }`;
            return podeFacilitar ? (
              <button
                key={r.num}
                type="button"
                onClick={() => irParaRodada(r.num)}
                className={className}
              >
                <div className="font-mono-tabular text-[11px] opacity-85">
                  {r.hora} {decisoes[r.num] ? '· OK' : ''}
                </div>
                <div className="text-xs font-bold">{r.rotulo}</div>
              </button>
            ) : (
              <div key={r.num} className={className}>
                <div className="font-mono-tabular text-[11px] opacity-85">
                  {r.hora} {decisoes[r.num] ? '· OK' : ''}
                </div>
                <div className="text-xs font-bold">{r.rotulo}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Equipe de 5 Papéis — versão compacta */}
      <section className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[var(--cor-primaria)]" />
            <h2 className="font-marca text-base font-extrabold">
              Equipe (5 Papéis)
            </h2>
          </div>
          {podeFacilitar && (
            <button
              type="button"
              onClick={() => setEditandoEquipe((e) => !e)}
              className="text-xs font-medium text-[var(--cor-primaria)] hover:underline"
            >
              {editandoEquipe ? 'Fechar nomes' : 'Editar nomes'}
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {papeis.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPapelSelecionadoGuia(p.id)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                papelSelecionadoGuia === p.id
                  ? 'border-[var(--cor-primaria)] bg-[var(--cor-primaria)] text-white'
                  : 'border-[var(--cor-borda)] bg-[var(--cor-fundo)] text-[var(--cor-texto)]'
              }`}
            >
              {p.sigla}
            </button>
          ))}
        </div>

        <div className="mt-3 rounded-md border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-4 py-3 text-xs">
          <div className="font-bold text-[var(--cor-texto)]">
            {papelGuiaAtivo.titulo}
          </div>
          <p className="mt-1 text-sm text-[var(--cor-primaria)]">
            {papelGuiaAtivo.focoPorRodada[rodadaAtual]}
          </p>

          {podeFacilitar && editandoEquipe && (
            <div className="mt-3 grid gap-2.5 border-t border-[var(--cor-borda)] pt-3 sm:grid-cols-2 lg:grid-cols-5">
              {papeis.map((p) => (
                <div key={p.id}>
                  <label className="block text-[11px] font-medium text-[var(--cor-texto-suave)]">
                    {p.sigla}
                  </label>
                  <input
                    type="text"
                    value={p.nomeIntegrante}
                    onChange={(e) => atualizarNomeIntegrante(p.id, e.target.value)}
                    className="mt-1 w-full rounded border border-[var(--cor-borda)] bg-white px-2 py-1 text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Coluna Esquerda */}
        <div className="space-y-5 lg:col-span-7">
          {/* Cenário e Controles */}
          <section className="space-y-4 rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
            <h2 className="font-marca text-base font-extrabold">
              Cenário e Sinais
            </h2>
            <p className="text-sm text-[var(--cor-texto)]">
              {configRodadaAtual.resumoEvento}
            </p>
            <ul className="space-y-1.5 border-t border-[var(--cor-borda)] pt-3 text-xs text-[var(--cor-texto)]">
              {configRodadaAtual.sinaisTecnicos.map((sinal, idx) => (
                <li key={idx}>• {sinal}</li>
              ))}
            </ul>

            {rodadaAtual === 3 && (
              <div className="space-y-2 rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[var(--cor-critica)]">
                  <DatabaseBackup className="h-4 w-4" />
                  <span>Comparativo de Backups</span>
                </div>
                {COPIAS_BACKUP_DISPONIVEIS.map((bkp) => (
                  <div
                    key={bkp.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--cor-borda)] bg-white px-3 py-2"
                  >
                    <span className="font-mono-tabular font-semibold">
                      {bkp.id}
                    </span>
                    <span
                      className={
                        bkp.integridade === 'Suspeita'
                          ? 'font-bold text-[var(--cor-critica)]'
                          : 'font-medium text-[var(--cor-primaria)]'
                      }
                    >
                      {bkp.integridade}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Controles diretos dos serviços */}
            <div className="grid gap-3 border-t border-[var(--cor-borda)] pt-4 sm:grid-cols-2">
              <div className="rounded-md border border-[var(--cor-borda)] bg-[var(--cor-fundo)] p-3.5">
                <div className="text-xs text-[var(--cor-texto-suave)]">
                  Contingência
                </div>
                <div className="mt-0.5 text-sm font-bold">
                  {servicos.contingencia === 'ativa' ? 'Ativa' : 'Inativa'}
                </div>
                {rodadaAtual >= 1 && rodadaAtual <= 3 && (
                  <button
                    type="button"
                    onClick={() =>
                      ativarContingencia(servicos.contingencia !== 'ativa')
                    }
                    className="mt-2.5 rounded-md bg-[var(--cor-primaria)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--cor-primaria-hover)]"
                  >
                    {servicos.contingencia === 'ativa'
                      ? 'Desativar contingência'
                      : 'Ativar contingência'}
                  </button>
                )}
              </div>

              <div className="rounded-md border border-[var(--cor-borda)] bg-[var(--cor-fundo)] p-3.5">
                <div className="text-xs text-[var(--cor-texto-suave)]">
                  Retomada (Rodada 4)
                </div>
                <div className="mt-0.5 text-sm font-bold">
                  {rodadaAtual < 4
                    ? 'Aguardando 11h00 · T+3h'
                    : validacaoConsultaRodada4
                    ? `Leitura liberada · ${pendentesConciliacao} pendente(s)`
                    : 'Aguarda validação'}
                </div>
                {rodadaAtual === 4 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {!validacaoConsultaRodada4 && (
                      <button
                        type="button"
                        disabled={!criteriosCompletos}
                        onClick={() => validarConsultaSomenteLeitura('grc')}
                        className="inline-flex items-center gap-1 rounded-md bg-[var(--cor-primaria)] px-3 py-1.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Liberar leitura</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        alternarNotificacoes(
                          servicos.notificacoes !== 'disponivel',
                          'infra_ti',
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--cor-borda)] bg-white px-2.5 py-1.5 text-xs font-medium"
                    >
                      {servicos.notificacoes === 'disponivel' ? (
                        <>
                          <BellOff className="h-3.5 w-3.5 text-[var(--cor-critica)]" />
                          <span>Pausar avisos</span>
                        </>
                      ) : (
                        <>
                          <Bell className="h-3.5 w-3.5 text-[var(--cor-primaria)]" />
                          <span>Ativar avisos</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
                {rodadaAtual === 4 && (
                  <ul className="mt-3 space-y-2 border-t border-[var(--cor-borda)] pt-3 text-xs">
                    {[
                      ['vetor_fechado', 'Vetor fechado e contas suspeitas desativadas'],
                      ['atacante_fora', '24 h sem atividade maliciosa, com aval da resposta a incidentes'],
                      ['identidade_limpa', 'Identidade limpa; AD validado e credenciais tratadas'],
                      ['evidencias_preservadas', 'Evidências coletadas e cadeia de custódia registrada'],
                      ['backup_verificado', 'Backup anterior à intrusão verificado em rede isolada'],
                      ['ambiente_novo', 'Servidores reconstruídos, sem reutilizar máquinas cifradas'],
                      ['monitoramento_ativo', 'EDR e logs centralizados ativos antes da reconexão'],
                      ['validacao_negocio', 'Área usuária validou os dados e aceitou/registrou o RPO'],
                    ].map(([criterionId, label]) => (
                      <li key={criterionId}>
                        <label className="flex items-start gap-2">
                          <input
                            type="checkbox"
                            checked={criteriosRetomada[criterionId] ?? false}
                            onChange={(event) =>
                              void marcarCriterioRetomada(
                                criterionId,
                                event.target.checked,
                              )
                            }
                            className="mt-0.5 accent-[var(--cor-primaria)]"
                          />
                          <span>{label}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          {/* Logs rápidos */}
          {podeConsultarLogs && (
            <section className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScrollText className="h-4 w-4 text-[var(--cor-primaria)]" />
                <h2 className="font-marca text-base font-extrabold">
                  Logs da Rodada
                </h2>
              </div>
              <Link
                to="/exercicio/logs"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--cor-primaria)] hover:underline"
              >
                <span>Ver todos ({todosLogsDisponiveis.length})</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-3 divide-y divide-[var(--cor-borda)] rounded-md border border-[var(--cor-borda)]">
              {logsRodada.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono-tabular font-semibold">
                      {log.timestamp}
                    </span>{' '}
                    ·{' '}
                    <span
                      className={
                        log.severidade === 'Crítico'
                          ? 'font-semibold text-[var(--cor-critica)]'
                          : log.severidade === 'Alerta'
                          ? 'font-semibold text-[var(--cor-alerta)]'
                          : 'text-[var(--cor-primaria)]'
                      }
                    >
                      {log.severidade}
                    </span>
                    <p className="truncate text-sm text-[var(--cor-texto)]">
                      {log.resumo}
                    </p>
                  </div>
                  <Link
                    to={`/exercicio/logs?log=${log.id}`}
                    className="shrink-0 font-medium text-[var(--cor-primaria)] hover:underline"
                  >
                    Abrir
                  </Link>
                </div>
              ))}
            </div>
            </section>
          )}

          {/* Linha do tempo compacta */}
          <section className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
            <h2 className="font-marca text-base font-extrabold">
              Linha do Tempo
            </h2>
            <ol className="mt-3 space-y-2 border-t border-[var(--cor-borda)] pt-3">
              {linhaTempo.map((ev) => (
                <li key={ev.id} className="flex items-start gap-3 text-xs">
                  <span className="font-mono-tabular w-12 shrink-0 font-semibold text-[var(--cor-primaria)]">
                    {ev.horarioSimulado}
                  </span>
                  <span className="font-medium text-[var(--cor-texto)]">
                    {ev.titulo}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Coluna Direita: Perguntas + Decisão */}
        <div className="space-y-5 lg:col-span-5">
          <section className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
            <h2 className="font-marca text-base font-extrabold">
              Perguntas Orientadoras
            </h2>
            <ul className="mt-2.5 space-y-2 text-xs text-[var(--cor-texto)]">
              {configRodadaAtual.perguntasOrientadoras.map((q, idx) => (
                <li
                  key={idx}
                  className="rounded border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2"
                >
                  {q}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
            <h2 className="font-marca text-base font-extrabold">
              Decisão da Rodada {rodadaAtual}
            </h2>

            {feedbackDecisao && (
              <div
                role="status"
                className="mt-3 flex items-center gap-2 rounded border border-[var(--cor-primaria)] bg-[var(--cor-fundo)] px-3 py-2 text-xs font-medium text-[var(--cor-primaria)]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{feedbackDecisao}</span>
              </div>
            )}

            <form onSubmit={handleSalvarDecisao} className="mt-3.5 space-y-3">
              <div>
                <label className="block text-xs font-medium">Decisão</label>
                <textarea
                  rows={2}
                  required
                  value={decisaoTexto}
                  onChange={(e) => setDecisaoTexto(e.target.value)}
                  placeholder="O que a equipe decidiu..."
                  className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium">Justificativa</label>
                <input
                  type="text"
                  required
                  value={justificativa}
                  onChange={(e) => setJustificativa(e.target.value)}
                  placeholder="Critério técnico ou clínico..."
                  className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
                />
              </div>

              {rodadaAtual === 3 && (
                <div className="space-y-2.5 rounded-md border border-[var(--cor-borda-alerta)] bg-[var(--cor-fundo-alerta)] p-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--cor-alerta)]">
                    <HardDrive className="h-3.5 w-3.5" />
                    <span>Critérios de Backup</span>
                  </div>
                  <select
                    value={copiaBackupSelecionada}
                    onChange={(e) => setCopiaBackupSelecionada(e.target.value)}
                    className="w-full rounded border border-[var(--cor-borda)] bg-white px-2.5 py-1.5 text-xs"
                  >
                    {COPIAS_BACKUP_DISPONIVEIS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.id} ({b.integridade})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={verificacoesExigidas}
                    onChange={(e) => setVerificacoesExigidas(e.target.value)}
                    placeholder="Verificações exigidas..."
                    className="w-full rounded border border-[var(--cor-borda)] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={tratamentoPosBackup}
                    onChange={(e) => setTratamentoPosBackup(e.target.value)}
                    placeholder="Tratamento dos agendamentos pós-cópia..."
                    className="w-full rounded border border-[var(--cor-borda)] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium">Responsável</label>
                <select
                  value={papelResponsavel}
                  onChange={(e) => setPapelResponsavel(e.target.value as PapelId)}
                  className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
                >
                  {papeis.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sigla} · {p.nomeIntegrante}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium">Comunicação</label>
                  <input
                    type="text"
                    value={comunicacao}
                    onChange={(e) => setComunicacao(e.target.value)}
                    placeholder="Quem foi avisado..."
                    className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Pendências</label>
                  <input
                    type="text"
                    value={pendencias}
                    onChange={(e) => setPendencias(e.target.value)}
                    placeholder="Próximos passos..."
                    className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-md bg-[var(--cor-primaria)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--cor-primaria-hover)]"
              >
                Salvar decisão
              </button>
            </form>
          </section>
        </div>
      </div>

      <ModalNotaKaonashi
        aberto={notaAberta}
        onFechar={() => setNotaAberta(false)}
      />
    </div>
  );
};
