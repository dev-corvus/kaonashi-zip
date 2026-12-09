import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  CalendarSearch,
  ChevronRight,
  DatabaseZap,
  FilterX,
  Search,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useExercicio } from '../../contexts/ExercicioContext';
import { BannerIndisponibilidade } from '../../components/common/BannerIndisponibilidade';
import { ModalNotaKaonashi } from '../../components/common/ModalNotaKaonashi';
import {
  DATA_AMANHA,
  DATA_HOJE,
  HORARIOS_GRADE,
  UNIDADES_CLINICAS,
} from '../../data/agendamentos';
import { PrioridadeExame } from '../../types/exercicio';

export const AgendaListaPage: React.FC = () => {
  const { agendamentos, servicos, rodadaAtual } = useExercicio();
  const navigate = useNavigate();

  const [filtroData, setFiltroData] = useState<string>('todas');
  const [filtroUnidade, setFiltroUnidade] = useState<string>('todas');
  const [filtroPrioridade, setFiltroPrioridade] = useState<string>('todas');
  const [busca, setBusca] = useState<string>('');
  const [mostrarVagas, setMostrarVagas] = useState<boolean>(false);
  const [unidadeVagas, setUnidadeVagas] = useState<string>(UNIDADES_CLINICAS[0]);
  const [dataVagas, setDataVagas] = useState<string>(DATA_HOJE);
  const [notaAberta, setNotaAberta] = useState<boolean>(false);

  const agendamentosFiltrados = useMemo(() => {
    return agendamentos.filter((ag) => {
      if (filtroData !== 'todas' && ag.data !== filtroData) return false;
      if (filtroUnidade !== 'todas' && ag.unidade !== filtroUnidade) return false;
      if (filtroPrioridade !== 'todas' && ag.prioridade !== filtroPrioridade)
        return false;
      if (busca.trim()) {
        const termo = busca.trim().toLowerCase();
        const match =
          ag.pacienteId.toLowerCase().includes(termo) ||
          ag.pacienteIniciais.toLowerCase().includes(termo) ||
          ag.exame.toLowerCase().includes(termo) ||
          ag.id.toLowerCase().includes(termo);
        if (!match) return false;
      }
      return true;
    });
  }, [agendamentos, filtroData, filtroUnidade, filtroPrioridade, busca]);

  const horariosOcupadosNaGrade = useMemo(() => {
    const ocupados = new Set<string>();
    agendamentos.forEach((ag) => {
      if (
        ag.unidade === unidadeVagas &&
        ag.data === dataVagas &&
        ag.statusReserva !== 'Cancelado'
      ) {
        ocupados.add(ag.horario);
      }
    });
    return ocupados;
  }, [agendamentos, unidadeVagas, dataVagas]);

  const limparFiltros = () => {
    setFiltroData('todas');
    setFiltroUnidade('todas');
    setFiltroPrioridade('todas');
    setBusca('');
  };

  const formatarDataCurta = (iso: string) => {
    const [, mes, dia] = iso.split('-');
    return `${dia}/${mes}`;
  };

  const podeConsultar = servicos.consulta !== 'indisponivel';
  const podeCriar = servicos.agendamento === 'disponivel';

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-marca text-2xl font-extrabold tracking-tight text-[var(--cor-texto)]">
          Agenda de Exames
        </h1>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={!podeConsultar}
            onClick={() => setMostrarVagas((v) => !v)}
            className="inline-flex items-center gap-2 rounded-md border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3.5 py-2 text-sm font-medium text-[var(--cor-texto)] hover:bg-[var(--cor-fundo)] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <CalendarSearch className="h-4 w-4 text-[var(--cor-primaria)]" />
            <span>{mostrarVagas ? 'Ocultar vagas' : 'Consultar vagas'}</span>
          </button>

          {podeCriar ? (
            <Link
              to="/agenda/novo"
              className="inline-flex items-center gap-2 rounded-md bg-[var(--cor-primaria)] px-3.5 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-hover)] whitespace-nowrap shrink-0"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Novo agendamento</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex cursor-not-allowed items-center gap-2 rounded-md bg-[var(--cor-borda)] px-3.5 py-2 text-sm font-medium text-[var(--cor-texto-suave)] whitespace-nowrap shrink-0"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Novo agendamento</span>
            </button>
          )}
        </div>
      </div>

      <BannerIndisponibilidade
        contexto="agenda"
        onAbrirNota={() => setNotaAberta(true)}
      />

      {podeConsultar && mostrarVagas && (
        <section
          aria-label="Consulta de vagas"
          className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-marca text-base font-extrabold text-[var(--cor-texto)]">
              Vagas por Unidade
            </h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Unidade para vagas"
                value={unidadeVagas}
                onChange={(e) => setUnidadeVagas(e.target.value)}
                className="rounded-md border border-[var(--cor-borda)] bg-white px-3 py-1.5 text-sm"
              >
                {UNIDADES_CLINICAS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              <select
                aria-label="Data para vagas"
                value={dataVagas}
                onChange={(e) => setDataVagas(e.target.value)}
                className="rounded-md border border-[var(--cor-borda)] bg-white px-3 py-1.5 text-sm"
              >
                <option value={DATA_HOJE}>Hoje (03/12)</option>
                <option value={DATA_AMANHA}>Amanhã (04/12)</option>
              </select>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-8">
            {HORARIOS_GRADE.map((horario) => {
              const ocupado = horariosOcupadosNaGrade.has(horario);
              return (
                <button
                  key={horario}
                  type="button"
                  disabled={ocupado || !podeCriar}
                  onClick={() =>
                    navigate(
                      `/agenda/novo?unidade=${encodeURIComponent(
                        unidadeVagas,
                      )}&data=${dataVagas}&horario=${horario}`,
                    )
                  }
                  className={`font-mono-tabular rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                    ocupado
                      ? 'cursor-not-allowed border-[var(--cor-borda)] bg-[var(--cor-fundo)] text-[var(--cor-texto-suave)] line-through opacity-55'
                      : podeCriar
                      ? 'border-[var(--cor-primaria)] bg-white text-[var(--cor-primaria)] hover:bg-[var(--cor-primaria)] hover:text-white'
                      : 'cursor-not-allowed border-[var(--cor-borda)] bg-white text-[var(--cor-texto-suave)]'
                  }`}
                >
                  {horario}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {!podeConsultar ? (
        <section className="rounded-lg border border-[var(--cor-borda-critica)] bg-[var(--cor-superficie)] p-6 text-center sm:p-8">
          <div className="mx-auto max-w-md space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] text-[var(--cor-critica)]">
              <DatabaseZap className="h-5 w-5" />
            </div>
            <h2 className="font-marca text-lg font-extrabold text-[var(--cor-texto)]">
              {rodadaAtual === 4
                ? 'Base restaurada aguardando validação'
                : 'Base bloqueada (.kaonashi)'}
            </h2>
            <p className="text-sm text-[var(--cor-texto-suave)]">
              {rodadaAtual === 4
                ? 'Valide a consulta em modo somente leitura no Painel do Exercício.'
                : 'Consulte os logs no painel Cyber ou use a Contingência quando liberada.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              {servicos.contingencia === 'ativa' && (
                <Link
                  to="/contingencia"
                  className="rounded-md bg-[var(--cor-primaria)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--cor-primaria-hover)]"
                >
                  Abrir Contingência
                </Link>
              )}
              <Link
                to="/exercicio/logs"
                className="rounded-md border border-[var(--cor-borda)] bg-white px-4 py-2 text-xs font-medium text-[var(--cor-texto)] hover:bg-[var(--cor-fundo)]"
              >
                Ver Logs
              </Link>
              <Link
                to="/exercicio"
                className="rounded-md border border-[var(--cor-borda)] bg-white px-4 py-2 text-xs font-medium text-[var(--cor-texto)] hover:bg-[var(--cor-fundo)]"
              >
                Painel
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          {/* Filtros responsivos */}
          <div className="flex flex-col gap-3 rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid gap-2.5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cor-texto-suave)]" />
                <input
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar PAC-ID ou exame..."
                  className="w-full rounded-md border border-[var(--cor-borda)] bg-white py-2 pl-9 pr-3 text-sm"
                />
              </div>

              <select
                aria-label="Filtrar por data"
                value={filtroData}
                onChange={(e) => setFiltroData(e.target.value)}
                className="rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
              >
                <option value="todas">Todas as datas</option>
                <option value={DATA_HOJE}>Hoje (03/12)</option>
                <option value={DATA_AMANHA}>Amanhã (04/12)</option>
              </select>

              <select
                aria-label="Filtrar por unidade"
                value={filtroUnidade}
                onChange={(e) => setFiltroUnidade(e.target.value)}
                className="rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
              >
                <option value="todas">Todas as unidades</option>
                {UNIDADES_CLINICAS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className="flex flex-wrap items-center gap-1 rounded-md border border-[var(--cor-borda)] bg-[var(--cor-fundo)] p-1"
                role="group"
                aria-label="Filtrar por prioridade"
              >
                {(['todas', 'Prioritário', 'Urgente', 'Rotina'] as const).map(
                  (prio) => (
                    <button
                      key={prio}
                      type="button"
                      onClick={() => setFiltroPrioridade(prio)}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        filtroPrioridade === prio
                          ? 'bg-white text-[var(--cor-primaria)] shadow-xs'
                          : 'text-[var(--cor-texto-suave)] hover:text-[var(--cor-texto)]'
                      }`}
                    >
                      {prio === 'todas' ? 'Todas' : prio}
                    </button>
                  ),
                )}
              </div>

              {(filtroData !== 'todas' ||
                filtroUnidade !== 'todas' ||
                filtroPrioridade !== 'todas' ||
                busca !== '') && (
                <button
                  type="button"
                  onClick={limparFiltros}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[var(--cor-texto-suave)] hover:text-[var(--cor-texto)]"
                >
                  <FilterX className="h-3.5 w-3.5" />
                  <span>Limpar</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[var(--cor-texto-suave)] tabular-nums">
            <span>{agendamentosFiltrados.length} registro(s)</span>
            {servicos.consulta === 'somente_leitura' && (
              <span className="font-medium text-[var(--cor-alerta)]">
                Somente leitura
              </span>
            )}
          </div>

          {agendamentosFiltrados.length === 0 ? (
            <div className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-8 text-center">
              <p className="text-sm text-[var(--cor-texto)]">
                Nenhum agendamento encontrado.
              </p>
              <button
                type="button"
                onClick={limparFiltros}
                className="mt-3 rounded-md border border-[var(--cor-borda)] bg-white px-3.5 py-1.5 text-xs font-medium"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <>
              {/* Cards móveis (< md) */}
              <div className="grid gap-3 md:hidden">
                {agendamentosFiltrados.map((ag) => (
                  <Link
                    key={ag.id}
                    to={`/agenda/${ag.id}`}
                    className="block rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4 transition-colors hover:border-[var(--cor-primaria)]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-tabular font-semibold text-[var(--cor-primaria)]">
                        {formatarDataCurta(ag.data)} · {ag.horario}
                      </span>
                      <PrioridadeTexto prioridade={ag.prioridade} />
                    </div>
                    <div className="mt-1.5 font-medium text-[var(--cor-texto)]">
                      {ag.exame}
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--cor-texto-suave)]">
                      {ag.unidade} · {ag.pacienteId} ({ag.pacienteIniciais})
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-[var(--cor-borda)] pt-2 text-xs">
                      <span className="font-medium text-[var(--cor-texto)]">
                        {ag.statusReserva}
                      </span>
                      <span className="text-[var(--cor-primaria)]">Abrir</span>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Tabela desktop (md+) */}
              <div className="hidden overflow-x-auto rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--cor-borda)] bg-[var(--cor-fundo)] text-xs font-medium text-[var(--cor-texto-suave)]">
                      <th className="px-4 py-3">Data / Hora</th>
                      <th className="px-4 py-3">Paciente</th>
                      <th className="px-4 py-3">Exame / Unidade</th>
                      <th className="px-4 py-3">Prioridade</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cor-borda)]">
                    {agendamentosFiltrados.map((ag) => (
                      <tr key={ag.id} className="hover:bg-[var(--cor-fundo)]/50">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-mono-tabular font-medium">
                            {ag.horario}
                          </div>
                          <div className="font-mono-tabular text-xs text-[var(--cor-texto-suave)]">
                            {formatarDataCurta(ag.data)} · {ag.id}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-mono-tabular font-medium">
                            {ag.pacienteId}
                          </div>
                          <div className="text-xs text-[var(--cor-texto-suave)]">
                            {ag.pacienteIniciais}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{ag.exame}</div>
                          <div className="text-xs text-[var(--cor-texto-suave)]">
                            {ag.unidade}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <PrioridadeTexto prioridade={ag.prioridade} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{ag.statusReserva}</div>
                          <div className="text-xs text-[var(--cor-texto-suave)]">
                            {ag.statusConfirmacao}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Link
                            to={`/agenda/${ag.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--cor-borda)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--cor-primaria)] hover:border-[var(--cor-primaria)]"
                          >
                            <span>Abrir</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      <ModalNotaKaonashi
        aberto={notaAberta}
        onFechar={() => setNotaAberta(false)}
      />
    </div>
  );
};

const PrioridadeTexto: React.FC<{ prioridade: PrioridadeExame }> = ({
  prioridade,
}) => {
  if (prioridade === 'Urgente') {
    return <span className="font-medium text-[var(--cor-critica)]">Urgente</span>;
  }
  if (prioridade === 'Prioritário') {
    return <span className="font-medium text-[var(--cor-alerta)]">Prioritário</span>;
  }
  return <span className="text-[var(--cor-texto-suave)]">Rotina</span>;
};
