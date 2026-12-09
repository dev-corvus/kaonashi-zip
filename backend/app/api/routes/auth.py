from fastapi import APIRouter
from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_principal
from app.db.session import get_db
from app.models.usuario import User
from app.schemas.auth import (
    AuthResult,
    PasswordChange,
    TokenPayload,
    UserLogin,
    UserPublic,
)
from app.services import auth_service

router = APIRouter()


@router.post("/register", status_code=403)
def register() -> None:
    raise HTTPException(
        status_code=403,
        detail="Cadastro público desativado. Solicite acesso ao administrador do sistema.",
    )


@router.post("/login", response_model=AuthResult)
def login(data: UserLogin, db: Session = Depends(get_db)) -> dict:
    return auth_service.login(db, data)


@router.post("/password/change", status_code=204)
def change_password(
    data: PasswordChange,
    principal: TokenPayload = Depends(get_current_principal),
    db: Session = Depends(get_db),
) -> None:
    auth_service.change_password(
        db,
        int(principal.sub),
        principal.jti,
        data.current_password,
        data.new_password,
    )


@router.get("/me", response_model=UserPublic)
def me(
    principal: TokenPayload = Depends(get_current_principal),
    db: Session = Depends(get_db),
) -> User:
    return auth_service.current_user(db, int(principal.sub))


@router.post("/logout", status_code=204)
def logout(
    principal: TokenPayload = Depends(get_current_principal),
    db: Session = Depends(get_db),
) -> None:
    auth_service.revoke_session(db, principal.jti)

