import React, { createContext, useContext, useEffect, useState } from 'react';
import { PapelId } from '../types/exercicio';
import {
  gerarHashSenha,
  validarSenhaNIST,
  verificarHashSenha,
} from '../utils/passwordPolicy';

const USERS_STORAGE_KEY = 'ponte-saude-auth-users-v1';
const RATE_LIMIT_STORAGE_KEY = 'ponte-saude-auth-ratelimit-v1';

export interface ContaUsuario {
  id: string;
  email: string;
  nome: string;
  papelPreferido: PapelId;
  mfaAtivo: boolean;
  passwordHash: string;
  criadoEm: string;
  expiracaoPeriodica: false;
}

export interface SessaoUsuario {
  id: string;
  email: string;
  nome: string;
  papelPreferido: PapelId;
  mfaAtivo: boolean;
  autenticadoEm: string;
}

interface RegistroRateLimit {
  tentativasFalhas: number;
  bloqueadoAte: number;
}

interface DesafioMfaPendente {
  usuario: ContaUsuario;
  codigoSimulado: string;
}

interface ResultadoAuth {
  ok: boolean;
  erro?: string;
  errosDetalhes?: string[];
  requerMfa?: boolean;
  codigoMfaSimulado?: string;
  bloqueadoSegundos?: number;
}

interface AuthContextValue {
  usuarioAtual: SessaoUsuario | null;
  estaAutenticado: boolean;
  mfaPendente: { email: string; codigoSimulado: string } | null;
  totalContasCadastradas: number;
  cadastrarUsuario: (input: {
    nome: string;
    email: string;
    senha: string;
    papelPreferido: PapelId;
    mfaAtivo: boolean;
  }) => Promise<ResultadoAuth>;
  iniciarLogin: (input: { email: string; senha: string }) => Promise<ResultadoAuth>;
  verificarCodigoMfa: (codigo: string) => ResultadoAuth;
  cancelarMfa: () => void;
  obterSegundosBloqueio: (email: string) => number;
  sair: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizarEmail(email: string): string {
  return email.normalize('NFKC').trim().toLowerCase();
}

function carregarUsuarios(): ContaUsuario[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ContaUsuario[]) : [];
  } catch {
    return [];
  }
}

function carregarRateLimits(): Record<string, RegistroRateLimit> {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, RegistroRateLimit>) : {};
  } catch {
    return {};
  }
}

function gerarCodigoMfa6Digitos(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(arr[0] % 1000000).padStart(6, '0');
}

let dummyTimingHashPromise: Promise<string> | null = null;
function obterDummyTimingHash(): Promise<string> {
  if (!dummyTimingHashPromise) {
    dummyTimingHashPromise = gerarHashSenha(crypto.randomUUID());
  }
  return dummyTimingHashPromise;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [usuarios, setUsuarios] = useState<ContaUsuario[]>(carregarUsuarios);
  const [rateLimits, setRateLimits] =
    useState<Record<string, RegistroRateLimit>>(carregarRateLimits);
  const [usuarioAtual, setUsuarioAtual] = useState<SessaoUsuario | null>(null);
  const [desafioMfa, setDesafioMfa] = useState<DesafioMfaPendente | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(usuarios));
    } catch {
      // Ignora erro de quota
    }
  }, [usuarios]);

  useEffect(() => {
    try {
      localStorage.setItem(RATE_LIMIT_STORAGE_KEY, JSON.stringify(rateLimits));
    } catch {
      // Ignora erro de quota
    }
  }, [rateLimits]);

  const obterSegundosBloqueio = (email: string): number => {
    const chave = normalizarEmail(email) || '__global__';
    const reg = rateLimits[chave];
    if (!reg || !reg.bloqueadoAte) return 0;
    const restanteMs = reg.bloqueadoAte - Date.now();
    return restanteMs > 0 ? Math.ceil(restanteMs / 1000) : 0;
  };

  const registrarFalhaLogin = (chave: string): number => {
    const atual = rateLimits[chave] || { tentativasFalhas: 0, bloqueadoAte: 0 };
    const novasFalhas = atual.tentativasFalhas + 1;
    let cooldownSegundos = 0;
    if (novasFalhas >= 5) {
      cooldownSegundos = 60;
    } else if (novasFalhas === 4) {
      cooldownSegundos = 30;
    } else if (novasFalhas === 3) {
      cooldownSegundos = 15;
    }
    const bloqueadoAte =
      cooldownSegundos > 0 ? Date.now() + cooldownSegundos * 1000 : 0;

    setRateLimits((prev) => ({
      ...prev,
      [chave]: { tentativasFalhas: novasFalhas, bloqueadoAte },
    }));
    return cooldownSegundos;
  };

  const limparFalhasLogin = (chave: string) => {
    setRateLimits((prev) => {
      if (!prev[chave]) return prev;
      const copia = { ...prev };
      delete copia[chave];
      return copia;
    });
  };

  const cadastrarUsuario: AuthContextValue['cadastrarUsuario'] = async ({
    nome,
    email,
    senha,
    papelPreferido,
    mfaAtivo,
  }) => {
    const emailNorm = normalizarEmail(email);
    const nomeLimpo = nome.normalize('NFKC').trim();

    if (!nomeLimpo || nomeLimpo.length < 2) {
      return { ok: false, erro: 'Informe seu nome completo.' };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
      return { ok: false, erro: 'Informe um endereço de e-mail válido.' };
    }

    const validacao = validarSenhaNIST({
      senha,
      email: emailNorm,
      nome: nomeLimpo,
      mfaAtivo,
    });

    if (!validacao.valida) {
      return {
        ok: false,
        erro: 'A senha não atende aos requisitos de segurança.',
        errosDetalhes: validacao.erros,
      };
    }

    if (usuarios.some((u) => u.email === emailNorm)) {
      return {
        ok: false,
        erro: 'Não foi possível concluir o cadastro com este e-mail.',
      };
    }

    const passwordHash = await gerarHashSenha(validacao.senhaNormalizada);
    const novoUsuario: ContaUsuario = {
      id: `USR-${Date.now()}`,
      email: emailNorm,
      nome: nomeLimpo,
      papelPreferido,
      mfaAtivo,
      passwordHash,
      criadoEm: new Date().toISOString(),
      expiracaoPeriodica: false,
    };

    setUsuarios((prev) => [...prev, novoUsuario]);
    setUsuarioAtual({
      id: novoUsuario.id,
      email: novoUsuario.email,
      nome: novoUsuario.nome,
      papelPreferido: novoUsuario.papelPreferido,
      mfaAtivo: novoUsuario.mfaAtivo,
      autenticadoEm: new Date().toISOString(),
    });

    return { ok: true };
  };

  const iniciarLogin: AuthContextValue['iniciarLogin'] = async ({
    email,
    senha,
  }) => {
    const emailNorm = normalizarEmail(email);
    const chaveRateLimit = emailNorm || '__global__';

    const segundosBloqueio = obterSegundosBloqueio(chaveRateLimit);
    if (segundosBloqueio > 0) {
      return {
        ok: false,
        erro: `Muitas tentativas inválidas. Aguarde ${segundosBloqueio}s antes de tentar novamente.`,
        bloqueadoSegundos: segundosBloqueio,
      };
    }

    if (!emailNorm || !senha) {
      return { ok: false, erro: 'Informe e-mail e senha.' };
    }

    const usuario = usuarios.find((u) => u.email === emailNorm);
    if (!usuario) {
      const dummyHash = await obterDummyTimingHash();
      await verificarHashSenha(senha, dummyHash);
      const cooldown = registrarFalhaLogin(chaveRateLimit);
      return {
        ok: false,
        erro:
          cooldown > 0
            ? `E-mail ou senha inválidos. Limite atingido: aguarde ${cooldown}s.`
            : 'E-mail ou senha inválidos.',
        bloqueadoSegundos: cooldown,
      };
    }

    const senhaConfere = await verificarHashSenha(senha, usuario.passwordHash);
    if (!senhaConfere) {
      const cooldown = registrarFalhaLogin(chaveRateLimit);
      return {
        ok: false,
        erro:
          cooldown > 0
            ? `E-mail ou senha inválidos. Limite atingido: aguarde ${cooldown}s.`
            : 'E-mail ou senha inválidos.',
        bloqueadoSegundos: cooldown,
      };
    }

    limparFalhasLogin(chaveRateLimit);

    if (usuario.mfaAtivo) {
      const codigoSimulado = gerarCodigoMfa6Digitos();
      setDesafioMfa({ usuario, codigoSimulado });
      return {
        ok: false,
        requerMfa: true,
        codigoMfaSimulado: codigoSimulado,
      };
    }

    setUsuarioAtual({
      id: usuario.id,
      email: usuario.email,
      nome: usuario.nome,
      papelPreferido: usuario.papelPreferido,
      mfaAtivo: usuario.mfaAtivo,
      autenticadoEm: new Date().toISOString(),
    });
    return { ok: true };
  };

  const verificarCodigoMfa: AuthContextValue['verificarCodigoMfa'] = (
    codigo,
  ) => {
    if (!desafioMfa) {
      return { ok: false, erro: 'Nenhum desafio MFA ativo.' };
    }
    const limpo = codigo.replace(/\s+/g, '');
    if (limpo !== desafioMfa.codigoSimulado) {
      return { ok: false, erro: 'Código de verificação inválido.' };
    }
    const u = desafioMfa.usuario;
    setDesafioMfa(null);
    setUsuarioAtual({
      id: u.id,
      email: u.email,
      nome: u.nome,
      papelPreferido: u.papelPreferido,
      mfaAtivo: u.mfaAtivo,
      autenticadoEm: new Date().toISOString(),
    });
    return { ok: true };
  };

  const cancelarMfa = () => setDesafioMfa(null);

  const sair = () => {
    setDesafioMfa(null);
    setUsuarioAtual(null);
  };

  return (
    <AuthContext.Provider
      value={{
        usuarioAtual,
        estaAutenticado: usuarioAtual !== null,
        mfaPendente: desafioMfa
          ? {
              email: desafioMfa.usuario.email,
              codigoSimulado: desafioMfa.codigoSimulado,
            }
          : null,
        totalContasCadastradas: usuarios.length,
        cadastrarUsuario,
        iniciarLogin,
        verificarCodigoMfa,
        cancelarMfa,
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
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}
