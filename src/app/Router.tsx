import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AgendamentoDetalhesPage } from '../features/agenda/AgendamentoDetalhesPage';
import { AgendaListaPage } from '../features/agenda/AgendaListaPage';
import { NovoAgendamentoPage } from '../features/agenda/NovoAgendamentoPage';
import { AuthLayout } from '../features/auth/AuthLayout';
import { ContingenciaPage } from '../features/contingencia/ContingenciaPage';
import { AtaExercicioPage } from '../features/exercicio/AtaExercicioPage';
import { LogsExercicioPage } from '../features/exercicio/LogsExercicioPage';
import { PainelExercicioPage } from '../features/exercicio/PainelExercicioPage';
import { SuporteTecnico } from '../suporte-tecnico/SuporteTecnico';
import { Layout } from './Layout';

const RotaProtegida: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { estaAutenticado } = useAuth();
  if (!estaAutenticado) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

export const AppRouter: React.FC<{ paginaInicial?: React.ReactNode }> = ({
  paginaInicial,
}) => {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <AuthLayout>{paginaInicial ?? <SuporteTecnico />}</AuthLayout>
          }
        />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/cadastro" element={<Navigate to="/" replace />} />

        <Route
          element={
            <RotaProtegida>
              <Layout />
            </RotaProtegida>
          }
        >
          <Route path="/agenda" element={<AgendaListaPage />} />
          <Route path="/agenda/novo" element={<NovoAgendamentoPage />} />
          <Route path="/agenda/:id" element={<AgendamentoDetalhesPage />} />
          <Route path="/contingencia" element={<ContingenciaPage />} />
          <Route path="/exercicio" element={<PainelExercicioPage />} />
          <Route path="/exercicio/logs" element={<LogsExercicioPage />} />
          <Route path="/exercicio/ata" element={<AtaExercicioPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
