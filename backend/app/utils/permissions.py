from app.utils.enums import Permission, Role, SpecialistSubrole

ROLE_PERMISSIONS: dict[Role, frozenset[Permission]] = {
    Role.ADMIN: frozenset(
        {
            Permission.USERS_MANAGE,
            Permission.USERS_CREATE,
            Permission.USERS_UPDATE,
            Permission.USERS_DEACTIVATE,
            Permission.ROLES_ASSIGN,
            Permission.AUDIT_READ,
        }
    ),
    Role.GESTOR_CRISE: frozenset(
        {
            Permission.EXERCISE_READ,
            Permission.CONTINGENCY_ACTIVATE,
            Permission.DECISIONS_APPROVE,
            Permission.COMMUNICATIONS_APPROVE,
            Permission.PRODUCTION_AUTHORIZE_RETURN,
            Permission.CORRECTIVE_ACTIONS_MANAGE,
        }
    ),
    Role.COORDENADOR_TECNICO: frozenset(
        {
            Permission.EXERCISE_READ,
            Permission.INCIDENTS_CLASSIFY,
            Permission.INCIDENTS_UPDATE_STATUS,
            Permission.DECISIONS_CREATE,
            Permission.LOGS_READ,
            Permission.EVIDENCE_CREATE,
            Permission.RECOVERY_TRACK,
        }
    ),
    Role.ESPECIALISTA: frozenset(),
    Role.CONSULTA: frozenset(
        {
            Permission.EXERCISE_READ,
            Permission.REPORTS_READ,
            Permission.RECORDS_READ_AUTHORIZED,
        }
    ),
    Role.FACILITADOR: frozenset(
        {
            Permission.EXERCISE_READ,
            Permission.EXERCISE_FACILITATE,
        }
    ),
    Role.DEMO_TOTAL: frozenset(Permission),
}

SPECIALIST_SUBROLE_PERMISSIONS: dict[
    SpecialistSubrole, frozenset[Permission]
] = {
    SpecialistSubrole.TI: frozenset(
        {
            Permission.EXERCISE_READ,
            Permission.LOGS_READ,
            Permission.EVIDENCE_CREATE,
            Permission.RECOVERY_UPDATE_TECH,
        }
    ),
    SpecialistSubrole.DPO: frozenset(
        {
            Permission.EXERCISE_READ,
            Permission.LGPD_ASSESS,
        }
    ),
    SpecialistSubrole.JURIDICO: frozenset(
        {
            Permission.EXERCISE_READ,
            Permission.LEGAL_ADVISE,
        }
    ),
    SpecialistSubrole.DIRETOR_MEDICO: frozenset(
        {
            Permission.EXERCISE_READ,
            Permission.CLINICAL_PRIORITIES_READ,
            Permission.APPOINTMENTS_READ,
        }
    ),
    SpecialistSubrole.ATENDIMENTO: frozenset(
        {
            Permission.EXERCISE_READ_LIMITED,
            Permission.APPOINTMENTS_READ,
            Permission.APPOINTMENTS_CREATE,
            Permission.APPOINTMENTS_UPDATE,
            Permission.APPOINTMENTS_CANCEL,
        }
    ),
    SpecialistSubrole.COMUNICACAO: frozenset(
        {
            Permission.EXERCISE_READ,
            Permission.COMMUNICATIONS_DRAFT,
        }
    ),
}


def has_permission(
    role: Role | str,
    permission: Permission | str,
    specialist_subrole: SpecialistSubrole | str | None = None,
) -> bool:
    try:
        normalized_role = Role(role)
        normalized_permission = Permission(permission)
    except ValueError:
        return False

    # Para Especialista, somente o subpapel define permissões; não há concessão pela matriz geral.
    if normalized_role is Role.ESPECIALISTA:
        if specialist_subrole is None:
            return False
        try:
            normalized_subrole = SpecialistSubrole(specialist_subrole)
        except ValueError:
            return False
        return normalized_permission in SPECIALIST_SUBROLE_PERMISSIONS[normalized_subrole]

    return normalized_permission in ROLE_PERMISSIONS[normalized_role]
