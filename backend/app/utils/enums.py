from enum import StrEnum


class Role(StrEnum):
    ADMIN = "ADMIN"
    GESTOR_CRISE = "GESTOR_CRISE"
    COORDENADOR_TECNICO = "COORDENADOR_TECNICO"
    ESPECIALISTA = "ESPECIALISTA"
    CONSULTA = "CONSULTA"
    FACILITADOR = "FACILITADOR"
    DEMO_TOTAL = "DEMO_TOTAL"


class SpecialistSubrole(StrEnum):
    TI = "TI"
    DPO = "DPO"
    JURIDICO = "JURIDICO"
    DIRETOR_MEDICO = "DIRETOR_MEDICO"
    ATENDIMENTO = "ATENDIMENTO"
    COMUNICACAO = "COMUNICACAO"


class Permission(StrEnum):
    USERS_MANAGE = "users:manage"
    USERS_CREATE = "users:create"
    USERS_UPDATE = "users:update"
    USERS_DEACTIVATE = "users:deactivate"
    ROLES_ASSIGN = "roles:assign"
    AUDIT_READ = "audit:read"

    EXERCISE_READ = "exercise:read"
    EXERCISE_READ_LIMITED = "exercise:read_limited"
    EXERCISE_FACILITATE = "exercise:facilitate"
    CONTINGENCY_ACTIVATE = "contingency:activate"
    DECISIONS_APPROVE = "decisions:approve"
    DECISIONS_CREATE = "decisions:create"
    COMMUNICATIONS_APPROVE = "communications:approve"
    COMMUNICATIONS_DRAFT = "communications:draft"
    PRODUCTION_AUTHORIZE_RETURN = "production:authorize_return"
    CORRECTIVE_ACTIONS_MANAGE = "corrective_actions:manage"

    INCIDENTS_CLASSIFY = "incidents:classify"
    INCIDENTS_UPDATE_STATUS = "incidents:update_status"
    LOGS_READ = "logs:read"
    EVIDENCE_CREATE = "evidence:create"
    RECOVERY_TRACK = "recovery:track"
    RECOVERY_UPDATE_TECH = "recovery:update_tech"

    LGPD_ASSESS = "lgpd:assess"
    LEGAL_ADVISE = "legal:advise"
    CLINICAL_PRIORITIES_READ = "clinical_priorities:read"
    APPOINTMENTS_READ = "appointments:read"
    APPOINTMENTS_CREATE = "appointments:create"
    APPOINTMENTS_UPDATE = "appointments:update"
    APPOINTMENTS_CANCEL = "appointments:cancel"

    REPORTS_READ = "reports:read"
    RECORDS_READ_AUTHORIZED = "records:read_authorized"
