import React from 'react';
import { AlertTriangle, ArrowRight, FileSearch, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useExercicio } from '../../contexts/ExercicioContext';

interface BannerIndisponibilidadeProps {
  contexto?: 'agenda' | 'novo' | 'detalhes';
  onAbrirNota?: () => void;
}

export const BannerIndisponibilidade: React.FC<BannerIndisponibilidadeProps> = ({
  contexto = 'agenda',
  onAbrirNota,
}) => {
  const { rodadaAtual, servicos, pendentesConciliacao } = useExercicio();

  if (
    servicos.consulta === 'disponivel' &&
    servicos.agendamento === 'disponivel'
  ) {
    return null;
  }

  const bloqueioTotal = servicos.consulta === 'indisponivel';

  const textoCurto = () => {
    if (bloqueioTotal && rodadaAtual === 1) {
      return 'Consulta e criação bloqueadas pelo ransomware Kaonashi (.kaonashi).';
    }
    if (bloqueioTotal && rodadaAtual === 2) {
      return servicos.contingencia === 'ativa'
        ? 'Centro e Jardins afetadas. Contingência manual liberada.'
        : 'Centro e Jardins afetadas. Aguardando ativação da contingência.';
    }
    if (bloqueioTotal && rodadaAtual === 3) {
      return 'Snapshot 06h00 sob suspeita; cópia das 22h00 em validação.';
    }
    if (bloqueioTotal && rodadaAtual === 4) {
      return 'Restauração em quarentena. Aguardando validação antes da leitura.';
    }
    if (contexto === 'novo') {
      return `Novas reservas bloqueadas até conciliar ${pendentesConciliacao} item(ns) da contingência.`;
    }
    return `Modo somente leitura ativo · ${pendentesConciliacao} item(ns) para conciliar.`;
  };

  return (
    <div
      className={`rounded-lg border px-4 py-3.5 ${
        bloqueioTotal
          ? 'border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)]'
          : 'border-[var(--cor-borda-alerta)] bg-[var(--cor-fundo-alerta)]'
      }`}
      role="status"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          {bloqueioTotal ? (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cor-critica)]" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cor-alerta)]" />
          )}
          <div className="text-sm">
            <span
              className={`font-bold ${
                bloqueioTotal ? 'text-[var(--cor-critica)]' : 'text-[var(--cor-alerta)]'
              }`}
            >
              {bloqueioTotal ? 'Sistema indisponível: ' : 'Retomada parcial: '}
            </span>
            <span className="text-[var(--cor-texto)]">{textoCurto()}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {servicos.contingencia === 'ativa' && (
            <Link
              to="/contingencia"
              className="inline-flex items-center gap-1 rounded-md bg-[var(--cor-primaria)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--cor-primaria-hover)] whitespace-nowrap shrink-0"
            >
              <span>Contingência</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          {onAbrirNota && rodadaAtual >= 1 && (
            <button
              type="button"
              onClick={onAbrirNota}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--cor-borda-critica)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--cor-critica)] hover:bg-[var(--cor-fundo-critico)] whitespace-nowrap shrink-0"
            >
              <FileSearch className="h-3.5 w-3.5" />
              <span>Nota Kaonashi</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
