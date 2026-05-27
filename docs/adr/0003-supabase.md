# ADR 0003 — Supabase para Postgres + Auth + RLS

Data: 2026-05-27
Status: accepted

## Contexto

A v1 usava MongoDB com `Mongoose`. Resultou em:

- Sem transações cross-document garantidas (e o domínio é financeiro).
- Sem joins eficientes (eventos↔parcelas↔pagamentos).
- Autorização escrita à mão em cada query (`WHERE userId = req.user._id`).
- Sem RLS — qualquer endpoint que esquecesse o filtro vaza dados de outro
  usuário.

Para a v2, precisamos de:
1. Banco relacional com transações ACID.
2. Auth gerenciada com fluxos prontos (reset, magic link).
3. **Row Level Security** como linha de defesa final de autorização.

## Decisão

Usar **Supabase** para:
- Postgres (gerenciado).
- Auth (gerenciada, cookie httpOnly via `@supabase/ssr`).
- RLS habilitado em todas tabelas com `user_id`, policy padrão `auth.uid()
  = user_id`.
- Storage do Supabase NÃO usado para fotos (ver ADR 0004 — R2).

O acesso ao Postgres é feito via **Prisma** (não via SDK Supabase), pois
queremos:
- Migrations versionadas e reversíveis.
- Tipos automáticos.
- Schema único como fonte da verdade.

Connection string:
- `DATABASE_URL` aponta para o **pooler** do Supabase (PgBouncer) — usado
  pelas funções serverless da Vercel.
- `DIRECT_URL` aponta para o cluster diretamente — usado apenas por
  `prisma migrate`.

Auth flow:
- `@supabase/ssr` cria server client em RSC e route handlers.
- Trigger Postgres `on_auth_user_created` insere linha em `users` quando
  novo `auth.users` aparece (signup).
- Middleware Next valida sessão e redireciona.

## Alternativas consideradas

1. **Neon Postgres + Auth.js (NextAuth).**
   - Prós: ambos free generosos, neon é Postgres "puro".
   - Contras: Auth.js exige código a mais, e RLS exige passar `request.user`
     manualmente para o cliente do banco (mais infra).

2. **PlanetScale (MySQL).**
   - Prós: free tier antes (não mais).
   - Contras: MySQL com algumas limitações em FK e RLS; ecossistema Postgres
     vence em ferramentas (Prisma, RLS, extensões como `unaccent`).

3. **Render Postgres + custom auth.**
   - Pago desde dia 1; sem ganho real.

4. **Firebase.**
   - NoSQL; mesmo problema da v1.

## Consequências

**Positivas:**
- Auth gerenciada, 50.000 MAUs free.
- RLS elimina uma classe de bug.
- Tipo do `User` no app é sincronizado com `auth.users` via trigger.
- Painel Supabase facilita debug em desenvolvimento.
- Branches de banco (Supabase Pro) permitem PRs com dados isolados.

**Negativas:**
- Free tier limita projeto a 500MB DB + 1GB Storage + 50.000 MAUs. Para
  produção real, plano Pro $25/mês é provável.
- Pooler do Supabase tem limite de prepared statements; Prisma precisa rodar
  em `pgbouncer` mode (`?pgbouncer=true&connection_limit=1`).
- Dependência de Supabase como provedor. Mitigação: schema em Prisma é
  portátil; em emergência migra para Neon/RDS sem reescrever app.

**Compromissos:**
- Toda tabela com `user_id` **deve** ter RLS habilitado na sua migration.
  Lint custom no CI verifica isso.
- Toda Server Action começa com `requireUser()`, mas trata RLS como camada
  final. Se RLS bloquear, o erro é considerado bug da camada de aplicação.
