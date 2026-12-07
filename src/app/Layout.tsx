import React from 'react';
import { Outlet } from 'react-router-dom';
import { Cabecalho } from '../components/layout/Cabecalho';
import { Rodape } from '../components/layout/Rodape';

export const Layout: React.FC = () => {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--cor-fundo)] text-[var(--cor-texto)]">
      <Cabecalho />
      <main className="print-container mx-auto w-full max-w-[1360px] flex-1 px-4 py-5 sm:px-6 lg:py-7">
        <Outlet />
      </main>
      <Rodape />
    </div>
  );
};
