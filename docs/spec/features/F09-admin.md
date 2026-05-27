# F09 — Painel Admin

**Fase:** 6 · **Depende de:** F01, F04

## Objetivo

Painel interno da Fotiva para operar o negócio: ver MRR, MAU, churn, lista de
Users com filtros, ações de exceção (dar acesso, bloquear, mudar plano,
investigar caso de suporte).

## Personas

- **Operador da Fotiva** (founder no início; suporte depois).

## Critérios de aceitação

- [ ] Tabela `admin_users` separada de `users`.
- [ ] Login admin em `/admin/sign-in` (rota diferente do app).
- [ ] **2FA TOTP obrigatório** na primeira sessão e em cada novo IP.
- [ ] Painel só acessível por admin autenticado.
- [ ] Dashboards: MRR, MAU, MAU pagantes, churn 30/60/90 dias, conversão
      trial→pago, distribuição por plano, % com galeria criada.
- [ ] Lista de Users com filtros: status, plan, search por nome/e-mail/estúdio.
- [ ] Detalhe do User: contagem de Clients, Events, Galleries, Payments,
      assinatura, último login, dispositivo.
- [ ] Ações: alterar plano (dar dias grátis), bloquear, desbloquear, forçar
      logout, gerar link de reset.
- [ ] Toda ação admin gera entrada em `admin_audit_log`.
- [ ] Setup do primeiro admin via CLI script protegido (não rota HTTP).

## Modelo de dados

`admin_users` (ver `06-data-model.md`).

Tabela adicional:

```
admin_audit_log
  id                  uuid PK
  admin_id            uuid FK admin_users.id
  action              text not null  -- 'change_plan'|'block_user'|...
  target_type         text           -- 'user'|'subscription'|...
  target_id           uuid
  payload             jsonb
  ip                  inet
  user_agent          text
  created_at          timestamptz default now()
```

## Endpoints

| Método | Rota | Auth |
|---|---|---|
| POST | `/api/admin/sign-in` | público (+ 2FA challenge) |
| POST | `/api/admin/2fa/verify` | sessão parcial |
| GET | `/api/admin/stats` | admin |
| GET | `/api/admin/users` | admin |
| GET | `/api/admin/users/:id` | admin |
| PATCH | `/api/admin/users/:id/subscription` | admin |
| PATCH | `/api/admin/users/:id/block` | admin |
| POST | `/api/admin/users/:id/force-logout` | admin |
| GET | `/api/admin/audit-log?from=&to=&admin_id=` | admin |
| POST | `/api/admin/jobs/run-reminders` | admin/cron |
| POST | `/api/admin/jobs/execute-deletions` | admin/cron |
| POST | `/api/admin/jobs/gallery-purge` | admin/cron |

## UX

### Telas
- `/admin/sign-in` — e-mail/senha.
- `/admin/2fa` — código TOTP.
- `/admin` — dashboard com cards de métricas e gráfico de MRR (últimos 12 meses).
- `/admin/users` — tabela com paginação, filtros, search.
- `/admin/users/[id]` — detalhe + ações.
- `/admin/audit` — log de ações administrativas.
- `/admin/jobs` — disparar jobs manualmente (com confirmação).

### Visual
- Cor de fundo diferente do app (cinza chumbo, não preto) para evitar
  confusão entre admin e app.
- Marca d'água "ADMIN" no header.

## Edge cases

1. Admin com 2FA perdido: recovery via CLI (operador SSH no servidor +
   secret).
2. Concorrência: ação admin enquanto User está em mutação → últimas writes
   ganham; audit registra histórico.
3. Bloquear admin (não permitir auto-bloqueio).
4. Admin tentando ver dados de admin: bloqueado.

## Métricas

Painel **é** o local de métricas — não tem métrica sobre painel. Mas:
- Tempo de resposta dos endpoints admin < 500ms p95.

## Fora de escopo

- RBAC granular (papéis "suporte" vs "admin").
- White-label do admin.
- Login social.

## Dependências

- F01 (users + subscriptions).
- F04 (payments para MRR).
