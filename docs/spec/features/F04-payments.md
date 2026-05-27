# F04 — Pagamentos e Parcelas

**Fase:** 2 · **Depende de:** F03

## Objetivo

Gestão de parcelas a receber e pagamentos efetivos. Marcar parcela paga
**sempre** dentro de transação atômica. Tela de pagamentos com filtros úteis
(hoje, semana, atrasadas).

## Personas

- **Marcos**.

## User stories

1. Como Marcos, quero ver minhas parcelas pendentes em uma tela única,
   ordenadas por vencimento.
2. Como Marcos, quero marcar parcela como paga e o saldo do evento atualizar
   automaticamente.
3. Como Marcos, quero desfazer um pagamento se marquei errado.
4. Como Marcos, quero filtrar por "vence hoje", "vence em 7 dias", "atrasadas",
   "este mês".
5. Como Marcos, quero registrar um pagamento avulso (cliente pagou por fora
   do esquema de parcelas).
6. Como Marcos, quero ver minhas despesas e o lucro líquido do mês.

## Critérios de aceitação

- [ ] Listagem de parcelas pendentes ordenada por `due_date asc`.
- [ ] Indicador visual de atraso (D-X em vermelho).
- [ ] Marcar paga abre `prisma.$transaction` que:
  1. UPDATE installment.status='paid', paid_at=now()
  2. INSERT payment(installment_id, amount_cents=installment.amount_cents, source='manual')
  3. UPDATE event.amount_paid_cents += installment.amount_cents
- [ ] Desfazer reverte os 3 passos em transação.
- [ ] Registrar pagamento avulso cria Payment sem installment_id e ajusta
      `event.amount_paid_cents`.
- [ ] CRUD de Expenses com categorias predefinidas.
- [ ] Dashboard mostra: faturamento mês (sum payments), pendente (sum
      installments pending), despesas mês, lucro estimado.
- [ ] RLS bloqueia acesso entre Users.

## Modelo de dados

`installments`, `payments`, `expenses`.

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/installments?status=&due_before=&due_after=` | Lista |
| POST | `/api/installments/:id/mark-paid` | Marca paga (transação) |
| POST | `/api/installments/:id/unmark` | Desfaz (transação) |
| POST | `/api/payments` | Registra pagamento avulso |
| GET | `/api/payments?from=&to=` | Lista de pagamentos recebidos |
| GET | `/api/expenses?from=&to=` | Lista despesas |
| POST | `/api/expenses` | Cria |
| DELETE | `/api/expenses/:id` | Remove |
| GET | `/api/dashboard/stats` | Métricas agregadas |

### Schemas Zod

```ts
const markPaidInput = z.object({
  paid_at: z.string().datetime().optional(),
  notes: z.string().max(500).optional(),
});

const payAvulsoInput = z.object({
  event_id: z.string().uuid(),
  amount_cents: z.number().int().positive(),
  source: z.enum(['manual','other']).default('manual'),
  received_at: z.string().datetime().optional(),
  notes: z.string().max(500).optional(),
});

const expenseInput = z.object({
  description: z.string().min(2).max(200),
  amount_cents: z.number().int().positive(),
  category: z.enum([
    'equipamento','assistente','transporte','alimentacao',
    'marketing','software','estudio','edicao','impressao','outro'
  ]).default('outro'),
  date: z.string().date(),
  event_id: z.string().uuid().optional(),
  notes: z.string().max(1000).optional(),
});
```

## Estados e regras

### Invariantes

- `event.amount_paid_cents == SUM(payment.amount_cents WHERE event_id = event.id)`
  (verificado por trigger ou job de reconciliação noturno).
- `installment.amount_cents == payment.amount_cents` quando `payment.installment_id = installment.id`.
- Não permitir marcar parcela paga duas vezes (`status = 'paid'` é trava).

### Atrasos

`overdue` é calculado, não armazenado:
```ts
status === 'pending' && due_date < startOfToday()
```

Quando atrasada, lembrete é disparado conforme F08.

## UX

### Telas
- `/pagamentos` — abas: "A receber" (default), "Recebidos", "Despesas".
- "A receber" mostra cards com chip de status (vence hoje / atrasada / etc).
- "Recebidos" mostra lista de Payments com data, evento, cliente, valor.
- "Despesas" form rápido + lista.
- Detalhe do evento (F03) tem seção "Parcelas" com mesmas ações.

### Microcópia
- "Marcar paga" abre dialog: data do pagamento, observação opcional, confirma.
- "Desfazer" disponível por 7 dias após marcar.

## Edge cases

1. Marcar pago e em paralelo Stripe processou webhook avulso para o mesmo
   evento: ambos registram Payment. Reconciliação detecta soma > total e
   cria alerta no admin.
2. Cancelar evento com parcelas pagas: bloqueia, sugere arquivar.
3. Desfazer parcela paga via Stripe: bloqueia (estorno só pelo Stripe).
4. Saldo negativo após desfazer (raríssimo): trava em zero, registra alerta.
5. Despesa com data futura: aceita.

## Métricas

- DSO (Days Sales Outstanding): média de dias entre due_date e paid_at.
- % de parcelas pagas no prazo.
- MRR de assinaturas Fotiva (separado de receita do fotógrafo).
- Lucro médio mês por User.

## Fora de escopo

- Conciliação bancária automática.
- Boleto avulso.
- PIX recorrente do cliente do fotógrafo (Stripe não suporta no Brasil).
- Emissão de nota fiscal.

## Dependências

- F03 (Events).
- F08 (Notifications — lembretes).
- F01 (Stripe webhook compartilha tabela `processed_stripe_events`).
