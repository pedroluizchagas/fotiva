# F10 — LGPD

**Fase:** 6 · **Depende de:** F01 e todas as features que armazenam dados

## Objetivo

Conformidade real (não cosmética) com a LGPD: consentimento versionado,
exportação completa de dados, exclusão completa em 30 dias, e auditoria de
acessos a dados pessoais.

> Esta feature corrige a falha mais grave da v1: exclusão deixava dados
> órfãos em Gallery, Photo, Expense, R2 e logs.

## Personas

- **Marcos** — titular de dados.
- **DPO / suporte Fotiva** — responde solicitações de titular.
- **ANPD (autoridade)** — em caso de auditoria.

## User stories

1. Como Marcos, quero exportar todos os meus dados em formato legível.
2. Como Marcos, quero solicitar exclusão da minha conta.
3. Como Marcos, quero cancelar a solicitação de exclusão dentro do prazo.
4. Como operador, quero que a exclusão apague **tudo** (DB + R2 + logs).
5. Como operador, quero ver versionamento de termos e quem aceitou qual.
6. Como Marcos, quero ser avisado quando o termo de uso muda e re-aceitar.

## Critérios de aceitação

- [ ] Página `/termos` mostra versão vigente; `/termos/historico` lista todas.
- [ ] Cada versão tem `effective_at` e `slug` único (`2026-05-01-v2`).
- [ ] Signup grava `consent_version` no User.
- [ ] Login com `consent_version` != `latest` redireciona para `/termos/reaceitar`.
- [ ] `GET /api/me/data` devolve JSON com todos os dados do titular em **uma
      única request síncrona** (sem job, sem espera) sempre que possível.
- [ ] Exportação inclui: User, Subscription, Clients (todos, mesmo soft
      deleted), Events, Installments, Payments, Expenses, Galleries (sem
      binários, com URLs presigned), Photos (metadados), Contracts (URLs
      presigned), Chat messages, Notifications, Access log.
- [ ] `POST /api/me/request-deletion` agenda exclusão em 30 dias.
- [ ] `POST /api/me/cancel-deletion` cancela se dentro do prazo.
- [ ] Job diário `account-deletion-executor` apaga em cascata:
  - `chat_messages`
  - `notifications`
  - `access_log` do User
  - `photos` (DB) + arquivos R2 das galeries do User
  - `galleries`
  - `contracts` + PDFs no R2
  - `payments`
  - `installments`
  - `events`
  - `expenses`
  - `clients`
  - `subscriptions`
  - `users`
  - sessão Supabase (auth.users via admin API)
- [ ] Exclusão é **transacional** dentro do Postgres; R2 é apagado depois
      do commit (idempotente, repetível).
- [ ] `access_log` registra acesso a rotas que tocam dados pessoais (não
      todas as rotas — lição da v1).
- [ ] TTL automático em `access_log`: 90 dias.
- [ ] Política de cookies clara, sem rastreamento de terceiros.

## Modelo de dados

Já documentado em `06-data-model.md`. Tabela adicional:

```
terms_versions
  slug            text PK              -- '2026-05-01-v2'
  effective_at    timestamptz not null
  content_md      text not null        -- markdown da versão
  created_at      timestamptz default now()
```

## Endpoints

| Método | Rota | Auth |
|---|---|---|
| GET | `/api/terms/current` | público |
| GET | `/api/terms/:slug` | público |
| POST | `/api/me/accept-terms` | user |
| GET | `/api/me/data` | user |
| POST | `/api/me/request-deletion` | user |
| POST | `/api/me/cancel-deletion` | user |
| POST | `/api/admin/jobs/execute-deletions` | admin/cron |

### Schemas Zod

```ts
const acceptTermsInput = z.object({
  slug: z.string().regex(/^\d{4}-\d{2}-\d{2}-v\d+$/),
});

const requestDeletionInput = z.object({
  reason: z.string().max(500).optional(),
});
```

## Lista canônica de acesso a dados pessoais (escopo do AccessLog)

Apenas estas rotas geram entrada em `access_log`:

- `GET /api/me/data`
- `POST /api/me/request-deletion`
- `POST /api/me/cancel-deletion`
- Qualquer rota `/api/admin/users/*` (admin acessou dado do User).

Não logamos `/api/events` ou similar, mesmo que toquem dados pessoais, para
não saturar o banco. Justificativa: o uso normal do app é por dono da
conta sobre os próprios dados, e o que importa para a LGPD é registrar
quando **outro ator** acessa.

## Edge cases

1. User solicita exclusão e em seguida assina contrato Stripe: assinatura é
   permitida mas continuará agendada para exclusão. Aviso explícito.
2. User com exclusão pendente faz login: banner global "Sua conta será
   excluída em X dias. Cancelar exclusão?".
3. Falha de R2 no executor: retry no próximo ciclo; DB já apagado significa
   órfão. Solução: apaga R2 PRIMEIRO, depois DB (ordem invertida do mostrado
   acima em UX — operacionalmente: R2 cleanup vai num passo separado que
   roda antes do commit final).
4. Mudança de termo durante trial: re-aceitar bloqueia uso até confirmar.
5. Exportação enorme (1000+ fotos): URL presigned 1h por foto, JSON pesado.
   Limite hard de 50MB no body; acima disso, retorna paginado com
   `next_cursor` (espera 60s, mostra estimado, oferece job assíncrono).

## Métricas

- # de exportações por mês.
- # de exclusões executadas.
- Tempo médio de exclusão (ETA contratado: 30 dias; meta operacional:
  imediato após o agendamento + 30d).
- Erros no job de exclusão (Sentry alerta).

## Fora de escopo

- Anonimização parcial (manter dados agregados sem identificadores).
- Direito à portabilidade para formato específico de concorrente.
- Self-service de DPO (DPO público é o founder no início).

## Dependências

- Todas as features (cada uma garante que sua tabela é apagada).
- Job Inngest.
- Resend (e-mail de confirmação de exclusão).
