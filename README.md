<p align="center">
  <a href="https://dev-corvus.github.io/grimorio-dev"><img src="https://img.shields.io/badge/github_pages-deploy-blue?logo=github&logoColor=white" alt="GitHub Pages" /></a>
</p>

<div align="center">  
  <img src="https://shields.io/badge/HTML-%23E34F26.svg?logo=html5&logoColor=fff" alt="HTML" />
  <img src="https://shields.io/badge/CSS-639?logo=css&logoColor=fff" alt="CSS" />
  <img src="https://shields.io/badge/JavaScript-yellow?logo=javascript&logoColor=fff" alt="JavaScript" />
</div>

<div align="center">
  <img src="./frontend/assets/images/icons/1000devs-logo.png" alt="1000 devs" height="50" valign="middle">
  <br>
  <a href="https://www.jnj.com/"><img src="./frontend/assets/images/icons/j&j-logo.png" alt="Johnson & Johnson (J&J)" height="26" valign="middle" /></a>&nbsp;&nbsp;<a href="https://www.einstein.br/"><img src="./frontend/assets/images/icons/einstein-logo.png" alt="Hospital Israelita Albert Einstein" height="26" valign="middle" /></a>&nbsp;&nbsp;<a href="https://soulcode.com/"><img src="./frontend/assets/images/icons/soulcode-logo.png" alt="SoulCode Academy" height="26" valign="middle" /></a>
</div>

# ![Ponte Saúde](./frontend/public/assets/aistudio/image_4c15481f.png) Ponte Saúde — Agenda de Exames e Exercício Kaonashi

Aplicação acadêmica e plano de resposta a incidentes e continuidade de negócios para explorar uma agenda clínica fictícia e conduzir um exercício tabletop de resposta a ransomware (*Kaonashi*) na **Rede Ponte Saúde**, desenvolvido na disciplina de **Cybersecurity** do **Programa 1000Devs — Talentos para o Bem** (Johnson & Johnson, Hospital Israelita Albert Einstein e SoulCode), sob orientação do **Prof. Rômulo Pereira de Almeida**.

> **Uso educacional:** o sistema não executa nem detecta ransomware real e não deve receber dados reais de pacientes, credenciais ou documentos clínicos.

---

## ![Ícone de alvo](./frontend/assets/images/icons/target-icon.png) Visão Geral e Objetivos

* **Problema / Motivação:** em uma rede de medicina diagnóstica com quatro unidades em São Paulo, a indisponibilidade do sistema de agendamento e a exposição ou cifragem de dados pessoais sensíveis de saúde atingem pacientes urgentes e exigem conformidade com a **LGPD** (Lei nº 13.709/2018) e a **Resolução CD/ANPD nº 15/2024** (prazo de três dias úteis para comunicação de incidente relevante).
* **Escopo:** estruturar o plano defensivo em cinco etapas e apoiá-lo por aplicação web com agenda clínica fictícia, fila de contingência manual, autorização RBAC, preservação de evidências com hash SHA-256, ações corretivas e exercício de mesa (abertura às 07h30 e 4 rodadas até 11h00), sob política fixa de **não pagamento de resgate**.
* **Principais Resultados:** fila manual de exames prioritários ativada em 30 minutos (dentro do RTO de 30 min para o processo 1), consulta em somente leitura liberada às 11h00 / T+3h a partir do backup íntegro de 02/12 às 22h00 (dentro do RTO de 4h e do RPO de 12h, descartando o snapshot de 06h00 contaminado às 05h42) e definição das quatro ações corretivas (`ACT-01` a `ACT-04`).

---

## ![Ícone de funcionalidades](./frontend/assets/images/icons/feature-icon.png) Funcionalidades

* Agenda fictícia de exames organizada por unidade, com permissões por papel e subpapel.
* Contas internas geridas por administradores, autenticação JWT, senhas com Argon2id e autorização RBAC verificada na API.
* Painel para avançar rodadas (07h30, 08h00, 08h30, 09h15 e 11h00), registrar/aprovar decisões e acompanhar logs.
* Fila de contingência manual com confirmação e conciliação de reservas após a retomada.
* Critérios de retomada, evidências anexadas com validação de hash SHA-256 e ações corretivas.
* Exportação da ata em Markdown/JSON e impressão pelo navegador.

---

## ![Ícone de ferramentas](./frontend/assets/images/icons/wrench-icon.png) Tecnologias e Ferramentas

| Categoria | Ferramentas / Tecnologias |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite e Tailwind CSS |
| **API** | FastAPI, Pydantic e SQLAlchemy |
| **Persistência** | PostgreSQL, migrações Alembic e SQLite nos testes (`pytest`) |
| **Execução e Deploy** | Docker Compose, Git, GitHub, Visual Studio Code e Vercel |
| **Normas e Guias** | NIST CSF 2.0, NIST SP 800-61 Rev. 3, NIST SP 800-84, ABNT NBR ISO/IEC 27001, 27035-1, ISO 22301, CISA #StopRansomware, CERT.br, LGPD e Resolução CD/ANPD nº 15/2024 |

---

## ![Ícone de pasta](./frontend/assets/images/icons/folder-icon.png) Estrutura do Projeto

```text
├── backend/
│   ├── app/
│   │   ├── api/            # Roteadores e endpoints (/api/v1)
│   │   ├── core/           # Configuração, JWT, hash de senha, dependências e autorização
│   │   ├── models/         # Tabelas SQLAlchemy
│   │   ├── repositories/   # Leitura e gravação de dados persistidos
│   │   ├── schemas/        # Validação Pydantic de entrada e saída
│   │   ├── services/       # Regras de negócio, auth, exercício e evidências
│   │   └── utils/          # Matriz de permissões (permissions.py)
│   └── tests/              # Testes automatizados com pytest
├── frontend/
│   ├── assets/             # Imagens e ícones
│   ├── public/             # Ativos públicos
│   └── src/
│       ├── app/            # Rotas e layout
│       ├── contexts/       # Sessão e estado do exercício
│       ├── data/           # Dados fictícios e configuração do cenário
│       └── features/       # Telas por funcionalidade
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
