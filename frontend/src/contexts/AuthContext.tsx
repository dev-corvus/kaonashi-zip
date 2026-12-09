import React, { createContext, useCallback, useContext, useState } from 'react';
import { PapelId } from '../types/exercicio';
import { ApiError, apiRequest, setApiAccessToken } from '../api/client';

interface ApiUser {
  id: number;
  email: string;
  full_name: string;
  role: string;
  specialist_subrole: string | null;
  exercise_role: PapelId | null;
  is_active: boolean;
}

interface AuthResponse {
  access_token?: string;
  user?: ApiUser;
}

export interface SessaoUsuario {
  id: string;
  email: string;
  nome: string;
  papelExercicio: PapelId | null;
  autenticadoEm: string;
  papelAcesso: string;
  subpapelAcesso: string | null;
}

export function getHomePath(usuario: SessaoUsuario | null): string {
  if (!usuario) return '/login';
  if (usuario.papelAcesso === 'ADMIN') return '/usuarios';
  // A conta de demonstração começa pela agenda; só o administrador abre a gestão.
  if (usuario.papelAcesso === 'DEMO_TOTAL') return '/agenda';
  if (
    usuario.papelAcesso === 'ESPECIALISTA' &&
    (usuario.subpapelAcesso === 'ATENDIMENTO' ||
      usuario.subpapelAcesso === 'DIRETOR_MEDICO')
  ) {
    return '/agenda';
  }
  return '/exercicio';
}

interface ResultadoAuth {
  ok: boolean;
  erro?: string;
  errosDetalhes?: string[];
  bloqueadoSegundos?: number;
}

interface AuthContextValue {
  usuarioAtual: SessaoUsuario | null;
  estaAutenticado: boolean;
  statusAuthError: string;
  iniciarLogin: (input: { email: string; senha: string }) => Promise<ResultadoAuth>;
  obterSegundosBloqueio: (email: string) => number;
  sair: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapUser(user: ApiUser): SessaoUsuario {
  return {
    id: String(user.id),
    email: user.email,
    nome: user.full_name,
    papelExercicio: user.exercise_role,
    autenticadoEm: new Date().toISOString(),
    papelAcesso: user.role,
    subpapelAcesso: user.specialist_subrole,
  };
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Não foi possível concluir a operação.';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [usuarioAtual, setUsuarioAtual] = useState<SessaoUsuario | null>(null);
  // Mantém o token somente em memória, sem persistir credenciais no navegador.
  const [token, setToken] = useState<string | null>(null);
  const [statusAuthError, setStatusAuthError] = useState('');
  const [bloqueios, setBloqueios] = useState<Record<string, number>>({});

  const completarAutenticacao = (response: AuthResponse) => {
    if (!response.access_token || !response.user) {
      throw new Error('A API não retornou uma sessão válida.');
    }
    setToken(response.access_token);
    setApiAccessToken(response.access_token);
    setUsuarioAtual(mapUser(response.user));
    setStatusAuthError('');
  };

  const iniciarLogin: AuthContextValue['iniciarLogin'] = async ({ email, senha }) => {
    try {
      const response = await apiRequest<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password: senha }),
      });
      completarAutenticacao(response);
      setBloqueios((current) => {
        const next = { ...current };
        delete next[email.trim().toLowerCase()];
        return next;
      });
      return { ok: true };
    } catch (error) {
      const key = email.trim().toLowerCase();
      const blockedSeconds =
        error instanceof ApiError && error.retryAfterSeconds
          ? error.retryAfterSeconds
          : undefined;
      if (blockedSeconds) {
        setBloqueios((current) => ({
          ...current,
          [key]: Date.now() + blockedSeconds * 1000,
        }));
      }
      return {
        ok: false,
        erro: getErrorMessage(error),
        bloqueadoSegundos: blockedSeconds,
      };
    }
  };

  const obterSegundosBloqueio = useCallback((email: string): number => {
    const expiresAt = bloqueios[email.trim().toLowerCase()];
    if (!expiresAt) return 0;
    return Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
  }, [bloqueios]);

  const sair = async () => {
    const currentToken = token;
    setToken(null);
    setApiAccessToken(null);
    setUsuarioAtual(null);
    if (currentToken) {
      try {
        await apiRequest<void>('/auth/logout', { method: 'POST' }, currentToken);
      } catch (error) {
        setStatusAuthError(
          `Sessão encerrada neste navegador, mas a revogação no servidor falhou: ${getErrorMessage(error)}`,
        );
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        usuarioAtual,
        estaAutenticado: usuarioAtual !== null && token !== null,
        statusAuthError,
        iniciarLogin,
        obterSegundosBloqueio,
        sair,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
