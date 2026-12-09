import re
import unicodedata
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import create_access_token, hash_password, verify_password
from app.models.exercicio import AuditEvent
from app.models.usuario import LoginAttempt, User, UserSession
from app.schemas.auth import UserLogin, UserPublic

COMMON_PASSWORDS = {
    "12345678",
    "123456789",
    "1234567890",
    "123456789012345",
    "1234567890123456",
    "password",
    "password1",
    "password123",
    "password123456",
    "qwertyuiop",
    "qwerty123",
    "qwerty123456",
    "letmein123",
    "welcome123",
    "welcome12345",
    "admin123",
    "admin1234",
    "admin123456",
    "administrator",
    "administrador",
    "iloveyou",
    "iloveyou123",
    "sunshine123",
    "princess123",
    "football123",
    "monkey123",
    "dragon123",
    "master123",
    "passw0rd",
    "p@ssw0rd",
    "trustno1",
    "correcthorsebatterystaple",
    "senhaforte",
    "senha123",
    "senha1234",
    "senha12345",
    "senha123456",
    "senha12345678",
    "mudar123",
    "mudar123456",
    "trocar123",
    "brasil123",
    "brasil123456",
    "saopaulo123",
    "hospital123",
    "cybersecurity",
    "cybersecurity123",
    "seguranca123",
    "acesso123456",
    "00000000",
    "000000000000000",
    "11111111",
    "111111111111111",
    "99999999",
    "abcdefgh",
    "abcdefghij",
}

KNOWN_SEQUENCES = (
    "01234567890",
    "09876543210",
    "abcdefghijklmnopqrstuvwxyz",
    "zyxwvutsrqponmlkjihgfedcba",
    "qwertyuiopasdfghjklzxcvbnm",
    "mnbvcxzlkjhgfdsapoiuytrewq",
    "qwertyuiop",
    "asdfghjkl",
    "zxcvbnm",
)

SYSTEM_TERMS = (
    "pontesaude",
    "ponte saude",
    "kaonashi",
    "chihiro",
    "spiritedaway",
    "einstein",
    "bootcamp",
)


def normalized_email(email: str) -> str:
    return unicodedata.normalize("NFKC", email).strip().lower()


def _password_user_terms(email: str, full_name: str) -> set[str]:
    terms: set[str] = set()
    normalized_user_email = unicodedata.normalize("NFKC", email).strip().lower()
    if "@" in normalized_user_email:
        local, domain = normalized_user_email.split("@", 1)
        if len(local) >= 3:
            terms.add(local)
            terms.update(part for part in re.split(r"[._+-]", local) if len(part) >= 3)
        domain_base = domain.split(".", 1)[0]
        if len(domain_base) >= 3:
            terms.add(domain_base)

    normalized_name = unicodedata.normalize("NFKC", full_name).strip().lower()
    terms.update(part for part in normalized_name.split() if len(part) >= 3)
    return terms


def _contains_predictable_sequence(password: str) -> bool:
    compact = re.sub(r"\s+", "", password)
    if not compact:
        return False
    if re.search(r"(.)\1{4,}", compact, flags=re.DOTALL):
        return True
    if len(compact) >= 6 and len(set(compact)) <= 2:
        return True
    return any(
        sequence[index : index + 5] in compact
        for sequence in KNOWN_SEQUENCES
        for index in range(len(sequence) - 4)
    )


def validate_password(password: str, email: str, full_name: str) -> str:
    # A política combina normalização Unicode com bloqueios de senhas comuns,
    # sequências previsíveis e termos ligados à conta ou ao sistema.
    normalized = unicodedata.normalize("NFKC", password)
    length = len(normalized)
    minimum = 15
    if length < minimum or length > 128:
        raise HTTPException(
            status_code=422,
            detail=f"A senha deve ter entre {minimum} e 128 caracteres.",
        )
    if any(unicodedata.category(char) == "Cc" for char in normalized):
        raise HTTPException(status_code=422, detail="Caracteres de controle não são permitidos.")
    lowered = normalized.lower()
    compact = re.sub(r"\s+", "", lowered)
    if lowered in COMMON_PASSWORDS or compact in COMMON_PASSWORDS:
        raise HTTPException(status_code=422, detail="Escolha uma senha menos comum.")
    if _contains_predictable_sequence(lowered):
        raise HTTPException(
            status_code=422,
            detail="Evite sequências previsíveis ou repetições longas.",
        )
    if any(
        term in lowered or term in compact
        for term in _password_user_terms(email, full_name)
    ):
        raise HTTPException(
            status_code=422, detail="A senha não deve conter partes do nome ou e-mail."
        )
    if any(
        term in lowered or re.sub(r"\s+", "", term) in compact
        for term in SYSTEM_TERMS
    ):
        raise HTTPException(
            status_code=422,
            detail="Evite termos específicos do sistema ou do exercício.",
        )
    return normalized


def _public_user(user: User) -> dict:
    return UserPublic.model_validate(user).model_dump()


def _issue_session(db: Session, user: User) -> dict:
    settings = get_settings()
    if not settings.jwt_secret_key:
        raise RuntimeError("JWT_SECRET_KEY precisa estar configurada para autenticar.")
    now = datetime.now(timezone.utc)
    jti = str(uuid4())
    expires_at = now + timedelta(minutes=settings.jwt_access_token_expire_minutes)
    db.add(UserSession(jti=jti, user_id=user.id, expires_at=expires_at))
    db.commit()
    return {
        "access_token": create_access_token(str(user.id), user.role, jti),
        "token_type": "bearer",
        "user": _public_user(user),
    }


def login(db: Session, data: UserLogin) -> dict:
    if len(get_settings().jwt_secret_key) < 32 or "substitua" in get_settings().jwt_secret_key.lower():
        raise RuntimeError("Configure JWT_SECRET_KEY com ao menos 32 caracteres aleatórios.")
    email = normalized_email(str(data.email))
    attempt = db.get(LoginAttempt, email)
    now = datetime.now(timezone.utc)
    blocked_until = attempt.blocked_until if attempt else None
    if blocked_until is not None:
        if blocked_until.tzinfo is None:
            blocked_until = blocked_until.replace(tzinfo=timezone.utc)
        if blocked_until > now:
            seconds = int((blocked_until - now).total_seconds()) + 1
            raise HTTPException(
                status_code=429,
                detail=f"Muitas tentativas inválidas. Aguarde {seconds}s.",
                headers={"Retry-After": str(seconds)},
            )

    user = db.scalar(select(User).where(User.email == email))
    password_matches = (
        verify_password(unicodedata.normalize("NFKC", data.password), user.hashed_password)
        if user is not None
        else verify_password(
            unicodedata.normalize("NFKC", data.password),
            hash_password("dummy-password-for-timing"),
        )
    )
    if user is None or not user.is_active or not password_matches:
        if attempt is None:
            attempt = LoginAttempt(email=email, failures=0)
            db.add(attempt)
        attempt.failures += 1
        if attempt.failures >= 5:
            attempt.blocked_until = now + timedelta(seconds=60)
        db.commit()
        headers = {"Retry-After": "60"} if attempt.blocked_until else None
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha inválidos.",
            headers=headers,
        )

    if attempt is not None:
        db.delete(attempt)
        db.commit()
    return _issue_session(db, user)


def current_user(db: Session, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="Usuário não encontrado.")
    return user


def change_password(
    db: Session,
    user_id: int,
    current_jti: str,
    current_password: str,
    new_password: str,
) -> None:
    user = current_user(db, user_id)
    normalized_current_password = unicodedata.normalize("NFKC", current_password)
    if not verify_password(normalized_current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="A senha atual está incorreta.")

    normalized_password = validate_password(
        new_password,
        user.email,
        user.full_name,
    )
    if verify_password(normalized_password, user.hashed_password):
        raise HTTPException(
            status_code=422,
            detail="A nova senha deve ser diferente da senha atual.",
        )

    user.hashed_password = hash_password(normalized_password)
    now = datetime.now(timezone.utc)
    db.execute(
        update(UserSession)
        .where(
            UserSession.user_id == user_id,
            UserSession.jti != current_jti,
            UserSession.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )
    db.add(
        AuditEvent(
            actor_id=user_id,
            action="user.password.change",
            resource_type="user",
            resource_id=str(user_id),
        )
    )
    db.commit()


def revoke_session(db: Session, jti: str) -> None:
    session = db.get(UserSession, jti)
    if session is not None and session.revoked_at is None:
        session.revoked_at = datetime.now(timezone.utc)
        db.commit()

