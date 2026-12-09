import React from 'react';
import { Link } from 'react-router-dom';
import { LogoPonteSaude } from '../../components/layout/LogoPonteSaude';
import { Rodape } from '../../components/layout/Rodape';

export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--cor-fundo)] text-[var(--cor-texto)]">
      <header className="bg-[var(--haku-jade)] text-white shadow-xs">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-white"
          >
            <LogoPonteSaude invertido className="h-7 w-10 shrink-0" />
            <span className="font-marca text-lg font-extrabold tracking-tight text-white sm:text-xl">
              Ponte Saúde
            </span>
          </Link>

          <nav className="flex items-center gap-2 shrink-0" aria-label="Navegação principal">
            <a
              href="#suporte-tecnico"
              className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-[var(--haku-jade)] transition-colors hover:bg-white/90 whitespace-nowrap"
            >
              Suporte Técnico
            </a>
          </nav>
        </div>
      </header>

      <main className="w-full flex-1">
        {children}
      </main>

      <Rodape />
    </div>
  );
};
