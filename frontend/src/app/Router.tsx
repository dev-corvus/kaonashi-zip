import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { getHomePath, useAuth } from '../contexts/AuthContext';
import { AgendamentoDetalhesPage } from '../features/agenda/AgendamentoDetalhesPage';
import { AgendaListaPage } from '../features/agenda/AgendaListaPage';
import { NovoAgendamentoPage } from '../features/agenda/NovoAgendamentoPage';
import { CadastroPage } from '../features/auth/CadastroPage';
import { AlterarSenhaPage } from '../features/auth/AlterarSenhaPage';
import { LoginPage } from '../features/auth/LoginPage';
import { ContingenciaPage } from '../features/contingencia/ContingenciaPage';
import { AtaExercicioPage } from '../features/exercicio/AtaExercicioPage';
import { LogsExercicioPage } from '../features/exercicio/LogsExercicioPage';
import { PainelExercicioPage } from '../features/exercicio/PainelExercicioPage';
import { UsuariosAdminPage } from '../features/admin/UsuariosAdminPage';
import { PacientesPage } from '../features/pacientes/PacientesPage';
import { SuporteTecnico } from '../suporte-tecnico/SuporteTecnico';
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

const RotaAdministrador: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { usuarioAtual } = useAuth();
  if (
    usuarioAtual?.papelAcesso !== 'ADMIN' &&
    usuarioAtual?.papelAcesso !== 'DEMO_TOTAL'
  ) {
    return <Navigate to="/agenda" replace />;
  }
  return <>{children}</>;
};

const RotaRaiz: React.FC = () => {
  const { estaAutenticado, usuarioAtual } = useAuth();
  if (!estaAutenticado) {
    return <LoginPage />;
  }
  return <Navigate to={getHomePath(usuarioAtual)} replace />;
};

const RotaInicial: React.FC = () => {
  const { usuarioAtual } = useAuth();
  return <Navigate to={getHomePath(usuarioAtual)} replace />;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RotaRaiz />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<CadastroPage />} />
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
          <Route path="/pacientes" element={<PacientesPage />} />
          <Route path="/suporte-tecnico" element={<SuporteTecnico />} />
          <Route path="/minha-conta/senha" element={<AlterarSenhaPage />} />
          <Route path="/contingencia" element={<ContingenciaPage />} />
          <Route path="/exercicio" element={<PainelExercicioPage />} />
          <Route path="/exercicio/logs" element={<LogsExercicioPage />} />
          <Route path="/exercicio/ata" element={<AtaExercicioPage />} />
          <Route
            path="/usuarios"
            element={
              <RotaAdministrador>
                <UsuariosAdminPage />
              </RotaAdministrador>
            }
          />
        </Route>

        <Route path="*" element={<RotaInicial />} />
      </Routes>
    </BrowserRouter>
  );
};