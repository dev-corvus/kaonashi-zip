# Ponte Saúde — documentação do sistema e de segurança

**Atualizada em:** 9 de dezembro de 2026  
**Escopo:** aplicação acadêmica de agenda clínica fictícia e exercício tabletop de
resposta a ransomware.

> **Importante:** o sistema é uma simulação educacional. Use somente os pacientes,
> contas e arquivos fictícios fornecidos para testes. Não cadastre dados reais de
> pacientes nem envie documentos clínicos como evidência.

## 1. Para que serve

A aplicação reúne uma agenda fictícia de exames e um exercício guiado de resposta
a incidentes. Participantes podem trabalhar com decisões, logs simulados,
contingência, critérios de recuperação, evidências e ações corretivas. A
aplicação persiste os registros no banco de dados para que o exercício continue
entre acessos e para que execuções anteriores possam ser preservadas.

O sistema **não executa nem detecta ransomware real**. Os eventos, indicadores,
pacientes e registros fornecidos para o tabletop são dados de cenário, não
telemetria de uma rede hospitalar real.

## 2. Arquitetura

```text
Navegador
  └── Frontend React + TypeScript + Vite
        └── HTTP/JSON e token Bearer
              └── API FastAPI (/api/v1)
                    ├── Autenticação JWT, sessões e autorização RBAC
                    ├── Serviços e repositórios SQLAlchemy
                    ├── PostgreSQL
                    └── Arquivos de evidência em volume privado
```

### Componentes

- **Frontend:** React, TypeScript, React Router, Vite e Tailwind CSS. Apresenta
  agenda, cadastro de contas, painel do exercício, contingência, logs e ata.
- **Backend:** FastAPI. Valida dados, autentica usuários, verifica permissões e
  aplica as operações de negócio. O frontend não é a barreira de segurança: as
  operações protegidas também são verificadas na API.
- **Banco:** PostgreSQL no ambiente Docker Compose; SQLAlchemy é a camada de
  persistência e Alembic gerencia as migrações.
- **Evidências:** arquivos ficam fora do banco, em diretório/volume privado. O
  banco guarda metadados, relação com o log e hash SHA-256.

### Organização do código

- [`backend/app/api`](./backend/app/api): roteadores e endpoints versionados.
- [`backend/app/core`](./backend/app/core): configuração, JWT, hash de senha,
  dependências e autorização.
- [`backend/app/models`](./backend/app/models): tabelas SQLAlchemy.
- [`backend/app/schemas`](./backend/app/schemas): validação dos dados de entrada
  e saída.
- [`backend/app/services`](./backend/app/services): regras de negócio,
  autenticação, usuários, exercício e evidências.
- [`backend/app/repositories`](./backend/app/repositories): leitura e gravação
  dos dados persistidos do exercício.
- [`frontend/src/app`](./frontend/src/app): rotas e layout.
- [`frontend/src/contexts`](./frontend/src/contexts): sessão de usuário e estado
  compartilhado do exercício.
- [`frontend/src/features`](./frontend/src/features): telas por funcionalidade.
- [`frontend/src/data`](./frontend/src/data): dados fictícios e configuração do
  cenário.

## 3. Funcionalidades

### 3.1 Contas e acesso

- Não há cadastro público. `POST /api/v1/auth/register` responde com acesso
  negado; o usuário solicita a conta ao administrador.
- O administrador cria contas, escolhe o papel de acesso, pode atribuir um
  subpapel de Especialista, opcionalmente associa um papel no exercício e pode
  redefinir senha ou desativar acesso.
- O sistema impede desativar ou rebaixar o último administrador ativo.
- Alterar papel, redefinir senha ou desativar usuário revoga suas sessões
  existentes.
- O usuário autenticado pode alterar a própria senha informando a senha atual.
- Não há recuperação automática por e-mail; a redefinição é feita pelo
  administrador.

O primeiro administrador é provisionado por operador com acesso ao ambiente:

```powershell
python -m app.cli bootstrap-admin
```

O comando solicita senha pelo terminal sem colocá-la em argumentos da linha de
comando. Execute-o a partir da pasta `backend`, depois de configurar o ambiente
e aplicar as migrações.

### 3.2 Agenda, pacientes e contingência

- O sistema lista exames agendados, permite consultar detalhes e oferece criação,
  reagendamento, cancelamento e confirmação manual, de acordo com as permissões
  do usuário.
- Um horário ativo não pode ser duplicado para a mesma unidade, data e horário.
  O banco também possui uma restrição de unicidade que desconsidera reservas
  canceladas.
- O cadastro de paciente usado nesta versão guarda **número de prontuário e
  iniciais**, sem nome completo ou dados clínicos.
- A fila de contingência registra solicitações manuais. Depois da recuperação,
  solicitações podem ser conciliadas com a agenda oficial.
- A disponibilidade exibida acompanha a rodada do exercício e os estados
  simulados dos serviços.

### 3.3 Exercício tabletop

O cenário está alinhado aos marcos da versão V1.2 do plano. T+0 é a detecção da
indisponibilidade da Agenda, às 08h00:

| Marco | Horário simulado |
|---|---:|
| Abertura / operação normal | 07h30 |
| Rodada 1 — Detecção / T+0 | 08h00 |
| Rodada 2 — Aumento do impacto / T+30min | 08h30 |
| Rodada 3 — Suspeita sobre o backup / T+1h15 | 09h15 |
| Rodada 4 — Retomada / T+3h | 11h00 |

O caso se passa em 3 de dezembro de 2026, nas quatro unidades fictícias da Rede
Ponte Saúde. Os marcos T+ são relativos à detecção às 08h00. O acesso inicial
ocorre às 02h18 pela VPN, com a conta
`svc_backup_sync` e token legado sem MFA. O carregador `kaonashi_upd.exe` é
deixado às 05h42, contaminando o snapshot das 06h00. A conta faz logon
interativo em `SRV-AGD-01` às 07h58 e a Agenda fica indisponível às 08h00.

Na contenção, o bloqueio de SMB 445/TCP deveria ocorrer até 08h15 (T+15min),
mas acontece às 08h32 (T+32min). Centro e Jardins já haviam sido atingidas às
08h26; Pinheiros e Santana são isoladas preventivamente. A contingência manual
é ativada às 08h30, no limite da meta de 30 minutos.

Na investigação, o snapshot suspeito das 06h00 é preservado e não restaurado.
A cópia de 02/12 às 22h00 é validada como íntegra e escolhida para recuperação:
a perda estimada de 10 horas fica dentro do RPO de 12 horas. A cópia offline de
01/12 às 22h00 permanece como alternativa, com 34 horas de agenda a reconciliar
se for necessária. A consulta é liberada em somente leitura às 11h00 (T+3h),
dentro do RTO de 4 horas (limite às 12h00); novas reservas aguardam a
conciliação da fila e as notificações permanecem isoladas até a rotação das
chaves SMTP e API. A política simulada proíbe pagar o resgate ou acessar o
portal do atacante.

As quatro ações corretivas iniciais refletem o plano: MFA na VPN e restrição de
logon interativo de `svc_backup_sync` (10/12/2026); bloqueio EDR à exclusão de
cópias de sombra (08/12/2026); protocolo de conciliação da fila (15/12/2026);
e bloqueio SMB por padrão com inventário de estações (17/12/2026). Horários,
logs e evidências do cenário são injeções tabletop, não telemetria de uma rede
real.

Durante o tabletop, a equipe pode registrar decisões e justificativas, aprovar
decisões conforme o papel, ativar contingência, atualizar notificações, acompanhar
critérios de recuperação, anexar evidências e registrar ações corretivas. O
facilitador controla a progressão e o reinício. A retomada exige que os critérios
previstos estejam completos antes da validação somente leitura.

Os dados de cenário têm uma origem versionada no código e são materializados no
banco ao criar a execução. Mudanças feitas durante o exercício são persistidas.
Reiniciar cria uma **nova execução** baseada no cenário inicial, em vez de
reaproveitar como se fosse uma continuação a execução anterior.

### 3.4 Aderência ao plano V1.2

**Aderência estimada como simulador tabletop: 7/10.** O cronograma, os principais
eventos, os tempos observados, os backups e as ações corretivas agora refletem a
V1.2. A nota avalia a cobertura do exercício no software; não significa que a
aplicação execute os controles de segurança ou substitua os procedimentos
operacionais descritos no plano.

| Tema do plano | Cobertura no sistema |
|---|---|
| Cronologia e resposta | As quatro rodadas e a abertura às 07h30 apresentam os marcos da V1.2, com valores T+ relativos à detecção das 08h00. |
| Detecção e contenção | Os eventos simulam o acesso inicial, a conta de serviço, o snapshot contaminado, o avanço SMB e o isolamento das quatro unidades. O atraso de 08h32 contra a meta de 08h15 fica registrado, mas o sistema não cronometra nem aplica o bloqueio de rede. |
| Continuidade e unidades | Na rodada de impacto, o cenário carrega dois casos de contingência de exemplo, e a fila permite confirmação e conciliação; os agendamentos identificam a unidade. O estado de disponibilidade, porém, é global; não existe painel operacional separado para isolar/liberar cada unidade. A fila não contém os 18 registros pós-backup do plano. |
| Backup, RTO e RPO | O painel compara as três cópias, registra a perda de 10 horas frente ao RPO de 12 horas e condiciona a consulta somente leitura à validação dos critérios. As metas são apresentadas para decisão; não há contagem regressiva nem restauração real de backup. |
| Retomada e pendências | O cenário libera consulta às 11h00 e mantém reservas dependentes da conciliação. A aplicação suporta registrar e conciliar itens, mas não executa rotação real das chaves SMTP/API nem valida serviços externos. |
| Ações corretivas | As quatro ações, seus responsáveis, prazos e formas de verificação são carregadas no exercício e podem ser acompanhadas manualmente. |
| Evidências e integração | Participantes registram decisões, logs e anexos. Não há integração com VPN, AD, EDR, SIEM, firewall, cofre de backup ou gateway de notificações; os dados são roteirizados para a simulação. |

Para representar o caso com fidelidade, inicie uma **nova execução** após a
atualização. Execuções já persistidas mantêm seu histórico e não são reescritas.

### 3.5 Ata

A ata pode ser exportada em Markdown ou JSON. A opção de impressão abre o diálogo
do navegador; para PDF, escolha **Salvar como PDF**. O sistema não gera um PDF
automaticamente.

## 4. Papéis e autorização

O papel de acesso controla operações na API. O **papel no exercício** identifica
a função tabletop e é independente: atribuí-lo, por si só, não concede
permissões de API.

| Papel de acesso | Capacidades principais |
|---|---|
| `ADMIN` | Criar e gerir contas, atribuir papéis e ler a permissão de auditoria definida na matriz. Não recebe acesso à agenda automaticamente. |
| `GESTOR_CRISE` | Consultar exercício, ativar contingência, aprovar decisões e comunicações, autorizar retorno e gerir ações corretivas. |
| `COORDENADOR_TECNICO` | Classificar e atualizar incidente, registrar decisões, consultar logs, anexar evidências e acompanhar recuperação. |
| `ESPECIALISTA/TI` | Consultar exercício e logs, anexar evidências e atualizar acompanhamento técnico da recuperação. |
| `ESPECIALISTA/DPO` | Consultar exercício e avaliar aspectos LGPD. |
| `ESPECIALISTA/JURIDICO` | Consultar exercício e prestar orientação jurídica. |
| `ESPECIALISTA/DIRETOR_MEDICO` | Consultar exercício, prioridades clínicas e agenda; não recebe criação de agendamento por esse subpapel. |
| `ESPECIALISTA/ATENDIMENTO` | Consultar a visão limitada do exercício e criar, consultar, alterar e cancelar agendamentos; operar os fluxos de contingência autorizados. |
| `ESPECIALISTA/COMUNICACAO` | Consultar exercício e preparar rascunhos de comunicação. |
| `CONSULTA` | Consultar exercício e permissões de leitura definidas para relatórios e registros autorizados. |
| `FACILITADOR` | Consultar o exercício e avançar/revisitar rodadas, editar nomes de participantes e reiniciar a execução. |
| `DEMO_TOTAL` | Todas as permissões; reservado à conta acadêmica `teste@ponte-saude.com.br`. Não atribuir a usuários de produção. |

O papel `ESPECIALISTA` sem subpapel não herda permissões genéricas. A matriz
detalhada e a implementação estão em
[`backend/app/utils/permissions.py`](./backend/app/utils/permissions.py).
Operações sem permissão documentada são negadas. O backend também projeta o
estado do exercício para omitir campos que o papel não pode ler.

O menu do frontend oculta opções não aplicáveis para simplificar a navegação,
mas isso **não substitui** a autorização da API. Uma chamada direta continua
sujeita ao RBAC do backend.

## 5. Segurança implementada

### 5.1 Autenticação e sessões

- O login usa e-mail e senha; não há MFA na versão atual, conforme decisão do
  projeto.
- O backend cria JWT assinado com **HS256**. O token contém identificador do
  usuário, identificador único da sessão (`jti`) e horários de emissão/expiração.
- O tempo padrão de expiração é 30 minutos, ajustável por
  `JWT_ACCESS_TOKEN_EXPIRE_MINUTES`.
- A assinatura do token não o criptografa. Clientes que obtiverem um token podem
  ler suas claims; por isso, o token deve ser tratado como credencial secreta.
- Para aceitar o token, a API verifica a validade, a sessão no banco, sua
  revogação, a expiração e se a conta continua ativa.
- O papel e o subpapel são carregados do usuário atual no banco a cada
  autenticação da requisição; permissões removidas não dependem de esperar um
  token antigo expirar.
- Logout, desativação, redefinição de senha e mudança de papel podem revogar
  sessões no servidor.
- O frontend mantém o token somente na memória JavaScript; não o persiste em
  `localStorage`. Recarregar a página encerra a sessão local, e será necessário
  autenticar novamente.

Configure `JWT_SECRET_KEY` com uma chave aleatória forte, diferente por ambiente
e com pelo menos 32 caracteres. Exemplo de geração a partir da pasta `backend`:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Não reutilize a chave de exemplo, não a envie ao frontend e não a inclua no Git.
Se for exposta, substitua-a e considere inválidos os tokens assinados com a chave
antiga.

### 5.2 Senhas

- As senhas são armazenadas com **Argon2id** por meio de `pwdlib`; não são
  armazenadas em texto puro nem protegidas com SHA simples.
- A política exige de 15 a 128 caracteres, normaliza Unicode e rejeita
  caracteres de controle, senhas comuns, sequências previsíveis e termos
  associados ao nome, e-mail ou sistema.
- A verificação de login usa um hash fictício quando o usuário não existe, para
  reduzir diferenças grosseiras de tempo entre e-mail desconhecido e senha
  incorreta.
- Após cinco tentativas inválidas para um e-mail, o login bloqueia novas
  tentativas por 60 segundos. O bloqueio é persistido no banco.
- Esse bloqueio é por e-mail, não por endereço IP, e não substitui limitação de
  tráfego no proxy ou na plataforma. Em um serviço exposto, configure também
  controles contra abuso sem permitir que um terceiro mantenha contas
  indisponíveis por tentativas repetidas.
- A senha inicial ou redefinida deve ser entregue ao usuário por canal seguro.
  O administrador não deve reutilizar a mesma senha temporária entre pessoas.

Hash de senha não é criptografia reversível: o sistema verifica a senha
informada contra o hash e não recupera o valor original.

### 5.3 Controle de acesso e validação

- Endpoints protegidos exigem `Authorization: Bearer <token>`.
- A matriz RBAC é verificada no backend por operação, e não apenas na interface.
- Schemas Pydantic validam tipo, formato, tamanho e campos permitidos antes de
  executar regras de negócio.
- Cadastro público está desativado; criação e atribuição de papéis são
  administrativas.
- Identificadores de usuário, paciente e execução são associados às operações
  no servidor. Restrições de banco evitam duplicação de prontuário e de horário
  ativo.
- O sistema impede que o último administrador ativo seja rebaixado ou
  desativado.

### 5.4 Evidências e arquivos

- O upload exige `evidence:create`; o download exige `logs:read`.
- São aceitos PDF, PNG, JPEG, TXT, LOG, CSV e JSON, limitados a 25 MB.
- O nome original é sanitizado; o caminho de armazenamento usa uma chave
  aleatória, e o arquivo não é servido como conteúdo estático público.
- O backend valida assinaturas básicas de PDF/PNG/JPEG e decodificação de
  conteúdo textual; JSON também precisa ser parseável.
- O SHA-256 é calculado no upload e conferido novamente antes do download.
  Divergência bloqueia a entrega e gera evento de auditoria.
- As respostas de download usam `Cache-Control: private, no-store` e
  `X-Content-Type-Options: nosniff`.
- O volume de evidências precisa ser incluído no backup junto com o banco.

**Limite:** hash confirma que o arquivo baixado corresponde ao hash registrado;
não cifra o conteúdo nem prova por si só quem o produziu. Não há antivírus,
sandbox de arquivos ou serviço externo de análise configurado. Portanto, não
envie arquivos reais, secretos ou não confiáveis neste ambiente acadêmico.

### 5.5 Dados e privacidade

- Os pacientes de demonstração são fictícios. O modelo de paciente da aplicação
  guarda somente número de prontuário e iniciais; isso não torna seguro inserir
  dados reais.
- O sistema não deve receber informações reais de saúde, anexos clínicos,
  credenciais de terceiros ou dados pessoais no cenário.
- Senhas e tokens não são incluídos nos eventos de auditoria implementados.
- A conta `DEMO_TOTAL` tem acesso amplo e é exclusiva para demonstração; desative
  ou remova seu acesso quando não for necessária.

### 5.6 CORS, HTTPS e publicação

- `CORS_ORIGINS` é uma lista explícita de **origens do frontend** autorizadas a
  chamar a API pelo navegador. CORS não autentica usuários nem impede clientes
  não-browser de chamar a API.
- A configuração atual permite credenciais e aceita qualquer método e cabeçalho
  CORS para as origens listadas. Em produção, restrinja métodos e cabeçalhos ao
  conjunto realmente utilizado.
- `VITE_API_BASE_URL` é o endereço da **API**, incluindo `/api/v1`. É diferente
  de `CORS_ORIGINS`.
- Para Vercel, adicione em `CORS_ORIGINS` a origem publicada exata, por exemplo
  `https://nome-do-projeto.vercel.app`, e configure
  `VITE_API_BASE_URL` nas variáveis do projeto antes do build. Se a URL do
  frontend mudar, atualize o CORS e faça novo deploy.
- O Cloudflare Quick Tunnel expõe uma API local por um endereço temporário.
  Use-o para testes; quando a URL do túnel mudar, atualize a variável do
  frontend. Ele não substitui hospedagem e configuração de produção.
- Use HTTPS em qualquer ambiente acessível pela internet. Não publique o
  PostgreSQL diretamente; restrinja firewall e portas às origens e serviços
  necessários.
- A aplicação FastAPI não configura TLS nem cabeçalhos globais como HSTS,
  CSP ou proteção contra enquadramento. O servidor é acessado por HTTP na
  configuração local; em publicação, termine TLS em um proxy/plataforma
  confiável e configure ali os cabeçalhos adequados. O `nosniff` citado na
  seção de evidências aplica-se às respostas de download descritas, não a toda
  a API.
- A API deixa `/api/v1/health` e a documentação OpenAPI (`/docs`, `/redoc` e
  `/openapi.json`) acessíveis sem autenticação por padrão. A documentação
  descreve a API, mas não libera por si só as operações protegidas. Em
  produção, avalie restringir ou desativar esses documentos.

## 6. Logs, trilha de auditoria e evidências

O termo “log” é usado para registros diferentes. Eles não devem ser tratados como
se fossem uma única fonte.

### 6.1 Logs do cenário e Central de Logs

Os registros da Central de Logs são objetos `ExerciseLog` ligados a uma execução
do tabletop:

- Os registros iniciais descrevem fatos **fictícios e predefinidos** do cenário
  (por exemplo, alertas, arquivos cifrados simulados, backup e retomada).
- A API disponibiliza os registros até a rodada atual; rodadas futuras não são
  apresentadas como fatos já ocorridos.
- Ações feitas pelos participantes podem gerar entradas dinâmicas na linha do
  tempo/log da execução.
- A consulta de `/api/v1/exercicios/logs` exige `logs:read`; o frontend também
  limita a opção de consulta conforme o perfil.
- Esses registros não são coletados de SIEM, EDR, servidores, equipamentos
  médicos ou redes reais. Não são monitoramento de produção.

### 6.2 Eventos de auditoria

`AuditEvent` é uma trilha separada no banco (`audit_events`). Quando implementado
para uma operação, registra ator, ação, tipo/identificador do recurso,
detalhes selecionados e data/hora. Exemplos incluem gestão de contas, alteração
de senha, operações de exercício, busca/manutenção de pacientes e operações de
upload/download/integridade de evidências.

O conteúdo da senha não é registrado; uploads não copiam o arquivo para os
detalhes do evento. Os eventos de auditoria são metadados para responsabilização
e investigação, não cópias do dado alterado.

**Limite atual:** não há tela nem endpoint dedicado para consultar/exportar a
tabela `audit_events`, apesar de existir a permissão `audit:read` na matriz. A
Central de Logs do exercício não deve ser apresentada como visualizador completo
dessa tabela.

### 6.3 Logs operacionais da aplicação

Em Docker, `docker compose logs -f` mostra a saída dos containers. Não há nesta
versão integração configurada com SIEM, alertas operacionais, retenção central,
correlação de eventos ou monitoramento de disponibilidade. Configure esses
controles na plataforma de hospedagem caso o sistema seja adaptado para uso real.

### 6.4 Backup

O banco e os arquivos de evidência são volumes separados (`postgres_data` e
`evidence_data`). Um backup consistente precisa abranger ambos. `docker compose
down` preserva os volumes; `docker compose down -v` os remove e pode apagar o
banco e as evidências locais.

## 7. API disponível

Prefixo: `http://localhost:8000/api/v1` por padrão.

| Grupo | Rotas principais | Acesso |
|---|---|---|
| Saúde | `GET /health` | Público; somente status da API. |
| Autenticação | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/password/change` | Login público; demais rotas exigem sessão. |
| Usuários | `GET/POST /usuarios/`, `PATCH /usuarios/{id}`, `PATCH /usuarios/{id}/perfil`, `PATCH /usuarios/{id}/status` | Permissões administrativas. |
| Pacientes | `GET/POST /pacientes/`, `PATCH /pacientes/{id}` | Permissões de agenda; busca exige termo mínimo. |
| Agendamentos | `GET/POST /agendamentos/`, `PATCH /agendamentos/{id}` | Leitura, criação, alteração e cancelamento conforme RBAC. |
| Contingência | `GET/POST /contingencia/`, confirmar, marcar conciliação e conciliar | Permissões de agenda específicas por operação. |
| Exercício | `GET /exercicios/estado`, `GET /exercicios/logs`, `POST /exercicios/acoes` | Escopos e ações autorizados por RBAC. |
| Evidências | `POST /exercicios/logs/{id}/evidencias`, `GET /exercicios/evidencias/{id}` | `evidence:create` para upload; `logs:read` para download. |

Os contratos completos podem ser consultados no OpenAPI local em
`http://localhost:8000/docs`. O cadastro público retorna `403`; não há rota de
MFA.

## 8. Persistência e migrações

O PostgreSQL guarda usuários, sessões, tentativas de login, pacientes mínimos,
agendamentos, itens de contingência e estruturas da execução do exercício.
Entre os registros do exercício estão rodadas, participantes, decisões, eventos
da linha do tempo, logs, critérios de retomada, evidências e ações corretivas.
Os dados de negócio do exercício são associados ao identificador da execução
(`exercise_run_id`) para separar históricos.

Alembic versiona as alterações de esquema. O Compose executa
`alembic upgrade head` ao iniciar o backend. A migração de persistência
normalizada preserva um snapshot legado para conversão; não remova tabelas
legadas manualmente sem verificar a migração e os backups.

## 9. Configuração e execução

### Desenvolvimento local

1. Prepare PostgreSQL e Python compatível com os requisitos do backend.
2. Na pasta `backend`, instale as dependências e configure `.env` a partir de
   `.env.example`.
3. Configure `DATABASE_URL`, `JWT_SECRET_KEY`, `JWT_ACCESS_TOKEN_EXPIRE_MINUTES`,
   `CORS_ORIGINS` e, se necessário, `EVIDENCE_STORAGE_DIR`.
4. Aplique migrações e crie o primeiro administrador com os comandos da seção
   3.1.
5. Inicie a API:

   ```powershell
   python -m uvicorn app.main:app --reload
   ```

6. Na pasta `frontend`, instale dependências, defina `VITE_API_BASE_URL` em
   `.env.local` se não usar o padrão local e inicie:

   ```powershell
   bun install
   bun run dev
   ```

O padrão local é frontend em `http://localhost:3000`, API em
`http://localhost:8000` e PostgreSQL em `5432`.

### Docker Compose

Na pasta `backend`, configure `.env` com valores próprios e execute:

```powershell
docker compose up -d --build
docker compose ps
docker compose logs -f
```

O serviço `backend` aguarda o healthcheck do PostgreSQL e aplica migrações no
início. As portas padrão são `8000` para API e `5432` para banco; ajuste
`API_PORT` e `POSTGRES_PORT` se necessário. Não exponha a porta do banco à
internet.

### Variáveis importantes

| Variável | Finalidade | Observação |
|---|---|---|
| `DATABASE_URL` | Conexão SQLAlchemy | Dentro do Compose, o host do banco é `db`; fora, normalmente `localhost`. |
| `JWT_SECRET_KEY` | Assinatura dos JWT | Segredo privado, aleatório, mínimo de 32 caracteres. |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Expiração do token | Padrão 30 minutos. |
| `CORS_ORIGINS` | Origens web permitidas | Lista separada por vírgula; use a origem exata do frontend. |
| `EVIDENCE_STORAGE_DIR` | Diretório privado de evidências | No Compose, volume dedicado. |
| `VITE_API_BASE_URL` | URL base da API no frontend | Inclua `/api/v1`; valor incorporado no build do frontend. |
| `API_PORT` | Porta externa da API no Compose | Padrão 8000. |
| `POSTGRES_PORT` | Porta publicada do PostgreSQL | Padrão 5432; evite publicação desnecessária em produção. |

Os arquivos `.env` e `.env.local` são locais e não devem ser enviados ao Git.
Os templates `.env.example` são para distribuição e não devem conter segredos
reais. O `.gitignore` da raiz exclui arquivos de ambiente, dados locais,
dependências e artefatos de build.

## 10. Testes e verificações

### Backend: pytest

O backend usa **pytest** com `FastAPI TestClient`. A fixture cria um banco SQLite
em memória para cada teste, substitui a dependência normal de banco e remove as
tabelas ao terminar. Isso deixa os testes isolados e não exige apagar nem
modificar o PostgreSQL de desenvolvimento.

Os 22 testes existentes cobrem, entre outros:

- saúde da API, login, logout, cadastro fechado e fluxo de troca de senha;
- bloqueio por tentativas inválidas e sessões revogadas;
- criação administrativa de contas, papéis, contas desativadas e proteção do
  último administrador;
- permissões por papel e subpapel, inclusive acesso limitado à agenda;
- conflitos de horários e unicidade do prontuário;
- operações da contingência;
- progressão de rodadas, registro e aprovação de decisões e critérios de
  recuperação;
- upload/download de evidências, permissões e validação de integridade;
- presença e persistência de dados fictícios no banco.

Executar da pasta `backend`:

```powershell
python -m pytest -q
```

Ou da raiz do repositório:

```powershell
python -m pytest backend\tests -q
```

Na validação realizada em **9 de dezembro de 2026**, o resultado foi **22
passed** (com um aviso de depreciação do `TestClient`/Starlette). Os testes usam
SQLite e não substituem teste de integração contra PostgreSQL.

### Frontend

```powershell
bun run lint
bun run build
```

O script `lint` executa `tsc --noEmit` (checagem de tipos TypeScript; não é uma
execução de ESLint). `build` valida a compilação de produção do Vite. Ambos
passaram na validação realizada em **9 de dezembro de 2026**.

### O que os testes não garantem

Não há nesta suíte testes de ponta a ponta em navegador, teste de carga,
avaliação de penetração, teste de infraestrutura/Cloudflare/Vercel ou validação
de recuperação real de backup. A execução bem-sucedida não certifica o sistema
como seguro para uso clínico ou produção.

## 11. Limites conhecidos e recomendações antes de produção

Esta versão é um protótipo acadêmico e **não deve ser considerada pronta para
processar dados reais de saúde**. Para uma implantação real, planeje e valide,
no mínimo:

1. MFA com canal real, caso a política institucional exija; hoje o login usa
   somente senha.
2. HTTPS ponta a ponta, gestão/rotação de segredos e origens CORS de produção.
3. Backups testados e restauração coordenada do PostgreSQL e do volume de
   evidências.
4. Centralização, retenção, alertas e monitoramento de logs; proteção contra
   indisponibilidade e abuso, incluindo limitação de tráfego no proxy e revisão
   do bloqueio de login por e-mail.
5. Serviço de verificação antimalware para anexos, se arquivos reais forem
   aceitos.
6. Endpoint/tela autorizada para consulta e exportação de `audit_events`.
7. Testes com PostgreSQL, fluxo de navegador, carga e revisão de segurança
   independente.
8. Revisão de privacidade, governança, requisitos legais e processos de
   resposta antes de qualquer dado real.
9. Restringir documentação OpenAPI, banco de dados, conta de demonstração e
   serviços de desenvolvimento no ambiente publicado; configurar cabeçalhos
   globais de segurança e limitar métodos/cabeçalhos CORS ao necessário.

Os controles descritos neste documento correspondem ao código disponível; não
substituem revisão operacional, configuração segura da hospedagem ou aprovação
institucional.

## 12. Referências do repositório

- [Backend: configuração e execução](./backend/README.md)
- [Frontend: execução e Vercel](./frontend/README.md)
- [Matriz de permissões](./backend/app/utils/permissions.py)
- [JWT e hash de senha](./backend/app/core/security.py)
- [Verificação de sessão e autorização](./backend/app/core/dependencies.py)
- [Rotas de exercício e evidências](./backend/app/api/routes/exercicios.py)
- [Validação e armazenamento de evidências](./backend/app/services/evidence_service.py)
- [Testes automatizados da API](./backend/tests/test_api.py)
