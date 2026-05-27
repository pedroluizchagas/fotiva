# ADR 0002 — Next.js fullstack na Vercel (sem backend separado)

Data: 2026-05-27
Status: accepted

## Contexto

Na v1 havia 2 projetos: `backend` (Express) e `frontend` (CRA). Cada um com
seu deploy no Render free. Resultado prático:

- 2 cold starts independentes.
- 2 conjuntos de envs.
- CORS configurado e debugado manualmente.
- Dev junior tinha que entender 2 stacks para uma mudança simples.
- Render free dormia em 15min; a primeira request do cliente após dormir
  pegava 30s.

Para 1.000 MAUs, a opção mais simples e barata seria juntar tudo em um único
deploy.

## Decisão

Usar **Next.js 14 App Router como fullstack** em **Vercel**:

- Frontend (RSC + client components) e API (`app/api/*` Route Handlers +
  Server Actions) no mesmo projeto.
- Vercel Hobby (free) suporta o tráfego previsto até 1.000 MAUs sem custo
  fixo significativo.
- Edge runtime como default; Node runtime explícito para rotas que precisam
  (Sharp em upload, PDF, webhook Stripe com raw body).
- Vercel Cron + Inngest como agendadores.

## Alternativas consideradas

1. **Cloudflare Workers + Hono.**
   - Prós: free 100k req/dia, edge global, sem cold start.
   - Contras: Workers não roda Sharp (libvips nativo), exige Hyperdrive para
     conexão Postgres convencional. Para 1 stack só de API isolada é
     excelente; para Next.js fullstack o caminho fica mais complexo.

2. **Fly.io com container Node + Next.js standalone.**
   - Prós: container Node tradicional, $5/mês cobre o caso.
   - Contras: paga desde o dia 1 (não tem free real para sempre), gerencia
     processos manualmente, sem cron nativo.

3. **Render Starter $7/mês.**
   - Prós: parecido com o que já tinham na v1.
   - Contras: paga desde o dia 1, sem CDN/edge tão boa quanto Vercel.

4. **Backend separado Express + Frontend Vercel.**
   - Prós: separação clara.
   - Contras: replica o problema da v1 com nome novo.

## Consequências

**Positivas:**
- 1 deploy, 1 codebase, 1 dev experience.
- Free tier Vercel + Supabase + R2 sustenta 1.000 MAUs no início.
- Streaming SSE para chat IA é first-class.
- Preview por PR sai grátis.
- Migrar para Fly.io ou outro provedor depois é viável (Next.js standalone
  funciona em qualquer Node).

**Negativas:**
- Vercel é proprietária; lock-in modesto via features (`vercel.json`,
  middleware, cron).
- Limites do Hobby (10s default function timeout, 4.5MB body) exigem
  estratégia explícita para upload e PDF — endereçada via `runtime =
  'nodejs'` + `maxDuration` em rotas específicas.
- Custo fica imprevisível em pico de tráfego (consumo medido). Mitigação:
  Web Analytics + alerta no painel admin de custo Vercel mensal.

**Plano B documentado:** se Vercel ficar caro (> $100/mês) ou se latência
de Sharp atrapalhar, migrar para Fly.io com container Node tradicional. A
arquitetura interna do código (server actions, route handlers, prisma)
sobrevive a essa migração.
