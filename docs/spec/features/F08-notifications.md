# F08 — Notificações (Push, E-mail, WhatsApp)

**Fase:** F2 (parcial) e F5 · **Depende de:** F01

## Objetivo

Notificar Marcos e o Cliente Final em canais apropriados, com **idempotência**,
auditoria em `notifications`, e respeito ao opt-in.

## Personas

- **Marcos** — recebe push/e-mail/WhatsApp sobre seus eventos.
- **Cliente Final** — recebe e-mail para link de galeria e contrato.

## User stories

1. Como Marcos, quero receber lembrete D-3, D-0, D+1 de parcelas vencendo.
2. Como Marcos, quero ser notificado quando o cliente abrir a galeria e
   quando enviar a seleção.
3. Como Marcos, quero ser notificado quando o cliente assinar o contrato.
4. Como Marcos, quero relatório mensal por e-mail no dia 1.
5. Como Cliente Final, quero receber e-mail com link e senha para galeria
   ou contrato (uma vez só).
6. Como Marcos, quero ativar/desativar push no navegador.
7. Como Marcos, quero que o WhatsApp dos meus clientes seja contatado pela
   Evolution API conectada à minha conta (não pela conta da Fotiva).

## Critérios de aceitação

- [ ] Tabela `notifications` audita todo envio com `idempotency_key`.
- [ ] Job Inngest noturno avalia parcelas e dispara D-3/D-0/D+1.
- [ ] Chave de idempotência: `(installment_id, type, due_date)`.
- [ ] Falhas tentam 3x com backoff exponencial; após isso, marca `failed`
      e cria entrada Sentry.
- [ ] Web Push usa VAPID. Public key servida por `/api/push/vapid-key`.
- [ ] Subscrição salva em `users.push_subscription` (jsonb).
- [ ] E-mail via Resend, templates em React Email.
- [ ] WhatsApp via **Evolution API conectada à instância do próprio
      fotógrafo** (Marcos configura URL + token em Configurações).
- [ ] Marcos pode desativar push, e-mail e/ou WhatsApp por categoria.
- [ ] Cliente Final só recebe e-mail (nunca push nem WhatsApp da plataforma).

## Modelo de dados

`notifications` (ver `06-data-model.md`).

Preferências por canal armazenadas em `users.notification_prefs` (jsonb):

```ts
{
  installment_reminders: { push: true, email: true, whatsapp: false },
  gallery_events:        { push: true, email: false, whatsapp: false },
  contract_events:       { push: true, email: true, whatsapp: false },
  monthly_report:        { email: true },
}
```

## Endpoints

| Método | Rota | Auth |
|---|---|---|
| GET | `/api/push/vapid-key` | público |
| POST | `/api/push/subscribe` | user |
| DELETE | `/api/push/subscribe` | user |
| PATCH | `/api/me/notification-prefs` | user |
| POST | `/api/notifications/test` | user (rate limited) |
| POST | `/api/admin/jobs/run-reminders` | admin/cron |

## Canais

### Web Push

- Service Worker em `public/sw.js`.
- Permission flow no Settings (não pede no signup; pede quando usuário marca
  preferência).
- Payload compacto (title, body, url, tag) — sem dados sensíveis.
- Falha 410/404 do navegador limpa subscription.

### E-mail (Resend)

- Domínio `fotiva.com.br` configurado com SPF/DKIM.
- Templates React Email:
  - `WelcomeEmail` (signup).
  - `PasswordResetEmail`.
  - `TrialEndingEmail` (D-2 trial).
  - `InstallmentReminderEmail` (D-3, D-0, D+1).
  - `MonthlyReportEmail`.
  - `GalleryLinkEmail` (para Cliente Final).
  - `ContractLinkEmail` (para Cliente Final).
- Cada e-mail tem `idempotency_key` enviado para Resend (header
  `Idempotency-Key`).
- Replies vão para `suporte@fotiva.com.br` (mailbox compartilhada).

### WhatsApp (Evolution API por Marcos)

- Configuração em `users.whatsapp_config` (jsonb): `{ base_url, api_key, instance }`.
- Endpoint `/api/me/whatsapp/test` valida conexão.
- Lembretes para clientes do Marcos saem da **instância dele**, com mensagem
  no nome dele.
- Falha de envio NÃO bloqueia parcela; só registra `notifications.status='failed'`.

## Jobs Inngest

| Job | Schedule | Ação |
|---|---|---|
| `daily-installment-reminders` | `0 9 * * *` (BR) | Calcula parcelas D-3/D-0/D+1 e envia. |
| `monthly-report` | `0 8 1 * *` | Envia relatório mensal a Users active/trial. |
| `gallery-purge` | `0 3 * * *` | Apaga galerias com `purge_after < now()`. |
| `account-deletion-executor` | `0 4 * * *` | Executa exclusões agendadas (F10). |
| `reconciliation` | `0 5 * * *` | Confere `event.amount_paid_cents` vs SUM payments. |

## Edge cases

1. User desativa todos os canais: não envia, mas registra a tentativa como
   `suppressed` na auditoria.
2. WhatsApp não configurado: cai silenciosamente para os outros canais
   habilitados.
3. E-mail bounce permanente: Resend webhook marca endereço como inválido;
   próximas tentativas são `suppressed`.
4. Web Push expirado: limpa subscription, registra evento de domínio
   `PushSubscriptionExpired`.
5. Cliente final tem e-mail digitado errado: fotógrafo regera no painel e
   reenvia.

## Métricas

- Taxa de entrega por canal.
- Taxa de abertura de e-mail (via Resend events).
- # de subscribes / unsubscribes.
- Tempo médio entre due_date e mark-as-paid após lembrete (medir efeito).

## Fora de escopo

- SMS.
- Notificações dentro do app (in-app inbox). Pode entrar Fase 8.
- Sequências de marketing (drip campaigns).
- WhatsApp Business API oficial (Meta) — usamos Evolution por simplicidade.

## Dependências

- F01 (User + prefs).
- F04 (parcelas para lembrete).
- F05 (galeria para eventos de acesso).
- F06 (contrato para evento de assinatura).
- Inngest configurado.
