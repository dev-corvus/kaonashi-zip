import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useExercicio } from '../../contexts/ExercicioContext';
import { BannerIndisponibilidade } from '../../components/common/BannerIndisponibilidade';
import { ModalNotaKaonashi } from '../../components/common/ModalNotaKaonashi';
import {
  DATA_AMANHA,
  DATA_HOJE,
  HORARIOS_GRADE,
  TIPOS_EXAME,
  UNIDADES_CLINICAS,
} from '../../data/agendamentos';
import { PrioridadeExame } from '../../types/exercicio';

export const NovoAgendamentoPage: React.FC = () => {
  const { agendamentos, servicos, criarAgendamento } = useExercicio();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [pacienteId, setPacienteId] = useState('PAC-4520');
  const [pacienteIniciais, setPacienteIniciais] = useState('V.M.C.');
  const [exame, setExame] = useState<string>(TIPOS_EXAME[0]);
  const [unidade, setUnidade] = useState<string>(
    searchParams.get('unidade') || UNIDADES_CLINICAS[0],
  );
  const [data, setData] = useState<string>(searchParams.get('data') || DATA_HOJE);
  const [horario, setHorario] = useState<string>(
    searchParams.get('horario') || '14:00',
  );
  const [prioridade, setPrioridade] = useState<PrioridadeExame>('Rotina');
  const [erro, setErro] = useState<string>('');
  const [notaAberta, setNotaAberta] = useState<boolean>(false);

  const podeCriar = servicos.agendamento === 'disponivel';

  const horariosOcupados = useMemo(() => {
    const set = new Set<string>();
    agendamentos.forEach((ag) => {
      if (
        ag.unidade === unidade &&
        ag.data === data &&
        ag.statusReserva !== 'Cancelado'
      ) {
        set.add(ag.horario);
      }
    });
    return set;
  }, [agendamentos, unidade, data]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');

    if (!podeCriar) {
      setErro('A criação de novos agendamentos está bloqueada no momento.');
      return;
    }
    if (!pacienteId.trim() || !pacienteIniciais.trim()) {
      setErro('Informe o identificador fictício e as iniciais do paciente.');
      return;
    }
    if (horariosOcupados.has(horario)) {
      setErro('O horário selecionado já está ocupado nesta unidade. Escolha outra vaga.');
      return;
    }

    const criado = criarAgendamento({
      pacienteId,
      pacienteIniciais,
      exame,
      unidade,
      data,
      horario,
      prioridade,
    });

    if (criado) {
      navigate(`/agenda/${criado.id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/agenda"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--cor-primaria)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar para Agenda de Exames</span>
          </Link>
          <h1 className="font-marca mt-2 text-2xl font-extrabold tracking-tight text-[var(--cor-texto)]">
            Novo Agendamento
          </h1>
        </div>
      </div>

      <BannerIndisponibilidade
        contexto="novo"
        onAbrirNota={() => setNotaAberta(true)}
      />

      <form
        onSubmit={handleSubmit}
        className="grid gap-6 lg:grid-cols-12"
      >
        {/* Coluna 1: Dados do paciente e exame */}
        <div className="space-y-5 rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-6 lg:col-span-7">
          <h2 className="font-marca text-base font-extrabold text-[var(--cor-texto)]">
            Dados do Paciente e Exame
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="paciente-id"
                className="block text-xs font-medium text-[var(--cor-texto)]"
              >
                Identificador fictício do paciente
              </label>
              <input
                id="paciente-id"
                type="text"
                disabled={!podeCriar}
                value={pacienteId}
                onChange={(e) => setPacienteId(e.target.value)}
                placeholder="Ex: PAC-4520"
                className="font-mono-tabular mt-1.5 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="paciente-iniciais"
                className="block text-xs font-medium text-[var(--cor-texto)]"
              >
                Iniciais do paciente
              </label>
              <input
                id="paciente-iniciais"
                type="text"
                disabled={!podeCriar}
                value={pacienteIniciais}
                onChange={(e) => setPacienteIniciais(e.target.value)}
                placeholder="Ex: V.M.C."
                className="mt-1.5 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="exame-select"
                className="block text-xs font-medium text-[var(--cor-texto)]"
              >
                Tipo de exame
              </label>
              <select
                id="exame-select"
                disabled={!podeCriar}
                value={exame}
                onChange={(e) => setExame(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
              >
                {TIPOS_EXAME.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="prioridade-select"
                className="block text-xs font-medium text-[var(--cor-texto)]"
              >
                Prioridade clínica
              </label>
              <select
                id="prioridade-select"
                disabled={!podeCriar}
                value={prioridade}
                onChange={(e) => setPrioridade(e.target.value as PrioridadeExame)}
                className="mt-1.5 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
              >
                <option value="Rotina">Rotina</option>
                <option value="Prioritário">Prioritário</option>
                <option value="Urgente">Urgente</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="unidade-select"
                className="block text-xs font-medium text-[var(--cor-texto)]"
              >
                Unidade de atendimento
              </label>
              <select
                id="unidade-select"
                disabled={!podeCriar}
                value={unidade}
                onChange={(e) => setUnidade(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
              >
                {UNIDADES_CLINICAS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="data-select"
                className="block text-xs font-medium text-[var(--cor-texto)]"
              >
                Data do exame
              </label>
              <select
                id="data-select"
                disabled={!podeCriar}
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)] disabled:opacity-60"
              >
                <option value={DATA_HOJE}>03/12/2026 (Hoje)</option>
                <option value={DATA_AMANHA}>04/12/2026 (Amanhã)</option>
              </select>
            </div>
          </div>

          {erro && (
            <p className="rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-3 py-2 text-xs font-medium text-[var(--cor-critica)]">
              {erro}
            </p>
          )}
        </div>

        {/* Coluna 2: Seleção de vaga e confirmação */}
        <div className="flex flex-col justify-between space-y-5 rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-6 lg:col-span-5">
          <div className="space-y-4">
            <div>
              <h2 className="font-marca text-base font-extrabold text-[var(--cor-texto)]">
                Selecionar Vaga Disponível
              </h2>
              <p className="mt-0.5 text-xs text-[var(--cor-texto-suave)]">
                {unidade} · {data === DATA_HOJE ? '03/12/2026' : '04/12/2026'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {HORARIOS_GRADE.map((slot) => {
                const ocupado = horariosOcupados.has(slot);
                const selecionado = horario === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={ocupado || !podeCriar}
                    onClick={() => setHorario(slot)}
                    className={`font-mono-tabular rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                      ocupado
                        ? 'cursor-not-allowed border-[var(--cor-borda)] bg-[var(--cor-fundo)] text-[var(--cor-texto-suave)] line-through opacity-50'
                        : selecionado
                        ? 'border-[var(--cor-primaria)] bg-[var(--cor-primaria)] text-white'
                        : 'border-[var(--cor-borda)] bg-white text-[var(--cor-texto)] hover:border-[var(--cor-primaria)]'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 border-t border-[var(--cor-borda)] pt-4">
            <div className="text-xs text-[var(--cor-texto-suave)]">
              Notificação automática ao paciente:{' '}
              <span className="font-medium text-[var(--cor-texto)]">
                {servicos.notificacoes === 'disponivel'
                  ? 'Será enviada após confirmação'
                  : 'Indisponível (exigirá confirmação manual)'}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3">
              <Link
                to="/agenda"
                className="rounded-md border border-[var(--cor-borda)] bg-white px-4 py-2 text-sm font-medium text-[var(--cor-texto)] hover:bg-[var(--cor-fundo)]"
              >
                Cancelar
              </Link>
              <button
                type="submit"
                disabled={!podeCriar}
                className="inline-flex items-center gap-2 rounded-md bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--cor-primaria-hover)] disabled:cursor-not-allowed disabled:bg-[var(--cor-borda)] disabled:text-[var(--cor-texto-suave)]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Confirmar agendamento</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      <ModalNotaKaonashi
        aberto={notaAberta}
        onFechar={() => setNotaAberta(false)}
      />
    </div>
  );
};
