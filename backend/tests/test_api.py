from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import get_settings
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app import models  # noqa: F401
from app.models.agendamento import Appointment
from app.models.contingencia import ContingencyRequest
from app.models.exercicio import AuditEvent, EvidenceFile, ExerciseLog, ExerciseRun
from app.models.paciente import Patient
from app.models.usuario import User
from app.core.security import password_hash
from app.utils.enums import Role, SpecialistSubrole


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Generator[TestClient, None, None]:
    monkeypatch.setenv("JWT_SECRET_KEY", "local-test-secret-that-is-long-enough-123456")
    get_settings.cache_clear()

    engine = create_engine(
        "sqlite+pysqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    test_sessions = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    app.state.test_session_factory = test_sessions

    def override_get_db() -> Generator[Session, None, None]:
        db = test_sessions()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    del app.state.test_session_factory
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    get_settings.cache_clear()


def admin_headers(client: TestClient) -> dict[str, str]:
    session_factory = client.app.state.test_session_factory
    with session_factory() as db:
        admin = db.query(User).filter(User.email == "admin@example.com").first()
        if admin is None:
            db.add(
                User(
                    email="admin@example.com",
                    full_name="Admin de Teste",
                    hashed_password=password_hash.hash("Admin de teste senha segura 8821"),
                    role=Role.ADMIN.value,
                    specialist_subrole=None,
                    exercise_role="ir_lead",
                    is_active=True,
                )
            )
            db.commit()
    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "admin@example.com",
            "password": "Admin de teste senha segura 8821",
        },
    )
    assert login.status_code == 200, login.text
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def register(client: TestClient, email: str = "ana@example.com") -> dict:
    headers = admin_headers(client)
    response = client.post(
        "/api/v1/usuarios/",
        json={
            "email": email,
            "full_name": "Ana Silva",
            "password": "Jardim verde janela azul 42",
            "role": Role.CONSULTA.value,
            "exercise_role": "ir_lead",
        },
        headers=headers,
    )
    assert response.status_code == 201, response.text
    created_user = response.json()
    login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "Jardim verde janela azul 42"},
    )
    assert login.status_code == 200, login.text
    return {"user": created_user, "access_token": login.json()["access_token"]}


def assign_role(
    client: TestClient,
    user_id: int,
    role: Role,
    specialist_subrole: SpecialistSubrole | None = None,
) -> None:
    session_factory = client.app.state.test_session_factory
    with session_factory() as db:
        user = db.get(User, user_id)
        assert user is not None
        user.role = role.value
        user.specialist_subrole = (
            specialist_subrole.value if specialist_subrole is not None else None
        )
        db.commit()


def test_health_check(client: TestClient) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_login_uses_password_only_and_mfa_endpoint_is_removed(
    client: TestClient,
) -> None:
    account = register(client, "password-only@example.com")
    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "password-only@example.com",
            "password": "Jardim verde janela azul 42",
        },
    )

    assert login.status_code == 200
    assert login.json()["access_token"]
    assert "mfa_required" not in login.json()
    assert "mfa_active" not in login.json()["user"]
    assert account["user"]["is_active"] is True
    assert client.post(
        "/api/v1/auth/mfa/verify",
        json={"challenge_id": "unused", "code": "123456"},
    ).status_code == 404


def test_initial_fictional_scenario_is_persisted_in_database(
    client: TestClient,
) -> None:
    account = register(client)
    headers = {"Authorization": f"Bearer {account['access_token']}"}

    response = client.get("/api/v1/exercicios/estado", headers=headers)
    assert response.status_code == 200
    assert response.json()["rodadaAtual"] == 0

    with client.app.state.test_session_factory() as db:
        run = db.query(ExerciseRun).one()
        assert run.is_current is True
        assert db.query(Patient).count() > 0
        assert db.query(Appointment).filter_by(exercise_run_id=run.id).count() > 0
        assert (
            db.query(ContingencyRequest)
            .filter_by(exercise_run_id=run.id)
            .count()
            > 0
        )
        assert db.query(ExerciseLog).filter_by(exercise_run_id=run.id).count() > 0


def test_registration_login_session_and_logout(client: TestClient) -> None:
    public_registration = client.post(
        "/api/v1/auth/register",
        json={
            "email": "public@example.com",
            "full_name": "Usuário Público",
            "password": "Jardim verde janela azul 42",
            "exercise_role": "ir_lead",
        },
    )
    assert public_registration.status_code == 403

    registered = register(client)
    assert registered["user"]["role"] == Role.CONSULTA.value
    assert registered["user"]["specialist_subrole"] is None
    assert registered["access_token"]

    headers = {"Authorization": f"Bearer {registered['access_token']}"}
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 200
    assert client.get("/api/v1/exercicios/estado", headers=headers).status_code == 200

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "ANA@example.com", "password": "Jardim verde janela azul 42"},
    )
    assert login.status_code == 200
    assert login.json()["user"]["email"] == "ana@example.com"

    assert client.post("/api/v1/auth/logout", headers=headers).status_code == 204
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 401


def test_exercise_role_can_be_omitted_and_cleared(client: TestClient) -> None:
    headers = admin_headers(client)
    created = client.post(
        "/api/v1/usuarios/",
        json={
            "email": "no-exercise-role@example.com",
            "full_name": "Usuário sem Papel no Exercício",
            "password": "Jardim verde janela azul 42",
            "role": Role.CONSULTA.value,
        },
        headers=headers,
    )
    assert created.status_code == 201, created.text
    assert created.json()["exercise_role"] is None

    updated = client.patch(
        f"/api/v1/usuarios/{created.json()['id']}",
        json={"exercise_role": None},
        headers=headers,
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["exercise_role"] is None


def test_facilitator_can_log_in_and_start_without_exercise_role(
    client: TestClient,
) -> None:
    headers = admin_headers(client)
    password = "Jardim verde janela azul 42"
    created = client.post(
        "/api/v1/usuarios/",
        json={
            "email": "facilitator-login@example.com",
            "full_name": "Facilitador de Teste",
            "password": password,
            "role": Role.FACILITADOR.value,
        },
        headers=headers,
    )
    assert created.status_code == 201, created.text
    assert created.json()["exercise_role"] is None

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "facilitator-login@example.com", "password": password},
    )
    assert login.status_code == 200, login.text
    facilitator_headers = {
        "Authorization": f"Bearer {login.json()['access_token']}"
    }

    initial_state = client.get(
        "/api/v1/exercicios/estado",
        headers=facilitator_headers,
    )
    assert initial_state.status_code == 200, initial_state.text
    assert initial_state.json()["linhaTempo"][0]["horarioSimulado"] == "07h30"

    started = client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "advance_round", "payload": {"rodada": 1}},
        headers=facilitator_headers,
    )
    assert started.status_code == 200, started.text
    assert started.json()["rodadaAtual"] == 1
    timeline = started.json()["linhaTempo"]
    assert any(
        event["id"] == "TL-ROUND-1" and event["horarioSimulado"] == "08h00 (T+0)"
        for event in timeline
    )
    assert any(
        event["id"] == "TL-ROUND-1-1" and event["horarioSimulado"] == "07h58"
        for event in timeline
    )
    expected_round_times = (
        (2, "08h30 (T+30min)", "08h17"),
        (3, "09h15 (T+1h15)", "09h12"),
        (4, "11h00 (T+3h)", "10h52"),
    )
    for round_number, expected_time, first_event_time in expected_round_times:
        advanced = client.post(
            "/api/v1/exercicios/acoes",
            json={"action": "advance_round", "payload": {"rodada": round_number}},
            headers=facilitator_headers,
        )
        assert advanced.status_code == 200, advanced.text
        assert any(
            event["id"] == f"TL-ROUND-{round_number}"
            and event["horarioSimulado"] == expected_time
            for event in advanced.json()["linhaTempo"]
        )
        assert any(
            event["id"] == f"TL-ROUND-{round_number}-1"
            and event["horarioSimulado"] == first_event_time
            for event in advanced.json()["linhaTempo"]
        )
    final_state = advanced.json()
    timeline_times = [
        event["horarioSimulado"][:5] for event in final_state["linhaTempo"]
    ]
    assert timeline_times == sorted(timeline_times)
    assert any(
        event["horarioSimulado"] == "08h32"
        and event["titulo"] == "Bloqueio SMB realizado com atraso"
        for event in final_state["linhaTempo"]
    )
    assert any(
        event["horarioSimulado"] == "11h00"
        and "T+3h" in event["descricao"]
        for event in final_state["linhaTempo"]
    )


def test_authenticated_password_change_enforces_policy_and_revokes_other_sessions(
    client: TestClient,
) -> None:
    account = register(client, "password-change@example.com")
    current_headers = {
        "Authorization": f"Bearer {account['access_token']}"
    }
    second_login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "password-change@example.com",
            "password": "Jardim verde janela azul 42",
        },
    )
    assert second_login.status_code == 200
    second_headers = {
        "Authorization": f"Bearer {second_login.json()['access_token']}"
    }

    weak_password = client.post(
        "/api/v1/auth/password/change",
        json={
            "current_password": "Jardim verde janela azul 42",
            "new_password": "Ponte Saude protegida 2026",
        },
        headers=current_headers,
    )
    assert weak_password.status_code == 422

    predictable_password = client.post(
        "/api/v1/auth/password/change",
        json={
            "current_password": "Jardim verde janela azul 42",
            "new_password": "ABCDEFGhijklmnop 234",
        },
        headers=current_headers,
    )
    assert predictable_password.status_code == 422

    reused_password = client.post(
        "/api/v1/auth/password/change",
        json={
            "current_password": "Jardim verde janela azul 42",
            "new_password": "Jardim verde janela azul 42",
        },
        headers=current_headers,
    )
    assert reused_password.status_code == 422

    changed = client.post(
        "/api/v1/auth/password/change",
        json={
            "current_password": "Jardim verde janela azul 42",
            "new_password": "Mosaico azul rios verdes 734",
        },
        headers=current_headers,
    )
    assert changed.status_code == 204
    assert client.get("/api/v1/auth/me", headers=current_headers).status_code == 200
    assert client.get("/api/v1/auth/me", headers=second_headers).status_code == 401
    assert client.post(
        "/api/v1/auth/login",
        json={
            "email": "password-change@example.com",
            "password": "Jardim verde janela azul 42",
        },
    ).status_code == 401
    assert client.post(
        "/api/v1/auth/login",
        json={
            "email": "password-change@example.com",
            "password": "Mosaico azul rios verdes 734",
        },
    ).status_code == 200


def test_api_requires_authentication_and_rejects_bad_password(client: TestClient) -> None:
    assert client.get("/api/v1/exercicios/estado").status_code == 401
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "bad@example.com",
            "full_name": "Bad User",
            "password": "123",
            "exercise_role": "ir_lead",
        },
    )
    assert response.status_code == 403
    unknown_login = client.post(
        "/api/v1/auth/login",
        json={"email": "unknown@example.com", "password": "Jardim verde janela azul 42"},
    )
    assert unknown_login.status_code == 401


def test_admin_provisions_accounts_assigns_roles_and_deactivates_access(
    client: TestClient,
) -> None:
    administrator = admin_headers(client)
    ordinary_user = register(client, "ordinary@example.com")
    ordinary_headers = {"Authorization": f"Bearer {ordinary_user['access_token']}"}
    assert client.get(
        "/api/v1/usuarios/",
        headers=ordinary_headers,
    ).status_code == 403
    assert client.post(
        "/api/v1/usuarios/",
        json={
            "email": "forbidden@example.com",
            "full_name": "Acesso Negado",
            "password": "Jardim verde janela azul 42",
        },
        headers=ordinary_headers,
    ).status_code == 403

    invalid_specialist = client.post(
        "/api/v1/usuarios/",
        json={
            "email": "specialist@example.com",
            "full_name": "Especialista Teste",
            "password": "Jardim verde janela azul 42",
            "role": Role.ESPECIALISTA.value,
        },
        headers=administrator,
    )
    assert invalid_specialist.status_code == 422

    created = client.post(
        "/api/v1/usuarios/",
        json={
            "email": "specialist@example.com",
            "full_name": "Especialista Teste",
            "password": "Jardim verde janela azul 42",
            "role": Role.ESPECIALISTA.value,
            "specialist_subrole": SpecialistSubrole.DPO.value,
            "exercise_role": "grc",
        },
        headers=administrator,
    )
    assert created.status_code == 201, created.text
    user = created.json()
    assert user["role"] == Role.ESPECIALISTA.value
    assert user["specialist_subrole"] == SpecialistSubrole.DPO.value
    assert user["is_active"] is True
    assert "password" not in user
    assert "hashed_password" not in user

    specialist_login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "specialist@example.com",
            "password": "Jardim verde janela azul 42",
        },
    )
    assert specialist_login.status_code == 200
    specialist_headers = {
        "Authorization": f"Bearer {specialist_login.json()['access_token']}"
    }

    assigned = client.patch(
        f"/api/v1/usuarios/{user['id']}/perfil",
        json={"role": Role.FACILITADOR.value, "specialist_subrole": None},
        headers=administrator,
    )
    assert assigned.status_code == 200
    assert assigned.json()["role"] == Role.FACILITADOR.value
    assert assigned.json()["specialist_subrole"] is None
    assert client.get(
        "/api/v1/auth/me",
        headers=specialist_headers,
    ).status_code == 401

    provisioned_login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "specialist@example.com",
            "password": "Jardim verde janela azul 42",
        },
    )
    assert provisioned_login.status_code == 200
    provisioned_headers = {
        "Authorization": f"Bearer {provisioned_login.json()['access_token']}"
    }
    new_password = "Montanha dourada caminho claro 936"
    password_reset = client.patch(
        f"/api/v1/usuarios/{user['id']}",
        json={"password": new_password},
        headers=administrator,
    )
    assert password_reset.status_code == 200, password_reset.text
    assert client.get("/api/v1/auth/me", headers=provisioned_headers).status_code == 401
    assert client.post(
        "/api/v1/auth/login",
        json={
            "email": "specialist@example.com",
            "password": "Jardim verde janela azul 42",
        },
    ).status_code == 401
    provisioned_login = client.post(
        "/api/v1/auth/login",
        json={"email": "specialist@example.com", "password": new_password},
    )
    assert provisioned_login.status_code == 200
    provisioned_headers = {
        "Authorization": f"Bearer {provisioned_login.json()['access_token']}"
    }
    with client.app.state.test_session_factory() as db:
        password_updates = (
            db.query(AuditEvent)
            .filter(
                AuditEvent.action == "user.update",
                AuditEvent.resource_id == str(user["id"]),
            )
            .all()
        )
        assert password_updates
        assert all(
            new_password not in str(event.details) for event in password_updates
        )

    deactivated = client.patch(
        f"/api/v1/usuarios/{user['id']}/status",
        json={"is_active": False},
        headers=administrator,
    )
    assert deactivated.status_code == 200
    assert deactivated.json()["is_active"] is False
    assert client.get("/api/v1/auth/me", headers=provisioned_headers).status_code == 401
    assert client.post(
        "/api/v1/auth/login",
        json={
            "email": "specialist@example.com",
            "password": "Jardim verde janela azul 42",
        },
    ).status_code == 401
    reactivated = client.patch(
        f"/api/v1/usuarios/{user['id']}/status",
        json={"is_active": True},
        headers=administrator,
    )
    assert reactivated.status_code == 200
    assert client.post(
        "/api/v1/auth/login",
        json={
            "email": "specialist@example.com",
            "password": new_password,
        },
    ).status_code == 200


def test_last_active_admin_cannot_be_deactivated(client: TestClient) -> None:
    administrator = admin_headers(client)
    current_user = client.get("/api/v1/auth/me", headers=administrator)
    assert current_user.status_code == 200
    response = client.patch(
        f"/api/v1/usuarios/{current_user.json()['id']}/status",
        json={"is_active": False},
        headers=administrator,
    )
    assert response.status_code == 409
    role_change = client.patch(
        f"/api/v1/usuarios/{current_user.json()['id']}/perfil",
        json={"role": Role.CONSULTA.value, "specialist_subrole": None},
        headers=administrator,
    )
    assert role_change.status_code == 409


def test_bootstrap_admin_creates_the_first_administrator(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app import cli

    monkeypatch.setattr(cli, "SessionLocal", client.app.state.test_session_factory)
    answers = iter(["bootstrap@example.com", "Admin Bootstrap"])
    passwords = iter(
        ["Jardim verde janela azul 42", "Jardim verde janela azul 42"]
    )
    monkeypatch.setattr("builtins.input", lambda _prompt: next(answers))
    monkeypatch.setattr(cli.getpass, "getpass", lambda _prompt: next(passwords))

    assert cli.bootstrap_admin() == 0
    with client.app.state.test_session_factory() as db:
        admin = db.query(User).filter(User.email == "bootstrap@example.com").one()
        assert admin.role == Role.ADMIN.value
        assert admin.is_active is True
        assert password_hash.verify(
            "Jardim verde janela azul 42", admin.hashed_password
        )


def test_appointment_conflicts_are_checked_by_api(client: TestClient) -> None:
    account = register(client)
    assign_role(
        client,
        account["user"]["id"],
        Role.ESPECIALISTA,
        SpecialistSubrole.ATENDIMENTO,
    )
    headers = {"Authorization": f"Bearer {account['access_token']}"}
    appointment = {
        "pacienteId": "PAC-6001",
        "pacienteIniciais": "T.S.",
        "exame": "Ressonância Magnética",
        "unidade": "Unidade Centro",
        "data": "2026-12-10",
        "horario": "14:30",
        "prioridade": "Rotina",
    }
    patient = client.post(
        "/api/v1/pacientes/",
        json={"pacienteId": "PAC-6001", "pacienteIniciais": "T.S."},
        headers=headers,
    )
    assert patient.status_code == 201, patient.text

    created = client.post("/api/v1/agendamentos/", json=appointment, headers=headers)
    assert created.status_code == 201, created.text
    assert created.json()["item"]["id"].startswith("AGD-")
    assert created.json()["item"]["data"] == appointment["data"]
    assert created.json()["item"]["horario"] == appointment["horario"]
    assert "state" not in created.json()

    duplicate = client.post("/api/v1/agendamentos/", json=appointment, headers=headers)
    assert duplicate.status_code == 409
    appointment_id = created.json()["item"]["id"]
    cancelled = client.patch(
        f"/api/v1/agendamentos/{appointment_id}",
        json={"statusReserva": "Cancelado"},
        headers=headers,
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["item"]["statusReserva"] == "Cancelado"
    assert client.post("/api/v1/agendamentos/", json=appointment, headers=headers).status_code == 201


def test_patient_registration_is_unique_and_role_protected(
    client: TestClient,
) -> None:
    attendance = register(client, "patient-attendance@example.com")
    assign_role(
        client,
        attendance["user"]["id"],
        Role.ESPECIALISTA,
        SpecialistSubrole.ATENDIMENTO,
    )
    attendance_headers = {
        "Authorization": f"Bearer {attendance['access_token']}"
    }
    patient_data = {
        "pacienteId": "MRN-TEST-100",
        "pacienteIniciais": "A.B.",
    }

    created = client.post(
        "/api/v1/pacientes/",
        json=patient_data,
        headers=attendance_headers,
    )
    assert created.status_code == 201, created.text
    patient_id = created.json()["id"]

    duplicate = client.post(
        "/api/v1/pacientes/",
        json=patient_data,
        headers=attendance_headers,
    )
    assert duplicate.status_code == 409

    found = client.get(
        "/api/v1/pacientes/?busca=MRN-TEST",
        headers=attendance_headers,
    )
    assert found.status_code == 200
    assert [patient["id"] for patient in found.json()] == [patient_id]

    updated = client.patch(
        f"/api/v1/pacientes/{patient_id}",
        json={"pacienteIniciais": "C.D."},
        headers=attendance_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["pacienteIniciais"] == "C.D."

    viewer = register(client, "patient-viewer@example.com")
    viewer_headers = {"Authorization": f"Bearer {viewer['access_token']}"}
    assert client.get(
        "/api/v1/pacientes/?busca=MRN-TEST",
        headers=viewer_headers,
    ).status_code == 403


def test_consulta_is_read_only_and_cannot_access_appointments(client: TestClient) -> None:
    account = register(client)
    headers = {"Authorization": f"Bearer {account['access_token']}"}

    exercise_state = client.get("/api/v1/exercicios/estado", headers=headers)
    assert exercise_state.status_code == 200
    assert "agendamentos" not in exercise_state.json()
    assert "filaContingencia" not in exercise_state.json()
    assert "logsAuditoria" not in exercise_state.json()
    assert "evidenciasIds" not in exercise_state.json()
    assert "acoesCorretivas" not in exercise_state.json()
    assert "decisoes" not in exercise_state.json()

    assert client.get("/api/v1/agendamentos/", headers=headers).status_code == 403
    assert client.post(
        "/api/v1/contingencia/",
        json={
            "pacienteId": "PAC-6002",
            "pacienteIniciais": "A.B.",
            "exame": "Tomografia Computadorizada",
            "unidade": "Unidade Centro",
            "data": "2026-12-10",
            "horario": "15:00",
            "prioridade": "Urgente",
            "responsavelPapel": "continuidade",
            "observacoes": "Teste.",
        },
        headers=headers,
    ).status_code == 403
    assert client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "advance_round", "payload": {"rodada": 2}},
        headers=headers,
    ).status_code == 403
    assert client.get("/api/v1/contingencia/", headers=headers).status_code == 403


def test_specialist_subroles_have_distinct_read_scopes(client: TestClient) -> None:
    account = register(client)
    headers = {"Authorization": f"Bearer {account['access_token']}"}

    assign_role(
        client,
        account["user"]["id"],
        Role.ESPECIALISTA,
        SpecialistSubrole.ATENDIMENTO,
    )
    limited_state = client.get("/api/v1/exercicios/estado", headers=headers)
    assert limited_state.status_code == 200
    assert set(limited_state.json()) == {
        "rodadaAtual", "servicos", "agendamentos", "filaContingencia"
    }
    assert client.get("/api/v1/agendamentos/", headers=headers).status_code == 200

    assign_role(
        client,
        account["user"]["id"],
        Role.ESPECIALISTA,
        SpecialistSubrole.DIRETOR_MEDICO,
    )
    medical_state = client.get("/api/v1/exercicios/estado", headers=headers)
    assert medical_state.status_code == 200
    assert "agendamentos" in medical_state.json()
    assert "filaContingencia" not in medical_state.json()
    assert client.get("/api/v1/contingencia/", headers=headers).status_code == 403


def test_only_documented_exercise_actions_are_authorized(client: TestClient) -> None:
    account = register(client)
    headers = {"Authorization": f"Bearer {account['access_token']}"}
    unsupported_generic_action = client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "create_appointment", "payload": {}},
        headers=headers,
    )
    assert unsupported_generic_action.status_code == 422

    assert client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "activate_contingency", "payload": {"ativar": True}},
        headers=headers,
    ).status_code == 403

    assign_role(client, account["user"]["id"], Role.GESTOR_CRISE)
    assert client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "advance_round", "payload": {"rodada": 1}},
        headers=headers,
    ).status_code == 403

    assign_role(client, account["user"]["id"], Role.FACILITADOR)
    advanced = client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "advance_round", "payload": {"rodada": 1}},
        headers=headers,
    )
    assert advanced.status_code == 200
    assign_role(client, account["user"]["id"], Role.GESTOR_CRISE)
    activated = client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "activate_contingency", "payload": {"ativar": True}},
        headers=headers,
    )
    assert activated.status_code == 200
    assert activated.json()["servicos"]["contingencia"] == "ativa"
    assert "filaContingencia" not in activated.json()

    assert client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "toggle_notifications", "payload": {"disponivel": True}},
        headers=headers,
    ).status_code == 403


def test_documented_contingency_flow_is_available_to_attendance(client: TestClient) -> None:
    manager = register(client, "gestora@example.com")
    attendance = register(client, "atendimento@example.com")
    assign_role(client, manager["user"]["id"], Role.GESTOR_CRISE)
    assign_role(
        client,
        attendance["user"]["id"],
        Role.ESPECIALISTA,
        SpecialistSubrole.ATENDIMENTO,
    )
    manager_headers = {"Authorization": f"Bearer {manager['access_token']}"}
    attendance_headers = {"Authorization": f"Bearer {attendance['access_token']}"}
    patient = client.post(
        "/api/v1/pacientes/",
        json={"pacienteId": "PAC-7001", "pacienteIniciais": "F.C."},
        headers=attendance_headers,
    )
    assert patient.status_code == 201, patient.text

    assert client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "advance_round", "payload": {"rodada": 1}},
        headers=manager_headers,
    ).status_code == 403
    facilitator = register(client, "facilitador@example.com")
    assign_role(client, facilitator["user"]["id"], Role.FACILITADOR)
    facilitator_headers = {"Authorization": f"Bearer {facilitator['access_token']}"}
    assert client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "advance_round", "payload": {"rodada": 2}},
        headers=facilitator_headers,
    ).status_code == 200
    assert client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "activate_contingency", "payload": {"ativar": True}},
        headers=manager_headers,
    ).status_code == 200

    created = client.post(
        "/api/v1/contingencia/",
        json={
            "pacienteId": "PAC-7001",
            "pacienteIniciais": "F.C.",
            "exame": "Tomografia Computadorizada",
            "unidade": "Unidade Centro",
            "data": "2026-12-10",
            "horario": "13:15",
            "prioridade": "Urgente",
            "responsavelPapel": "continuidade",
            "observacoes": "Solicitação simulada conforme o plano.",
        },
        headers=attendance_headers,
    )
    assert created.status_code == 201, created.text
    item_id = created.json()["item"]["id"]
    assert len(client.get(
        "/api/v1/contingencia/", headers=attendance_headers
    ).json()) == 3

    confirmed = client.post(
        f"/api/v1/contingencia/{item_id}/confirmar",
        headers=attendance_headers,
    )
    assert confirmed.status_code == 200
    row = next(
        item for item in confirmed.json()["state"]["filaContingencia"]
        if item["id"] == item_id
    )
    assert row["estadoReserva"] == "Confirmado com unidade"


def test_recovery_requires_all_documented_criteria_and_manager_approval(
    client: TestClient,
) -> None:
    manager = register(client, "lider@example.com")
    coordinator = register(client, "coordenador@example.com")
    facilitator = register(client, "facilitador-retomada@example.com")
    assign_role(client, manager["user"]["id"], Role.GESTOR_CRISE)
    assign_role(client, coordinator["user"]["id"], Role.COORDENADOR_TECNICO)
    assign_role(client, facilitator["user"]["id"], Role.FACILITADOR)
    manager_headers = {"Authorization": f"Bearer {manager['access_token']}"}
    coordinator_headers = {"Authorization": f"Bearer {coordinator['access_token']}"}
    facilitator_headers = {"Authorization": f"Bearer {facilitator['access_token']}"}

    assert client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "advance_round", "payload": {"rodada": 4}},
        headers=facilitator_headers,
    ).status_code == 200
    blocked = client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "validate_read_only", "payload": {}},
        headers=manager_headers,
    )
    assert blocked.status_code == 409

    criteria = [
        "vetor_fechado",
        "atacante_fora",
        "identidade_limpa",
        "evidencias_preservadas",
        "backup_verificado",
        "ambiente_novo",
        "monitoramento_ativo",
        "validacao_negocio",
    ]
    for criterion_id in criteria:
        response = client.post(
            "/api/v1/exercicios/acoes",
            json={
                "action": "set_recovery_criterion",
                "payload": {"criterionId": criterion_id, "concluido": True},
            },
            headers=coordinator_headers,
        )
        assert response.status_code == 200, response.text

    authorized = client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "validate_read_only", "payload": {}},
        headers=manager_headers,
    )
    assert authorized.status_code == 200
    assert authorized.json()["servicos"]["consulta"] == "somente_leitura"
    assert client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "advance_round", "payload": {"rodada": 3}},
        headers=facilitator_headers,
    ).status_code == 200
    revisited = client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "advance_round", "payload": {"rodada": 4}},
        headers=facilitator_headers,
    )
    assert revisited.status_code == 200
    assert revisited.json()["servicos"]["consulta"] == "somente_leitura"


def test_decision_is_recorded_with_simulated_time_and_approved_by_manager(
    client: TestClient,
) -> None:
    manager = register(client, "lider-decisao@example.com")
    coordinator = register(client, "coordenador-decisao@example.com")
    facilitator = register(client, "facilitador-decisao@example.com")
    assign_role(client, manager["user"]["id"], Role.GESTOR_CRISE)
    assign_role(client, coordinator["user"]["id"], Role.COORDENADOR_TECNICO)
    assign_role(client, facilitator["user"]["id"], Role.FACILITADOR)
    manager_headers = {"Authorization": f"Bearer {manager['access_token']}"}
    coordinator_headers = {"Authorization": f"Bearer {coordinator['access_token']}"}
    facilitator_headers = {"Authorization": f"Bearer {facilitator['access_token']}"}

    advanced = client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "advance_round", "payload": {"rodada": 1}},
        headers=facilitator_headers,
    )
    assert advanced.status_code == 200
    decision = client.post(
        "/api/v1/exercicios/acoes",
        json={
            "action": "save_decision",
            "payload": {
                "decisao": {
                    "rodada": 1,
                    "decisao": "Acionar o comitê e preservar evidências.",
                    "justificativa": "Há sinais decisivos em ativos críticos.",
                    "papelResponsavel": "soc_csirt",
                    "comunicacao": "Canal fora do domínio.",
                    "pendencias": "Acionar resposta externa.",
                }
            },
        },
        headers=coordinator_headers,
    )
    assert decision.status_code == 200, decision.text
    stored = decision.json()["decisoes"]["1"]
    assert stored["registradoEm"] == "08h00 (T+0)"
    assert stored["statusAprovacao"] == "pendente"

    approved = client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "approve_decision", "payload": {"rodada": 1}},
        headers=manager_headers,
    )
    assert approved.status_code == 200
    assert approved.json()["decisoes"]["1"]["statusAprovacao"] == "aprovada"


def test_permission_matrix_has_no_implicit_specialist_access() -> None:
    from app.utils.enums import Permission
    from app.utils.permissions import has_permission

    assert not has_permission(
        Role.ESPECIALISTA,
        Permission.EXERCISE_READ,
    )
    assert has_permission(
        Role.ESPECIALISTA,
        Permission.APPOINTMENTS_CREATE,
        SpecialistSubrole.ATENDIMENTO,
    )
    assert not has_permission(
        Role.ESPECIALISTA,
        Permission.APPOINTMENTS_CREATE,
        SpecialistSubrole.DPO,
    )
    assert not has_permission(
        Role.ADMIN,
        Permission.APPOINTMENTS_READ,
    )
    assert has_permission(
        Role.FACILITADOR,
        Permission.EXERCISE_FACILITATE,
    )
    assert not has_permission(
        Role.FACILITADOR,
        Permission.CONTINGENCY_ACTIVATE,
    )
    assert not has_permission(
        Role.FACILITADOR,
        Permission.DECISIONS_APPROVE,
    )


def test_demo_total_access_is_limited_to_the_test_account(
    client: TestClient,
) -> None:
    from app.utils.enums import Permission
    from app.utils.permissions import has_permission

    assert all(
        has_permission(Role.DEMO_TOTAL, permission)
        for permission in Permission
    )
    assert not has_permission(Role.ADMIN, Permission.EXERCISE_READ)
    assert not has_permission(Role.FACILITADOR, Permission.USERS_MANAGE)

    headers = admin_headers(client)
    denied = client.post(
        "/api/v1/usuarios/",
        json={
            "email": "other-demo@example.com",
            "full_name": "Outra Conta de Demonstração",
            "password": "Jardim verde janela azul 42",
            "role": Role.DEMO_TOTAL.value,
            "exercise_role": "ir_lead",
        },
        headers=headers,
    )
    assert denied.status_code == 422

    created = client.post(
        "/api/v1/usuarios/",
        json={
            "email": "teste@ponte-saude.com.br",
            "full_name": "Conta de Teste do Professor",
            "password": "Jardim verde janela azul 42",
            "role": Role.DEMO_TOTAL.value,
        },
        headers=headers,
    )
    assert created.status_code == 201, created.text
    assert created.json()["exercise_role"] is None
    user_id = created.json()["id"]
    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "teste@ponte-saude.com.br",
            "password": "Jardim verde janela azul 42",
        },
    )
    assert login.status_code == 200
    demo_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    assert client.get("/api/v1/usuarios/", headers=demo_headers).status_code == 200
    assert client.get(
        "/api/v1/exercicios/estado", headers=demo_headers
    ).status_code == 200
    assert client.get(
        "/api/v1/exercicios/logs", headers=demo_headers
    ).status_code == 200
    assert client.get(
        "/api/v1/agendamentos/", headers=demo_headers
    ).status_code == 200
    action = client.post(
        "/api/v1/exercicios/acoes",
        json={"action": "advance_round", "payload": {"rodada": 1}},
        headers=demo_headers,
    )
    assert action.status_code == 200, action.text
    dynamic_log = next(
        log
        for log in action.json()["logsAuditoria"]
        if log.get("origemDinamica")
    )
    assert dynamic_log["papeisRelacionados"] == []
    assert action.json()["linhaTempo"][-1]["papelRelacionado"] is None

    changed_email = client.patch(
        f"/api/v1/usuarios/{user_id}",
        json={"email": "other-demo@ponte-saude.com.br"},
        headers=demo_headers,
    )
    assert changed_email.status_code == 422

    another_user = client.post(
        "/api/v1/usuarios/",
        json={
            "email": "ordinary@example.com",
            "full_name": "Usuário Comum",
            "password": "Jardim verde janela azul 42",
            "role": Role.CONSULTA.value,
            "exercise_role": "grc",
        },
        headers=demo_headers,
    )
    assert another_user.status_code == 201
    elevated = client.patch(
        f"/api/v1/usuarios/{another_user.json()['id']}/perfil",
        json={"role": Role.DEMO_TOTAL.value, "specialist_subrole": None},
        headers=demo_headers,
    )
    assert elevated.status_code == 422


def test_evidence_upload_download_and_permission_checks(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    monkeypatch.setenv("EVIDENCE_STORAGE_DIR", str(tmp_path))
    get_settings.cache_clear()
    coordinator = register(client, "evidence-coordinator@example.com")
    assign_role(client, coordinator["user"]["id"], Role.COORDENADOR_TECNICO)
    coordinator_headers = {
        "Authorization": f"Bearer {coordinator['access_token']}"
    }

    assert client.get(
        "/api/v1/exercicios/estado",
        headers=coordinator_headers,
    ).status_code == 200
    with client.app.state.test_session_factory() as db:
        run = db.query(ExerciseRun).filter(ExerciseRun.is_current.is_(True)).one()
        run.current_round = 1
        db.commit()

    logs_response = client.get(
        "/api/v1/exercicios/logs",
        headers=coordinator_headers,
    )
    assert logs_response.status_code == 200
    log_id = logs_response.json()[0]["id"]

    uploaded = client.post(
        f"/api/v1/exercicios/logs/{log_id}/evidencias",
        files={"file": ("captura.txt", b"evidencia simulada", "text/plain")},
        headers=coordinator_headers,
    )
    assert uploaded.status_code == 201, uploaded.text
    metadata = uploaded.json()
    assert metadata["nome"] == "captura.txt"
    assert metadata["sha256"]
    assert metadata["tamanho"] == len(b"evidencia simulada")

    listed_logs = client.get(
        "/api/v1/exercicios/logs",
        headers=coordinator_headers,
    ).json()
    uploaded_log = next(item for item in listed_logs if item["id"] == log_id)
    assert uploaded_log["evidenciaPreservada"] is True
    assert uploaded_log["anexos"][0]["id"] == metadata["id"]

    downloaded = client.get(
        f"/api/v1{metadata['downloadUrl']}",
        headers=coordinator_headers,
    )
    assert downloaded.status_code == 200
    assert downloaded.content == b"evidencia simulada"

    (tmp_path / f"{metadata['id']}.txt").write_bytes(b"arquivo alterado")
    tampered_download = client.get(
        f"/api/v1{metadata['downloadUrl']}",
        headers=coordinator_headers,
    )
    assert tampered_download.status_code == 503

    unsupported = client.post(
        f"/api/v1/exercicios/logs/{log_id}/evidencias",
        files={"file": ("payload.exe", b"not allowed", "application/octet-stream")},
        headers=coordinator_headers,
    )
    assert unsupported.status_code == 415

    reader = register(client, "evidence-reader@example.com")
    reader_headers = {"Authorization": f"Bearer {reader['access_token']}"}
    assert client.post(
        f"/api/v1/exercicios/logs/{log_id}/evidencias",
        files={"file": ("captura.txt", b"sem permissao", "text/plain")},
        headers=reader_headers,
    ).status_code == 403
    assert client.get(
        f"/api/v1{metadata['downloadUrl']}",
        headers=reader_headers,
    ).status_code == 403

    with client.app.state.test_session_factory() as db:
        assert db.query(EvidenceFile).count() == 1
        actions = {
            event.action
            for event in db.query(AuditEvent).all()
            if event.resource_id == metadata["id"]
        }
        assert actions == {
            "evidence.upload",
            "evidence.download",
            "evidence.integrity_failure",
        }
