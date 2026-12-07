import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  TAMANHO_MAXIMO_SENHA,
  validarSenhaNIST,
} from '../../utils/passwordPolicy';
import { PAPEIS_INICIAIS } from '../../data/equipePapeis';
import { PapelId } from '../../types/exercicio';
import { AuthLayout } from './AuthLayout';

export const CadastroPage: React.FC = () => {
  const { cadastrarUsuario } = useAuth();
  const navigate = useNavigate();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [papelPreferido, setPapelPreferido] = useState<PapelId>('ir_lead');
  const [mfaAtivo, setMfaAtivo] = useState(false);
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erroServidor, setErroServidor] = useState('');
  const [processando, setProcessando] = useState(false);

  const analiseSenha = useMemo(
    () => validarSenhaNIST({ senha, email, nome, mfaAtivo }),
    [senha, email, nome, mfaAtivo],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroServidor('');
    if (!analiseSenha.valida) {
      setErroServidor(analiseSenha.erros[0] || 'Revise os requisitos da senha.');
      return;
    }

    setProcessando(true);
    try {
      const res = await cadastrarUsuario({
        nome,
        email,
        senha,
        papelPreferido,
        mfaAtivo,
      });
      if (res.ok) {
        navigate('/agenda', { replace: true });
      } else {
        setErroServidor(res.erro || 'Não foi possível criar a conta.');
      }
    } finally {
      setProcessando(false);
    }
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-lg rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-6 sm:p-8">
        <div className="space-y-5">
          <div>
            <h1 className="font-marca text-2xl font-extrabold text-[var(--cor-texto)]">
              Criar Conta
            </h1>
            <p className="mt-1 text-xs text-[var(--cor-texto-suave)]">
              Política de senhas conforme NIST SP 800-63B / OWASP · Sem expiração periódica.
            </p>
          </div>

          {erroServidor && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-3.5 py-2.5 text-xs font-medium text-[var(--cor-critica)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{erroServidor}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cad-nome"
                  className="block text-xs font-medium text-[var(--cor-texto)]"
                >
                  Nome completo
                </label>
                <input
                  id="cad-nome"
                  type="text"
                  required
                  autoComplete="name"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Ana Paula Silva"
                  className="mt-1.5 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="cad-email"
                  className="block text-xs font-medium text-[var(--cor-texto)]"
                >
                  E-mail
                </label>
                <input
                  id="cad-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ana@pontesaude.local"
                  className="mt-1.5 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="cad-papel"
                className="block text-xs font-medium text-[var(--cor-texto)]"
              >
                Papel na equipe
              </label>
              <select
                id="cad-papel"
                value={papelPreferido}
                onChange={(e) => setPapelPreferido(e.target.value as PapelId)}
                className="mt-1.5 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
              >
                {PAPEIS_INICIAIS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sigla} · {p.titulo}
                  </option>
                ))}
              </select>
            </div>

            {/* Opção de MFA: altera mínimo de 15 para 8 caracteres */}
            <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3.5 py-2.5 text-xs">
              <input
                type="checkbox"
                checked={mfaAtivo}
                onChange={(e) => setMfaAtivo(e.target.checked)}
                className="mt-0.5 accent-[var(--cor-primaria)]"
              />
              <div>
                <div className="font-semibold text-[var(--cor-texto)]">
                  Ativar MFA (Autenticação em 2 etapas)
                </div>
                <div className="text-[var(--cor-texto-suave)]">
                  {mfaAtivo
                    ? 'Com MFA ativo: mínimo de 8 caracteres.'
                    : 'Sem MFA: mínimo obrigatório de 15 caracteres.'}
                </div>
              </div>
            </label>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="cad-senha"
                  className="block text-xs font-medium text-[var(--cor-texto)]"
                >
                  Senha ou frase secreta
                </label>
                <span className="font-mono-tabular text-xs text-[var(--cor-texto-suave)]">
                  {analiseSenha.tamanho}/{analiseSenha.minimo}+ (máx.{' '}
                  {TAMANHO_MAXIMO_SENHA})
                </span>
              </div>

              <div className="relative mt-1.5">
                <input
                  id="cad-senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  maxLength={TAMANHO_MAXIMO_SENHA}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Ex: café da manhã na serra verde"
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

              {/* Feedback claro de validação NIST/OWASP */}
              <div className="mt-2.5 space-y-2 rounded-md border border-[var(--cor-borda)] bg-[var(--cor-fundo)] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--cor-texto)]">
                    Avaliação:{' '}
                    <span
                      className={
                        analiseSenha.valida
                          ? 'text-[var(--cor-primaria)]'
                          : 'text-[var(--cor-critica)]'
                      }
                    >
                      {analiseSenha.nivelForca}
                    </span>
                  </span>
                  <span className="text-[11px] text-[var(--cor-texto-suave)]">
                    Hash bcrypt · Colar permitido
                  </span>
                </div>

                {senha.length > 0 && analiseSenha.erros.length > 0 ? (
                  <ul className="space-y-1 text-[var(--cor-critica)]">
                    {analiseSenha.erros.map((err, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                ) : senha.length > 0 && analiseSenha.valida ? (
                  <div className="flex items-center gap-1.5 font-medium text-[var(--cor-primaria)]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Senha válida ({analiseSenha.tamanho} caracteres, Unicode normalizado preservando espaços).
                    </span>
                  </div>
                ) : (
                  <div className="flex items-start gap-1.5 text-[var(--cor-texto-suave)]">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--cor-primaria)]" />
                    <span>
                      Use {analiseSenha.minimo}–{TAMANHO_MAXIMO_SENHA} caracteres (ASCII, espaços e Unicode), sem sequências, vazamentos ou dados pessoais.
                    </span>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={processando || !analiseSenha.valida}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[var(--cor-primaria)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--cor-primaria-hover)] disabled:cursor-not-allowed disabled:bg-[var(--cor-borda)] disabled:text-[var(--cor-texto-suave)]"
            >
              <UserPlus className="h-4 w-4" />
              <span>{processando ? 'Gerando hash bcrypt...' : 'Criar conta'}</span>
            </button>
          </form>

          <div className="border-t border-[var(--cor-borda)] pt-4 text-center text-xs text-[var(--cor-texto-suave)]">
            Já tem conta?{' '}
            <Link
              to="/login"
              className="font-semibold text-[var(--cor-primaria)] hover:underline"
            >
              Entrar
            </Link>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
};
