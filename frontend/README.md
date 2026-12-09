# Ponte Saúde — Frontend

Aplicação React com Vite para a agenda e o exercício de resposta a incidentes.

## Desenvolvimento local

Requer Bun e o backend disponível em `http://localhost:8000`.

```powershell
bun install
Copy-Item .env.example .env.local
bun run dev
```

Valide as alterações com:

```powershell
bun run lint
bun run build
```

## Deploy na Vercel

Defina `VITE_API_BASE_URL` nas variáveis de ambiente do projeto, apontando para
a API e incluindo o prefixo `/api/v1`. Faça um novo deploy sempre que essa URL
mudar. No backend, configure `CORS_ORIGINS` com a origem exata do site publicado.

Para testes com Cloudflare Quick Tunnel, o endereço público da API é temporário;
atualize a variável da Vercel e faça novo deploy quando o endereço mudar.
Não use dados reais de pacientes nesse ambiente.

## Ata do exercício

A tela oferece exportação em Markdown e JSON. A opção **Imprimir / PDF** abre
o diálogo de impressão do navegador; selecione **Salvar como PDF** para gerar
um arquivo PDF. O sistema não cria nem baixa um PDF automaticamente.
