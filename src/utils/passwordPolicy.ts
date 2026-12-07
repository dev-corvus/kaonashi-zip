import bcrypt from 'bcryptjs';

export const TAMANHO_MAXIMO_SENHA = 128;
export const TAMANHO_MINIMO_COM_MFA = 8;
export const TAMANHO_MINIMO_SEM_MFA = 15;

// Amostra curada de senhas vazadas e comuns (EN / PT-BR) conforme NIST SP 800-63B
const SENHAS_VAZADAS_COMUNS = new Set([
  '12345678',
  '123456789',
  '1234567890',
  '123456789012345',
  '1234567890123456',
  'password',
  'password1',
  'password123',
  'password123456',
  'qwertyuiop',
  'qwerty123',
  'qwerty123456',
  'letmein123',
  'welcome123',
  'welcome12345',
  'admin123',
  'admin1234',
  'admin123456',
  'administrator',
  'administrador',
  'iloveyou',
  'iloveyou123',
  'sunshine123',
  'princess123',
  'football123',
  'monkey123',
  'dragon123',
  'master123',
  'passw0rd',
  'p@ssw0rd',
  'trustno1',
  'correcthorsebatterystaple',
  'senhaforte',
  'senha123',
  'senha1234',
  'senha12345',
  'senha123456',
  'senha12345678',
  'mudar123',
  'mudar123456',
  'trocar123',
  'brasil123',
  'brasil123456',
  'saopaulo123',
  'hospital123',
  'cybersecurity',
  'cybersecurity123',
  'seguranca123',
  'acesso123456',
  '00000000',
  '000000000000000',
  '11111111',
  '111111111111111',
  '99999999',
  'abcdefgh',
  'abcdefghij',
]);

const SEQUENCIAS_CONHECIDAS = [
  '01234567890',
  '09876543210',
  'abcdefghijklmnopqrstuvwxyz',
  'zyxwvutsrqponmlkjihgfedcba',
  'qwertyuiopasdfghjklzxcvbnm',
  'mnbvcxzlkjhgfdsapoiuytrewq',
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
];

const TERMOS_CONTEXTO_APP = [
  'pontesaude',
  'ponte saude',
  'kaonashi',
  'chihiro',
  'spiritedaway',
  'einstein',
  'bootcamp',
];

export function normalizarSenha(raw: string): string {
  return raw.normalize('NFKC');
}

export function contarCaracteresUnicode(valor: string): number {
  return [...valor].length;
}

function possuiCaracteresControle(valor: string): boolean {
  for (const ch of valor) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) {
      return true;
    }
  }
  return false;
}

function possuiSequenciaPrevisivel(valorLower: string): boolean {
  const compacto = valorLower.replace(/\s+/g, '');
  if (!compacto) return false;

  if (/(.)\1{4,}/.test(compacto)) {
    return true;
  }

  if (new Set([...compacto]).size <= 2 && [...compacto].length >= 6) {
    return true;
  }

  for (const seq of SEQUENCIAS_CONHECIDAS) {
    for (let i = 0; i <= seq.length - 5; i++) {
      const trecho = seq.slice(i, i + 5);
      if (compacto.includes(trecho)) {
        return true;
      }
    }
  }

  return false;
}

function extrairTermosUsuario(email: string, nome: string): string[] {
  const termos = new Set<string>();
  const emailNorm = email.normalize('NFKC').trim().toLowerCase();

  if (emailNorm.includes('@')) {
    const [local, dominio] = emailNorm.split('@');
    if (local && local.length >= 3) {
      termos.add(local);
      local.split(/[._+-]/).forEach((parte) => {
        if (parte.length >= 3) termos.add(parte);
      });
    }
    if (dominio) {
      const dominioBase = dominio.split('.')[0];
      if (dominioBase && dominioBase.length >= 3) {
        termos.add(dominioBase);
      }
    }
  }

  const nomeNorm = nome.normalize('NFKC').trim().toLowerCase();
  nomeNorm.split(/\s+/).forEach((parte) => {
    if (parte.length >= 3) termos.add(parte);
  });

  return Array.from(termos);
}

export interface ResultadoValidacaoSenha {
  valida: boolean;
  erros: string[];
  tamanho: number;
  minimo: number;
  maximo: number;
  senhaNormalizada: string;
  nivelForca: 'Insuficiente' | 'Adequada' | 'Forte';
}

export function validarSenhaNIST(params: {
  senha: string;
  email: string;
  nome: string;
  mfaAtivo: boolean;
}): ResultadoValidacaoSenha {
  const senhaNormalizada = normalizarSenha(params.senha);
  const tamanho = contarCaracteresUnicode(senhaNormalizada);
  const minimo = params.mfaAtivo ? TAMANHO_MINIMO_COM_MFA : TAMANHO_MINIMO_SEM_MFA;
  const maximo = TAMANHO_MAXIMO_SENHA;
  const erros: string[] = [];

  if (possuiCaracteresControle(senhaNormalizada)) {
    erros.push('Caracteres de controle não são permitidos; use ASCII imprimível, espaços ou Unicode.');
  }

  if (tamanho < minimo) {
    erros.push(
      params.mfaAtivo
        ? `Com MFA ativo, a senha deve ter pelo menos ${minimo} caracteres (atual: ${tamanho}).`
        : `Sem MFA ativo, a senha deve ter pelo menos ${minimo} caracteres (atual: ${tamanho}).`,
    );
  }

  if (tamanho > maximo) {
    erros.push(`A senha não pode ultrapassar ${maximo} caracteres.`);
  }

  const lower = senhaNormalizada.toLowerCase();
  const lowerSemEspacos = lower.replace(/\s+/g, '');

  if (SENHAS_VAZADAS_COMUNS.has(lower) || SENHAS_VAZADAS_COMUNS.has(lowerSemEspacos)) {
    erros.push('Esta senha consta em listas de senhas vazadas ou excessivamente comuns.');
  }

  if (tamanho > 0 && possuiSequenciaPrevisivel(lower)) {
    erros.push('Evite sequências previsíveis (ex.: 12345, qwerty) ou repetições longas.');
  }

  const termosUsuario = extrairTermosUsuario(params.email, params.nome);
  const contemDadoPessoal = termosUsuario.some(
    (termo) => lower.includes(termo) || lowerSemEspacos.includes(termo),
  );
  if (contemDadoPessoal) {
    erros.push('Não utilize seu nome ou partes do seu e-mail dentro da senha.');
  }

  const contemTermoSistema = TERMOS_CONTEXTO_APP.some(
    (termo) => lower.includes(termo) || lowerSemEspacos.includes(termo.replace(/\s+/g, '')),
  );
  if (contemTermoSistema) {
    erros.push('Evite termos específicos do sistema ou exercício (ex.: Ponte Saúde, Kaonashi).');
  }

  let nivelForca: ResultadoValidacaoSenha['nivelForca'] = 'Insuficiente';
  if (erros.length === 0) {
    nivelForca = tamanho >= 20 ? 'Forte' : 'Adequada';
  }

  return {
    valida: erros.length === 0,
    erros,
    tamanho,
    minimo,
    maximo,
    senhaNormalizada,
    nivelForca,
  };
}

async function prepararMaterialBcrypt(senhaNormalizada: string): Promise<string> {
  const bytes = new TextEncoder().encode(senhaNormalizada);
  if (bytes.byteLength <= 72) {
    return senhaNormalizada;
  }
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hashBytes = new Uint8Array(digest);
  let bin = '';
  hashBytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return `sha256$${btoa(bin)}`;
}

export async function gerarHashSenha(senhaRaw: string): Promise<string> {
  const normalizada = normalizarSenha(senhaRaw);
  const material = await prepararMaterialBcrypt(normalizada);
  return bcrypt.hash(material, 10);
}

export async function verificarHashSenha(
  senhaRaw: string,
  hashArmazenado: string,
): Promise<boolean> {
  const normalizada = normalizarSenha(senhaRaw);
  const material = await prepararMaterialBcrypt(normalizada);
  return bcrypt.compare(material, hashArmazenado);
}
