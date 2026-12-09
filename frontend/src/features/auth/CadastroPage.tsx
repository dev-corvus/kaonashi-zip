import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';

export const CadastroPage: React.FC = () => (
  <AuthLayout>
    <div className="w-full max-w-lg rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-6 sm:p-8">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-[var(--cor-primaria)]" />
        <div>
          <h1 className="font-marca text-2xl font-extrabold text-[var(--cor-texto)]">
            Acesso restrito
          </h1>
          <p className="mt-2 text-sm text-[var(--cor-texto-suave)]">
            Este é um sistema interno. As contas e os papéis são cadastrados pelo
            Administrador; não é possível criar uma conta pública nem escolher
            o próprio cargo.
          </p>
          <p className="mt-2 text-sm text-[var(--cor-texto-suave)]">
            Solicite acesso ao Administrador da Ponte Saúde.
          </p>
          <Link
            to="/login"
            className="mt-5 inline-flex rounded-md bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-hover)]"
          >
            Voltar para o login
          </Link>
        </div>
      </div>
    </div>
  </AuthLayout>
);
