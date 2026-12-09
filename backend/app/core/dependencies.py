from collections.abc import Callable
from datetime import datetime, timezone
from typing import NoReturn

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.usuario import User, UserSession
from app.schemas.auth import TokenPayload
from app.utils.enums import Permission
from app.utils.permissions import has_permission

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_principal(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> TokenPayload:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Autenticação necessária.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if credentials is None:
        raise unauthorized

    try:
        principal = TokenPayload.model_validate(
            decode_access_token(credentials.credentials)
        )
    except (jwt.InvalidTokenError, ValidationError):
        raise unauthorized from None
    # O token só é aceito com sessão ativa no banco, permitindo revogação imediata.
    session = db.get(UserSession, principal.jti)
    user = db.get(User, int(principal.sub))
    if (
        session is None
        or session.revoked_at is not None
        or user is None
        or not user.is_active
    ):
        raise unauthorized
    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= datetime.now(timezone.utc):
        raise unauthorized
    # Permissões refletem o perfil atual da conta, não uma cópia possivelmente antiga no token.
    principal.role = user.role
    principal.specialist_subrole = user.specialist_subrole
    return principal


def ensure_permission(principal: TokenPayload, permission: Permission) -> None:
    if not has_permission(
        principal.role,
        permission,
        principal.specialist_subrole,
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permissão insuficiente.",
        )


def require_any_permission(*permissions: Permission) -> Callable:
    def permission_dependency(
        principal: TokenPayload = Depends(get_current_principal),
    ) -> TokenPayload:
        if not any(
            has_permission(
                principal.role,
                permission,
                principal.specialist_subrole,
            )
            for permission in permissions
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Permissão insuficiente.",
            )
        return principal

    return permission_dependency


def require_permission(permission: Permission) -> Callable:
    return require_any_permission(permission)


def deny_undocumented_operation() -> NoReturn:
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="A matriz RBAC não define permissão para esta operação.",
    )
