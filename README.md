<div align="center">
  <img src="./frontend/assets/images/icons/1000devs-logo.png" alt="1000 devs" height="50">
  <br>
  <a href="https://www.jnj.com/"><img src="./frontend/assets/images/icons/j&j-logo.png" alt="Johnson & Johnson (J&J)" height="26" valign="middle" /></a>&nbsp;&nbsp;
  <a href="https://www.einstein.br/"><img src="./frontend/assets/images/icons/einstein-logo.png" alt="Hospital Israelita Albert Einstein" height="26" valign="middle" /></a>&nbsp;&nbsp;
  <a href="https://soulcode.com/"><img src="./frontend/assets/images/icons/soulcode-logo.png" alt="SoulCode Academy" height="26" valign="middle" /></a>
</div>

# ![Ponte Saúde](./frontend/public/assets/aistudio/image_4c15481f.png) Ponte Saúde — Sistema de Agendamento e Continuidade Hospitalar

A full-stack hospital management application developed by Team 7 during the Cybersecurity Bootcamp promoted by SoulCode Academy in partnership with Johnson & Johnson and Hospital Israelita Albert Einstein.

The project simulates a hospital environment affected by a ransomware incident, demonstrating how technology can support clinical continuity, incident response, and operational recovery.

## <img src="./frontend/assets/images/icons/person-icon.png" height="24"> Team 7

| Name | Role | LinkedIn | GitHub |
| :---: | :--- | :---: | :---: |
| Alex Furukawa | IR Lead — Gestão de Crise | [![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff)](https://www.linkedin.com/in/lexkawa/) | [![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white)](https://github.com/dev-corvus/) |
| Eliane Lunguinho | Sistemas / GRC — Evidências e Ata | [![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff)](https://www.linkedin.com/in/SEU-LINKEDIN/) | [![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white)](https://github.com/ElianeLunguinho) |
| Eutico Setes | SOC / CSIRT — Detecção e Contenção | ![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff) | ![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white) |
| Joana Geronimo | Continuidade — Contingência Clínica | [![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff)](https://www.linkedin.com/in/joana-geronimo-b47776186/) | [![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white)](https://github.com/JoanaGeronimo) |
| Leandro Gois | Infraestrutura / TI — Backups e Restauração | [![LinkedIn](https://custom-icon-badges.demolab.com/badge/%20-0A66C2?logo=linkedin-white&logoColor=fff)](https://www.linkedin.com/in/leandro-gois/) | [![GitHub](https://img.shields.io/badge/%20-%23121011.svg?logo=github&logoColor=white)](https://github.com/leandro-gois) |

## ![target logo](./frontend/assets/images/icons/target-icon.png) Overview & Objectives

* **Problem / Motivation:** Demonstrate the operational and clinical challenges faced by a hospital during a ransomware incident, highlighting the importance of maintaining essential healthcare services even when critical systems become unavailable.
* **Scope:** Develop a hospital management system with appointment scheduling, patient management, clinical contingency operations, and an incident response simulation environment.
* **Core Takeaways:** Apply full-stack development, API integration, database persistence, access control, cybersecurity practices, incident response, and business continuity concepts in a simulated hospital environment.

---

## ![project logo](./frontend/assets/images/icons/feature-icon.png) Features

* **Appointment Management:** Create, view, and manage hospital examination appointments.
* **Patient Management:** Register and consult patient information.
* **Clinical Contingency:** Record and manage appointments during system unavailability directly within the application, supporting operational continuity.
* **Exercise Dashboard:** Monitor the four rounds of the simulated Kaonashi ransomware incident.
* **Exercise Report:** Document decisions, events, evidence, and improvement actions identified throughout the exercise.
* **Access Control:** Authentication and role-based permissions for different system users.
* **Post-Incident Reconciliation:** Support the reconciliation of contingency records with the official appointment schedule after system recovery.

---

## ![tool logo](./frontend/assets/images/icons/wrench-icon.png) Tools & Technologies

| Category | Tools / Frameworks |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite |
| **Backend** | Python, FastAPI |
| **Database** | PostgreSQL |
| **ORM & Migrations** | SQLAlchemy, Alembic |
| **Infrastructure & Containers** | Docker, Docker Compose |
| **Version Control & Collaboration** | Git, GitHub |
| **Deployment** | Vercel |
| **API Communication** | REST API, HTTP, JSON |
| **Development Environment** | Visual Studio Code |

---

## ![folder logo](./frontend/assets/images/icons/folder-icon.png) Project Structure

```text
PONTE-SAUDE/
├── backend/
│   ├── alembic/
│   │   └── versions/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── utils/
│   ├── tests/
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── assets/
│   ├── src/
│   │   ├── api/
│   │   ├── app/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── data/
│   │   ├── features/
│   │   ├── styles/
│   │   ├── types/
│   │   └── utils/
│   ├── package.json
│   └── vite.config.ts
│
├── DOCUMENTACAO_SISTEMA.md
└── README.md
