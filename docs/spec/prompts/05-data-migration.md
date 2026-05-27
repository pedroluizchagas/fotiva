# Prompt — Migração de dados v1 (MongoDB) → v2 (Postgres)

Versão: 1.0  ·  Carregue antes: `00-system-context.md`

## Contexto

A v1 do Fotiva roda em MongoDB Atlas. Tem usuários reais (poucos, mas
existentes — fotógrafos beta do amigo). Precisamos migrá-los para a v2
(Postgres no Supabase) com **zero perda** de dados de cliente, evento,
parcela e pagamento. Galerias da v1 **não** serão migradas (qualidade ruim:
3× duplicação de arquivo, sem thumb real); fotógrafos serão notificados e
orientados a recriar.

## Tarefa

Escrever e executar o script de migração `apps/web/prisma/migrate-from-v1.ts`,
e validar o resultado em ambiente de staging antes de promover.

## Entradas

- `MONGO_URL_V1` — connection string read-only do Mongo da v1.
- `DATABASE_URL` — Postgres v2 (staging primeiro, depois prod).
- `STRIPE_SECRET_KEY` — para reanexar `stripe_customer_id`.
- Arquivo `migration-config.json` com:
  - mapa de Users a migrar (ou "todos").
  - mapa de planos: `starter → essencial`, `normal → estudio`, `pro → estudio`.
  - flag `dry_run` (default true).

## Mapeamentos

### Users

| v1 (`users` Mongo) | v2 (`users` PG) |
|---|---|
| `_id` | `id` (gera novo UUID v7) |
| `email` | `email` |
| `name` | `name` |
| `passwordHash` | **não migrado** (Supabase Auth tem fluxo próprio) |
| `studioName` | `studio_name` |
| `phone` | `phone` |
| `profileImage` (data URL) | `profile_image_url` (subir para R2, devolver URL) |
| `studioLogo` (data URL) | `studio_logo_url` (mesmo) |
| `document` | `document` |
| `contractCounter` | `contract_counter` |
| `subscription.plan` | mapeia para 2 planos |
| `subscription.status` | mapeia (trial→trialing) |
| `subscription.stripeCustomerId` | `subscriptions.stripe_customer_id` |
| `subscription.stripeSubId` | `subscriptions.stripe_subscription_id` |
| `subscription.trialEndsAt` | `trial_ends_at` |
| `subscription.expiresAt` | `current_period_end` |
| `consentAcceptedAt` | `consent_accepted_at` |
| `consentVersion` | `consent_version` |
| `whatsappPhone`, `whatsappApiKey` | `whatsapp_config` (jsonb) |

**Senha:** disparar fluxo "reset por boas-vindas". Cada User recebe e-mail
com link único de magic-link Supabase para definir nova senha. Comunicação
clara que isso é parte da migração.

### Clients

| v1 | v2 |
|---|---|
| `_id` | `id` (novo UUID) |
| `userId` | `user_id` (resolver via mapa) |
| `name` | `name` (gera `name_norm` automaticamente) |
| `phone`, `email`, `cpf`, `birthdate`, `address`, `city`, `state`, `notes` | idem |

### Events

| v1 | v2 |
|---|---|
| `_id` | `id` |
| `userId` | `user_id` |
| `clientId` | `client_id` |
| `eventType` | `event_type` (mantém valores, são strings livres na v1) |
| `eventDate` | `event_date` |
| `location` | `location` |
| `status` | **mapeia 8 → 4** (ver abaixo) |
| `totalValue` (float reais) | `total_value_cents` (×100, arredonda) |
| `amountPaid` | `amount_paid_cents` (×100) |
| `paymentType` | `payment_method` |
| `notes` | `notes` |
| `archived` | `archived` |

Mapa de status:
```
orcamento, contrato_enviado, sinal_recebido, confirmado → 'confirmed'
realizado, fotos_entregues, concluido                  → 'completed'
cancelado                                              → 'canceled'
```

### Installments

`event.installmentList[]` (embed Mongo) → linhas em `installments`.

| v1 (embed) | v2 (row) |
|---|---|
| `number`, `total`, `value × 100`, `dueDate`, `paid`, `paidAt` | idem com `status='paid'` se `paid=true`, senão `'pending'` |

### Payments

A v1 **não tinha Payment como entidade**. Reconstruir:
- Para cada `installmentList[i]` com `paid=true`, criar Payment com
  `installment_id`, `event_id`, `amount_cents`, `source='manual'`,
  `received_at = paidAt`.
- Se `event.amountPaid > SUM(parcelas pagas)`, criar 1 Payment "entrada"
  com a diferença, `installment_id = null`, `received_at = event.createdAt`.

### Expenses

Direto, com `amount × 100`.

### Galleries / Photos

**Não migrar.** Em vez disso:
1. Criar registro placeholder em `galleries` com `status='archived'`,
   `archived_at = now()`, `purge_after = now() + 30d`, `title` mantido,
   `description="Galeria da v1 — recrie em alta qualidade na v2"`.
2. Notificar User por e-mail sobre as galerias migradas como placeholder.

### Chat messages

Não migrar. Histórico v1 era trivial e o modelo é outro na v2.

### AccessLog

Não migrar (não há equivalente útil; v2 escopa logs).

## Algoritmo

```ts
// Pseudo-código
async function migrate({ dryRun }) {
  const v1users = await mongo.users.find({}).toArray();
  const userIdMap = new Map<string, string>();   // mongo _id → pg uuid

  for (const u of v1users) {
    const pgUser = await mapUser(u);
    userIdMap.set(u._id.toString(), pgUser.id);

    if (!dryRun) await prisma.user.create({ data: pgUser });

    const clients = await mongo.clients.find({ userId: u._id }).toArray();
    const clientIdMap = new Map<string, string>();
    for (const c of clients) {
      const pgClient = await mapClient(c, userIdMap);
      clientIdMap.set(c._id.toString(), pgClient.id);
      if (!dryRun) await prisma.client.create({ data: pgClient });
    }

    const events = await mongo.events.find({ userId: u._id }).toArray();
    for (const e of events) {
      const pgEvent = await mapEvent(e, userIdMap, clientIdMap);
      if (!dryRun) {
        await prisma.$transaction(async (tx) => {
          const ev = await tx.event.create({ data: pgEvent });
          for (const inst of pgEvent._installments) {
            const created = await tx.installment.create({ data: { ...inst, event_id: ev.id } });
            if (inst.status === 'paid') {
              await tx.payment.create({
                data: { event_id: ev.id, installment_id: created.id, ... }
              });
            }
          }
          // Payment "entrada" se houver diferença
        });
      }
    }

    await migrateExpenses(u, userIdMap, dryRun);
    await createGalleryPlaceholders(u, userIdMap, dryRun);
  }

  if (!dryRun) await sendMigrationEmails(v1users);
}
```

## Validação (obrigatória antes de promover)

Em staging, comparar:

- `count(v1.users) === count(v2.users)`.
- Para cada User, `count(v1.clients) === count(v2.clients)`.
- Para cada User, `count(v1.events) === count(v2.events)`.
- Para cada Event, `installments.length` confere.
- `SUM(payments.amount_cents) === sum(event.amount_paid_cents)` para todos
  os eventos migrados.
- Spot-check manual: 5 Users escolhidos aleatoriamente, comparar via
  Prisma Studio + Mongo Compass.

## Critérios de pronto

- [ ] `dry_run` rodou sem erros, com relatório de contagem.
- [ ] Validação passou em staging.
- [ ] Plano de rollback documentado (snapshot Postgres antes; truncate em
      caso de problema).
- [ ] E-mails de boas-vindas (com magic link de reset) preparados, mas
      enviados em batch só após migração de produção bem-sucedida.
- [ ] Documentação em `docs/runbooks/migration-v1-to-v2.md`.

## Riscos conhecidos

- E-mail duplicado no Mongo (anomalia da v1): consolidar manualmente; o
  primeiro registro ganha.
- `subscription.stripeCustomerId` órfão (sem assinatura ativa no Stripe):
  marcar `status='expired'`.
- `event.totalValue` negativo (raro mas existe): logar warning, pular.
- Galeria com `status='active'` na v1: fotógrafo perde acesso à URL. **Por
  isso a comunicação é via e-mail antes de cortar.**

## Histórico

- v1.0 (2026-05-27): criação.
