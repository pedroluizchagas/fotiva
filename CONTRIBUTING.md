# Como contribuir com o Fotiva v2

Este projeto segue **Spec-Driven Development**. Ler `docs/spec/00-constitution.md`
antes de abrir o primeiro PR é obrigatório.

## Fluxo de mudança

```
ideia → spec (ou ajuste de spec) → revisão → tasks → código → testes → PR
```

Nenhuma feature começa em código. Se a spec não existe, ela é escrita primeiro
(seguindo `docs/spec/prompts/templates/feature-spec.md`).

## Convenções de commit

Padrão Conventional Commits, em português curto:

```
feat(events): criar evento com parcelamento automático
fix(payments): corrigir cálculo de saldo ao desmarcar parcela
docs(spec): adicionar F11 - relatórios mensais
chore(ci): adicionar workflow de type-check
refactor(galleries): mover sharp para função node runtime
test(auth): cobrir fluxo de reset de senha
```

Escopos válidos: `auth`, `clients`, `events`, `payments`, `galleries`,
`contracts`, `chat`, `notifications`, `admin`, `lgpd`, `infra`, `spec`, `ci`.

## Branches

- `main` — sempre deployável, protegida.
- `feat/<feature-id>-<slug>` — ex.: `feat/F03-events-status-flow`.
- `fix/<área>-<slug>` — ex.: `fix/payments-saldo-negativo`.
- `chore/<slug>` — manutenção, deps, infra.

## Checklist antes de pedir review

- [ ] Spec da feature está atualizada (ou ADR registra divergência)
- [ ] `pnpm typecheck` passa
- [ ] `pnpm lint` passa
- [ ] `pnpm test` passa (unitários + integração)
- [ ] Cobertura crítica não regrediu (auth, parcelas, webhook Stripe)
- [ ] Tem Playwright se a mudança toca fluxo de usuário
- [ ] Migrations Prisma incluídas e testadas em ambiente limpo
- [ ] Sem `console.log`, `TODO` sem dono, ou código comentado
- [ ] Sentry continua capturando (não suprimiu erros pra "passar")

## Delegando para agente IA

Para passar uma feature para Claude Opus, use:

```
docs/spec/prompts/00-system-context.md   (carregar sempre primeiro)
+
docs/spec/prompts/02-implement-feature.md (template da tarefa)
+
docs/spec/features/<FXX>-<feature>.md     (spec específica)
```

O agente entrega: PR com código + testes + atualização da spec se necessário.
Humano revisa: aderência à spec, não regressão, decisões de arquitetura.

## Definição de pronto (DoD)

Uma feature está pronta quando:

1. Spec marca todos os critérios de aceitação verdes.
2. Testes cobrem golden path + 2 edge cases principais.
3. Documentação de API gerada (rotas listadas em `docs/spec/07-api-contracts.md`).
4. Métrica de sucesso instrumentada (Sentry breadcrumb, métrica no painel admin).
5. Deploy preview na Vercel manualmente testado pelo autor.
6. PR aprovado por pelo menos uma revisão humana.
