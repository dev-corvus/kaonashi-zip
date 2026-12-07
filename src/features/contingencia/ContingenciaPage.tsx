import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  PlusCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useExercicio } from '../../contexts/ExercicioContext';
import {
  DATA_AMANHA,
  DATA_HOJE,
  HORARIOS_GRADE,
  TIPOS_EXAME,
  UNIDADES_CLINICAS,
} from '../../data/agendamentos';
import { PapelId, PrioridadeExame } from '../../types/exercicio';

export const ContingenciaPage: React.FC = () => {
  const {
    rodadaAtual,
    servicos,
    papeis,
    filaContingencia,
    pendentesConciliacao,
    registrarItemContingencia,
    confirmarVagaContingencia,
    alternarMarcacaoConciliacao,
    conciliarItemContingencia,
  } = useExercicio();

  const [pacienteId, setPacienteId] = useState('PAC-4920');
  const [pacienteIniciais, setPacienteIniciais] = useState('T.B.N.');
  const [exame, setExame] = useState<string>(TIPOS_EXAME[0]);
  const [unidade, setUnidade] = useState<string>(UNIDADES_CLINICAS[0]);
  const [data, setData] = useState<string>(DATA_HOJE);
  const [horario, setHorario] = useState<string>('10:30');
  const [prioridade, setPrioridade] = useState<PrioridadeExame>('Prioritário');
  const [responsavelPapel, setResponsavelPapel] = useState<PapelId>('continuidade');
  const [observacoes, setObservacoes] = useState('');
  const [mensagem, setMensagem] = useState('');

  const podeRegistrarContingencia = servicos.contingencia === 'ativa';
  const podeConciliarNaAgenda =
    rodadaAtual === 4 && servicos.consulta !== 'indisponivel';

  const handleRegistrar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!podeRegistrarContingencia) return;
    if (!pacienteId.trim() || !pacienteIniciais.trim()) return;

    const criado = registrarItemContingencia({
      pacienteId,
      pacienteIniciais,
      exame,
      unidade,
      data,
      horario,
      prioridade,
      responsavelPapel,
      observacoes: observacoes.trim() || 'Registro manual em contingência.',
    });

    setMensagem(`Solicitação ${criado.id} registrada na fila.`);
    setPacienteId(`PAC-${4925 + filaContingencia.length}`);
    setPacienteIniciais('');
    setObservacoes('');
  };

  const handleConciliar = (id: string) => {
    const oficial = conciliarItemContingencia(id);
    if (oficial) {
      setMensagem(`Reserva ${id} conciliada como ${oficial.id}.`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-marca text-2xl font-extrabold tracking-tight text-[var(--cor-texto)]">
          Contingência
        </h1>

        <Link
          to="/exercicio"
          className="inline-flex items-center gap-1.5 self-start rounded-md border border-[var(--cor-borda)] bg-white px-3.5 py-2 text-xs font-medium text-[var(--cor-texto)] hover:bg-[var(--cor-fundo)] sm:self-auto"
        >
          <span>Painel do Exercício</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {!podeRegistrarContingencia && rodadaAtual < 2 && (
        <div className="flex flex-col gap-3 rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 text-sm text-[var(--cor-texto)]">
            <AlertCircle className="h-4 w-4 shrink-0 text-[var(--cor-primaria)]" />
            <span>
              Contingência inativa nesta rodada. Ative no Painel do Exercício quando necessário.
            </span>
          </div>
          <Link
            to="/exercicio"
            className="self-start rounded-md bg-[var(--cor-primaria)] px-3.5 py-1.5 text-xs font-medium text-white whitespace-nowrap sm:self-auto"
          >
            Abrir Painel
          </Link>
        </div>
      )}

      {rodadaAtual === 4 && pendentesConciliacao > 0 && (
        <div className="rounded-lg border border-[var(--cor-borda-alerta)] bg-[var(--cor-fundo-alerta)] px-4 py-3 text-sm text-[var(--cor-texto)]">
          <strong className="text-[var(--cor-alerta)]">Conciliação pendente: </strong>
          {servicos.consulta === 'indisponivel'
            ? 'Valide a consulta somente leitura no Painel para liberar a conciliação.'
            : `Concilie os ${pendentesConciliacao} registro(s) abaixo para reabrir novas reservas.`}
        </div>
      )}

      {mensagem && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-md border border-[var(--cor-primaria)] bg-[var(--cor-superficie)] px-4 py-2.5 text-sm text-[var(--cor-primaria)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{mensagem}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5 lg:col-span-4">
          <h2 className="font-marca text-base font-extrabold text-[var(--cor-texto)]">
            Nova Solicitação
          </h2>

          <form onSubmit={handleRegistrar} className="mt-3.5 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium">ID Paciente</label>
                <input
                  type="text"
                  required
                  disabled={!podeRegistrarContingencia}
                  value={pacienteId}
                  onChange={(e) => setPacienteId(e.target.value)}
                  className="font-mono-tabular mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium">Iniciais</label>
                <input
                  type="text"
                  required
                  disabled={!podeRegistrarContingencia}
                  value={pacienteIniciais}
                  onChange={(e) => setPacienteIniciais(e.target.value)}
                  placeholder="A.L.S."
                  className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium">Exame</label>
              <select
                disabled={!podeRegistrarContingencia}
                value={exame}
                onChange={(e) => setExame(e.target.value)}
                className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
              >
                {TIPOS_EXAME.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium">Unidade</label>
                <select
                  disabled={!podeRegistrarContingencia}
                  value={unidade}
                  onChange={(e) => setUnidade(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
                >
                  {UNIDADES_CLINICAS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium">Prioridade</label>
                <select
                  disabled={!podeRegistrarContingencia}
                  value={prioridade}
                  onChange={(e) => setPrioridade(e.target.value as PrioridadeExame)}
                  className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
                >
                  <option value="Prioritário">Prioritário</option>
                  <option value="Urgente">Urgente</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium">Data</label>
                <select
                  disabled={!podeRegistrarContingencia}
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
                >
                  <option value={DATA_HOJE}>03/12</option>
                  <option value={DATA_AMANHA}>04/12</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium">Horário</label>
                <select
                  disabled={!podeRegistrarContingencia}
                  value={horario}
                  onChange={(e) => setHorario(e.target.value)}
                  className="font-mono-tabular mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
                >
                  {HORARIOS_GRADE.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium">Responsável</label>
              <select
                disabled={!podeRegistrarContingencia}
                value={responsavelPapel}
                onChange={(e) => setResponsavelPapel(e.target.value as PapelId)}
                className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
              >
                {papeis.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sigla} · {p.nomeIntegrante}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium">Observação</label>
              <input
                type="text"
                disabled={!podeRegistrarContingencia}
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Contato ou encaixe..."
                className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
              />
            </div>

            <button
              type="submit"
              disabled={!podeRegistrarContingencia}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[var(--cor-primaria)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--cor-primaria-hover)] disabled:cursor-not-allowed disabled:bg-[var(--cor-borda)] disabled:text-[var(--cor-texto-suave)]"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Registrar solicitação</span>
            </button>
          </form>
        </section>

        <section className="space-y-3 lg:col-span-8">
          <div className="flex items-center justify-between text-xs text-[var(--cor-texto-suave)]">
            <span className="font-medium text-[var(--cor-texto)]">
              Fila Compartilhada
            </span>
            <span className="tabular-nums">
              {pendentesConciliacao} pendente(s) · {filaContingencia.length} total
            </span>
          </div>

          {/* Cards mobile */}
          <div className="grid gap-3 md:hidden">
            {filaContingencia.map((item) => (
              <div
                key={item.id}
                className="space-y-2.5 rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4 text-sm"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-tabular font-semibold">
                    {item.horario} · {item.pacienteId}
                  </span>
                  <span className="font-medium text-[var(--cor-primaria)]">
                    {item.estadoReserva}
                  </span>
                </div>
                <div>
                  <div className="font-medium">{item.exame}</div>
                  <div className="text-xs text-[var(--cor-texto-suave)]">
                    {item.unidade} · {item.responsavelNome}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cor-borda)] pt-2.5">
                  {item.estadoReserva === 'Solicitado' && (
                    <button
                      type="button"
                      onClick={() => confirmarVagaContingencia(item.id)}
                      className="rounded-md border border-[var(--cor-primaria)] px-3 py-1.5 text-xs font-medium text-[var(--cor-primaria)]"
                    >
                      Confirmar vaga
                    </button>
                  )}
                  {item.estadoReserva === 'Confirmado com unidade' && (
                    <button
                      type="button"
                      disabled={!podeConciliarNaAgenda}
                      onClick={() => handleConciliar(item.id)}
                      className="rounded-md bg-[var(--cor-primaria)] px-3 py-1.5 text-xs font-medium text-white disabled:bg-[var(--cor-borda)] disabled:text-[var(--cor-texto-suave)]"
                    >
                      Conciliar na Agenda
                    </button>
                  )}
                  {item.estadoReserva === 'Conciliado' && (
                    <span className="text-xs font-medium text-[var(--cor-primaria)]">
                      Conciliado ({item.agendamentoOficialId})
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Tabela desktop */}
          <div className="hidden overflow-x-auto rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--cor-borda)] bg-[var(--cor-fundo)] text-xs font-medium text-[var(--cor-texto-suave)]">
                  <th className="px-4 py-3">Horário / Paciente</th>
                  <th className="px-4 py-3">Exame / Unidade</th>
                  <th className="px-4 py-3">Responsável</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cor-borda)]">
                {filaContingencia.map((item) => (
                  <tr key={item.id} className="hover:bg-[var(--cor-fundo)]/50">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono-tabular font-medium">
                        {item.horario} · {item.pacienteId}
                      </div>
                      <div className="text-xs text-[var(--cor-texto-suave)]">
                        {item.pacienteIniciais} · {item.prioridade}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{item.exame}</div>
                      <div className="text-xs text-[var(--cor-texto-suave)]">
                        {item.unidade}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium">{item.responsavelNome}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{item.estadoReserva}</div>
                      {item.estadoReserva !== 'Conciliado' && (
                        <label className="mt-1 inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--cor-texto-suave)]">
                          <input
                            type="checkbox"
                            checked={item.marcadoParaConciliacao}
                            onChange={() => alternarMarcacaoConciliacao(item.id)}
                            className="accent-[var(--cor-primaria)]"
                          />
                          <span>Conciliar após retomada</span>
                        </label>
                      )}
                      {item.agendamentoOficialId && (
                        <Link
                          to={`/agenda/${item.agendamentoOficialId}`}
                          className="font-mono-tabular block text-xs text-[var(--cor-primaria)] hover:underline"
                        >
                          {item.agendamentoOficialId}
                        </Link>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {item.estadoReserva === 'Solicitado' && (
                        <button
                          type="button"
                          onClick={() => confirmarVagaContingencia(item.id)}
                          className="rounded-md border border-[var(--cor-primaria)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--cor-primaria)] hover:bg-[var(--cor-fundo)]"
                        >
                          Confirmar vaga
                        </button>
                      )}
                      {item.estadoReserva === 'Confirmado com unidade' && (
                        <button
                          type="button"
                          disabled={!podeConciliarNaAgenda}
                          onClick={() => handleConciliar(item.id)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[var(--cor-primaria)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--cor-primaria-hover)] disabled:cursor-not-allowed disabled:bg-[var(--cor-borda)] disabled:text-[var(--cor-texto-suave)]"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          <span>Conciliar</span>
                        </button>
                      )}
                      {item.estadoReserva === 'Conciliado' && (
                        <span className="text-xs font-medium text-[var(--cor-primaria)]">
                          Concluído
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
