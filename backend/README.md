# Ponte Saúde — Backend

API inicial integrada ao frontend React em `frontend/` (Vite na porta 3000). A
API fica em `http://localhost:8000`, com prefixo `/api/v1`; a
verificação de saúde é `GET http://localhost:8000/api/v1/health` e a documentação
OpenAPI fica em `http://localhost:8000/docs`.

## Escopo desta etapa

Login com Argon2, JWT revogável, controle de tentativas, matriz RBAC e operações
da agenda, contingência e exercício passam pela API. O cadastro é administrativo,
não público. As operações persistem e geram eventos de auditoria sem gravar
senhas ou tokens. O token fica em memória no frontend e não é salvo em
`localStorage`.

O estado dinâmico do exercício é persistido em tabelas relacionais para rodadas,
participantes, decisões, logs, anexos de evidência, critérios de retomada, ações
corretivas, agendamentos e contingências. Os anexos ficam em armazenamento privado
fora do banco; o banco guarda seus metadados e hash SHA-256. Pacientes são
identificados pelo número institucional de prontuário e, nesta etapa, armazenam
somente esse número e iniciais. Use apenas dados fictícios: não inclua dados reais
de pacientes ou conteúdo clínico nos anexos.

Os dados fictícios que formam o cenário inicial são definidos no código como
modelo do exercício. Na primeira leitura, eles são criados nas tabelas do banco;
as alterações feitas durante a simulação também são persistidas ali. Reiniciar
o exercício cria uma nova execução a partir desse modelo. Assim, o código mantém
uma origem versionada e reproduzível para o cenário, enquanto o banco guarda o
estado operacional e o histórico.

O RBAC do backend segue os códigos e permissões definidos no documento do
projeto. A atribuição de um nível não concede permissões de outros níveis, e
`ESPECIALISTA` só recebe as permissões do subpapel correspondente (`TI`, `DPO`,
`JURIDICO`, `DIRETOR_MEDICO`, `ATENDIMENTO` ou `COMUNICACAO`). O papel
`exercise_role` continua identificando a função da pessoa dentro do tabletop;
ele não concede acesso à API.

| Papel | Permissões |
|---|---|
| `ADMIN` | `users:manage`, `users:create`, `users:update`, `users:deactivate`, `roles:assign`, `audit:read` |
| `GESTOR_CRISE` | `exercise:read`, `contingency:activate`, `decisions:approve`, `communications:approve`, `production:authorize_return`, `corrective_actions:manage` |
| `COORDENADOR_TECNICO` | `exercise:read`, `incidents:classify`, `incidents:update_status`, `decisions:create`, `logs:read`, `evidence:create`, `recovery:track` |
| `ESPECIALISTA/TI` | `exercise:read`, `logs:read`, `evidence:create`, `recovery:update_tech` |
| `ESPECIALISTA/DPO` | `exercise:read`, `lgpd:assess` |
| `ESPECIALISTA/JURIDICO` | `exercise:read`, `legal:advise` |
| `ESPECIALISTA/DIRETOR_MEDICO` | `exercise:read`, `clinical_priorities:read`, `appointments:read` |
| `ESPECIALISTA/ATENDIMENTO` | `exercise:read_limited`, `appointments:read`, `appointments:create`, `appointments:update`, `appointments:cancel` |
| `ESPECIALISTA/COMUNICACAO` | `exercise:read`, `communications:draft` |
| `CONSULTA` | `exercise:read`, `reports:read`, `records:read_authorized` |

O papel `DEMO_TOTAL` concede todas as permissões e existe exclusivamente para a
conta acadêmica `teste@ponte-saude.com.br`. A API rejeita atribuí-lo a outros
endereços e impede alterar o e-mail dessa conta enquanto ela mantiver esse papel.
Use uma senha inicial forte, entregue-a por canal seguro e desative a conta após
a demonstração; não atribua esse papel a contas de produção.

O papel de acesso e o papel no exercício são campos independentes. Ao criar
usuários, o papel no exercício pode ficar sem atribuição; nesse caso, as ações
continuam auditadas, mas não são vinculadas a um papel da equipe. A migração
`0005_optional_exercise_role` permite esse valor sem alterar contas existentes.

O plano do tabletop também determina que um facilitador e um relator externos ao
comitê conduzam a simulação. Para separar facilitação das decisões do comitê,
`FACILITADOR` é um papel operacional restrito a `exercise:read` e
`exercise:facilitate`; somente ele pode avançar/revisitar rodadas, reiniciar a
simulação e editar os nomes dos participantes. Essa permissão não é concedida
ao Gestor de Crise nem ao Administrador. O relator registra as decisões usando
os recursos de registro já disponíveis aos papéis autorizados pela matriz.

O cadastro público está desativado: `POST /auth/register` retorna `403`, e a
tela `/cadastro` apenas informa como solicitar acesso. Contas são criadas e
papéis de acesso e do exercício são atribuídos por um Administrador nas rotas
`/usuarios` e na tela Gestão de Usuários. A API valida cada operação no backend.
Contas desativadas não podem autenticar e têm suas sessões revogadas. O
Administrador também pode redefinir uma senha; isso revoga as sessões
existentes, e a senha nunca é incluída em eventos de auditoria. O sistema
impede remover ou desativar o último Administrador ativo.

Usuários autenticados podem alterar a própria senha em `/minha-conta/senha`,
informando a senha atual. O backend aplica as mesmas regras de senha mostradas
no formulário, grava o hash Argon2 e revoga as outras sessões ativas, mantendo
a sessão usada para a troca. Se o usuário esquecer a senha, a recuperação é
assistida pelo Administrador em Gestão de Usuários; não há envio automático
de e-mail porque ainda não existe um canal de recuperação configurado.

Como o cadastro é fechado, o primeiro Administrador deve ser provisionado por
um operador confiável com acesso ao ambiente e ao banco. Depois de aplicar as
migrações, execute `python -m app.cli bootstrap-admin` na pasta `backend` e
informe e-mail, nome e senha no terminal; a senha não é passada como argumento
nem gravada em logs. Se não existir Administrador ativo, o comando cria essa
conta ou promove uma conta existente com o e-mail informado. Após isso, o
Administrador pode criar usuários e atribuir papéis pela interface. Nunca
conceda `ADMIN` ou `FACILITADOR` sem autorização formal.

A migração `0002_documented_rbac` converte papéis antigos para `CONSULTA` por
segurança; não há promoção automática de contas antigas para `ADMIN`.
A migração `0003_user_activation` adiciona o estado de ativação das contas.
A migração `0006_remove_mfa` remove o fluxo e os campos de MFA da autenticação.

Nas rotas já existentes, a consulta de agendamentos exige `appointments:read`;
criação, alteração e cancelamento verificam suas permissões específicas. A
consulta do exercício usa `exercise:read`; `ATENDIMENTO` recebe uma visão
limitada, com agendamentos conforme `appointments:read` e fila de contingência
conforme suas permissões de atendimento. O Diretor Médico consulta
agendamentos, mas não recebe acesso à fila. A contingência permite listar,
cadastrar, confirmar, marcar para conciliação e conciliar solicitações, sempre
com a permissão de agenda correspondente. Logs só são expostos a quem tem
`logs:read`. O cadastro e a busca de pacientes usam apenas prontuário e iniciais.
Uploads de evidência aceitam PDF, PNG, JPEG, TXT, LOG, CSV e JSON, limitados a
25 MB por arquivo; o download recalcula o hash para verificar a integridade.
Uploads exigem `evidence:create`, downloads exigem `logs:read`, e ambos são
auditados sem registrar o conteúdo do arquivo. O armazenamento Compose usa o
volume privado `evidence_data`: inclua-o nos backups e restaure-o junto com o
banco. Relatórios, consulta detalhada de auditoria, incidentes, comunicações e
avaliações jurídica/LGPD ainda não têm rotas próprias.

## Configuração local (VS Code)

Requer Python 3.11 ou superior e PostgreSQL local disponível.

1. Abra um terminal na pasta `backend`.
2. Crie o ambiente e instale as dependências:

   ```powershell
   py -3 -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r requirements.txt
   Copy-Item .env.example .env
   ```

3. Ajuste `DATABASE_URL` para o PostgreSQL local e gere uma chave JWT com:

   ```powershell
   python -c "import secrets; print(secrets.token_urlsafe(48))"
   ```

4. Aplique as migrações e provisione o primeiro Administrador:

   ```powershell
   alembic upgrade head
   python -m app.cli bootstrap-admin
   ```

5. Inicie a API:

   ```powershell
   python -m uvicorn app.main:app --reload
   ```

No VS Code, selecione `backend\.venv` como interpretador Python e execute o
comando no terminal integrado com diretório atual `backend`.

Em outro terminal, na pasta `frontend`, configure opcionalmente
`VITE_API_BASE_URL=http://localhost:8000/api/v1` em `.env.local` e execute
`bun run dev`.

## Docker Compose

Na pasta `backend`, copie `.env.example` para `.env` e substitua as credenciais
de exemplo (use uma senha PostgreSQL forte com caracteres seguros para URL, como
letras e números). O backend no Compose recebe uma `DATABASE_URL` própria com host
`db` (nome do serviço Docker) e porta interna `5432`; o valor local
`localhost` do arquivo `.env` não é usado pelo container. Localmente, fora do
Docker, use `localhost`.

```powershell
docker compose up -d --build
docker compose ps
docker compose logs -f
# Em outro terminal, uma única vez, provisione o Administrador inicial:
docker compose exec backend python -m app.cli bootstrap-admin
docker compose down
```

`docker compose down` para e remove os containers, mantendo os volumes
`postgres_data` e `evidence_data`. **Não use `docker compose down -v` como parada
padrão**: essa opção também remove os volumes persistentes do banco e dos
arquivos de evidência.

Configuração padrão: API na porta `8000`, PostgreSQL na `5432`. Altere
`API_PORT` ou `POSTGRES_PORT` no `.env` se essas portas já estiverem ocupadas.
O banco possui healthcheck e o backend aguarda `service_healthy`.

## Testes

Com as dependências instaladas e terminal em `backend`:

```powershell
python -m pytest
```

Os testes cobrem autenticação, escopos RBAC, cadastro de pacientes, anexos e
download de evidências, ações do tabletop, contingência, aprovação de decisões e
critérios de retomada. Depois da inicialização, a saúde da API pode ser verificada
no navegador ou com `curl
http://localhost:8000/api/v1/health`.

## PostgreSQL e migrações

A sessão SQLAlchemy usa `DATABASE_URL` e o driver psycopg 3. A configuração
local aponta para `localhost`; no Compose, aponta para `db`. Alembic aplica as
migrações no início do container. A revisão `0004_normalized_persistence` cria as
tabelas relacionais e preserva o snapshot JSON anterior em
`legacy_exercise_snapshots`; a primeira leitura da API converte esse snapshot
para os novos registros. Após confirmar a migração e os backups, não remova essa
tabela manualmente. Os modelos incluem usuários, sessões, pacientes mínimos,
agenda, contingência, rodadas, decisões, logs, evidências e ações corretivas.
Evidências requerem backup coordenado do banco e do volume `evidence_data`.
Revise e gere novas migrações conforme os contratos evoluírem:

```powershell
alembic revision --autogenerate -m "descricao"
alembic upgrade head
```

## Estrutura de módulos

- `app/api`: roteador versionado e pontos de entrada dos módulos.
- `app/core`: configuração, primitivas JWT/Argon2 e dependências de autenticação/RBAC.
- `app/db`: base declarativa, engine e sessão SQLAlchemy.
- `app/models`, `app/schemas`, `app/repositories`, `app/services`: módulos de domínio preparados para evolução.
- `app/utils`: enums e permissões.
- `alembic`: configuração e revisões de banco.
- `tests`: testes automatizados da API.

