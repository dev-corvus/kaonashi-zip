import getpass
import sys
from datetime import datetime, timezone

from fastapi import HTTPException
from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy import select, update

from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.exercicio import AuditEvent
from app.models.usuario import LoginAttempt, User, UserSession
from app.services.auth_service import normalized_email, validate_password
from app.utils.enums import Role


def bootstrap_admin() -> int:
    settings = get_settings()
    if len(settings.jwt_secret_key) < 32 or "substitua" in settings.jwt_secret_key.lower():
        print("Configure JWT_SECRET_KEY com ao menos 32 caracteres aleatórios no .env.")
        return 1

    try:
        email = normalized_email(
            TypeAdapter(EmailStr).validate_python(input("E-mail do administrador: ").strip())
        )
    except ValidationError:
        print("Informe um endereço de e-mail válido.")
        return 1

    full_name = input("Nome completo: ").strip()
    if len(full_name) < 2:
        print("Informe o nome completo.")
        return 1
    password = getpass.getpass("Senha inicial (mínimo de 15 caracteres): ")
    confirmation = getpass.getpass("Confirme a senha: ")
    if password != confirmation:
        print("As senhas não conferem.")
        return 1
    try:
        normalized_password = validate_password(password, email, full_name)
    except HTTPException as error:
        print(str(error.detail))
        return 1

    with SessionLocal.begin() as db:
        active_admin_id = db.scalar(
            select(User.id)
            .where(User.role == Role.ADMIN.value, User.is_active.is_(True))
            .limit(1)
        )
        if active_admin_id is not None:
            print("Já existe um Administrador ativo. Use a gestão de usuários da aplicação.")
            return 1

        user = db.scalar(select(User).where(User.email == email))
        if user is None:
            user = User(
                email=email,
                full_name=full_name,
                hashed_password=hash_password(normalized_password),
                role=Role.ADMIN.value,
                specialist_subrole=None,
                exercise_role="ir_lead",
                is_active=True,
            )
            db.add(user)
            db.flush()
        else:
            user.full_name = full_name
            user.hashed_password = hash_password(normalized_password)
            user.role = Role.ADMIN.value
            user.specialist_subrole = None
            user.is_active = True
            login_attempt = db.get(LoginAttempt, user.email)
            if login_attempt is not None:
                db.delete(login_attempt)
            now = datetime.now(timezone.utc)
            db.execute(
                update(UserSession)
                .where(UserSession.user_id == user.id, UserSession.revoked_at.is_(None))
                .values(revoked_at=now)
            )
        db.add(
            AuditEvent(
                actor_id=user.id,
                action="user.bootstrap_admin",
                resource_type="user",
                resource_id=str(user.id),
                details={"role": Role.ADMIN.value},
            )
        )

    print("Administrador inicial criado/ativado. Entre pela tela de login.")
    return 0


def main() -> None:
    if len(sys.argv) != 2 or sys.argv[1] != "bootstrap-admin":
        print("Uso: python -m app.cli bootstrap-admin")
        raise SystemExit(2)
    raise SystemExit(bootstrap_admin())


if __name__ == "__main__":
    main()
