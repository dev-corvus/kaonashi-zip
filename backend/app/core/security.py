from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import uuid4

import jwt
from pwdlib import PasswordHash

from app.core.config import get_settings

password_hash = PasswordHash.recommended()
ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return password_hash.verify(password, hashed_password)


def create_access_token(subject: str, role: str, jti: str | None = None) -> str:
    settings = get_settings()
    if len(settings.jwt_secret_key) < 32 or "substitua" in settings.jwt_secret_key.lower():
        raise RuntimeError("Configure JWT_SECRET_KEY com ao menos 32 caracteres aleatórios.")

    now = datetime.now(timezone.utc)
    payload: dict[str, Any] = {
        "sub": subject,
        "role": role,
        "jti": jti or str(uuid4()),
        "iat": now,
        "exp": now + timedelta(minutes=settings.jwt_access_token_expire_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    settings = get_settings()
    if len(settings.jwt_secret_key) < 32 or "substitua" in settings.jwt_secret_key.lower():
        raise RuntimeError("Configure JWT_SECRET_KEY com ao menos 32 caracteres aleatórios.")
    return jwt.decode(token, settings.jwt_secret_key, algorithms=[ALGORITHM])

