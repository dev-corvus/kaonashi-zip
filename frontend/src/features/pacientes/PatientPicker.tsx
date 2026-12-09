import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/client';

export interface PatientRecord {
  id: number;
  pacienteId: string;
  pacienteIniciais: string;
}

interface PatientPickerProps {
  selectedPatientId: string;
  selectedInitials: string;
  onSelect: (patient: PatientRecord) => void;
}

export const PatientPicker: React.FC<PatientPickerProps> = ({
  selectedPatientId,
  selectedInitials,
  onSelect,
}) => {
  const [busca, setBusca] = useState('');
  const [resultados, setResultados] = useState<PatientRecord[]>([]);
  const [erro, setErro] = useState('');

  const buscar = async () => {
    if (busca.trim().length < 2) {
      setErro('Digite ao menos dois caracteres para pesquisar.');
      return;
    }
    setErro('');
    try {
      const pacientes = await apiRequest<PatientRecord[]>(
        `/pacientes/?busca=${encodeURIComponent(busca.trim())}`,
      );
      setResultados(pacientes);
    } catch (requestError) {
      setErro(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível consultar os pacientes.',
      );
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium">
        Paciente pelo número de prontuário ou iniciais
      </label>
      {selectedPatientId ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm">
          <span>
            <strong className="font-mono-tabular">{selectedPatientId}</strong>
            <span className="ml-2 text-[var(--cor-texto-suave)]">
              {selectedInitials}
            </span>
          </span>
          <button
            type="button"
            onClick={() =>
              onSelect({ id: 0, pacienteId: '', pacienteIniciais: '' })
            }
            className="text-xs font-medium text-[var(--cor-primaria)] hover:underline"
          >
            Trocar
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            <input
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  void buscar();
                }
              }}
              placeholder="Ex.: número do prontuário"
              className="min-w-0 flex-1 rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => void buscar()}
              className="rounded-md border border-[var(--cor-borda)] bg-white px-3 py-2 text-sm font-medium"
            >
              Buscar
            </button>
          </div>
          {erro && (
            <p role="alert" className="text-xs text-[var(--cor-critica)]">
              {erro}
            </p>
          )}
          {resultados.length > 0 && (
            <ul className="max-h-36 overflow-y-auto rounded-md border border-[var(--cor-borda)] bg-white">
              {resultados.map((patient) => (
                <li key={patient.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(patient);
                      setResultados([]);
                      setBusca('');
                    }}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--cor-fundo)]"
                  >
                    <span className="font-mono-tabular font-semibold">
                      {patient.pacienteId}
                    </span>
                    <span className="text-[var(--cor-texto-suave)]">
                      {patient.pacienteIniciais}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {busca.trim().length >= 2 && resultados.length === 0 && (
            <p className="text-xs text-[var(--cor-texto-suave)]">
              Se não encontrar,{' '}
              <Link to="/pacientes" className="text-[var(--cor-primaria)] underline">
                cadastre ou confira o prontuário
              </Link>
              .
            </p>
          )}
        </>
      )}
    </div>
  );
};
