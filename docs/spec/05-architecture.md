# Arquitetura Técnica

Visão de **como** o sistema é construído fisicamente. Stack canônica fixada na
Constituição (Artigo V) e em ADRs 0001–0006.

## Visão geral

```
┌──────────────────────────────────────────────────────────────────┐
│                      Vercel (Hobby/Pro)                          │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  Next.js 14 App Router (apps/web)                          │  │
│  │  ┌────────────┐  ┌────────────────┐  ┌──────────────────┐  │  │
│  │  │  app/      │  │ app/api/*      │  │ app/api/photo/*  │  │  │
│  │  │  (RSC +    │  │ (Edge default) │  │ (Node runtime    │  │  │
│  │  │   client)  │  │                │  │  para Sharp)     │  │  │
│  │  └─────┬──────┘  └───────┬────────┘  └────────┬─────────┘  │  │
│  └────────┼─────────────────┼────────────────────┼────────────┘  │
└───────────┼─────────────────┼────────────────────┼───────────────┘
            │                 │                    │
            ▼                 ▼                    ▼
    ┌────────────┐    ┌──────────────────┐  ┌────────────────┐
    │  Browser   │    │ Supabase Postgres│  │ Cloudflare R2  │
    │  (PWA)     │    │ + Auth + RLS     │  │ (S3-compat)    │
    └────────────┘    └──────────────────┘  └────────────────┘
                              │
                              ▼ (via Prisma)
                       ┌─────────────┐
                       │ Connection  │
                       │   Pooler    │
                       │ (PgBouncer) │
                       └─────────────┘
```

Plus, fora do request path:

- **Stripe** — webhook entra em `/api/webhook/stripe` (Node runtime, raw body).
- **Resend** — chamado de Server Actions e de jobs Inngest.
- **Evolution API** — chamado de jobs Inngest (lembretes WhatsApp).
- **Sentry** — captura no client e no server.
- **Inngest / Vercel Cron** — execução de jobs agendados.

## Decisões-chave (resumo dos ADRs)

| Decisão | Por quê | ADR |
|---|---|---|
| Next.js fullstack (sem backend separado) | 1 deploy, 1 codebase, free tier Vercel cobre 1.000 MAUs | 0002 |
| Supabase (DB + Auth) | RLS elimina classe de bugs de autorização; auth grátis até 50k MAU | 0003 |
| Prisma com connection pooler do Supabase | Migrations versionadas, tipos automáticos, pooler resolve serverless cold starts | 0003 |
| R2 para fotos | Egress zero, S3-compatible, free 10GB | 0004 |
| Stripe (cartão recorrente, sem PIX) | Decisão consciente de simplificar v1, aceitar churn brasileiro | 0005 |
| Vercel AI SDK para chat | Streaming + function calling pronto, troca de modelo trivial | 0006 |

## Mapa de runtimes

Cada rota tem um runtime explícito declarado:

| Rota | Runtime | Razão |
|---|---|---|
| `app/api/auth/*` | edge | Latência baixa, sem libs pesadas. |
| `app/api/clients/*` | edge | CRUD via Prisma + Pooler. |
| `app/api/events/*` | edge | CRUD via Prisma + Pooler. |
| `app/api/installments/*` | edge | CRUD via Prisma + Pooler. |
| `app/api/payments/stripe/*` | edge | Lê estado, não processa imagem. |
| `app/api/webhook/stripe` | nodejs | Precisa `runtime = 'nodejs'` para `req.body raw`. |
| `app/api/galleries/*/upload` | nodejs | Sharp processa imagem. Timeout 60s. |
| `app/api/galleries/*/download` | edge | Apenas gera signed URL R2. |
| `app/api/chat/*` | edge | Streaming SSE. |
| `app/api/contracts/*/pdf` | nodejs | Geração PDF com lib node. |

## Camadas do código (apps/web)

```
apps/web/
├── app/                      # Rotas Next.js (RSC + API)
│   ├── (auth)/               # login, signup, reset
│   ├── (app)/                # dashboard, clientes, eventos…
│   ├── (public)/             # landing, galeria/[id]
│   └── api/                  # endpoints
├── components/               # UI (shadcn)
│   ├── ui/                   # primitivos (button, dialog…)
│   └── features/             # componentes específicos de feature
├── lib/
│   ├── db.ts                 # Prisma client singleton
│   ├── supabase/             # createServerClient, createBrowserClient
│   ├── auth.ts               # getCurrentUser, requireUser
│   ├── stripe.ts             # client Stripe + helpers
│   ├── r2.ts                 # cliente S3 para R2
│   ├── sharp.ts              # pipeline de imagem
│   ├── resend.ts             # envio de e-mail tipado
│   ├── evolution.ts          # WhatsApp
│   ├── ai/                   # AI SDK, tools, prompts
│   ├── events/               # event bus em memória
│   ├── jobs/                 # Inngest functions
│   └── utils/                # formatters, validators
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/                  # Playwright
└── public/                   # estáticos, manifest.json, sw.js
```

## Padrões obrigatórios

### Server Actions vs Route Handlers

- **Server Action** quando a UI da própria página dispara mutação (criar evento
  pelo formulário, marcar parcela paga). Validação Zod + revalidação automática.
- **Route Handler** (`route.ts`) quando o consumidor não é uma página Next
  (webhook Stripe, agente IA chamando function call, mobile no futuro).

### Validação

Toda entrada externa passa por Zod. Schemas em `lib/schemas/` colocalizado por
feature (`lib/schemas/event.ts`, `lib/schemas/client.ts`). Server e cliente
importam do mesmo arquivo.

### Autorização

Camadas:

1. **Middleware Next** — protege rotas autenticadas (redireciona para `/login`).
2. **`requireUser()`** em Server Actions / Route Handlers — devolve `User` ou
   lança 401.
3. **RLS Postgres** — última linha de defesa. Toda query passa por `auth.uid()`.

A camada 3 é a definitiva. Se RLS bloquear uma query que a aplicação achou
que devia rodar, o bug é da aplicação.

### Transações

Operações que mutam dinheiro ou estado encadeado usam `prisma.$transaction`:

```ts
await prisma.$transaction(async (tx) => {
  await tx.installment.update({ where: { id }, data: { status: 'paid', paid_at: new Date() } });
  await tx.payment.create({ data: { event_id, amount, source: 'manual' } });
});
```

Não há "marcar como pago" sem registrar o Payment correspondente.

### Idempotência

- Webhook Stripe: tabela `processed_stripe_events` com unique em `event_id`.
- E-mail/WhatsApp de lembrete: chave `(installment_id, reminder_type, due_date)`
  unique em `sent_reminders`.
- Job Inngest: id determinístico por execução-alvo.

### Logs e observabilidade

- `console.log` proibido em código de produção (lint regra).
- Sentry para erros (server + client).
- Breadcrumbs explícitos antes de operações financeiras:
  `Sentry.addBreadcrumb({ category: 'payment', message: 'mark installment paid', data })`.
- Métricas (Sentry Performance ou OpenTelemetry simples):
  - Latência de Stripe webhook.
  - Tempo de upload por foto.
  - Taxa de erro de e-mail Resend.

## Ambientes

| Ambiente | URL | Dados | Stripe | Resend |
|---|---|---|---|---|
| `local` | `http://localhost:3000` | DB local Supabase ou branch | Test mode | Sandbox |
| `preview` | `*.vercel.app` (por PR) | Branch DB do Supabase | Test mode | Sandbox |
| `staging` | `staging.fotiva.com.br` | DB staging | Test mode | Sandbox |
| `production` | `fotiva.com.br` | DB prod | Live mode | Prod |

**Regras:**
- Sem credencial de produção em `.env.local`. Vercel Env Secrets é a fonte.
- Migrations rodam automaticamente em `staging`, manualmente em `production`
  via `pnpm db:migrate:deploy` no workflow.
- Banco de produção tem snapshot diário automatizado (Supabase Pro).

## Deploy

1. PR aberto → Vercel cria preview, GitHub Actions roda lint+typecheck+test.
2. Merge em `main` → Vercel faz deploy de `staging`.
3. Tag `vX.Y.Z` → workflow promove para `production` (com aprovação manual).
4. Sentry release é criado automaticamente; sourcemaps subidos.

## Como o agente IA roda

```
Browser  ─(stream)─►  app/api/chat/route.ts
                          │
                          ├── usa Vercel AI SDK (streamText)
                          ├── carrega tools (createEvent, listOverdue…)
                          ├── tool execute = chama Server Action/Prisma direto
                          ├── persiste mensagens em chat_messages
                          └── devolve stream para o cliente
```

Tools são funções TS tipadas com Zod. Quando o modelo decide chamar uma tool,
o SDK valida o input e executa. Falha de validação volta como erro para o
modelo, que pode tentar novamente.

Detalhes em `features/F07-chat-ai.md`.
