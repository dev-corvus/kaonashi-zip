# Migrações

As revisões Alembic ficam em `versions/`. Os modelos ainda são esboços sem
campos de domínio para evitar fixar dados ou relacionamentos antes da validação
dos requisitos do frontend. Quando os modelos forem definidos, gere e revise
uma revisão com `alembic revision --autogenerate -m "descricao"` e aplique-a
com `alembic upgrade head`.

