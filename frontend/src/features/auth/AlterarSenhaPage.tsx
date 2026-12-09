import React, { useState } from 'react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { validarSenhaNIST } from '../../utils/passwordPolicy';

export const AlterarSenhaPage: React.FC = () => {
  const { usuarioAtual } = useAuth();
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [salvando, setSalvando] = useState(false);

  const politica = validarSenhaNIST({
    senha: novaSenha,
    email: usuarioAtual?.email || '',
    nome: usuarioAtual?.nome || '',
  });

  const alterarSenha = async (event: React.FormEvent) => {
    event.preventDefault();
    setErro('');
    setAviso('');

    if (!politica.valida) {
      setErro(politica.erros.join(' '));
      return;
    }
    if (novaSenha !== confirmacao) {
      setErro('A confirmação não corresponde à nova senha.');
      return;
    }

    setSalvando(true);
    try {
      await apiRequest<void>('/auth/password/change', {
        method: 'POST',
        body: JSON.stringify({
          current_password: senhaAtual,
          new_password: politica.senhaNormalizada,
        }),
      });
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmacao('');
      setAviso('Senha alterada. As outras sessões foram encerradas.');
    } catch (requestError) {
      setErro(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível alterar a senha.',
      );
    } finally {
      setSalvando(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm';
  const labelClass = 'block text-sm font-medium text-[var(--cor-texto)]';

  return (
    <section className="mx-auto max-w-2xl rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
      <h1 className="font-marca text-2xl font-extrabold text-[var(--cor-texto)]">
        Alterar senha
      </h1>
      <p className="mt-2 text-sm text-[var(--cor-texto-suave)]">
        Use sua senha atual para definir uma nova. A senha deve ter pelo menos
        15 caracteres.
      </p>

      {erro && (
        <p
          role="alert"
          className="mt-4 rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-3 py-2 text-sm text-[var(--cor-critica)]"
        >
          {erro}
        </p>
      )}
      {aviso && (
        <p
          role="status"
          className="mt-4 rounded-md border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm text-[var(--cor-texto)]"
        >
          {aviso}
        </p>
      )}

      <form onSubmit={alterarSenha} className="mt-5 space-y-4">
        <label className={labelClass}>
          Senha atual
          <input
            className={inputClass}
            type="password"
            autoComplete="current-password"
            required
            value={senhaAtual}
            onChange={(event) => setSenhaAtual(event.target.value)}
          />
        </label>

        <label className={labelClass}>
          Nova senha
          <input
            className={inputClass}
            type="password"
            autoComplete="new-password"
            minLength={15}
            maxLength={256}
            required
            value={novaSenha}
            onChange={(event) => setNovaSenha(event.target.value)}
          />
          <span
            aria-live="polite"
            className="mt-1 block text-xs font-normal text-[var(--cor-texto-suave)]"
          >
            {novaSenha
              ? politica.erros.join(' ') || `Senha ${politica.nivelForca.toLowerCase()}.`
              : 'Evite senhas comuns, sequências previsíveis, seu nome/e-mail e termos do sistema.'}
          </span>
        </label>

        <label className={labelClass}>
          Confirme a nova senha
          <input
            className={inputClass}
            type="password"
            autoComplete="new-password"
            maxLength={256}
            required
            value={confirmacao}
            onChange={(event) => setConfirmacao(event.target.value)}
          />
          {confirmacao && confirmacao !== novaSenha && (
            <span className="mt-1 block text-xs font-normal text-[var(--cor-critica)]">
              A confirmação não corresponde à nova senha.
            </span>
          )}
        </label>

        <button
          type="submit"
          disabled={
            salvando ||
            !senhaAtual ||
            !politica.valida ||
            novaSenha !== confirmacao
          }
          className="rounded-md bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {salvando ? 'Alterando...' : 'Alterar senha'}
        </button>
      </form>

      <p className="mt-5 border-t border-[var(--cor-borda)] pt-4 text-xs text-[var(--cor-texto-suave)]">
        Se não lembra sua senha atual, solicite ao administrador uma redefinição
        de senha.
      </p>
    </section>
  );
};
