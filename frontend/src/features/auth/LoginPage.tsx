import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getHomePath, useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from './AuthLayout';

export const LoginPage: React.FC = () => {
  const {
    estaAutenticado,
    usuarioAtual,
    statusAuthError,
    iniciarLogin,
    obterSegundosBloqueio,
  } = useAuth();

  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState('');
  const [processando, setProcessando] = useState(false);
  const [segundosBloqueio, setSegundosBloqueio] = useState(0);

  useEffect(() => {
    if (estaAutenticado) {
      navigate(
        getHomePath(usuarioAtual),
        { replace: true },
      );
    }
  }, [estaAutenticado, navigate, usuarioAtual?.papelAcesso]);

  useEffect(() => {
    const atualizar = () => {
      setSegundosBloqueio(obterSegundosBloqueio(email));
    };
    atualizar();
    const timer = window.setInterval(atualizar, 1000);
    return () => window.clearInterval(timer);
  }, [email, obterSegundosBloqueio]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    setProcessando(true);
    try {
      const res = await iniciarLogin({ email, senha });
      if (res.ok) {
        return;
      }
      if (res.bloqueadoSegundos) {
        setSegundosBloqueio(res.bloqueadoSegundos);
      }
      setErro(res.erro || 'Não foi possível entrar.');
    } finally {
      setProcessando(false);
    }
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-6 sm:p-8">
        <div className="space-y-5">
            <div>
              <h1 className="font-marca text-2xl font-extrabold text-[var(--cor-texto)]">
                Entrar na Ponte Saúde
              </h1>
              <p className="mt-1 text-xs text-[var(--cor-texto-suave)]">
                Acesso à Agenda de Exames e ao Painel do Exercício Kaonashi.
              </p>
            </div>

            {statusAuthError && (
              <div role="alert" className="rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-3.5 py-2.5 text-xs text-[var(--cor-critica)]">
                {statusAuthError}
              </div>
            )}

            {segundosBloqueio > 0 && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-3.5 py-2.5 text-xs font-medium text-[var(--cor-critica)]"
              >
                <Lock className="h-4 w-4 shrink-0" />
                <span className="tabular-nums">
                  Limite de tentativas atingido. Aguarde {segundosBloqueio}s.
                </span>
              </div>
            )}

            {erro && segundosBloqueio === 0 && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-3.5 py-2.5 text-xs font-medium text-[var(--cor-critica)]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{erro}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium text-[var(--cor-texto)]"
                >
                  E-mail
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@pontesaude.local"
                  className="mt-1.5 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="login-senha"
                  className="block text-xs font-medium text-[var(--cor-texto)]"
                >
                  Senha
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-senha"
                    type={mostrarSenha ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Digite ou cole sua senha"
                    className="w-full rounded-md border border-[var(--cor-borda)] bg-white py-2 pl-3 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarSenha((v) => !v)}
                    aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-[var(--cor-texto-suave)] hover:text-[var(--cor-texto)]"
                  >
                    {mostrarSenha ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={processando || segundosBloqueio > 0}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[var(--cor-primaria)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--cor-primaria-hover)] disabled:cursor-not-allowed disabled:bg-[var(--cor-borda)] disabled:text-[var(--cor-texto-suave)]"
              >
                <KeyRound className="h-4 w-4" />
                <span>
                  {processando
                    ? 'Validando credenciais...'
                    : segundosBloqueio > 0
                    ? `Bloqueado (${segundosBloqueio}s)`
                    : 'Entrar'}
                </span>
              </button>
            </form>

            <div className="border-t border-[var(--cor-borda)] pt-4 text-center text-xs text-[var(--cor-texto-suave)]">
              Não possui acesso? Solicite a criação da conta ao Administrador do sistema.
              <br />
              Esqueceu a senha? Solicite uma redefinição ao Administrador.
            </div>
        </div>
      </div>
    </AuthLayout>
  );
};
