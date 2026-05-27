# Architecture Decision Records (ADR)

Decisões arquiteturais não-óbvias e suas justificativas. Toda mudança de
stack ou de abordagem estrutural produz um ADR.

## Formato

Cada ADR segue [MADR](https://adr.github.io/madr/) simplificado:

```
# ADR XXXX — Título curto

Data: AAAA-MM-DD
Status: proposed | accepted | superseded by ADR-XXXX | deprecated

## Contexto
## Decisão
## Alternativas consideradas
## Consequências
```

## Índice

| # | Título | Status |
|---|---|---|
| 0001 | Refatorar v1 ao invés de evoluir | accepted |
| 0002 | Next.js fullstack na Vercel (sem backend separado) | accepted |
| 0003 | Supabase para Postgres + Auth + RLS | accepted |
| 0004 | Cloudflare R2 para storage de fotos | accepted |
| 0005 | Stripe apenas (cartão), sem PIX recorrente na v1 | accepted |
| 0006 | Vercel AI SDK para chat com function calling | accepted |
