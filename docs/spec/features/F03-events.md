# F03 — Eventos

**Fase:** 1 · **Depende de:** F01, F02

## Objetivo

Gestão de eventos (trabalhos contratados) com 4 status simples, agenda
visualizada por mês/semana, vinculação a Client e parcelamento integrado.

## Personas

- **Marcos**.

## User stories

1. Como Marcos, quero criar um evento informando cliente, tipo, data, local,
   valor total, sinal recebido e número de parcelas — em uma única tela.
2. Como Marcos, quero ver minha agenda do mês com cores por status.
3. Como Marcos, quero arquivar evento concluído (sai do dashboard mas mantém
   histórico financeiro).
4. Como Marcos, quero alterar o status do evento em 1 toque (lista por status).
5. Como Marcos, quero filtrar eventos por mês e por status.

## Critérios de aceitação

- [ ] Criar Event com `event_type`, `client_id` ou `client_name`
      (se cliente novo, cria Client junto).
- [ ] 4 status: `draft`, `confirmed`, `completed`, `canceled`.
- [ ] Transições livres mas geram entrada em audit (registro de histórico
      embarcado em `event_status_history` JSON ou tabela separada — escolher
      tabela separada).
- [ ] `total_value_cents` e `amount_paid_cents` em centavos.
- [ ] Se `installments > 1`, gera N `installments` com valor `(total - paid)/N`
      e datas mensais a partir de `first_due_date` ou `due_day`.
- [ ] Geração de parcelas é **idempotente**: editar evento sem mexer em
      parcelas pagas não regera as pagas.
- [ ] Lista com paginação, filtros por status e intervalo de datas.
- [ ] Agenda em formato calendário (mês) e lista (semana).
- [ ] Arquivar oculta de listas padrão mas mantém em pagamentos.
- [ ] Exclusão hard apenas se `status = 'draft'` e sem parcelas pagas.

## Modelo de dados

`events`, `installments`, `payments`.

Tabela adicional opcional `event_status_history`:
```
id          uuid PK
event_id    uuid FK
from_status text
to_status   text
note        text
changed_at  timestamptz default now()
changed_by  uuid    -- user_id
```

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/events?status=&from=&to=&archived=` | Lista |
| POST | `/api/events` | Cria (com parcelas) |
| GET | `/api/events/:id` | Detalhe com parcelas e pagamentos |
| PATCH | `/api/events/:id` | Atualiza campos |
| PATCH | `/api/events/:id/status` | Muda status |
| PATCH | `/api/events/:id/archive` | Arquiva/desarquiva |
| DELETE | `/api/events/:id` | Hard delete (regras) |
| POST | `/api/events/:id/regenerate-installments` | Regenera (mantém pagas) |

### Schemas Zod

```ts
const installmentInput = z.object({
  count: z.number().int().min(1).max(48),
  first_due_date: z.string().date().optional(),
  due_day: z.number().int().min(1).max(31).optional(),
});

const createEventInput = z.object({
  client_id: z.string().uuid().optional(),
  client_name: z.string().min(2).max(100).optional(),
  event_type: z.enum([
    'casamento','ensaio','formatura','newborn','aniversario',
    'familia','corporativo','book','gestante','outro'
  ]),
  event_date: z.string().datetime().optional(),
  location: z.string().max(200).optional(),
  status: z.enum(['draft','confirmed']).default('draft'),
  total_value_cents: z.number().int().min(0),
  amount_paid_cents: z.number().int().min(0).default(0),
  payment_method: z.enum(['pix','cartao','dinheiro','transferencia']).default('pix'),
  installments: installmentInput.optional(),
  notes: z.string().max(2000).optional(),
}).refine(d => d.client_id || d.client_name, {
  message: 'Informe cliente existente ou nome para criar novo',
});
```

## Estados e regras

### Máquina de estados

```
draft  →  confirmed  →  completed
   \________   /            \
            ▼ ▼              ▼
           canceled         canceled
```

Todas as transições são permitidas, exceto:
- `canceled → completed` (precisa passar por `confirmed` ou `draft` antes).
- `completed → draft` (não retroceder; criar evento novo se necessário).

### Geração de parcelas

Pseudo-código:

```
saldo = total_value_cents - amount_paid_cents
valor_parcela = floor(saldo / N)
ultima_parcela = saldo - (valor_parcela * (N - 1))   # acerta arredondamento

for i in 0..N-1:
  due_date = compute_due(first_due_date, due_day, i)
  amount = valor_parcela if i < N - 1 else ultima_parcela
  insert installment(event_id, number=i+1, total=N, amount, due_date, status='pending')
```

**Regeneração** preserva parcelas com `status='paid'`. Recalcula apenas
pendentes (compatível com saldo atualizado).

## UX

### Telas
- `/eventos` — lista com filtros e busca.
- `/eventos/novo` — form em uma única coluna mobile, duas colunas desktop.
- `/eventos/[id]` — detalhe com seções: Dados / Parcelas / Pagamentos /
  Contrato (se F06) / Galeria (se F05) / Histórico.
- `/agenda` — calendário visual mês.

### Padrões
- Cores por status: cinza (draft), azul (confirmed), verde (completed),
  vermelho (canceled).
- Botões de transição rápida no card.
- Botão WhatsApp do cliente sempre visível no detalhe.

## Edge cases

1. Criar evento com `event_date` no passado: permite, é registro retroativo
   (entrada na agenda como "Passado").
2. Cliente excluído (soft) ainda referenciado: `client_name` denormalizado
   mantém legibilidade.
3. Editar `total_value` para valor menor que `amount_paid`: rejeita.
4. Mudar `installments` quando há paga: regenera só as pendentes.
5. Excluir evento com Payment via Stripe: bloqueia, sugere arquivar.
6. Dia 31 em mês de 30: cai para último dia válido do mês.

## Métricas

- Eventos criados por dia/User.
- Tempo médio entre criação e primeiro pagamento.
- Taxa de cancelamento mensal.
- Distribuição por `event_type` (info para futuras features de pacotes).

## Fora de escopo

- Pacotes pré-definidos.
- Múltiplos fotógrafos por evento (Carla).
- Sincronização com Google Calendar.
- Repetição (eventos recorrentes).

## Dependências

- F02 (Clients).
- F04 (Payments — parcelas usam tabela compartilhada).
- F08 (Notifications — push de parcela vencendo).
