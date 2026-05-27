# Modelo de Dados

Schema lógico. A versão **autoritativa** vive em `apps/web/prisma/schema.prisma`.
Este documento explica intenção e invariantes. Quando o `schema.prisma` for
criado, este doc é mantido em sincronia (PR que muda um, muda o outro).

## Convenções

- **`id`** sempre `uuid v7` (ordenável por tempo), gerado no server.
- **`created_at`** / **`updated_at`** em todas as tabelas, default `now()`.
- **Dinheiro em centavos** (`integer`). Nunca `numeric`/`float`.
- **`deleted_at`** soft delete apenas onde explicitamente necessário (User,
  Client). Padrão é hard delete.
- **Índices** documentados na seção de cada tabela.
- **RLS ligado** em toda tabela com `user_id`. Policy padrão:
  `auth.uid() = user_id` para SELECT/INSERT/UPDATE/DELETE.

## Tabelas

### `users`

Espelha `auth.users` do Supabase, com colunas próprias de domínio. Sincronizado
via trigger Postgres no signup.

```
id                uuid PK (= auth.users.id)
email             text unique not null
name              text not null
studio_name       text
phone             text
profile_image_url text
studio_logo_url   text
document          text                 -- CPF/CNPJ, opcional
contract_counter  int not null default 0
consent_version   text
consent_accepted_at timestamptz
deletion_requested_at timestamptz
deletion_scheduled_for timestamptz
created_at        timestamptz default now()
updated_at        timestamptz default now()
```

Sem `password_hash` (Supabase Auth gerencia). Sem `is_admin` (admin é tabela
separada — ver `admin_users`).

### `subscriptions`

Um-para-um com User. Espelha estado Stripe.

```
id                       uuid PK
user_id                  uuid FK users.id unique
plan                     text  -- 'essencial' | 'estudio'
status                   text  -- 'trialing' | 'active' | 'past_due' | 'canceled' | 'expired'
trial_ends_at            timestamptz
current_period_end       timestamptz
stripe_customer_id       text unique
stripe_subscription_id   text unique
last_payment_at          timestamptz
created_at               timestamptz default now()
updated_at               timestamptz default now()
```

Índice: `(user_id)`, `(stripe_customer_id)`, `(stripe_subscription_id)`.

### `clients`

```
id          uuid PK
user_id     uuid FK users.id
name        text not null
name_norm   text generated always as (unaccent(lower(name))) stored
phone       text
email       text
cpf         text
birthdate   date
address     text
city        text
state       text
notes       text
deleted_at  timestamptz
created_at  timestamptz default now()
updated_at  timestamptz default now()
```

Índices: `(user_id, name_norm)`, `(user_id, email) WHERE email IS NOT NULL`,
`(user_id, deleted_at)`.

Constraint: `unique(user_id, email) WHERE email IS NOT NULL AND deleted_at IS NULL`.

### `events`

```
id                 uuid PK
user_id            uuid FK users.id
client_id          uuid FK clients.id
event_type         text not null      -- 'casamento'|'ensaio'|'formatura'|...
status             text not null default 'draft'
                     -- 'draft' | 'confirmed' | 'completed' | 'canceled'
event_date         timestamptz
location           text
total_value_cents  int not null default 0  CHECK (total_value_cents >= 0)
amount_paid_cents  int not null default 0  CHECK (amount_paid_cents >= 0)
                     CHECK (amount_paid_cents <= total_value_cents)
payment_method     text default 'pix'  -- 'pix'|'cartao'|'dinheiro'|'transferencia'
notes              text
archived           boolean default false
created_at         timestamptz default now()
updated_at         timestamptz default now()
```

Índices: `(user_id, event_date)`, `(user_id, status)`,
`(user_id, archived, event_date)`.

### `installments`

```
id           uuid PK
event_id     uuid FK events.id ON DELETE CASCADE
user_id      uuid FK users.id    -- denormalizado para RLS
number       int not null         -- 1..N
total        int not null         -- N
amount_cents int not null CHECK (amount_cents > 0)
due_date     date not null
status       text not null default 'pending'  -- 'pending' | 'paid'
paid_at      timestamptz
created_at   timestamptz default now()
updated_at   timestamptz default now()
```

Índices: `(event_id, number)` unique, `(user_id, status, due_date)`,
`(due_date) WHERE status = 'pending'`.

Invariante (verificada em transação aplicação):
`SUM(installments.amount_cents) WHERE event_id = X = events.total_value_cents - upfront_amount`

### `payments`

Cada Payment é um recebimento efetivo. Pode vir manual (User marcou) ou
automático (Stripe webhook).

```
id              uuid PK
event_id        uuid FK events.id ON DELETE CASCADE
user_id         uuid FK users.id
installment_id  uuid FK installments.id   -- null se for entrada/avulso
amount_cents    int not null CHECK (amount_cents > 0)
source          text not null   -- 'manual' | 'stripe' | 'other'
stripe_payment_intent_id text
received_at     timestamptz not null default now()
notes           text
created_at      timestamptz default now()
```

Índice: `(event_id, received_at)`, `(installment_id)` unique partial,
`(stripe_payment_intent_id) WHERE stripe_payment_intent_id IS NOT NULL`.

### `expenses`

```
id           uuid PK
user_id      uuid FK users.id
event_id     uuid FK events.id   -- opcional
description  text not null
amount_cents int not null CHECK (amount_cents > 0)
category     text default 'outro'
date         date not null
notes        text
created_at   timestamptz default now()
```

### `galleries`

```
id                uuid PK
user_id           uuid FK users.id
title             text not null
description       text
client_id         uuid FK clients.id     -- opcional, link com cliente cadastrado
client_name       text not null          -- nome de exibição (denorm)
client_email      text not null
access_token      text not null unique   -- usado na URL pública /galeria/[token]
password_hash     text not null          -- bcrypt; NUNCA texto plano
status            text default 'active'  -- 'active' | 'archived' | 'expired'
download_enabled  boolean default false
download_limit    int                    -- null = ilimitado
download_count    int default 0
watermark_enabled boolean default true
expires_at        timestamptz
selection_sent_at timestamptz
archived_at       timestamptz
purge_after       timestamptz            -- 90 dias após archived_at
created_at        timestamptz default now()
updated_at        timestamptz default now()
```

Índices: `(access_token)` unique, `(user_id, status)`, `(purge_after) WHERE status = 'archived'`.

### `photos`

```
id            uuid PK
gallery_id    uuid FK galleries.id ON DELETE CASCADE
user_id       uuid FK users.id
filename      text not null
r2_key_thumb  text not null         -- 400px webp
r2_key_web    text not null         -- 1600px webp com watermark
r2_key_original text not null       -- arquivo original
size_bytes    int
width         int
height        int
selected      boolean default false
downloaded_at timestamptz
created_at    timestamptz default now()
```

Índices: `(gallery_id, created_at)`, `(gallery_id, selected) WHERE selected = true`.

### `contracts`

```
id              uuid PK
event_id        uuid FK events.id unique  -- 1 contrato vigente por evento
user_id         uuid FK users.id
number          text not null              -- '001/2026'
pdf_r2_key      text                       -- após geração
signing_token   text unique                -- magic link
signing_expires timestamptz
signed_at       timestamptz
signed_ip       inet
signed_hash     text                       -- sha256 do PDF assinado
clauses_json    jsonb not null             -- valores das cláusulas editáveis
created_at      timestamptz default now()
```

### `chat_messages`

```
id          uuid PK
user_id     uuid FK users.id
role        text not null   -- 'user' | 'assistant' | 'tool'
content     text
tool_name   text
tool_args   jsonb
tool_result jsonb
created_at  timestamptz default now()
```

Índice: `(user_id, created_at desc)`.

### `notifications` (push + e-mail enviados; auditoria)

```
id          uuid PK
user_id     uuid FK users.id    -- nullable se for cliente final
channel     text not null       -- 'push' | 'email' | 'whatsapp'
event_key   text not null       -- 'installment.due' | 'gallery.selected' | ...
payload     jsonb
status      text not null       -- 'queued' | 'sent' | 'failed'
sent_at     timestamptz
error       text
idempotency_key text unique
created_at  timestamptz default now()
```

### `processed_stripe_events`

```
event_id     text PK
type         text not null
processed_at timestamptz default now()
```

TTL via cron noturno: apaga >7 dias.

### `access_log` (auditoria LGPD, separado do log de aplicação)

```
id          uuid PK
user_id     uuid       -- nullable
route       text
method      text
status_code int
ip          inet
user_agent  text
created_at  timestamptz default now()
```

TTL automático via política de partição ou cron: 90 dias.

**Política de escrita:** só logamos rotas que tocam dados pessoais
(`/api/me/data`, `/api/clients/*`, `/api/events/*`, exclusão). NÃO logamos
todo request (lição da v1, que derretia o Mongo).

### `admin_users`

```
id            uuid PK
email         text unique not null
password_hash text not null  -- bcrypt, gerenciado fora do Supabase Auth
totp_secret   text           -- 2FA obrigatório
created_at    timestamptz default now()
```

Tabela separada para reforçar separação de privilégio.

## Migrações iniciais

A primeira migration (`0001_init`) cria todas as tabelas acima, RLS, índices,
extensão `unaccent` para `name_norm`. Roteiro:

1. `prisma migrate dev --name init`
2. Aplicar SQL adicional em `prisma/migrations/0001_init/rls.sql`:
   - Habilitar RLS em todas tabelas.
   - Criar policies padrão `auth.uid() = user_id`.
   - Criar trigger `on_auth_user_created` que insere em `users`.

## Backups

- Supabase Pro: ponto-no-tempo (PITR) 7 dias.
- Cron noturno faz `pg_dump` lógico para R2 (retenção 30 dias).
- Restauração testada trimestralmente em staging.

## Migração de dados da v1

Script `prisma/migrate-from-v1.ts` lê Mongo da v1 (via URI fornecida em env) e:

1. Migra `User` → `users` + `subscriptions` (mapeia 4 planos para 2: starter→essencial, normal/pro→estudio).
2. Migra `Client` → `clients`.
3. Migra `Event` → `events`, traduzindo 8 status para 4:
   - `orcamento`, `contrato_enviado`, `sinal_recebido`, `confirmado` → `confirmed`
   - `realizado`, `fotos_entregues`, `concluido` → `completed`
   - `cancelado` → `canceled`
4. Migra `Event.installmentList` → `installments` + `payments` (com auditoria).
5. Galerias: marca como `archived` e dispara purga em 90 dias (orientação para
   o fotógrafo recriar com qualidade melhor na v2 — comunicado por e-mail).

Detalhes operacionais em `prompts/05-data-migration.md`.
