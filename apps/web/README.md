# apps/web

Aplicação Next.js 15 (App Router) — fullstack do Fotiva v2.
Frontend + API + Server Actions em um único deploy.

## Pré-requisitos

- Node.js 20+
- pnpm 9+
- Conta Supabase com projeto criado (free tier)
- (Opcional) Stripe, Resend, R2 — placeholders aceitos no `.env.local` na
  fase 0.

## Setup

```bash
# 1. Na raiz do monorepo:
pnpm install

# 2. Variáveis de ambiente:
cp apps/web/.env.example apps/web/.env.local
# editar .env.local com URLs e chaves reais do Supabase

# 3. Migrations no banco:
pnpm db:migrate

# 4. Dev server:
pnpm dev
# abre http://localhost:3000
```

## Scripts úteis

```bash
pnpm dev                  # next dev
pnpm build                # next build
pnpm lint                 # eslint --max-warnings 0
pnpm typecheck            # tsc --noEmit
pnpm test                 # vitest unitários + integração
pnpm test:e2e             # playwright
pnpm db:migrate           # prisma migrate dev (nova migration interativa)
pnpm db:migrate:deploy    # prisma migrate deploy (CI/prod)
pnpm db:studio            # prisma studio
```

## Estrutura

Detalhada em `docs/spec/05-architecture.md`. Resumo:

```
apps/web/
├── app/                  # App Router (RSC + API)
│   ├── (auth)/           # sign-in, sign-up
│   ├── (app)/            # rotas protegidas (dashboard…)
│   ├── (public)/         # landing
│   └── api/              # Route Handlers
├── components/           # ui (shadcn) + features
├── lib/
│   ├── db.ts             # Prisma singleton
│   ├── env.ts            # validação Zod das envs
│   ├── auth.ts           # requireUser, getCurrentUser
│   └── supabase/         # server + browser + middleware
├── prisma/
│   ├── schema.prisma
│   └── migrations/
└── tests/
    ├── unit/
    ├── integration/
    └── e2e/
```

## Princípios de código

- `strict: true` no TypeScript, `noUncheckedIndexedAccess: true`.
- Nada de `any` sem comentário justificando.
- Toda entrada externa passa por Zod.
- Operações financeiras dentro de `prisma.$transaction`.
- RLS habilitado em toda tabela com `user_id` (Postgres é a linha final de
  defesa).
- Server Action para mutações originadas de página; Route Handler para
  consumidores externos (webhook, agente IA).

## Onde encontrar regras

- Spec da feature em `docs/spec/features/FXX-*.md`.
- Convenções de API em `docs/spec/07-api-contracts.md`.
- Padrões de teste em `docs/spec/prompts/04-write-tests.md`.
- Decisões de stack em `docs/adr/`.
