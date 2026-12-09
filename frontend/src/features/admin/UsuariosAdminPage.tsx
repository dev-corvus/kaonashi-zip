import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { PAPEIS_INICIAIS } from '../../data/equipePapeis';
import { PapelId } from '../../types/exercicio';
import { validarSenhaNIST } from '../../utils/passwordPolicy';

type AccessRole =
  | 'ADMIN'
  | 'GESTOR_CRISE'
  | 'COORDENADOR_TECNICO'
  | 'ESPECIALISTA'
  | 'CONSULTA'
  | 'FACILITADOR'
  | 'DEMO_TOTAL';
type SpecialistSubrole =
  | 'TI'
  | 'DPO'
  | 'JURIDICO'
  | 'DIRETOR_MEDICO'
  | 'ATENDIMENTO'
  | 'COMUNICACAO';

interface AdminUser {
  id: number;
  email: string;
  full_name: string;
  role: AccessRole;
  specialist_subrole: SpecialistSubrole | null;
  exercise_role: PapelId | null;
  is_active: boolean;
}

interface ProfileDraft {
  role: AccessRole;
  specialist_subrole: SpecialistSubrole | '';
}

const ACCESS_ROLES: { value: AccessRole; label: string }[] = [
  { value: 'ADMIN', label: 'Administrador' },
  { value: 'GESTOR_CRISE', label: 'Gestor de Crise' },
  { value: 'COORDENADOR_TECNICO', label: 'Coordenador Técnico' },
  { value: 'ESPECIALISTA', label: 'Especialista' },
  { value: 'CONSULTA', label: 'Consulta' },
  { value: 'FACILITADOR', label: 'Facilitador' },
  { value: 'DEMO_TOTAL', label: 'Demonstração (acesso total)' },
];

const SPECIALIST_SUBROLES: { value: SpecialistSubrole; label: string }[] = [
  { value: 'TI', label: 'Infraestrutura e TI' },
  { value: 'DPO', label: 'DPO' },
  { value: 'JURIDICO', label: 'Jurídico' },
  { value: 'DIRETOR_MEDICO', label: 'Diretor Médico' },
  { value: 'ATENDIMENTO', label: 'Atendimento' },
  { value: 'COMUNICACAO', label: 'Comunicação' },
];

const INITIAL_FORM = {
  full_name: '',
  email: '',
  password: '',
  role: 'CONSULTA' as AccessRole,
  specialist_subrole: '' as SpecialistSubrole | '',
  exercise_role: '' as PapelId | '',
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Não foi possível concluir a operação.';
}

export const UsuariosAdminPage: React.FC = () => {
  const { usuarioAtual } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [profiles, setProfiles] = useState<Record<number, ProfileDraft>>({});
  const [passwords, setPasswords] = useState<Record<number, string>>({});
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadUsers = useCallback(async () => {
    setError('');
    try {
      const result = await apiRequest<AdminUser[]>('/usuarios/');
      setUsers(result);
      const nextProfiles: Record<number, ProfileDraft> = {};
      result.forEach((user) => {
        nextProfiles[user.id] = {
          role: user.role,
          specialist_subrole: user.specialist_subrole || '',
        };
      });
      setProfiles(nextProfiles);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const createUser = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    const passwordPolicy = validarSenhaNIST({
      senha: form.password,
      email: form.email,
      nome: form.full_name,
    });
    if (!passwordPolicy.valida) {
      setError(passwordPolicy.erros.join(' '));
      return;
    }
    setSaving(true);
    try {
      await apiRequest<AdminUser>('/usuarios/', {
        method: 'POST',
        body: JSON.stringify({
          email: form.email,
          full_name: form.full_name,
          password: passwordPolicy.senhaNormalizada,
          role: form.role,
          specialist_subrole:
            form.role === 'ESPECIALISTA' ? form.specialist_subrole || null : null,
          exercise_role: form.exercise_role || null,
        }),
      });
      setForm(INITIAL_FORM);
      setNotice('Conta criada. Informe a senha inicial ao usuário por um canal seguro.');
      await loadUsers();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async (user: AdminUser) => {
    const profile = profiles[user.id];
    if (!profile) return;
    if (profile.role === 'ESPECIALISTA' && !profile.specialist_subrole) {
      setError('Selecione o subpapel do Especialista.');
      return;
    }
    setError('');
    setNotice('');
    try {
      await apiRequest<AdminUser>(`/usuarios/${user.id}/perfil`, {
        method: 'PATCH',
        body: JSON.stringify({
          role: profile.role,
          specialist_subrole:
            profile.role === 'ESPECIALISTA' ? profile.specialist_subrole : null,
        }),
      });
      setNotice(`Papel de ${user.full_name} atualizado.`);
      await loadUsers();
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  const toggleActive = async (user: AdminUser) => {
    setError('');
    setNotice('');
    try {
      await apiRequest<AdminUser>(`/usuarios/${user.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !user.is_active }),
      });
      setNotice(
        user.is_active
          ? `Acesso de ${user.full_name} desativado.`
          : `Acesso de ${user.full_name} reativado.`,
      );
      await loadUsers();
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  const resetPassword = async (user: AdminUser) => {
    const password = passwords[user.id] || '';
    setError('');
    setNotice('');
    const passwordPolicy = validarSenhaNIST({
      senha: password,
      email: user.email,
      nome: user.full_name,
    });
    if (!passwordPolicy.valida) {
      setError(passwordPolicy.erros.join(' '));
      return;
    }
    try {
      await apiRequest<AdminUser>(`/usuarios/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ password: passwordPolicy.senhaNormalizada }),
      });
      setPasswords({ ...passwords, [user.id]: '' });
      setNotice(
        `Senha de ${user.full_name} redefinida. Entregue a nova senha por um canal seguro.`,
      );
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  const inputClass =
    'mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm';
  const labelClass = 'block text-xs font-medium text-[var(--cor-texto)]';
  const initialPasswordPolicy = validarSenhaNIST({
    senha: form.password,
    email: form.email,
    nome: form.full_name,
  });

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-marca text-2xl font-extrabold text-[var(--cor-texto)]">
          Gestão de usuários
        </h1>
        <p className="mt-1 text-sm text-[var(--cor-texto-suave)]">
          Crie contas internas e atribua os papéis autorizados. O usuário não escolhe
          o próprio perfil de acesso nem seu papel no exercício.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)] px-4 py-3 text-sm text-[var(--cor-critica)]"
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-md border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-4 py-3 text-sm text-[var(--cor-texto)]"
        >
          {notice}
        </div>
      )}

      <section className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
        <h2 className="font-marca text-base font-extrabold">Criar conta interna</h2>
        <form onSubmit={createUser} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Nome completo
            <input
              className={inputClass}
              required
              minLength={2}
              maxLength={200}
              value={form.full_name}
              onChange={(event) => setForm({ ...form, full_name: event.target.value })}
            />
          </label>
          <label className={labelClass}>
            E-mail institucional
            <input
              className={inputClass}
              type="email"
              required
              autoComplete="off"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </label>
          <label className={labelClass}>
            Senha inicial (mínimo 15 caracteres)
            <input
              className={inputClass}
              type="password"
              required
              minLength={15}
              maxLength={256}
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
            <span aria-live="polite" className="mt-1 block font-normal text-[var(--cor-texto-suave)]">
              {form.password
                ? initialPasswordPolicy.erros.join(' ') ||
                  `Senha ${initialPasswordPolicy.nivelForca.toLowerCase()}.`
                : 'Evite senhas comuns, sequências previsíveis, seu nome/e-mail e termos do sistema.'}
            </span>
          </label>
          <label className={labelClass}>
            Papel de acesso
            <select
              className={inputClass}
              value={form.role}
              onChange={(event) =>
                setForm({
                  ...form,
                  role: event.target.value as AccessRole,
                  specialist_subrole: '',
                })
              }
            >
              {ACCESS_ROLES.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </label>
          {form.role === 'ESPECIALISTA' && (
            <label className={labelClass}>
              Subpapel de Especialista
              <select
                className={inputClass}
                required
                value={form.specialist_subrole}
                onChange={(event) =>
                  setForm({
                    ...form,
                    specialist_subrole: event.target.value as SpecialistSubrole,
                  })
                }
              >
                <option value="">Selecione</option>
                {SPECIALIST_SUBROLES.map((subrole) => (
                  <option key={subrole.value} value={subrole.value}>
                    {subrole.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className={labelClass}>
            Papel no exercício (opcional)
            <select
              className={inputClass}
              value={form.exercise_role}
              onChange={(event) =>
                setForm({
                  ...form,
                  exercise_role: event.target.value as PapelId | '',
                })
              }
            >
              <option value="">Sem papel no exercício</option>
              {PAPEIS_INICIAIS.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.sigla} · {role.titulo}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving || !initialPasswordPolicy.valida}
              className="inline-flex items-center gap-2 rounded-md bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-hover)] disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {saving ? 'Criando conta...' : 'Criar conta'}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
        <h2 className="font-marca text-base font-extrabold">Contas cadastradas</h2>
        {loading ? (
          <p role="status" className="mt-4 text-sm text-[var(--cor-texto-suave)]">
            Carregando usuários...
          </p>
        ) : users.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--cor-texto-suave)]">
            Nenhuma conta cadastrada.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {users.map((user) => {
              const profile = profiles[user.id] || {
                role: user.role,
                specialist_subrole: user.specialist_subrole || '',
              };
              const isCurrentUser = usuarioAtual?.id === String(user.id);
              const resetPasswordValue = passwords[user.id] || '';
              const resetPasswordPolicy = validarSenhaNIST({
                senha: resetPasswordValue,
                email: user.email,
                nome: user.full_name,
              });
              return (
                <article
                  key={user.id}
                  className="rounded-md border border-[var(--cor-borda)] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-[var(--cor-texto)]">
                        {user.full_name}
                      </h3>
                      <p className="text-sm text-[var(--cor-texto-suave)]">
                        {user.email}
                      </p>
                      <p className="mt-1 text-xs text-[var(--cor-texto-suave)]">
                        {user.is_active ? 'Ativa' : 'Desativada'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleActive(user)}
                      disabled={isCurrentUser}
                      className="rounded-md border border-[var(--cor-borda)] px-3 py-1.5 text-xs font-medium text-[var(--cor-texto)] hover:bg-[var(--cor-fundo)]"
                    >
                      {isCurrentUser
                        ? 'Sua própria conta'
                        : user.is_active
                          ? 'Desativar acesso'
                          : 'Reativar acesso'}
                    </button>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <label className={labelClass}>
                      Papel de acesso
                      <select
                        className={inputClass}
                        value={profile.role}
                        disabled={isCurrentUser}
                        onChange={(event) =>
                          setProfiles({
                            ...profiles,
                            [user.id]: {
                              role: event.target.value as AccessRole,
                              specialist_subrole: '',
                            },
                          })
                        }
                      >
                        {ACCESS_ROLES.map((role) => (
                          <option key={role.value} value={role.value}>
                            {role.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {profile.role === 'ESPECIALISTA' ? (
                      <label className={labelClass}>
                        Subpapel
                        <select
                          className={inputClass}
                          value={profile.specialist_subrole}
                          disabled={isCurrentUser}
                          onChange={(event) =>
                            setProfiles({
                              ...profiles,
                              [user.id]: {
                                ...profile,
                                specialist_subrole: event.target.value as SpecialistSubrole,
                              },
                            })
                          }
                        >
                          <option value="">Selecione</option>
                          {SPECIALIST_SUBROLES.map((subrole) => (
                            <option key={subrole.value} value={subrole.value}>
                              {subrole.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <div className="text-xs text-[var(--cor-texto-suave)]">
                        Sem subpapel
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => void saveProfile(user)}
                      disabled={isCurrentUser}
                      className="rounded-md bg-[var(--cor-primaria)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--cor-primaria-hover)]"
                    >
                      Salvar papel
                    </button>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                    <label className={labelClass}>
                      Redefinir senha (mínimo 15 caracteres)
                      <input
                        className={inputClass}
                        type="password"
                        minLength={15}
                        maxLength={256}
                        disabled={isCurrentUser}
                        autoComplete="new-password"
                        value={passwords[user.id] || ''}
                        onChange={(event) =>
                          setPasswords({
                            ...passwords,
                            [user.id]: event.target.value,
                          })
                        }
                      />
                      <span aria-live="polite" className="mt-1 block font-normal text-[var(--cor-texto-suave)]">
                        {resetPasswordValue
                          ? resetPasswordPolicy.erros.join(' ') ||
                            `Senha ${resetPasswordPolicy.nivelForca.toLowerCase()}.`
                          : 'Evite senhas comuns, sequências previsíveis, nome/e-mail e termos do sistema.'}
                      </span>
                    </label>
                    <button
                      type="button"
                      disabled={isCurrentUser || !resetPasswordPolicy.valida}
                      onClick={() => void resetPassword(user)}
                      className="rounded-md border border-[var(--cor-borda)] px-3 py-2 text-xs font-medium text-[var(--cor-texto)] hover:bg-[var(--cor-fundo)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Redefinir senha
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
