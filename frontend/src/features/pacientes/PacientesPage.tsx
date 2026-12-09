import React, { useState } from 'react';
import { Search, UserRoundPlus } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { PatientRecord } from './PatientPicker';

export const PacientesPage: React.FC = () => {
  const { usuarioAtual } = useAuth();
  const podeGerenciar =
    usuarioAtual?.papelAcesso === 'DEMO_TOTAL' ||
    (usuarioAtual?.papelAcesso === 'ESPECIALISTA' &&
      usuarioAtual.subpapelAcesso === 'ATENDIMENTO');

  const [busca, setBusca] = useState('');
  const [pacientes, setPacientes] = useState<PatientRecord[]>([]);
  const [pacienteSelecionado, setPacienteSelecionado] =
    useState<PatientRecord | null>(null);
  const [pacienteId, setPacienteId] = useState('');
  const [iniciais, setIniciais] = useState('');
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [carregando, setCarregando] = useState(false);

  const buscarPacientes = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busca.trim().length < 2) {
      setErro('Digite ao menos dois caracteres para pesquisar.');
      return;
    }
    setErro('');
    setMensagem('');
    setCarregando(true);
    try {
      const resultado = await apiRequest<PatientRecord[]>(
        `/pacientes/?busca=${encodeURIComponent(busca.trim())}`,
      );
      setPacientes(resultado);
    } catch (requestError) {
      setErro(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível consultar os pacientes.',
      );
    } finally {
      setCarregando(false);
    }
  };

  const selecionarPaciente = (paciente: PatientRecord) => {
    setPacienteSelecionado(paciente);
    setPacienteId(paciente.pacienteId);
    setIniciais(paciente.pacienteIniciais);
    setErro('');
    setMensagem('');
  };

  const limparFormulario = () => {
    setPacienteSelecionado(null);
    setPacienteId('');
    setIniciais('');
    setErro('');
    setMensagem('');
  };

  const salvarPaciente = async (event: React.FormEvent) => {
    event.preventDefault();
    setErro('');
    setMensagem('');
    try {
      if (pacienteSelecionado) {
        const atualizado = await apiRequest<PatientRecord>(
          `/pacientes/${pacienteSelecionado.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ pacienteIniciais: iniciais }),
          },
        );
        setPacientes((current) =>
          current.map((item) =>
            item.id === atualizado.id ? atualizado : item,
          ),
        );
        selecionarPaciente(atualizado);
        setMensagem('Cadastro atualizado.');
        return;
      }

      const criado = await apiRequest<PatientRecord>('/pacientes/', {
        method: 'POST',
        body: JSON.stringify({
          pacienteId,
          pacienteIniciais: iniciais,
        }),
      });
      setPacientes((current) => [
        criado,
        ...current.filter((item) => item.id !== criado.id),
      ]);
      selecionarPaciente(criado);
      setBusca(criado.pacienteId);
      setMensagem('Paciente cadastrado.');
    } catch (requestError) {
      setErro(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível salvar o cadastro.',
      );
    }
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-marca text-2xl font-extrabold tracking-tight text-[var(--cor-texto)]">
          Pacientes
        </h1>
        <p className="mt-1 text-sm text-[var(--cor-texto-suave)]">
          Cadastro mínimo para identificar pacientes na agenda e na contingência.
          O número de prontuário é único; não registre diagnóstico ou dados além
          do necessário neste módulo.
        </p>
      </header>

      <form
        onSubmit={buscarPacientes}
        className="flex flex-col gap-2 rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4 sm:flex-row"
      >
        <label className="sr-only" htmlFor="busca-paciente">
          Número de prontuário ou iniciais
        </label>
        <input
          id="busca-paciente"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Buscar por número de prontuário ou iniciais"
          className="min-w-0 flex-1 rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={carregando}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          <Search className="h-4 w-4" />
          <span>{carregando ? 'Buscando...' : 'Buscar'}</span>
        </button>
      </form>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
          <h2 className="font-marca text-base font-extrabold">Resultados</h2>
          {pacientes.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--cor-texto-suave)]">
              Pesquise por prontuário ou iniciais. Nenhum dado é carregado sem
              uma busca.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--cor-borda)]">
              {pacientes.map((paciente) => (
                <li key={paciente.id}>
                  <button
                    type="button"
                    onClick={() => selecionarPaciente(paciente)}
                    className={`flex w-full items-center justify-between gap-3 px-2 py-3 text-left text-sm ${
                      pacienteSelecionado?.id === paciente.id
                        ? 'bg-[var(--cor-fundo)]'
                        : 'hover:bg-[var(--cor-fundo)]/70'
                    }`}
                  >
                    <span className="font-mono-tabular font-semibold">
                      {paciente.pacienteId}
                    </span>
                    <span className="text-[var(--cor-texto-suave)]">
                      {paciente.pacienteIniciais}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {podeGerenciar && (
          <section className="rounded-lg border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
            <h2 className="font-marca text-base font-extrabold">
              {pacienteSelecionado ? 'Atualizar cadastro' : 'Novo paciente'}
            </h2>
            <form onSubmit={salvarPaciente} className="mt-3 space-y-3">
              <div>
                <label
                  htmlFor="numero-prontuario"
                  className="block text-xs font-medium"
                >
                  Número de prontuário institucional
                </label>
                <input
                  id="numero-prontuario"
                  required
                  maxLength={40}
                  disabled={Boolean(pacienteSelecionado)}
                  value={pacienteId}
                  onChange={(event) => setPacienteId(event.target.value)}
                  className="font-mono-tabular mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm disabled:bg-[var(--cor-fundo)]"
                />
              </div>
              <div>
                <label htmlFor="iniciais-paciente" className="block text-xs font-medium">
                  Iniciais do paciente
                </label>
                <input
                  id="iniciais-paciente"
                  required
                  maxLength={30}
                  value={iniciais}
                  onChange={(event) => setIniciais(event.target.value)}
                  className="mt-1 w-full rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
                />
              </div>
              {erro && (
                <p role="alert" className="text-sm text-[var(--cor-critica)]">
                  {erro}
                </p>
              )}
              {mensagem && (
                <p role="status" className="text-sm text-[var(--cor-primaria)]">
                  {mensagem}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-md bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white"
                >
                  <UserRoundPlus className="h-4 w-4" />
                  <span>{pacienteSelecionado ? 'Salvar' : 'Cadastrar'}</span>
                </button>
                {pacienteSelecionado && (
                  <button
                    type="button"
                    onClick={limparFormulario}
                    className="rounded-md border border-[var(--cor-borda)] px-4 py-2 text-sm font-medium"
                  >
                    Novo cadastro
                  </button>
                )}
              </div>
            </form>
          </section>
        )}
      </div>

      {!podeGerenciar && (
        <p className="text-xs text-[var(--cor-texto-suave)]">
          Seu perfil tem acesso somente à consulta de pacientes.
        </p>
      )}
    </div>
  );
};
