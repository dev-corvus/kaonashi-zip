import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogoPonteSaude } from '../../components/layout/LogoPonteSaude';
import { Rodape } from '../../components/layout/Rodape';

export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--cor-fundo)] text-[var(--cor-texto)]">
      <header className="bg-[var(--haku-jade)] text-white shadow-xs">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            to="/login"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-white"
          >
            <LogoPonteSaude invertido className="h-7 w-10 shrink-0" />
            <span className="font-marca text-lg font-extrabold tracking-tight text-white sm:text-xl">
              Ponte Saúde
            </span>
          </Link>

          <nav className="flex items-center gap-2 shrink-0">
            <Link
              to="/login"
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                pathname === '/login'
                  ? 'bg-white text-[var(--haku-jade)]'
                  : 'text-white/90 hover:bg-white/15 hover:text-white'
              }`}
            >
              Entrar
            </Link>
            <Link
              to="/cadastro"
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                pathname === '/cadastro'
                  ? 'bg-white text-[var(--haku-jade)]'
                  : 'text-white/90 hover:bg-white/15 hover:text-white'
              }`}
            >
              Criar conta
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1360px] flex-1 items-center justify-center px-4 py-8 sm:px-6">
        {children}
      </main>

      <Rodape />
    </div>
  );
};
