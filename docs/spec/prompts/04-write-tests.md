# Prompt — Escrever / aumentar testes

Versão: 1.0  ·  Carregue antes: `00-system-context.md`

## Tarefa

Aumentar cobertura de testes de **{ALVO}** (feature, arquivo, ou módulo
específico). O alvo é informado pelo humano no momento da delegação.

## Pirâmide de teste do Fotiva

| Camada | Ferramenta | Cobre | Quanto temos |
|---|---|---|---|
| Unit | Vitest | Função pura, schema Zod, helper, regra de negócio isolada | Maioria |
| Integration | Vitest + DB real (Supabase branch ou container) | Route handler + Server Action + DB + RLS | Cobertura dos endpoints principais |
| E2E | Playwright | Fluxo crítico de usuário (signup → criar evento → marcar parcela paga → criar galeria) | Apenas 5 fluxos golden path |

**Regra de ouro:** não mocke a fronteira sob teste.
- Testando função que chama Prisma? Use DB real.
- Testando handler que chama Stripe? Use Stripe test mode + webhook signing
  real.
- Testando job que envia e-mail? Use Resend sandbox.

## Estratégia por tipo

### Unit (schemas Zod, helpers de moeda, datas)

- Para cada schema: ao menos 1 caso válido + 3 inválidos (faltando campo
  obrigatório, formato errado, valor fora de range).
- Helpers determinísticos: tabela `[input, expected]` com `it.each`.

### Integration (endpoint + DB)

- Setup: cria User de teste, autentica, executa request.
- Teardown: limpa apenas dados do User do teste.
- 1 happy path + 2 edge cases (RLS bloqueia outro User; entrada inválida
  retorna 400).
- Mantenha o teste rápido: < 500ms por caso.

### E2E (Playwright)

- Use `test.beforeEach` para semear DB e logar.
- Selecione por `data-testid` (não por texto, que muda).
- Screenshots/vídeo automáticos em falha.
- Roda em CI por PR (só os 5 críticos).

## Como rodar localmente

```bash
pnpm test               # vitest, watch=false
pnpm test:watch         # vitest watch
pnpm test:coverage      # com cobertura
pnpm test:e2e           # playwright
```

## Antes de subir os testes

1. Rodar `pnpm test:coverage` e olhar quais linhas do alvo ainda não estão
   cobertas. Priorizar:
   - Branches de erro (catch, throw).
   - Validações Zod.
   - Transações (caminho de rollback).
2. Não mira em 100% como vaidade. Mira nos **caminhos críticos**:
   - Operações financeiras.
   - Auth e RLS.
   - Webhook Stripe (idempotência).
   - Upload + processamento de imagem.

## Padrões obrigatórios

- Cada teste tem nome em português curto: `it('marcar parcela paga atualiza
  saldo do evento')`.
- Sem testes que dependem de ordem (`describe.concurrent` quando possível).
- Sem `sleep(ms)` mágico. Use `waitFor`/`expect.poll`.
- Snapshots banidos exceto em PDF e e-mail HTML.

## Critérios de pronto

- [ ] Cobertura do alvo aumentou em pelo menos X% (informado pelo humano).
- [ ] Todos os testes verdes localmente e em CI.
- [ ] Nenhum teste flaky (rodou 5x seguidas verde).
- [ ] Atualizou `CONTRIBUTING.md` se a estratégia de teste mudou.

## Histórico

- v1.0 (2026-05-27): criação.
