import React, { useState } from 'react';
import {
  Activity,
  Clock,
  ExternalLink,
  Github,
  Linkedin,
  Radio,
  ShieldCheck,
} from 'lucide-react';
import './CardMembro.css';

export type FrenteAtuacao =
  | 'IR LEAD'
  | 'SISTEMAS / GRC'
  | 'SOC / CSIRT'
  | 'CONTINUIDADE'
  | 'INFRA / TI';

export type ModoOperacao = 'normal' | 'crise';
export type EtapaId = 1 | 2 | 3 | 4;

export interface MembroEquipe {
  id: string;
  nome: string;
  frente: FrenteAtuacao;
  cargo: string;
  foto: string;
  resumo: string;
  slaTags: string[];
  termosTecnicos: string[];
  linkedinUrl?: string;
  githubUrl?: string;
  acoesDiaADia: Record<EtapaId, string>;
  acoesPorRodada: Record<EtapaId, string>;
}

interface CardMembroProps {
  membro: MembroEquipe;
  modoOperacao: ModoOperacao;
  etapaAtiva: EtapaId;
  ativoNaEtapa: boolean;
  selecionadoNoProtocolo: boolean;
  onAcionarPlantao: (membro: MembroEquipe) => void;
}

function obterIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export const CardMembro: React.FC<CardMembroProps> = ({
  membro,
  modoOperacao,
  etapaAtiva,
  ativoNaEtapa,
  selecionadoNoProtocolo,
  onAcionarPlantao,
}) => {
  const [erroImagem, setErroImagem] = useState(false);

  const labelEtapa = modoOperacao === 'normal' ? `Rotina ${etapaAtiva}` : `Rodada ${etapaAtiva}`;
  const missaoAtual =
    modoOperacao === 'normal'
      ? membro.acoesDiaADia[etapaAtiva]
      : membro.acoesPorRodada[etapaAtiva];

  return (
    <article
      className={`ps-card-membro ${ativoNaEtapa ? 'ps-card-membro--ativo' : ''}`}
      aria-label={`Especialista ${membro.nome} — ${membro.frente}`}
    >
      <div className="ps-card-membro__topo">
        <div className="ps-card-membro__avatar-wrap">
          {!erroImagem ? (
            <img
              src={membro.foto}
              alt={`Foto de ${membro.nome}`}
              className="ps-card-membro__avatar"
              loading="lazy"
              onError={() => setErroImagem(true)}
            />
          ) : (
            <span className="ps-card-membro__avatar-fallback" aria-hidden="true">
              {obterIniciais(membro.nome)}
            </span>
          )}
        </div>

        <div className="ps-card-membro__identidade">
          <div className="ps-card-membro__badges">
            <span className="ps-badge-frente">
              <ShieldCheck size={12} aria-hidden="true" />
              <span>{membro.frente}</span>
            </span>

            {ativoNaEtapa && (
              <span className="ps-badge-rodada-ativa">
                <span className="ps-badge-dot" aria-hidden="true" />
                <span>Em atuação · {labelEtapa}</span>
              </span>
            )}
          </div>

          <h3 className="ps-card-membro__nome">{membro.nome}</h3>
          <p className="ps-card-membro__cargo">{membro.cargo}</p>
        </div>
      </div>

      <p className="ps-card-membro__resumo">{membro.resumo}</p>

      <div className="ps-card-membro__acao-rodada">
        <div className="ps-card-membro__acao-titulo">
          <Activity size={13} aria-hidden="true" />
          <span>
            {modoOperacao === 'normal'
              ? `Atuação na ${labelEtapa} (Dia a Dia)`
              : `Missão na ${labelEtapa} (Crise)`}
          </span>
        </div>
        <p className="ps-card-membro__acao-texto">{missaoAtual}</p>
      </div>

      <div className="ps-card-membro__tags" aria-label="SLAs e competências técnicas">
        {membro.slaTags.map((sla) => (
          <span key={sla} className="ps-tag-sla">
            <Clock size={11} aria-hidden="true" />
            <span>{sla}</span>
          </span>
        ))}
        {membro.termosTecnicos.map((termo) => (
          <span key={termo} className="ps-tag-tecnica">
            {termo}
          </span>
        ))}
      </div>

      <div className="ps-card-membro__rodape">
        <div className="ps-card-membro__links">
          {membro.linkedinUrl ? (
            <a
              href={membro.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ps-link-perfil"
              aria-label={`LinkedIn de ${membro.nome}`}
            >
              <Linkedin size={14} aria-hidden="true" />
              <span>LinkedIn</span>
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          ) : (
            <span
              className="ps-link-perfil ps-link-perfil--indisponivel"
              title="Perfil LinkedIn institucional interno"
            >
              <Linkedin size={14} aria-hidden="true" />
              <span>Interno</span>
            </span>
          )}

          {membro.githubUrl ? (
            <a
              href={membro.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ps-link-perfil"
              aria-label={`GitHub de ${membro.nome}`}
            >
              <Github size={14} aria-hidden="true" />
              <span>GitHub</span>
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          ) : (
            <span
              className="ps-link-perfil ps-link-perfil--indisponivel"
              title="Repositório interno CSIRT"
            >
              <Github size={14} aria-hidden="true" />
              <span>CSIRT</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onAcionarPlantao(membro)}
          className={`ps-btn-acionar ${
            selecionadoNoProtocolo ? 'ps-btn-acionar--selecionado' : ''
          }`}
        >
          <Radio size={15} aria-hidden="true" />
          <span>Acionar Plantão</span>
        </button>
      </div>
    </article>
  );
};
