# Modelo de Domínio

Visão de **negócio**, não de tabelas. Para schema físico ver `06-data-model.md`.

## Diagrama de contexto

```
                       ┌──────────────────┐
                       │   Cliente Final  │
                       │ (sem conta no    │
                       │   Fotiva)        │
                       └────────┬─────────┘
                                │ acessa galeria com link + senha
                                ▼
┌─────────────┐         ┌───────────────┐         ┌──────────────┐
│  Fotógrafo  │ usa →   │   Fotiva v2   │ ←chama  │ Agente IA    │
│  (User)     │         │   Next.js +   │         │ (Claude/     │
└─────────────┘         │   Supabase    │         │  Gemini)     │
                        └───────┬───────┘         └──────────────┘
                                │
              ┌─────────────────┼─────────────────┐
              ▼                 ▼                 ▼
         ┌────────┐        ┌────────┐        ┌────────┐
         │ Stripe │        │   R2   │        │ Resend │
         │ assina │        │ fotos  │        │ e-mail │
         └────────┘        └────────┘        └────────┘
                                │
                                ▼
                          ┌──────────────┐
                          │ Evolution    │
                          │ API (WhatsApp│
                          │ do Marcos)   │
                          └──────────────┘
```

## Agregados (DDD-light)

A v1 trabalha com agregados modestos. Não é DDD purista; é DDD útil.

### 1. UserAccount (raiz: User)
- `User` + `Subscription` + preferências (avatar, logo do estúdio, telefone)
- Comando: `signUp`, `signIn`, `updateProfile`, `changePassword`, `requestDeletion`
- Invariante: trial não pode ser ativado duas vezes pela mesma conta.

### 2. Client (raiz: Client)
- `Client` + telefone, email, endereço, aniversário.
- Comando: `createClient`, `updateClient`, `archiveClient`.
- Invariante: dois Clients de um mesmo User não podem ter o mesmo
  `(email != null OR cpf != null)`.

### 3. Event (raiz: Event)
- `Event` + `Installment[]` + `Payment[]`
- Comando: `createEvent`, `updateEvent`, `cancelEvent`, `regenerateInstallments`,
  `recordPayment`.
- Invariante: `sum(installment.amount) + amountPaidUpfront = totalValue`.
- Invariante: marcar parcela paga sempre via transação que também ajusta
  `Payment` correspondente.

### 4. Gallery (raiz: Gallery)
- `Gallery` + `Photo[]` + acesso do Cliente (senha hash)
- Comando: `createGallery`, `uploadPhotos`, `selectPhoto`, `submitSelection`,
  `archiveGallery`.
- Invariante: `downloadCount <= downloadLimit` quando limite definido.
- Invariante: arquivar dispara TTL de 90 dias para purga física no R2.

### 5. Contract (raiz: Contract)
- `Contract` referenciando `Event`.
- Comando: `generateContract`, `sendForSigning`, `recordSignature`.
- Invariante: contrato assinado não pode ser editado, apenas substituído por
  versão nova.

## Eventos de domínio

Quando um agregado muda em forma relevante, ele emite um **evento de domínio**.
Isso vira:

- Notificação para o User.
- Lembrete agendado.
- Métrica analítica.
- Webhook futuro (não na v1).

| Evento | Disparado por | Consumido por |
|---|---|---|
| `EventCreated` | createEvent | Métrica de ativação. |
| `InstallmentPaid` | recordPayment | Push do User; recalcula saldo. |
| `InstallmentOverdue` | cron diário | E-mail/WhatsApp ao User e Cliente. |
| `GalleryAccessed` | login Cliente | Push do User. |
| `GallerySelectionSubmitted` | submitSelection | Push + WhatsApp do User. |
| `SubscriptionActivated` | Stripe webhook | Métrica de conversão. |
| `SubscriptionPaymentFailed` | Stripe webhook | E-mail ao User. |
| `AccountDeletionRequested` | requestDeletion | Job agendado para +30 dias. |

Implementação: simples emit em um event bus em memória (`apps/web/lib/events.ts`),
sem fila externa. Se algum handler precisar ser robusto (lembrete diário),
ele é executado via Vercel Cron / Inngest, não por bus em processo.

## Regras de tempo

- Trial: 14 dias corridos a partir de `created_at`.
- Lembrete de parcela: D-3, D-0, D+1.
- Galeria expira: 90 dias por padrão, configurável até 365.
- Galerias arquivadas: 90 dias depois, fotos físicas no R2 são apagadas via
  cron noturno.
- Exclusão de conta: 30 dias após o pedido, dados apagados em cascata.
- Sessão Web Push: enquanto o browser mantiver. Re-engajamento é proativo.
- Token de reset de senha: 1 hora.
- Token de assinatura de contrato: 14 dias.
- Token de download de foto (signed URL R2): 1 hora.

## O que **não** está no domínio

- Calendário compartilhado.
- Tarefas / to-do list.
- CRM com pipeline visual (Kanban).
- Marketing automation (sequência de e-mails de vendas).
- Editor de fotos.
- Avaliações públicas / reviews.

Essas coisas até podem entrar depois, mas hoje não modelamos nada delas.
