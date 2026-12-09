from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.dependencies import (
    ensure_permission,
    get_current_principal,
    require_permission,
)
from app.db.session import get_db
from app.models.usuario import User
from app.schemas.auth import TokenPayload, UserPublic
from app.schemas.usuario import (
    UserAdminCreate,
    UserAdminUpdate,
    UserRoleUpdate,
    UserStatusUpdate,
)
from app.services.usuario_service import (
    assign_role,
    create_user,
    list_users,
    set_user_active,
    update_user,
)
from app.utils.enums import Permission

router = APIRouter()


@router.get("/", response_model=list[UserPublic])
def get_users(
    db: Session = Depends(get_db),
    _principal: TokenPayload = Depends(require_permission(Permission.USERS_MANAGE)),
) -> list[User]:
    return list_users(db)


@router.post("/", response_model=UserPublic, status_code=201)
def post_user(
    data: UserAdminCreate,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(get_current_principal),
) -> UserPublic:
    ensure_permission(principal, Permission.USERS_CREATE)
    ensure_permission(principal, Permission.ROLES_ASSIGN)
    try:
        return create_user(db, data, int(principal.sub))
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Já existe uma conta com este e-mail.",
        ) from None


@router.patch("/{user_id}", response_model=UserPublic)
def patch_user(
    user_id: int,
    data: UserAdminUpdate,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(get_current_principal),
) -> UserPublic:
    ensure_permission(principal, Permission.USERS_UPDATE)
    try:
        return update_user(db, user_id, data, int(principal.sub))
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Já existe uma conta com este e-mail.",
        ) from None


@router.patch("/{user_id}/perfil", response_model=UserPublic)
def patch_user_role(
    user_id: int,
    data: UserRoleUpdate,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(get_current_principal),
) -> UserPublic:
    ensure_permission(principal, Permission.ROLES_ASSIGN)
    return assign_role(db, user_id, data, int(principal.sub))


@router.patch("/{user_id}/status", response_model=UserPublic)
def patch_user_status(
    user_id: int,
    data: UserStatusUpdate,
    db: Session = Depends(get_db),
    principal: TokenPayload = Depends(get_current_principal),
) -> UserPublic:
    ensure_permission(
        principal,
        Permission.USERS_UPDATE if data.is_active else Permission.USERS_DEACTIVATE,
    )
    return set_user_active(db, user_id, data.is_active, int(principal.sub))

