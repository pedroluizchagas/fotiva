# Glossário

Linguagem ubíqua do domínio. Sempre que possível, **o código usa exatamente
estes termos** (em inglês). Quando o usuário vê texto na UI, o termo em
português ao lado é o autorizado.

## Entidades do domínio

| Inglês (código) | Português (UI) | Definição |
|---|---|---|
| **User** | Fotógrafo / Conta | Titular da conta. Cadastra-se, paga assinatura, possui clientes e eventos. |
| **Client** | Cliente | Pessoa contratante de um serviço fotográfico. Não tem login no Fotiva v1. |
| **Event** | Evento / Trabalho | Um serviço fotográfico contratado (casamento, ensaio, formatura…). |
| **Installment** | Parcela | Uma cota a receber referente a um Event. |
| **Payment** | Pagamento | Recebimento efetivo (sinal, parcela paga, cobrança Stripe). |
| **Expense** | Despesa | Custo lançado pelo fotógrafo (aluguel de lente, gasolina…). |
| **Gallery** | Galeria | Conjunto de fotos publicado para o Cliente selecionar/baixar. |
| **Photo** | Foto | Imagem dentro de uma Galeria, em 3 tamanhos (thumb, web, original). |
| **Contract** | Contrato | PDF gerado a partir de um Event, com assinatura por link. |
| **Subscription** | Assinatura | Vínculo Stripe do User com o plano atual. |
| **AdminUser** | Administrador | Conta interna da Fotiva. Não é User com flag — é uma tabela separada. |

## Conceitos de processo

| Termo | Definição |
|---|---|
| **MAU** | Monthly Active User. Usuário que abriu o app ao menos 1 vez no mês. |
| **Trial** | Período de 14 dias sem cartão. Termina automaticamente. |
| **Activation** | User criou seu primeiro Event real (não exemplo) em 7 dias. |
| **Conversion** | User trial pagou ao final do trial. |
| **Idempotency key** | Hash que evita executar ação duas vezes (webhook, e-mail). |
| **Magic link** | Link único com token expirável, usado em assinatura de contrato e em login do Cliente em galeria. |
| **Function call** | Tool tipada que o agente IA pode chamar. Ex.: `createEvent({...})`. |

## Estados (state machines)

### Event.status
- `draft` — rascunho, ainda em criação.
- `confirmed` — sinal recebido OU evento marcado pelo fotógrafo como certo.
- `completed` — evento já aconteceu, fotos entregues ou em entrega.
- `canceled` — cancelado, sem cobrança ativa.

> v1 trabalha com **4 estados**, não 8 como na v0. Os 4 cobrem 100% do uso real
> e simplificam UX, código e analytics.

### Payment.status (cobrança via Stripe)
- `pending` — cobrança criada, aguardando.
- `succeeded` — paga.
- `failed` — recusada.
- `refunded` — estornada.

### Installment.status (parcela manual ou via Stripe)
- `pending` — em aberto.
- `paid` — recebida.
- `overdue` — passou da data e não foi paga (calculado, não gravado).

### Subscription.status
- `trialing` — em trial.
- `active` — pagando.
- `past_due` — cobrança falhou, em retentativa.
- `canceled` — cancelada pelo user; mantém acesso até `current_period_end`.
- `expired` — período acabou sem pagamento.

### Gallery.status
- `active` — Cliente pode acessar.
- `archived` — não mais visível para o Cliente, fotos preservadas 90 dias e
  depois apagadas do R2.
- `expired` — `expires_at` passou. Mesma regra de apagamento.

## Termos que **não** vamos usar (evitar inconsistência)

- "Assinante" → use **User** com `subscription.status = 'active'`.
- "Plano free" → não existe plano free. Existe **trial**.
- "Reserva" → use **Event status `draft` ou `confirmed`**.
- "Caixa" → use **Payment**.
- "Sessão de fotos" → use **Event** com `event_type = 'ensaio'`.
- "Pacote" → não modelamos pacotes em v1. Cada Event tem seu valor.

## Convenções de naming no código

- Tabelas no banco: `snake_case`, no plural (`users`, `events`, `installments`).
- Campos: `snake_case` (`event_date`, `client_id`).
- Tipos TypeScript: `PascalCase` (`type Event`, `type CreateEventInput`).
- Funções: `camelCase` (`createEvent`, `markInstallmentPaid`).
- Rotas API: `kebab-case` (`/api/events`, `/api/installments/pending`).
- IDs: `uuid` v7 (ordenável por tempo). Sempre `id` na coluna primária.
- Datas em ISO 8601 com timezone (`2026-05-27T13:00:00-03:00`).
- Dinheiro em **centavos** como `integer`. Nunca `float` em coluna monetária.
  Helper `formatBRL(cents)` no front converte para UI.
