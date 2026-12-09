import React from 'react';
import { AuthProvider } from '../contexts/AuthContext';
import { ExercicioProvider } from '../contexts/ExercicioContext';
import { SuporteTecnico } from '../suporte-tecnico/SuporteTecnico';
import { AppRouter } from './Router';

export default function App() {
  return (
    <AuthProvider>
      <ExercicioProvider>
        <AppRouter paginaInicial={<SuporteTecnico />} />
      </ExercicioProvider>
    </AuthProvider>
  );
}
