import unicodedata
from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.exercicio import AuditEvent
from app.models.usuario import LoginAttempt, User, UserSession
from app.schemas.usuario import (
    UserAdminCreate,
    UserAdminUpdate,
    UserRoleUpdate,
)
from app.services.auth_service import normalized_email, validate_password
from app.utils.enums import Role


def list_users(db: Session) -> list[User]:
    return list(db.scalars(select(User).order_by(User.full_name, User.id)))


def create_user(db: Session, data: UserAdminCreate, actor_id: int) -> User:
    email = normalized_email(str(data.email))
    full_name = unicodedata.normalize("NFKC", data.full_name).strip()
    if len(full_name) < 2:
        raise HTTPException(status_code=422, detail="Informe o nome completo.")
    if db.scalar(select(User.id).where(User.email == email)) is not None:
        raise HTTPException(status_code=409, detail="Já existe uma conta com este e-mail.")

    password = validate_password(data.password, email, full_name)
    user = User(
        email=email,
        full_name=full_name,
        hashed_password=hash_password(password),
        role=data.role.value,
        specialist_subrole=(
            data.specialist_subrole.value if data.specialist_subrole else None
        ),
        exercise_role=data.exercise_role,
        is_active=True,
    )
    db.add(user)
    db.flush()
    _audit(
        db,
        actor_id,
        "user.create",
        user.id,
        {"role": user.role, "specialist_subrole": user.specialist_subrole},
    )
    db.commit()
    db.refresh(user)
    return user


def update_user(db: Session, user_id: int, data: UserAdminUpdate, actor_id: int) -> User:
    user = _get_user(db, user_id)
    supplied_fields = data.model_fields_set
    changed_fields: list[str] = []

    if "email" in supplied_fields:
        if data.email is None:
            raise HTTPException(status_code=422, detail="O e-mail não pode ser nulo.")
        email = normalized_email(str(data.email))
        if (
            user.role == Role.DEMO_TOTAL.value
            and email != "teste@ponte-saude.com.br"
        ):
            raise HTTPException(
                status_code=422,
                detail="O e-mail da conta de demonstração total não pode ser alterado.",
            )
        existing_id = db.scalar(
            select(User.id).where(User.email == email, User.id != user_id)
        )
        if existing_id is not None:
            raise HTTPException(status_code=409, detail="Já existe uma conta com este e-mail.")
        user.email = email
        changed_fields.append("email")

    if "full_name" in supplied_fields:
        if data.full_name is None:
            raise HTTPException(status_code=422, detail="O nome não pode ser nulo.")
        full_name = unicodedata.normalize("NFKC", data.full_name).strip()
        if len(full_name) < 2:
            raise HTTPException(status_code=422, detail="Informe o nome completo.")
        user.full_name = full_name
        changed_fields.append("full_name")

    if "exercise_role" in supplied_fields:
        user.exercise_role = data.exercise_role
        changed_fields.append("exercise_role")

    if "password" in supplied_fields:
        if data.password is None:
            raise HTTPException(status_code=422, detail="A senha não pode ser nula.")
        password = validate_password(
            data.password,
            user.email,
            user.full_name,
        )
        user.hashed_password = hash_password(password)
        login_attempt = db.get(LoginAttempt, user.email)
        if login_attempt is not None:
            db.delete(login_attempt)
        _revoke_user_sessions(db, user.id)
        changed_fields.append("password")

    if not changed_fields:
        raise HTTPException(status_code=422, detail="Informe ao menos um campo para atualizar.")
    _audit(db, actor_id, "user.update", user.id, {"changed_fields": changed_fields})
    db.commit()
    db.refresh(user)
    return user


def assign_role(
    db: Session,
    user_id: int,
    data: UserRoleUpdate,
    actor_id: int,
) -> User:
    user = _get_user(db, user_id)
    new_role = data.role.value
    new_subrole = data.specialist_subrole.value if data.specialist_subrole else None
    if (
        new_role == Role.DEMO_TOTAL.value
        and user.email != "teste@ponte-saude.com.br"
    ):
        raise HTTPException(
            status_code=422,
            detail="O perfil de demonstração total só pode ser atribuído à conta de teste autorizada.",
        )
    if user.id == actor_id and (
        new_role != user.role or new_subrole != user.specialist_subrole
    ):
        raise HTTPException(
            status_code=409,
            detail="Use outra conta Administrador para alterar o próprio perfil.",
        )
    if user.role == Role.ADMIN.value and user.is_active and new_role != Role.ADMIN.value:
        _ensure_another_active_admin(db, user.id)
    if new_role != user.role or new_subrole != user.specialist_subrole:
        _revoke_user_sessions(db, user.id)
    user.role = new_role
    user.specialist_subrole = new_subrole
    _audit(
        db,
        actor_id,
        "user.role.assign",
        user.id,
        {"role": user.role, "specialist_subrole": user.specialist_subrole},
    )
    db.commit()
    db.refresh(user)
    return user


def set_user_active(
    db: Session,
    user_id: int,
    is_active: bool,
    actor_id: int,
) -> User:
    user = _get_user(db, user_id)
    if user.is_active == is_active:
        return user
    if user.id == actor_id and not is_active:
        raise HTTPException(
            status_code=409,
            detail="Use outra conta Administrador para desativar este acesso.",
        )
    if not is_active and user.role == Role.ADMIN.value:
        _ensure_another_active_admin(db, user.id)

    user.is_active = is_active
    if not is_active:
        _revoke_user_sessions(db, user.id)
    _audit(db, actor_id, "user.activate" if is_active else "user.deactivate", user.id)
    db.commit()
    db.refresh(user)
    return user


def _get_user(db: Session, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="Usuário não encontrado.")
    return user


def _ensure_another_active_admin(db: Session, current_user_id: int) -> None:
    active_admin_ids = db.scalars(
        select(User.id)
        .where(
            User.role == Role.ADMIN.value,
            User.is_active.is_(True),
        )
        .order_by(User.id)
        .with_for_update()
    )
    if not any(admin_id != current_user_id for admin_id in active_admin_ids):
        raise HTTPException(
            status_code=409,
            detail="Não é possível remover ou desativar o último administrador ativo.",
        )


def _revoke_user_sessions(db: Session, user_id: int) -> None:
    now = datetime.now(timezone.utc)
    db.execute(
        update(UserSession)
        .where(UserSession.user_id == user_id, UserSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )
def _audit(
    db: Session,
    actor_id: int,
    action: str,
    user_id: int,
    details: dict | None = None,
) -> None:
    db.add(
        AuditEvent(
            actor_id=actor_id,
            action=action,
            resource_type="user",
            resource_id=str(user_id),
            details=details or {},
        )
    )
