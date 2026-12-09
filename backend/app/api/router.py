from fastapi import APIRouter

from app.api.routes import (
    agendamentos,
    auth,
    contingencia,
    exercicios,
    pacientes,
    usuarios,
)

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["autenticação"])
api_router.include_router(usuarios.router, prefix="/usuarios", tags=["usuários"])
api_router.include_router(pacientes.router, prefix="/pacientes", tags=["pacientes"])
api_router.include_router(
    agendamentos.router, prefix="/agendamentos", tags=["agendamentos"]
)
api_router.include_router(
    contingencia.router, prefix="/contingencia", tags=["contingência"]
)
api_router.include_router(
    exercicios.router, prefix="/exercicios", tags=["exercícios"]
)


@api_router.get("/health", tags=["saúde"])
def health_check() -> dict[str, str]:
    return {"status": "ok"}

