# Prompt — Bootstrap do repositório

Versão: 1.0  ·  Carregue antes: `00-system-context.md`

## Tarefa

Criar o esqueleto do projeto `fotiva-v2` em `apps/web/`. Esta é a primeira
tarefa concreta de código. Após este PR, o repositório deve compilar, passar
no CI, e ter uma página `/` rodando em preview Vercel.

## O que entregar

### 1. Estrutura

```
fotiva-v2/
├── apps/
│   └── web/
│       ├── app/
│       │   ├── (auth)/sign-in/page.tsx
│       │   ├── (auth)/sign-up/page.tsx
│       │   ├── (app)/dashboard/page.tsx
│       │   ├── (public)/page.tsx          # landing placeholder
│       │   ├── api/health/route.ts
│       │   ├── layout.tsx
│       │   └── globals.css
│       ├── components/
│       │   ├── ui/                        # shadcn primitives
│       │   └── layout/AppShell.tsx
│       ├── lib/
│       │   ├── db.ts                      # Prisma singleton
│       │   ├── supabase/server.ts
│       │   ├── supabase/client.ts
│       │   ├── auth.ts                    # requireUser, getCurrentUser
│       │   ├── env.ts                     # zod-validated env
│       │   └── sentry.ts
│       ├── prisma/
│       │   ├── schema.prisma              # com apenas users + auth trigger
│       │   └── migrations/0001_init/
│       ├── tests/
│       │   └── env.test.ts                # smoke test do env
│       ├── public/
│       │   ├── favicon.ico
│       │   └── manifest.json
│       ├── middleware.ts                  # auth gate
│       ├── next.config.mjs
│       ├── tailwind.config.ts
│       ├── tsconfig.json                  # strict: true, paths: { @/* }
│       ├── package.json
│       └── .env.example
├── .github/
│   └── workflows/
│       ├── ci.yml                         # lint + typecheck + test
│       └── deploy-preview.yml             # vercel preview
├── .gitignore
├── package.json                           # root, pnpm workspaces
├── pnpm-workspace.yaml
└── README.md (já existe)
```

### 2. package.json (root)

```json
{
  "name": "fotiva",
  "private": true,
  "packageManager": "pnpm@9",
  "scripts": {
    "dev": "pnpm --filter web dev",
    "build": "pnpm --filter web build",
    "typecheck": "pnpm --filter web typecheck",
    "lint": "pnpm --filter web lint",
    "test": "pnpm --filter web test"
  },
  "devDependencies": {
    "typescript": "^5.5"
  }
}
```

### 3. package.json (apps/web)

Dependências (use versões compatíveis no ato da execução):

- `next` 14 latest, `react`, `react-dom`
- `@supabase/supabase-js`, `@supabase/ssr`
- `@prisma/client`, `prisma`
- `zod`, `@hookform/resolvers`, `react-hook-form`
- `tailwindcss`, `@tailwindcss/forms`, `class-variance-authority`,
  `clsx`, `tailwind-merge`
- `lucide-react`
- `@sentry/nextjs`
- Dev: `vitest`, `@vitest/coverage-v8`, `@playwright/test`, `eslint`,
  `eslint-config-next`, `prettier`, `prettier-plugin-tailwindcss`,
  `@types/node`, `@types/react`.

Scripts:

```json
{
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "next lint --max-warnings 0",
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:e2e": "playwright test",
  "db:generate": "prisma generate",
  "db:migrate": "prisma migrate dev",
  "db:migrate:deploy": "prisma migrate deploy",
  "db:studio": "prisma studio",
  "db:seed": "tsx prisma/seed.ts"
}
```

### 4. `lib/env.ts`

Validação de **todas** as variáveis de ambiente com Zod. Falhar no boot
se algo faltar.

```ts
import { z } from 'zod';

const schema = z.object({
  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  // Postgres (Prisma)
  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url(),
  // App
  NEXT_PUBLIC_APP_URL: z.string().url(),
  // Sentry
  SENTRY_DSN: z.string().url().optional(),
  // Stripe (placeholders nesta fase)
  STRIPE_SECRET_KEY: z.string().startsWith('sk_').optional(),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_').optional(),
});

export const env = schema.parse(process.env);
```

### 5. Migration `0001_init`

Apenas:

- Extensão `unaccent`.
- Tabela `users` (campos do `06-data-model.md`).
- Trigger `on_auth_user_created` que insere linha em `users` ao criar em
  `auth.users` do Supabase.
- RLS ligado em `users`, policy `auth.uid() = id`.

Outras tabelas virão nas migrations das features (F02, F03, etc).

### 6. CI (`.github/workflows/ci.yml`)

Roda em todo PR:
- `pnpm install --frozen-lockfile`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- Build (opcional, mais lento)

### 7. README de `apps/web`

Como rodar localmente:
- Copiar `.env.example` para `.env.local` e preencher.
- `pnpm install`
- `pnpm db:migrate`
- `pnpm dev`

### 8. Página `/`

Landing placeholder, sem fluxo real. Apenas confirma que app está vivo,
com link "Em breve" para `/sign-up`.

### 9. Página `/dashboard` (protegida)

Mostra "Olá, {nome}". Demonstra `requireUser()` + middleware funcionando.

### 10. `/api/health`

```json
{ "status": "ok", "version": "0.1.0", "time": "ISO" }
```

## O que NÃO entregar nesta task

- Implementação de F01–F10 (virão em PRs próprios).
- Configuração de Stripe webhook (vem em F01).
- Sharp / R2 (vem em F05).
- Inngest jobs (vem em F08).
- Sentry configurado de verdade (placeholders ok).

## Critérios de pronto

- [ ] PR único, com commit message limpo: `chore(infra): bootstrap repo`.
- [ ] CI verde.
- [ ] Vercel preview funcional.
- [ ] `pnpm dev` local funciona com `.env.example` preenchido pelo dev.
- [ ] `/api/health` responde 200.
- [ ] `/dashboard` redireciona para `/sign-in` quando sem sessão.

## Checagens antes de pedir review

Rode mentalmente:
- `pnpm typecheck` passa?
- `pnpm lint` zero warnings?
- Mudou alguma spec? Atualize.
- Criou dependência nova fora da lista? Abra ADR.
- Criou `console.log`? Remova.

## Histórico

- v1.0 (2026-05-27): criação.
