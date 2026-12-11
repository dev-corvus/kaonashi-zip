# Ponte Saúde — agenda de exames e exercício Kaonashi

Aplicação acadêmica para explorar uma agenda clínica fictícia e conduzir um
exercício tabletop de resposta a ransomware. O sistema registra decisões,
eventos simulados, contingência, evidências e ações corretivas.

> **Uso educacional:** não executa nem detecta ransomware real e não deve receber
> dados reais de pacientes, credenciais ou documentos clínicos.

## Exercício alinhado ao plano

O caso se passa em 3 de dezembro de 2026, nas quatro unidades fictícias da Rede
Ponte Saúde. A central abre às 07h30 e o ataque torna a Agenda indisponível às
08h00 (T+0).

| Marco | Horário |
|---|---:|
| Abertura / operação normal | 07h30 |
| Rodada 1 — detecção | 08h00 (T+0) |
| Rodada 2 — aumento do impacto | 08h30 (T+30min) |
| Rodada 3 — suspeita sobre o backup | 09h15 (T+1h15) |
| Rodada 4 — retomada | 11h00 (T+3h) |

O cenário registra o acesso inicial às 02h18 pela VPN com a conta
`svc_backup_sync`, o loader criado às 05h42 e o snapshot das 06h00 contaminado.
Centro e Jardins são atingidas às 08h26; Pinheiros e Santana são isoladas
preventivamente. A contingência manual é ativada às 08h30, dentro da meta de
30 minutos. O bloqueio SMB deveria ocorrer até 08h15 (T+15min), mas só acontece
às 08h32 (T+32min).

A cópia de 02/12 às 22h00 é validada como íntegra. A perda estimada de 10 horas
fica dentro do RPO de 12 horas; a cópia offline de 01/12 às 22h00 é a
alternativa. A consulta retorna em somente leitura às 11h00, dentro do RTO de
4 horas (limite às 12h00). Novas reservas aguardam conciliação e as notificações permanecem
isoladas até a rotação das chaves SMTP/API. A política do exercício é não pagar
o resgate nem acessar o portal do atacante.

**Aderência estimada como tabletop: 7/10.** O cronograma e os principais fatos
do plano são representados no cenário, mas as ações não controlam infraestrutura real. O sistema não se
integra a VPN, AD, EDR, SIEM, firewall, backups ou gateway de notificações; a disponibilidade é global, sem estado individual por unidade. A documentação
detalha os demais pontos de cobertura e limites.

## Funcionalidades

- Agenda fictícia de exames organizada por unidade, com permissões por papel.
- Contas internas geridas por administradores e autorização RBAC na API.
- Painel para avançar rodadas, registrar/aprovar decisões e acompanhar logs.
- Fila de contingência com confirmação e conciliação de reservas.
- Critérios de retomada, evidências anexadas e ações corretivas.
- Exportação da ata em Markdown/JSON e impressão pelo navegador.

## Tecnologias

- **Frontend:** React, TypeScript, Vite e Tailwind CSS.
- **API:** FastAPI, Pydantic e SQLAlchemy.
- **Persistência:** PostgreSQL e migrações Alembic.
- **Execução local:** Docker Compose; testes do backend com pytest.

## Iniciar e testar

Consulte [backend/README.md](./backend/README.md) para configurar a API, banco,
Docker Compose e primeiro administrador. Consulte
[frontend/README.md](./frontend/README.md) para iniciar o Vite e configurar a
URL da API.

Executar os testes do backend a partir da pasta `backend`:

```powershell
python -m pytest -q
```

Validar o frontend a partir da pasta `frontend`:

```powershell
bun run lint
bun run build
```

O comando `lint` executa `tsc --noEmit` (checagem de tipos TypeScript).

## Documentação

- [Documentação do sistema, segurança, logs, testes e aderência ao plano](./DOCUMENTACAO_SISTEMA.md)
- [Instruções do backend](./backend/README.md)
- [Instruções do frontend e Vercel](./frontend/README.md)

## Equipe técnica

## <span style="display: flex; align-items: center; gap: 8px;"><img src="./frontend/assets/images/icons/person-icon.png" height="24"> Team 7 — Equipe Técnica (Ponte Saúde)</span>

| Foto | Integrante | Papel & Atuação na Resposta (08h00–11h00) | LinkedIn | GitHub |
| :---: | :--- | :--- | :---: | :---: |
| <img src="./frontend/assets/images/icons/equipe_tecnica/IMG_20261208_190404.png" width="60" height="60" alt="Alex Furukawa" /> | **Alex Furukawa** | **IR Lead (Gestão de Crise):** Coordenação geral desde as 08h00, classificação S1, sala de crise fora do domínio e validação da retomada às 11h00. | ![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff) | ![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white) |
| <img src="./frontend/assets/images/icons/equipe_tecnica/Eliane.jpeg" width="60" height="60" alt="Eliane Lunguinho" /> | **Eliane Lunguinho** | **Sistemas / GRC (Evidências e Ata):** Cadeia de custódia (logs AD, SIEM/EDR, hashes), conformidade LGPD, Ata das 4 rodadas e plano de ação (`ACT-01` a `ACT-04`). | ![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff) | ![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white) |
| <img src="./frontend/assets/images/icons/equipe_tecnica/Eutico.jpeg" width="60" height="60" alt="Eutico Setes" /> | **Eutico Setes** | **SOC / CSIRT (Detecção e Contenção):** Triagem EDR/SIEM, análise de IOCs (`.kaonashi`, `vssadmin`), detecção de movimento lateral SMB (`445/TCP`) às 08h30 e contenção. | ![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff) | ![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white) |
| <img src="./frontend/assets/images/icons/equipe_tecnica/joana.jpeg" width="60" height="60" alt="Joana Geronimo" /> | **Joana Geronimo** | **Continuidade (Contingência Clínica):** Ativação do agendamento manual em até 30 min para exames prioritários, coordenação das 4 unidades e conciliação pós-retomada. | [![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff)](https://www.linkedin.com/in/joana-geronimo-b47776186/) | [![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white)](https://github.com/JoanaGeronimo) |
| <img src="./frontend/assets/images/icons/equipe_tecnica/Leandro.jpeg" width="60" height="60" alt="Leandro Gois" /> | **Leandro Gois** | **Infra / TI (Backups e Restauração):** Isolamento de VLANs e bloqueio SMB (`445/TCP`), bloqueio da conta `svc_backup_sync`, auditoria do snapshot de 06h00 e restore via backup íntegro das 22h00. | [![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff)](https://www.linkedin.com/in/leandro-gois/) | [![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white)](https://github.com/leandro-gois) |
