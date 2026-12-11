
from getpass import getpass

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.usuario import User
from app.core.security import hash_password
from app.services.auth_service import normalized_email, validate_password
from app.utils.enums import Role


def main():
    email = normalized_email(input("E-mail do administrador: "))
    full_name = input("Nome completo: ").strip()
    password = getpass("Senha: ")
    password_confirm = getpass("Confirme a senha: ")

    if password != password_confirm:
        print("As senhas não coincidem.")
        return

    password = validate_password(password, email, full_name)

    with SessionLocal() as db:
        existing = db.scalar(
            select(User).where(User.email == email)
        )

        if existing:
            print("Já existe um usuário com esse e-mail.")
            return

        admin = User(
            email=email,
            full_name=full_name,
            hashed_password=hash_password(password),
            role=Role.ADMIN.value,
            specialist_subrole=None,
            exercise_role=None,
            is_active=True,
        )

        db.add(admin)
        db.commit()
        db.refresh(admin)

        print("\nAdministrador criado com sucesso!")
        print(f"ID: {admin.id}")
        print(f"E-mail: {admin.email}")
        print(f"Perfil: {admin.role}")


if __name__ == "__main__":
    main()
