import React from 'react';
import { FileWarning, X } from 'lucide-react';
import { NOTA_RESGATE_KAONASHI } from '../../data/rodadasKaonashi';

interface ModalNotaKaonashiProps {
  aberto: boolean;
  onFechar: () => void;
}

export const ModalNotaKaonashi: React.FC<ModalNotaKaonashiProps> = ({
  aberto,
  onFechar,
}) => {
  if (!aberto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#293d46]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-nota-kaonashi"
    >
      <div className="w-full max-w-2xl rounded-lg border border-[var(--cor-borda-critica)] bg-[var(--cor-superficie)] shadow-lg">
        <div className="flex items-center justify-between border-b border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-6 py-4">
          <div className="flex items-center gap-3">
            <svg
              viewBox="0 0 32 40"
              className="h-8 w-6 shrink-0"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="2"
                y="2"
                width="28"
                height="36"
                rx="14"
                fill="#ffffff"
                stroke="#a33a45"
                strokeWidth="1.75"
              />
              <ellipse cx="11" cy="17" rx="2.5" ry="1.6" fill="#293d46" />
              <ellipse cx="21" cy="17" rx="2.5" ry="1.6" fill="#293d46" />
              <path
                d="M11 11.5L11 13.5M21 11.5L21 13.5M11 21V24M21 21V24"
                stroke="#a33a45"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path d="M12 29H20" stroke="#293d46" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <div>
              <h2
                id="titulo-nota-kaonashi"
                className="font-marca text-lg font-extrabold text-[var(--cor-critica)]"
              >
                Artefato Capturado: {NOTA_RESGATE_KAONASHI.tituloArquivo}
              </h2>
              <p className="font-mono-tabular text-xs text-[var(--cor-texto-suave)]">
                Caso {NOTA_RESGATE_KAONASHI.identificadorVitima} · Extensão {NOTA_RESGATE_KAONASHI.extensao}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onFechar}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[var(--cor-texto-suave)] transition-colors hover:bg-white/70 hover:text-[var(--cor-texto)]"
            aria-label="Fechar nota de resgate"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex items-start gap-2.5 rounded-md border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-4 py-3 text-sm text-[var(--cor-texto)]">
            <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cor-critica)]" />
            <p>
              Evidência coletada em <span className="font-mono-tabular font-medium">SRV-AGD-01</span> e{' '}
              <span className="font-mono-tabular font-medium">FS-CLINICO-01</span> para análise do SOC / CSIRT e alinhamento da equipe de resposta.
            </p>
          </div>

          <pre className="font-mono-tabular max-h-80 overflow-y-auto whitespace-pre-wrap rounded-md border border-[var(--cor-borda)] bg-[#1f2f36] p-4 text-xs leading-relaxed text-[#f3f8fa]">
            {NOTA_RESGATE_KAONASHI.texto}
          </pre>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onFechar}
              className="rounded-md bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-[var(--cor-texto-primaria)] transition-colors hover:bg-[var(--cor-primaria-hover)]"
            >
              Fechar inspeção
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
