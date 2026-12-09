import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Eye,
  Lock,
  LogOut,
  Menu,
  ShieldAlert,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useExercicio } from '../../contexts/ExercicioContext';
import { LogoPonteSaude } from './LogoPonteSaude';

export const Cabecalho: React.FC = () => {
  const {
    rodadaAtual,
    relogioSimulado,
    configRodadaAtual,
    servicos,
    modoNavegacao,
    setModoNavegacao,
    pendentesConciliacao,
  } = useExercicio();

  const { usuarioAtual, sair } = useAuth();

  const [menuAberto, setMenuAberto] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMenuAberto(false);
  }, [location.pathname]);

  const alternarModo = (novoModo: 'central' | 'equipe') => {
    setModoNavegacao(novoModo);
    if (novoModo === 'central' && location.pathname.startsWith('/exercicio')) {
      navigate('/agenda');
    } else if (novoModo === 'equipe' && !location.pathname.startsWith('/exercicio')) {
      navigate('/exercicio');
    }
  };

  const handleSair = () => {
    setMenuAberto(false);
    sair();
    navigate('/login', { replace: true });
  };

  const linksNavegacao = [
    { to: '/agenda', label: 'Agenda de Exames', end: true },
    { to: '/agenda/novo', label: 'Novo Agendamento', end: true },
    { to: '/contingencia', label: 'Contingência', end: true },
    { to: '/exercicio', label: 'Painel do Exercício', end: true },
    { to: '/exercicio/logs', label: 'Central de Logs', end: true },
    { to: '/exercicio/ata', label: 'Ata Final', end: true },
  ];

  const incidenteAtivo = rodadaAtual >= 1 && servicos.consulta === 'indisponivel';

  return (
    <header className="no-print sticky top-0 z-40 shadow-xs">
      <div className="bg-[var(--haku-jade)] text-white">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            to="/agenda"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-white"
          >
            <LogoPonteSaude invertido className="h-7 w-10 shrink-0" />
            <span className="font-marca text-lg font-extrabold tracking-tight text-white sm:text-xl">
              Ponte Saúde
            </span>
          </Link>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center rounded-md border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 whitespace-nowrap"
            >
              Suporte Técnico
            </Link>
            <div
              className="flex items-center rounded-md bg-white/15 p-0.5"
              role="group"
              aria-label="Alternar área"
            >
              <button
                type="button"
                onClick={() => alternarModo('central')}
                className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  modoNavegacao === 'central'
                    ? 'bg-white text-[var(--haku-jade)]'
                    : 'text-white/90 hover:text-white'
                }`}
              >
                Central
              </button>
              <button
                type="button"
                onClick={() => alternarModo('equipe')}
                className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  modoNavegacao === 'equipe'
                    ? 'bg-white text-[var(--haku-jade)]'
                    : 'text-white/90 hover:text-white'
                }`}
              >
                Cyber
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMenuAberto((v) => !v)}
              aria-expanded={menuAberto}
              aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu de navegação'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              {menuAberto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuAberto && (
          <nav
            aria-label="Navegação principal"
            className="border-t border-white/15 bg-[#294f4b] px-4 py-3 sm:px-6"
          >
            <div className="mx-auto max-w-[1360px] space-y-3">
              <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {linksNavegacao.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMenuAberto(false)}
                    className={({ isActive }) =>
                      `rounded-md px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-white text-[var(--haku-jade)]'
                          : 'text-white/95 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>

              {usuarioAtual && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3 text-xs text-white/90">
                  <div>
                    <span className="font-semibold text-white">
                      {usuarioAtual.nome}
                    </span>{' '}
                    <span className="text-white/75">· {usuarioAtual.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSair}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sair</span>
                  </button>
                </div>
              )}
            </div>
          </nav>
        )}
      </div>

      <div
        className={`border-b px-4 py-2 text-xs sm:px-6 ${
          incidenteAtivo
            ? 'border-[var(--cor-borda-critica)] bg-[var(--cor-fundo-critico)]'
            : 'border-[var(--cor-borda)] bg-[var(--cor-superficie)]'
        }`}
      >
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-x-5 gap-y-1.5">
          <div className="flex items-center gap-2 text-[var(--cor-texto)]">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--cor-primaria)]" />
            <span className="font-mono-tabular font-semibold">{relogioSimulado}</span>
            <span aria-hidden="true" className="text-[var(--cor-detalhe)]">
              ·
            </span>
            <span className="font-medium">{configRodadaAtual.titulo}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <div className="flex items-center gap-1 whitespace-nowrap">
              {servicos.consulta === 'disponivel' && (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cor-primaria)]" />
                  <span className="text-[var(--cor-texto-suave)]">Consulta:</span>
                  <span className="font-medium text-[var(--cor-primaria)]">Ativa</span>
                </>
              )}
              {servicos.consulta === 'somente_leitura' && (
                <>
                  <Eye className="h-3.5 w-3.5 text-[var(--cor-alerta)]" />
                  <span className="text-[var(--cor-texto-suave)]">Consulta:</span>
                  <span className="font-medium text-[var(--cor-alerta)]">Leitura</span>
                </>
              )}
              {servicos.consulta === 'indisponivel' && (
                <>
                  <ShieldAlert className="h-3.5 w-3.5 text-[var(--cor-critica)]" />
                  <span className="text-[var(--cor-texto-suave)]">Consulta:</span>
                  <span className="font-medium text-[var(--cor-critica)]">Indisponível</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1 whitespace-nowrap">
              {servicos.agendamento === 'disponivel' && (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cor-primaria)]" />
                  <span className="text-[var(--cor-texto-suave)]">Reservas:</span>
                  <span className="font-medium text-[var(--cor-primaria)]">Liberado</span>
                </>
              )}
              {servicos.agendamento === 'aguardando_conciliacao' && (
                <>
                  <AlertCircle className="h-3.5 w-3.5 text-[var(--cor-alerta)]" />
                  <span className="text-[var(--cor-texto-suave)]">Reservas:</span>
                  <span className="font-medium text-[var(--cor-alerta)]">
                    Conciliar ({pendentesConciliacao})
                  </span>
                </>
              )}
              {servicos.agendamento === 'bloqueado' && (
                <>
                  <Lock className="h-3.5 w-3.5 text-[var(--cor-critica)]" />
                  <span className="text-[var(--cor-texto-suave)]">Reservas:</span>
                  <span className="font-medium text-[var(--cor-critica)]">Bloqueado</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1 whitespace-nowrap">
              <AlertCircle
                className={`h-3.5 w-3.5 ${
                  servicos.contingencia === 'ativa'
                    ? 'text-[var(--cor-alerta)]'
                    : 'text-[var(--cor-detalhe)]'
                }`}
              />
              <span className="text-[var(--cor-texto-suave)]">Contingência:</span>
              <span
                className={`font-medium ${
                  servicos.contingencia === 'ativa'
                    ? 'text-[var(--cor-alerta)]'
                    : 'text-[var(--cor-texto-suave)]'
                }`}
              >
                {servicos.contingencia === 'ativa'
                  ? `Ativa (${pendentesConciliacao})`
                  : 'Inativa'}
              </span>
            </div>

            <div className="flex items-center gap-1 whitespace-nowrap">
              {servicos.notificacoes === 'disponivel' ? (
                <>
                  <Bell className="h-3.5 w-3.5 text-[var(--cor-primaria)]" />
                  <span className="text-[var(--cor-texto-suave)]">Avisos:</span>
                  <span className="font-medium text-[var(--cor-primaria)]">Ativos</span>
                </>
              ) : (
                <>
                  <BellOff className="h-3.5 w-3.5 text-[var(--cor-critica)]" />
                  <span className="text-[var(--cor-texto-suave)]">Avisos:</span>
                  <span className="font-medium text-[var(--cor-critica)]">Offline</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
