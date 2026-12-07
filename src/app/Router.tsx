import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AgendamentoDetalhesPage } from '../features/agenda/AgendamentoDetalhesPage';
import { AgendaListaPage } from '../features/agenda/AgendaListaPage';
import { NovoAgendamentoPage } from '../features/agenda/NovoAgendamentoPage';
import { CadastroPage } from '../features/auth/CadastroPage';
import { LoginPage } from '../features/auth/LoginPage';
import { ContingenciaPage } from '../features/contingencia/ContingenciaPage';
import { AtaExercicioPage } from '../features/exercicio/AtaExercicioPage';
import { LogsExercicioPage } from '../features/exercicio/LogsExercicioPage';
import { PainelExercicioPage } from '../features/exercicio/PainelExercicioPage';
import { Layout } from './Layout';

const RotaProtegida: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { estaAutenticado } = useAuth();
  if (!estaAutenticado) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<CadastroPage />} />

        <Route
          element={
            <RotaProtegida>
              <Layout />
            </RotaProtegida>
          }
        >
          <Route path="/" element={<Navigate to="/agenda" replace />} />
          <Route path="/agenda" element={<AgendaListaPage />} />
          <Route path="/agenda/novo" element={<NovoAgendamentoPage />} />
          <Route path="/agenda/:id" element={<AgendamentoDetalhesPage />} />
          <Route path="/contingencia" element={<ContingenciaPage />} />
          <Route path="/exercicio" element={<PainelExercicioPage />} />
          <Route path="/exercicio/logs" element={<LogsExercicioPage />} />
          <Route path="/exercicio/ata" element={<AtaExercicioPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/agenda" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
