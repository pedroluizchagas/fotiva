# Prompt — Implementar feature

Versão: 1.0  ·  Carregue antes: `00-system-context.md`

## Como usar

Substitua `{FEATURE_ID}` (ex.: `F02`) e `{FEATURE_NAME}` (ex.: `Clientes`) no
prompt antes de enviar.

---

## Tarefa

Você vai implementar a feature **{FEATURE_ID} — {FEATURE_NAME}**.

A spec completa está em `docs/spec/features/{FEATURE_ID}-*.md`.
Considere a spec **vinculante**: tudo o que está em "Critérios de aceitação"
precisa virar código + teste verde.

## Antes de codar

1. Leia a spec inteira.
2. Leia os specs estruturais relevantes:
   - `04-domain-model.md` (entidades envolvidas).
   - `06-data-model.md` (tabelas).
   - `07-api-contracts.md` (convenções).
   - `08-non-functional.md` (NFRs aplicáveis).
3. Liste em até 10 bullets o plano concreto: arquivos a criar, migrations a
   adicionar, rotas a expor, telas a entregar, testes a escrever.
4. **Pause e mostre o plano ao humano** antes de iniciar mudanças no código.
   Aguarde confirmação.

## Padrões obrigatórios desta feature

- Migration Prisma com nome `XXXX_{feature_id}_{slug}`.
- Schema Zod em `apps/web/lib/schemas/{recurso}.ts`, importado por server e
  client.
- Server Actions para mutações originadas em página Next; Route Handlers
  para consumidores externos.
- `requireUser()` no início de cada server action / handler autenticado.
- Transações financeiras em `prisma.$transaction`.
- RLS policy declarada na migration, não na aplicação.
- Sentry breadcrumb antes de cada operação financeira ou de domínio crítica.
- Testes:
  - Unit do schema (Zod).
  - Integration do(s) endpoint(s) principal(is).
  - 1 e2e do fluxo happy path com Playwright.

## Estrutura típica de PR

```
feat({escopo}): {resumo curto}

closes: docs/spec/features/{FEATURE_ID}-*

Implementa:
- {bullet do que entrega}
- ...

Spec atualizada: {sim/não, em qual parte}
ADR criado: {sim/não, link}
Breaking changes: {nenhum / lista}
```

## Quando você terminar

1. Marque todos os "Critérios de aceitação" da spec verdes (commit com
   ajuste na spec).
2. Atualize `docs/spec/07-api-contracts.md` se adicionou rotas.
3. Adicione exemplos de uso no detalhe do endpoint na própria spec (request +
   response).
4. Rode `pnpm typecheck && pnpm lint && pnpm test`. Tudo verde.
5. Anexe screenshot/gif de cada tela nova no PR.
6. Preencha o checklist em `CONTRIBUTING.md`.
7. Atribua revisor humano.

## Quando você ficar travado

Se durante a implementação você descobrir:

- Ambiguidade na spec → pare e pergunte.
- Inconsistência entre a spec e o que faz sentido técnico → pare e pergunte;
  proponha 2 caminhos com prós/contras.
- Spec subestimou complexidade → escreva o trade-off, peça aprovação para
  reduzir escopo ou estender prazo.

**Nunca** silenciosamente "interpretar" a spec. Preferimos pausar do que
descobrir um desvio em revisão.

## Checagens finais antes de pedir review

- [ ] Migrations rodam em DB limpo: `pnpm db:migrate:deploy`.
- [ ] RLS testada com 2 Users distintos (User A não vê dados do B).
- [ ] Mensagens de erro são amigáveis e em português.
- [ ] Acessibilidade básica (axe sem violations críticas) nas telas novas.
- [ ] Sem regressão: telas/endpoints fora desta feature continuam funcionando.
- [ ] Métricas/breadcrumbs descritas na spec foram instrumentadas.

## Histórico

- v1.0 (2026-05-27): criação.
