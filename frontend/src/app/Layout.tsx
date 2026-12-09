import React from 'react';
import { Outlet } from 'react-router-dom';
import { Cabecalho } from '../components/layout/Cabecalho';
import { Rodape } from '../components/layout/Rodape';
import { useExercicio } from '../contexts/ExercicioContext';

export const Layout: React.FC = () => {
  const { erroApi, limparErroApi, carregando } = useExercicio();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--cor-fundo)] text-[var(--cor-texto)]">
      <Cabecalho />
      <main className="print-container mx-auto w-full max-w-[1360px] flex-1 px-4 py-5 sm:px-6 lg:py-7">
        {erroApi && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-4 py-3 text-sm text-[var(--cor-critica)]"
          >
            <span>{erroApi}</span>
            <button type="button" onClick={limparErroApi} className="font-semibold underline">
              Fechar
            </button>
          </div>
        )}
        {carregando ? (
          <div role="status" className="py-12 text-center text-sm text-[var(--cor-texto-suave)]">
            Carregando dados do sistema...
          </div>
        ) : (
          <Outlet />
        )}
      </main>
      <Rodape />
    </div>
  );
};
