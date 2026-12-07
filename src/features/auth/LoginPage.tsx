import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from './AuthLayout';

export const LoginPage: React.FC = () => {
  const {
    estaAutenticado,
    mfaPendente,
    totalContasCadastradas,
    iniciarLogin,
    verificarCodigoMfa,
    cancelarMfa,
    obterSegundosBloqueio,
  } = useAuth();

  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [codigoMfa, setCodigoMfa] = useState('');
  const [erro, setErro] = useState('');
  const [processando, setProcessando] = useState(false);
  const [segundosBloqueio, setSegundosBloqueio] = useState(0);

  useEffect(() => {
    if (estaAutenticado) {
      navigate('/agenda', { replace: true });
    }
  }, [estaAutenticado, navigate]);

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
        navigate('/agenda', { replace: true });
        return;
      }
      if (res.requerMfa) {
        setCodigoMfa('');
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

  const handleVerificarMfa = (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    const res = verificarCodigoMfa(codigoMfa);
    if (res.ok) {
      navigate('/agenda', { replace: true });
    } else {
      setErro(res.erro || 'Código inválido.');
    }
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-6 sm:p-8">
        {!mfaPendente ? (
          <div className="space-y-5">
            <div>
              <h1 className="font-marca text-2xl font-extrabold text-[var(--cor-texto)]">
                Entrar na Ponte Saúde
              </h1>
              <p className="mt-1 text-xs text-[var(--cor-texto-suave)]">
                Acesso à Agenda de Exames e ao Painel do Exercício Kaonashi.
              </p>
            </div>

            {totalContasCadastradas === 0 && (
              <div className="rounded-md border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3.5 py-2.5 text-xs text-[var(--cor-texto)]">
                Nenhuma conta criada ainda neste navegador.{' '}
                <Link
                  to="/cadastro"
                  className="font-semibold text-[var(--cor-primaria)] hover:underline"
                >
                  Cadastre a primeira conta
                </Link>
                .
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
                    ? 'Verificando hash bcrypt...'
                    : segundosBloqueio > 0
                    ? `Bloqueado (${segundosBloqueio}s)`
                    : 'Entrar'}
                </span>
              </button>
            </form>

            <div className="border-t border-[var(--cor-borda)] pt-4 text-center text-xs text-[var(--cor-texto-suave)]">
              Não possui acesso?{' '}
              <Link
                to="/cadastro"
                className="font-semibold text-[var(--cor-primaria)] hover:underline"
              >
                Criar conta
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[var(--cor-primaria)]">
              <ShieldCheck className="h-5 w-5" />
              <h1 className="font-marca text-xl font-extrabold text-[var(--cor-texto)]">
                Verificação em 2 Etapas (MFA)
              </h1>
            </div>

            <p className="text-xs text-[var(--cor-texto-suave)]">
              Conta <strong className="text-[var(--cor-texto)]">{mfaPendente.email}</strong> protegida com MFA.
            </p>

            <div className="rounded-md border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3.5 py-2.5 text-xs">
              Código simulado do autenticador:{' '}
              <span className="font-mono-tabular font-bold text-[var(--cor-primaria)]">
                {mfaPendente.codigoSimulado}
              </span>
            </div>

            {erro && (
              <div
                role="alert"
                className="rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-3 py-2 text-xs font-medium text-[var(--cor-critica)]"
              >
                {erro}
              </div>
            )}

            <form onSubmit={handleVerificarMfa} className="space-y-3.5">
              <div>
                <label
                  htmlFor="mfa-codigo"
                  className="block text-xs font-medium text-[var(--cor-texto)]"
                >
                  Código de 6 dígitos
                </label>
                <input
                  id="mfa-codigo"
                  type="text"
                  inputMode="numeric"
                  required
                  value={codigoMfa}
                  onChange={(e) => setCodigoMfa(e.target.value)}
                  placeholder="000000"
                  className="font-mono-tabular mt-1.5 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm tracking-widest"
                />
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={cancelarMfa}
                  className="rounded-md border border-[var(--cor-borda)] bg-white px-4 py-2 text-sm font-medium text-[var(--cor-texto)]"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-md bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-hover)]"
                >
                  Confirmar acesso
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AuthLayout>
  );
};
