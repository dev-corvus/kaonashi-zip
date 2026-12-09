<p align="center">
  <a href="https://dev-corvus.github.io/grimorio-dev"><img src="https://img.shields.io/badge/github_pages-deploy-blue?logo=github&logoColor=white" alt="GitHub Pages" /></a>
</p>

<div align="center">  
  <img src="https://img.shields.io/badge/HTML-%23E34F26.svg?logo=html5&logoColor=fff" alt="HTML" />
  <img src="https://img.shields.io/badge/CSS-639?logo=css&logoColor=fff" alt="CSS" />
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E.svg?logo=javascript&logoColor=000" alt="JavaScript" />
  <img src="https://img.shields.io/badge/React-20232A.svg?logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/FastAPI-009688.svg?logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/PostgreSQL-316192.svg?logo=postgresql&logoColor=white" alt="PostgreSQL" />
</div>

<div align="center">
  <img src="./frontend/assets/images/icons/1000devs-logo.png" alt="1000 Devs" height="50" />
  <br>
  <a href="https://www.jnj.com/"><img src="./frontend/assets/images/icons/j&j-logo.png" alt="Johnson & Johnson (J&J)" height="26" /></a>&nbsp;&nbsp;<a href="https://www.einstein.br/"><img src="./frontend/assets/images/icons/einstein-logo.png" alt="Hospital Israelita Albert Einstein" height="26" /></a>&nbsp;&nbsp;<a href="https://soulcode.com/"><img src="./frontend/assets/images/icons/soulcode-logo.png" alt="SoulCode Academy" height="26" /></a>
</div>

# ![Ponte Saúde](./frontend/public/assets/aistudio/image_4c15481f.png) Ponte Saúde — Agenda Clínica e Simulador Tabletop de Resposta a Ransomware

Aplicação web acadêmica e plano de resposta a incidentes e continuidade de negócios para um cenário simulado de ataque de ransomware (*Kaonashi*) na **Agenda de Exames** da **Rede Ponte Saúde** (rede fictícia de medicina diagnóstica com quatro unidades em São Paulo), desenvolvido na disciplina de **Cybersecurity** do **Programa 1000Devs — Talentos para o Bem** (Johnson & Johnson, Hospital Israelita Albert Einstein e SoulCode), sob orientação do **Prof. Rômulo Pereira de Almeida**.

> **Aviso importante:** este projeto é uma simulação educacional. Utilize exclusivamente dados fictícios. Não cadastre dados reais de pacientes, documentos clínicos, credenciais reais nem execute ações ofensivas ou testes em ambientes reais.

---

## ![Ícone de alvo](./frontend/assets/images/icons/target-icon.png) Visão Geral e Objetivos

* **Problema / Motivação:** em uma rede de medicina diagnóstica, a indisponibilidade do sistema de agendamento e a exposição ou cifragem de dados sensíveis de saúde impactam diretamente pacientes urgentes/prioritários e exigem conformidade com a **LGPD** (Lei nº 13.709/2018) e a **Resolução CD/ANPD nº 15/2024** (prazo de três dias úteis para comunicação de incidente relevante).
* **Escopo:** consolidar um plano defensivo estruturado em cinco etapas e apoiado por aplicação web com agenda clínica fictícia, fila de contingência manual, controle de acesso baseado em papéis (RBAC), preservação de evidências com hash SHA-256, ações corretivas e exercício de mesa (rodada de abertura às 07h30 e 4 rodadas até 11h00), seguindo política fixa de **não pagamento de resgate**.
* **Principais Resultados:** ativação da fila manual de exames prioritários em 30 minutos (dentro do RTO de 30 min para o processo 1), retorno da consulta em somente leitura às 11h00 / T+3h a partir do backup íntegro das 22h00 do dia anterior (dentro do RTO de 4h e do RPO de 12h, após descartar o snapshot contaminado das 06h00) e definição de 4 ações corretivas (`ACT-01` a `ACT-04`).

---

## ![Ícone de funcionalidades](./frontend/assets/images/icons/feature-icon.png) Funcionalidades

* **Agenda e Contingência Clínica:** consulta, criação, reagendamento, cancelamento e confirmação manual de exames, com restrição de unicidade para horários ativos e fila de contingência manual para exames urgentes e prioritários conciliável após a retomada.
* **Simulador Tabletop (Rodadas 0 a 4):** progressão das rodadas (07h30, 08h00, 08h30, 09h15 e 11h00), registro de decisões com responsável, justificativa e pendências, acompanhamento de critérios de recuperação e exportação de ata em **Markdown** e **JSON** (além de impressão/PDF via navegador).
* **Autenticação, RBAC e Sessões:** autenticação via JWT (`HS256`) com sessão persistida no banco e token mantido apenas em memória no frontend, senhas com **Argon2id**, bloqueio temporário após tentativas inválidas, provisionamento inicial via CLI (`bootstrap-admin`) e autorização por papel/subpapel no backend.
* **Evidências e Integridade:** upload e download de evidências (PDF, PNG, JPEG, TXT, LOG, CSV e JSON até 25 MB) em armazenamento privado com verificação de hash **SHA-256** e registro de metadados/auditoria.

---

## ![Ícone de ferramentas](./frontend/assets/images/icons/wrench-icon.png) Tecnologias e Ferramentas

| Categoria | Ferramentas / Tecnologias |
| :--- | :--- |
| **Frontend** | React, TypeScript, React Router, Vite, Tailwind CSS |
| **Backend** | Python, FastAPI, SQLAlchemy, Alembic, `pwdlib` (Argon2id), JWT |
| **Banco de Dados e Infra** | PostgreSQL, Docker Compose, SQLite (testes automatizados com `pytest`) |
| **Referências Normativas** | NIST CSF 2.0, NIST SP 800-61 Rev. 3, NIST SP 800-84, ABNT NBR ISO/IEC 27001, 27035-1, ISO 22301, CISA #StopRansomware, CERT.br, LGPD e Resolução CD/ANPD nº 15/2024 |
| **Versionamento e Deploy** | Git, GitHub, Visual Studio Code, Vercel |

---

## ![Ícone de pasta](./frontend/assets/images/icons/folder-icon.png) Estrutura do Projeto

```text
├── backend/
│   ├── app/
│   │   ├── api/            # Roteadores e endpoints (/api/v1)
│   │   ├── core/           # Configurações, JWT, senhas, dependências e autorização
│   │   ├── models/         # Modelos/tabelas SQLAlchemy
│   │   ├── repositories/   # Acesso e persistência de dados
│   │   ├── schemas/        # Schemas Pydantic de entrada e saída
│   │   ├── services/       # Regras de negócio, auth, exercício e evidências
│   │   └── utils/          # Matriz de permissões (permissions.py) e utilitários
│   └── tests/              # Suíte de testes automatizados (pytest)
├── frontend/
│   ├── assets/             # Imagens e ícones
│   └── src/
│       ├── app/            # Rotas e layout
│       ├── contexts/       # Sessão e estado do exercício
│       ├── data/           # Dados fictícios e configuração do cenário
│       └── features/       # Telas e fluxos da aplicação
├── DOCUMENTACAO_SISTEMA.md
└── README.md

## <span style="display: flex; align-items: center; gap: 8px;"><img src="./frontend/assets/images/icons/person-icon.png" height="24"> Team 7 — Equipe Técnica (Ponte Saúde)</span>

| Foto | Integrante | Papel & Atuação na Resposta (08h00–11h00) | LinkedIn | GitHub |
| :---: | :--- | :--- | :---: | :---: |
| <img src="./frontend/assets/images/icons/equipe_tecnica/IMG_20261208_190404.png" width="60" height="60" alt="Alex Furukawa" /> | **Alex Furukawa** | **IR Lead (Gestão de Crise):** Coordenação geral desde as 08h00, classificação S1, sala de crise fora do domínio e validação da retomada às 11h00. | ![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff) | ![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white) |
| <img src="./frontend/assets/images/icons/equipe_tecnica/Eliane.jpeg" width="60" height="60" alt="Eliane Lunguinho" /> | **Eliane Lunguinho** | **Sistemas / GRC (Evidências e Ata):** Cadeia de custódia (logs AD, SIEM/EDR, hashes), conformidade LGPD, Ata das 4 rodadas e plano de ação (`ACT-01` a `ACT-04`). | ![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff) | ![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white) |
| <img src="./frontend/assets/images/icons/equipe_tecnica/Eutico.jpeg" width="60" height="60" alt="Eutico Setes" /> | **Eutico Setes** | **SOC / CSIRT (Detecção e Contenção):** Triagem EDR/SIEM, análise de IOCs (`.kaonashi`, `vssadmin`), detecção de movimento lateral SMB (`445/TCP`) às 08h30 e contenção. | ![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff) | ![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white) |
| <img src="./frontend/assets/images/icons/equipe_tecnica/joana.jpeg" width="60" height="60" alt="Joana Geronimo" /> | **Joana Geronimo** | **Continuidade (Contingência Clínica):** Ativação do agendamento manual em até 30 min para exames prioritários, coordenação das 4 unidades e conciliação pós-retomada. | [![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff)](https://www.linkedin.com/in/joana-geronimo-b47776186/) | [![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white)](https://github.com/JoanaGeronimo) |
| <img src="./frontend/assets/images/icons/equipe_tecnica/Leandro.jpeg" width="60" height="60" alt="Leandro Gois" /> | **Leandro Gois** | **Infra / TI (Backups e Restauração):** Isolamento de VLANs e bloqueio SMB (`445/TCP`), bloqueio da conta `svc_backup_sync`, auditoria do snapshot de 06h00 e restore via backup íntegro das 22h00. | [![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff)](https://www.linkedin.com/in/leandro-gois/) | [![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white)](https://github.com/leandro-gois) |
