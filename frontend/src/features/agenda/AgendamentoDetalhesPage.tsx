import React, { useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  PhoneCall,
  XCircle,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useExercicio } from '../../contexts/ExercicioContext';
import { BannerIndisponibilidade } from '../../components/common/BannerIndisponibilidade';
import { ModalNotaKaonashi } from '../../components/common/ModalNotaKaonashi';
import { DATA_AMANHA, DATA_HOJE, HORARIOS_GRADE } from '../../data/agendamentos';

export const AgendamentoDetalhesPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { agendamentos, servicos, atualizarAgendamento } = useExercicio();

  const agendamento = agendamentos.find((a) => a.id === id);

  const [novoHorario, setNovoHorario] = useState(agendamento?.horario || '14:00');
  const [novaData, setNovaData] = useState(agendamento?.data || DATA_HOJE);
  const [obsManual, setObsManual] = useState(
    agendamento?.observacaoConfirmacao || '',
  );
  const [feedback, setFeedback] = useState<string>('');
  const [notaAberta, setNotaAberta] = useState(false);

  const podeConsultar = servicos.consulta !== 'indisponivel';
  const podeEscrever = servicos.agendamento === 'disponivel';

  if (!podeConsultar) {
    return (
      <div className="space-y-6">
        <Link
          to="/agenda"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--cor-primaria)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Voltar para Agenda</span>
        </Link>
        <BannerIndisponibilidade
          contexto="detalhes"
          onAbrirNota={() => setNotaAberta(true)}
        />
        <ModalNotaKaonashi
          aberto={notaAberta}
          onFechar={() => setNotaAberta(false)}
        />
      </div>
    );
  }

  if (!agendamento) {
    return (
      <div className="space-y-4 rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-8 text-center">
        <h1 className="font-marca text-xl font-extrabold text-[var(--cor-texto)]">
          Agendamento não encontrado
        </h1>
        <p className="text-sm text-[var(--cor-texto-suave)]">
          O registro solicitado ({id}) não consta na base atual da Agenda.
        </p>
        <Link
          to="/agenda"
          className="inline-flex rounded-md bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white"
        >
          Voltar para Agenda
        </Link>
      </div>
    );
  }

  const handleReagendar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!podeEscrever) return;
    const updated = await atualizarAgendamento(
      agendamento.id,
      {
        data: novaData,
        horario: novoHorario,
        statusReserva: 'Reagendado',
      },
      'Reagendamento efetuado na central',
    );
    if (updated) setFeedback(`Horário atualizado para ${novaData === DATA_HOJE ? '03/12' : '04/12'} às ${novoHorario}.`);
  };

  const handleCancelar = async () => {
    if (!podeEscrever) return;
    const updated = await atualizarAgendamento(
      agendamento.id,
      { statusReserva: 'Cancelado' },
      'Agendamento cancelado pela central',
    );
    if (updated) setFeedback('Reserva marcada como Cancelada.');
  };

  const handleConfirmacaoManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await atualizarAgendamento(
      agendamento.id,
      {
        statusConfirmacao: 'Confirmação manual registrada',
        observacaoConfirmacao:
          obsManual.trim() || 'Contato telefônico realizado com o paciente.',
      },
      'Confirmação manual ao paciente registrada',
    );
    if (updated) setFeedback('Confirmação manual registrada no prontuário da reserva.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <Link
          to="/agenda"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--cor-primaria)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Voltar para Agenda de Exames</span>
        </Link>
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="font-marca text-2xl font-extrabold text-[var(--cor-texto)]">
            Detalhes do Agendamento · <span className="font-mono-tabular">{agendamento.id}</span>
          </h1>
          <span className="font-mono-tabular text-xs text-[var(--cor-texto-suave)]">
            Paciente {agendamento.pacienteId} ({agendamento.pacienteIniciais})
          </span>
        </div>
      </div>

      <BannerIndisponibilidade
        contexto="detalhes"
        onAbrirNota={() => setNotaAberta(true)}
      />

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-md border border-[var(--cor-primaria)] bg-[var(--cor-superficie)] px-4 py-3 text-sm text-[var(--cor-primaria)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Dados do exame e status */}
        <section className="space-y-5 rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-6 lg:col-span-7">
          <h2 className="font-marca text-base font-extrabold text-[var(--cor-texto)]">
            Resumo Clínico e Situação da Reserva
          </h2>

          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[var(--cor-texto-suave)]">Exame</dt>
              <dd className="mt-1 font-medium text-[var(--cor-texto)]">{agendamento.exame}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--cor-texto-suave)]">Unidade</dt>
              <dd className="mt-1 font-medium text-[var(--cor-texto)]">{agendamento.unidade}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--cor-texto-suave)]">Data e Horário</dt>
              <dd className="font-mono-tabular mt-1 font-medium text-[var(--cor-texto)]">
                {agendamento.data === DATA_HOJE ? '03/12/2026' : '04/12/2026'} às {agendamento.horario}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--cor-texto-suave)]">Prioridade</dt>
              <dd className="mt-1 font-medium text-[var(--cor-texto)]">{agendamento.prioridade}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--cor-texto-suave)]">Status da reserva</dt>
              <dd className="mt-1 font-medium text-[var(--cor-primaria)]">
                {agendamento.statusReserva}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--cor-texto-suave)]">Confirmação ao paciente</dt>
              <dd className="mt-1 font-medium text-[var(--cor-texto)]">
                {agendamento.statusConfirmacao}
              </dd>
            </div>
          </dl>

          {agendamento.observacaoConfirmacao && (
            <div className="border-t border-[var(--cor-borda)] pt-4 text-xs text-[var(--cor-texto-suave)]">
              <span className="font-medium text-[var(--cor-texto)]">Observação registrada: </span>
              {agendamento.observacaoConfirmacao}
            </div>
          )}

          {/* Reagendamento e cancelamento */}
          <div className="border-t border-[var(--cor-borda)] pt-5">
            <h3 className="text-sm font-bold text-[var(--cor-texto)]">
              Reagendar ou Cancelar Reserva
            </h3>
            {!podeEscrever && (
              <p className="mt-1 text-xs text-[var(--cor-alerta)]">
                Operações de alteração na base oficial estão desabilitadas durante o modo somente leitura até a conciliação da contingência.
              </p>
            )}

            <form onSubmit={handleReagendar} className="mt-3 flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs text-[var(--cor-texto-suave)]">Nova data</label>
                <select
                  disabled={!podeEscrever}
                  value={novaData}
                  onChange={(e) => setNovaData(e.target.value)}
                  className="mt-1 rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:opacity-50"
                >
                  <option value={DATA_HOJE}>03/12/2026</option>
                  <option value={DATA_AMANHA}>04/12/2026</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[var(--cor-texto-suave)]">Novo horário</label>
                <select
                  disabled={!podeEscrever}
                  value={novoHorario}
                  onChange={(e) => setNovoHorario(e.target.value)}
                  className="font-mono-tabular mt-1 rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:opacity-50"
                >
                  {HORARIOS_GRADE.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={!podeEscrever || agendamento.statusReserva === 'Cancelado'}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-hover)] disabled:cursor-not-allowed disabled:bg-[var(--cor-borda)] disabled:text-[var(--cor-texto-suave)]"
              >
                <CalendarClock className="h-4 w-4" />
                <span>Reagendar</span>
              </button>

              <button
                type="button"
                disabled={!podeEscrever || agendamento.statusReserva === 'Cancelado'}
                onClick={handleCancelar}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--cor-borda-critica)] bg-white px-4 py-2 text-sm font-medium text-[var(--cor-critica)] hover:bg-[var(--cor-fundo-critico)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <XCircle className="h-4 w-4" />
                <span>Cancelar reserva</span>
              </button>
            </form>
          </div>
        </section>

        {/* Confirmação manual ao paciente */}
        <section className="space-y-4 rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-6 lg:col-span-5">
          <div className="flex items-start gap-2.5">
            <PhoneCall className="mt-0.5 h-5 w-5 shrink-0 text-[var(--cor-primaria)]" />
            <div>
              <h2 className="font-marca text-base font-extrabold text-[var(--cor-texto)]">
                Confirmação Manual ao Paciente
              </h2>
              <p className="mt-1 text-xs text-[var(--cor-texto-suave)]">
                {servicos.notificacoes === 'indisponivel'
                  ? 'Notificações automáticas estão offline. Registre aqui a confirmação feita por telefone ou WhatsApp institucional.'
                  : 'Use este registro caso seja necessário confirmar manualmente um reagendamento ou exame prioritário.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleConfirmacaoManual} className="space-y-4">
            <div>
              <label
                htmlFor="obs-manual"
                className="block text-xs font-medium text-[var(--cor-texto)]"
              >
                Canal e observação do contato
              </label>
              <textarea
                id="obs-manual"
                rows={4}
                value={obsManual}
                onChange={(e) => setObsManual(e.target.value)}
                placeholder="Ex: Confirmado por telefone às 11h12 com o paciente; orientado sobre preparo do exame."
                className="mt-1.5 w-full rounded-md border border-[var(--cor-borda)] bg-white p-3 text-sm text-[var(--cor-texto)]"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[var(--cor-primaria)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--cor-primaria-hover)]"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Registrar confirmação manual</span>
            </button>
          </form>
        </section>
      </div>

      <ModalNotaKaonashi
        aberto={notaAberta}
        onFechar={() => setNotaAberta(false)}
      />
    </div>
  );
};
