# Resumo

<!-- 1-3 frases descrevendo o que muda e POR QUE. -->

## Spec / ADR vinculada

- [ ] `docs/spec/features/F0X-*.md`
- [ ] `docs/adr/000X-*.md` (se decisão arquitetural)

## Checklist (ver CONTRIBUTING.md)

- [ ] Spec atualizada (ou ADR registra divergência)
- [ ] `pnpm typecheck` verde
- [ ] `pnpm lint` zero warnings
- [ ] `pnpm test` verde
- [ ] Migrations Prisma incluídas e testadas em DB limpo
- [ ] RLS testada com 2 Users distintos (se aplicável)
- [ ] Sem `console.log`, TODO sem dono ou código comentado
- [ ] Sentry breadcrumbs adicionados em operações sensíveis (se aplicável)
- [ ] Screenshots/gif de telas novas anexados

## Como testar

<!-- Passos reproduzíveis para o revisor. -->

## Risco

- [ ] Baixo (sem efeito em prod existente)
- [ ] Médio (toca feature em uso, com fallback)
- [ ] Alto (mudança de schema, billing, ou auth)
