# Contratos de API

Convenções e índice de endpoints. Detalhes por feature em `features/FXX-*.md`.

## Princípios

- **REST pragmático.** Recursos no plural (`/api/clients`, `/api/events`).
- **Server Actions** quando consumidor é a própria página Next.
- **Route Handlers** quando consumidor é externo (webhook, agente, futuro mobile).
- **Validação Zod** sempre. Schema vive em `lib/schemas/<recurso>.ts`,
  importado por server e client.
- **Resposta JSON** com forma estável:

```json
// sucesso
{ "data": { ... }, "meta": { ... } }

// erro
{ "error": { "code": "VALIDATION_FAILED", "message": "...", "fields": { "name": "obrigatório" } } }
```

- **Códigos HTTP** semânticos:
  - 200 OK leitura ou ação síncrona.
  - 201 Created recurso criado.
  - 204 No Content delete bem-sucedido.
  - 400 validação.
  - 401 não autenticado.
  - 403 autenticado mas sem permissão.
  - 404 não existe ou RLS bloqueou (não distinguimos por segurança).
  - 409 conflito (e-mail já existe, parcela já paga).
  - 422 entidade não processável (regra de negócio violada).
  - 429 rate limit.
  - 500 inesperado.

- **Idempotência** quando aplicável: header `Idempotency-Key` aceito em POST de
  mutação financeira.

- **Rate limit** (Upstash ou middleware in-memory):
  - Auth: 10/min/IP
  - Default por User: 600/min
  - Webhook Stripe: ilimitado.

- **Paginação** cursor-based para listas grandes (galerias com fotos), offset
  para listas pequenas (clientes, eventos):

```
GET /api/events?page=1&limit=50
→ { data: [...], meta: { page, limit, total, total_pages } }

GET /api/galleries/:id/photos?cursor=<id>&limit=100
→ { data: [...], meta: { next_cursor } }
```

## Índice de endpoints v1

Detalhes (request/response, exemplos) na spec de cada feature.

### Auth (F01)
| Método | Rota | Auth |
|---|---|---|
| POST | `/api/auth/sign-up` | público |
| POST | `/api/auth/sign-in` | público |
| POST | `/api/auth/sign-out` | user |
| POST | `/api/auth/reset/request` | público |
| POST | `/api/auth/reset/confirm` | público |
| GET | `/api/me` | user |
| PATCH | `/api/me` | user |
| POST | `/api/me/change-password` | user |
| POST | `/api/me/request-deletion` | user |
| GET | `/api/me/data` (LGPD export) | user |

### Clients (F02)
| Método | Rota | Auth |
|---|---|---|
| GET | `/api/clients?search=&page=&limit=` | user |
| POST | `/api/clients` | user |
| GET | `/api/clients/:id` | user |
| PATCH | `/api/clients/:id` | user |
| DELETE | `/api/clients/:id` | user |
| GET | `/api/clients/birthdays?month=` | user |

### Events (F03)
| Método | Rota | Auth |
|---|---|---|
| GET | `/api/events?status=&from=&to=` | user |
| POST | `/api/events` | user |
| GET | `/api/events/:id` | user |
| PATCH | `/api/events/:id` | user |
| PATCH | `/api/events/:id/status` | user |
| PATCH | `/api/events/:id/archive` | user |
| DELETE | `/api/events/:id` | user |
| POST | `/api/events/:id/regenerate-installments` | user |

### Payments / Installments (F04)
| Método | Rota | Auth |
|---|---|---|
| GET | `/api/installments?status=pending&due_before=` | user |
| POST | `/api/installments/:id/mark-paid` | user |
| POST | `/api/installments/:id/unmark` | user |
| POST | `/api/payments` (registro manual avulso) | user |
| GET | `/api/dashboard/stats` | user |

### Subscription (F01)
| Método | Rota | Auth |
|---|---|---|
| GET | `/api/subscription/status` | user |
| POST | `/api/subscription/checkout` | user |
| POST | `/api/subscription/portal` | user |
| POST | `/api/webhook/stripe` | público (assinatura validada) |

### Galleries (F05)
| Método | Rota | Auth |
|---|---|---|
| GET | `/api/galleries` | user (plano estudio) |
| POST | `/api/galleries` | user (plano estudio) |
| GET | `/api/galleries/:id` | user |
| PATCH | `/api/galleries/:id` | user |
| DELETE | `/api/galleries/:id` | user |
| POST | `/api/galleries/:id/upload` | user (nodejs runtime) |
| DELETE | `/api/galleries/:id/photos/:photoId` | user |
| PATCH | `/api/galleries/:id/archive` | user |
| **Cliente final (público):** | | |
| POST | `/api/public/galleries/:token/auth` | público |
| GET | `/api/public/galleries/:token` | sessão cliente |
| POST | `/api/public/galleries/:token/select` | sessão cliente |
| POST | `/api/public/galleries/:token/submit` | sessão cliente |
| GET | `/api/public/galleries/:token/download/:photoId` | sessão cliente |

### Contracts (F06)
| Método | Rota | Auth |
|---|---|---|
| POST | `/api/events/:id/contract` | user |
| GET | `/api/contracts/:id/pdf` | user |
| POST | `/api/contracts/:id/send` | user |
| **Cliente final:** | | |
| GET | `/api/public/contracts/:token` | público |
| POST | `/api/public/contracts/:token/sign` | público |

### Chat IA (F07)
| Método | Rota | Auth |
|---|---|---|
| POST | `/api/chat` (stream SSE) | user |
| GET | `/api/chat/history?limit=` | user |
| DELETE | `/api/chat/history` | user |

### Notifications (F08)
| Método | Rota | Auth |
|---|---|---|
| GET | `/api/push/vapid-key` | público |
| POST | `/api/push/subscribe` | user |
| DELETE | `/api/push/subscribe` | user |
| POST | `/api/notifications/test` | user (rate limited) |

### Admin (F09)
| Método | Rota | Auth |
|---|---|---|
| POST | `/api/admin/sign-in` | público |
| GET | `/api/admin/stats` | admin |
| GET | `/api/admin/users` | admin |
| GET | `/api/admin/users/:id` | admin |
| PATCH | `/api/admin/users/:id/subscription` | admin |
| PATCH | `/api/admin/users/:id/block` | admin |

### LGPD (F10)
| Método | Rota | Auth |
|---|---|---|
| GET | `/api/me/data` | user |
| POST | `/api/me/request-deletion` | user |
| POST | `/api/me/cancel-deletion` | user |
| POST | `/api/admin/jobs/execute-deletions` | admin/cron |

## Formato de erro padronizado

```ts
type ApiError = {
  error: {
    code:
      | 'VALIDATION_FAILED'
      | 'UNAUTHORIZED'
      | 'FORBIDDEN'
      | 'NOT_FOUND'
      | 'CONFLICT'
      | 'BUSINESS_RULE'
      | 'RATE_LIMITED'
      | 'INTERNAL';
    message: string;          // legível para usuário
    fields?: Record<string, string>;  // se VALIDATION_FAILED
    request_id?: string;
  }
};
```

Toda response de erro inclui `x-request-id` para correlação com Sentry.

## Versionamento

API v1 não versiona via URL. Quebras compatíveis vão para `/api/v2/*` quando
necessário; até lá, mudanças são aditivas. Removalcas seguem deprecation
formal em changelog interno e header `Deprecation` por 30 dias.
