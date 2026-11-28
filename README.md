# Rodízio · Família Spotify

App do rodízio de pagamento do plano família. Página do grupo para os membros (sem login) e painel do dono.

- Front-end: React + Vite + TypeScript + Tailwind
- Banco, login e fotos: Supabase
- Hospedagem: Cloudflare Workers (Static Assets) com cron diário

Sem as chaves do Supabase o app roda em **modo prévia**, com os dados reais dos cartões salvos só no navegador.

## Rodar no PC

```
npm install
npm run dev          # http://localhost:5173 (modo prévia se não houver .env.local)
```

## Colocar no ar (uma vez)

### 1. Supabase
1. Crie um projeto em supabase.com (plano Free, região São Paulo).
2. **SQL Editor** → cole e rode `supabase/migrations/20261128000000_schema.sql`.
3. **Authentication → Users → Add user**: crie o usuário do dono (e-mail e senha, marque "Auto Confirm").
4. **SQL Editor** → abra `supabase/seed.sql`, troque `EMAIL_DO_DONO@exemplo.com` pelo e-mail do passo 3 e rode. A mensagem final mostra o link público do grupo.
5. **Authentication → Sign In / Providers**: desligue "Allow new users to sign up" (só o dono entra).
6. **Authentication → URL Configuration**: em Site URL coloque o endereço do site (ex.: `https://rodizio.seu-usuario.workers.dev`) e adicione `https://SEU-SITE/painel` em Redirect URLs.
7. **Project Settings → API**: copie a Project URL e a chave `anon` `public`.

### 2. Front-end
Crie `.env.local` a partir de `.env.example` com a URL e a chave anon.

### 3. Cloudflare
1. Em `wrangler.jsonc`, preencha `SUPABASE_URL` e `SUPABASE_ANON_KEY` (a anon é pública, pode ficar no arquivo).
2. `npx wrangler login`
3. `npm run deploy`

O cron roda todo dia às 06:17 (Brasília) e consulta o banco para o projeto Free não pausar.

**Backup semanal (opcional):** `npx wrangler r2 bucket create rodizio-backups`, descomente `r2_buckets` no `wrangler.jsonc` e rode `npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY`. Todo domingo um JSON com as 4 tabelas vai para o R2.

## Depois de publicar
- Entre em `/painel`, abra **Membros** e coloque as fotos (câmera ou galeria).
- Em **Ajustes**, preencha nome de quem recebe e cidade do PIX, e copie o link do grupo para mandar no WhatsApp.

## Estrutura

| Pasta / arquivo | O que é |
| --- | --- |
| `supabase/migrations/20261128000000_schema.sql` | Tabelas, RLS, função pública `get_public_group`, bucket de fotos |
| `supabase/seed.sql` | Dados reais do Ano 7 e Ano 8 |
| `src/data/remote.ts` | Leitura e gravação no Supabase (só envia o que mudou) |
| `src/data/store.tsx` | Estado do app; modo prévia, banco ou somente leitura |
| `src/pages/Gates.tsx` | Carrega a página pública e o painel com login |
| `src/lib/pix.ts` | PIX copia e cola (BR Code, CRC16 conferido com o exemplo do Banco Central) |
| `worker/index.ts` | Worker do Cloudflare: site + cron |

## Segurança
- Visitantes não leem nenhuma tabela; a página pública só abre com slug + token certos.
- O dono só vê e altera o próprio grupo (RLS), inclusive as fotos.
- Trocar o link em **Ajustes → Gerar novo link** invalida o link antigo.
- A página não é indexada pelo Google (`noindex`).

## Scripts
| Comando | Faz |
| --- | --- |
| `npm run dev` | Servidor local |
| `npm run build` | Build para o Cloudflare |
| `npm run build:preview` | Build da prévia estática (rotas com #) |
| `npm run deploy` | Build + publicação no Cloudflare |
| `npm run check:worker` | Confere a tipagem do Worker |
