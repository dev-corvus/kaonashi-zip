import React from 'react';
import { LogoPonteSaude } from './LogoPonteSaude';

export const Rodape: React.FC = () => {
  return (
    <footer className="no-print border-t border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-4 py-4 sm:px-6">
      <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-center gap-2 text-center sm:flex-row sm:gap-3">
        <LogoPonteSaude className="h-6 w-12 shrink-0" />
        <span className="text-xs font-medium tracking-wide text-[var(--cor-texto-suave)]">
          PROJETO FINAL - BOOTCAMP DE CYBERSECURITY (J&amp;J + EINSTEIN)
        </span>
      </div>
    </footer>
  );
};
