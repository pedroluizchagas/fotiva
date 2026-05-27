# F01 — Auth, Conta e Assinatura

**Fase:** 1 · **Depende de:** —

## Objetivo

Permitir que um fotógrafo se cadastre, entre, gerencie seu perfil e sua
assinatura Stripe, e recupere a senha — tudo com Supabase Auth como base.

## Personas atendidas

- **Marcos** — é o único que tem login no app.

## User stories

1. Como Marcos, quero me cadastrar com nome, e-mail e senha para começar
   meu trial de 14 dias sem cartão.
2. Como Marcos, quero entrar com e-mail e senha em qualquer dispositivo.
3. Como Marcos, quero recuperar minha senha por e-mail se esquecer.
4. Como Marcos, quero ver e editar meu perfil (nome do estúdio, telefone,
   logo, foto, CPF/CNPJ).
5. Como Marcos, quero ver o status da minha assinatura (trial, ativa, vencida)
   e acessar o portal Stripe para mudar cartão / cancelar.
6. Como Marcos, quero ser obrigado a aceitar os termos de uso na primeira vez
   e receber novo aviso quando eles mudarem.
7. Como Marcos, quero sair de todas as sessões com um clique se desconfiar
   de algo.

## Critérios de aceitação

- [ ] Cadastro com e-mail único + senha de 8+ caracteres.
- [ ] Trial de 14 dias inicia automaticamente, registrado em `subscriptions`.
- [ ] E-mail de boas-vindas é enviado em background (não bloqueia signup).
- [ ] Login devolve sessão httpOnly cookie via Supabase Auth.
- [ ] Reset de senha funciona ponta-a-ponta (token 1h, single-use).
- [ ] Token de reset invalida sessões anteriores ao ser consumido.
- [ ] Edição de perfil persiste em `users` e refresca contexto no client.
- [ ] Mudança de senha invalida todas sessões ativas (`tokenVersion` bump).
- [ ] `consent_version` ≠ `latest` redireciona para `/termos/reaceitar`
      no próximo login.
- [ ] Webhook Stripe atualiza `subscriptions` corretamente para 5 eventos.
- [ ] Portal Stripe abre em redirect autenticado.
- [ ] Logout-all invalida todas as sessões (Supabase `signOut({ scope: 'global' })`).

## Modelo de dados

Tabelas envolvidas (ver `06-data-model.md`):
- `users`
- `subscriptions`
- `processed_stripe_events`

## Endpoints / Server Actions

### Públicos
| Método | Rota | Schema | Resposta |
|---|---|---|---|
| POST | `/api/auth/sign-up` | `{ name, email, password, consent_accepted }` | `{ data: { user_id } }` |
| POST | `/api/auth/sign-in` | `{ email, password }` | `204` (cookie setado) |
| POST | `/api/auth/reset/request` | `{ email }` | `204` (sempre, anti-enum) |
| POST | `/api/auth/reset/confirm` | `{ token, new_password }` | `204` |
| POST | `/api/webhook/stripe` | raw body | `204` |

### Autenticados
| Método | Rota | Resposta |
|---|---|---|
| GET | `/api/me` | `{ data: User }` |
| PATCH | `/api/me` | `{ data: User }` |
| POST | `/api/auth/sign-out` | `204` |
| POST | `/api/auth/sign-out-all` | `204` |
| POST | `/api/me/change-password` | `204` |
| GET | `/api/subscription/status` | `{ data: SubscriptionStatus }` |
| POST | `/api/subscription/checkout` | `{ data: { url } }` |
| POST | `/api/subscription/portal` | `{ data: { url } }` |

### Schemas Zod

```ts
const signUpInput = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(200),
  password: z.string().min(8).max(72),
  consent_accepted: z.literal(true),
});

const updateProfileInput = z.object({
  name: z.string().min(2).max(100).optional(),
  studio_name: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  document: z.string().max(20).optional(),
  profile_image_url: z.string().url().optional(),
  studio_logo_url: z.string().url().optional(),
});

const checkoutInput = z.object({
  plan: z.enum(['essencial', 'estudio']),
  coupon_code: z.string().max(40).optional(),
});
```

## Estados e regras de negócio

### Máquina de estados `subscription.status`

```
                 signup
                   │
                   ▼
              ┌─────────┐
              │trialing │
              └────┬────┘
       trial expira│  pagamento sucedido
   sem pagamento   │
              ┌────┴────┐
              ▼         ▼
        ┌─────────┐  ┌────────┐
        │ expired │  │ active │
        └─────────┘  └───┬────┘
                         │ pagamento falha
                         ▼
                    ┌──────────┐
                    │ past_due │
                    └────┬─────┘
            pago         │      sem pagamento por 7d
              ┌──────────┴───────────┐
              ▼                      ▼
         ┌────────┐             ┌──────────┐
         │ active │             │ canceled │
         └────────┘             └──────────┘
```

### Invariantes
- Apenas 1 `subscription` por User.
- `trialing` só na primeira vez. Reativação vai direto para `active` ou `past_due`.
- Acesso ao app exige `status IN ('trialing', 'active', 'past_due')`.
- `past_due` exibe banner global pedindo atualização do cartão.
- `canceled` mantém acesso até `current_period_end`; depois vira `expired`.

### Eventos Stripe processados
| Evento | Ação |
|---|---|
| `checkout.session.completed` | Atualiza `stripe_subscription_id`, `status='active'`, salva `current_period_end`. Aplica cupom se houver. |
| `invoice.payment_succeeded` | `status='active'`, atualiza `current_period_end`, `last_payment_at`. |
| `invoice.payment_failed` | `status='past_due'`. Dispara e-mail. |
| `customer.subscription.updated` | Atualiza `plan` se mudou; sincroniza `status` Stripe → nosso. |
| `customer.subscription.deleted` | `status='canceled'`. Mantém acesso até `current_period_end`. |

Todos protegidos por idempotência em `processed_stripe_events`.

## UX

### Telas
- `/sign-up` — form com nome, e-mail, senha, checkbox de consentimento.
- `/sign-in` — form + link "esqueci".
- `/reset` — pede e-mail.
- `/reset/confirm?token=` — define nova senha.
- `/onboarding` — após signup, 3 passos: criar primeiro Client, criar primeiro
  Event, instalar PWA.
- `/configuracoes` → aba "Perfil" — campos do `User`.
- `/configuracoes` → aba "Assinatura" — status atual, botão portal, botão
  cancelar.
- `/assinatura` — escolha de plano (mostrada quando trial expira ou usuário
  clicar em upgrade).
- `/termos` — versão atual + histórico.
- `/termos/reaceitar` — bloqueador, exige aceite antes de continuar.

### Microcópia importante
- Trial expirando em 2 dias: banner laranja com CTA "Assinar".
- `past_due`: banner vermelho "Pagamento falhou — atualize seu cartão".
- Pós-signup: "Bem-vindo! Você tem 14 dias para usar tudo. Sem cartão até lá."

## Edge cases

1. **E-mail já cadastrado:** responde com erro genérico em signup ("Não foi
   possível concluir, verifique seus dados"). Sem enumeração.
2. **Reset request para e-mail inexistente:** retorna 204 sempre. Apenas o
   dono recebe e-mail.
3. **Token de reset usado duas vezes:** segunda tentativa falha com 400.
4. **Webhook Stripe duplicado:** segunda tentativa é no-op (idempotência).
5. **Cupom inválido no checkout:** ignora cupom, prossegue sem desconto, avisa
   no front.
6. **Customer Stripe órfão (criado mas user deletou):** webhook ignora se
   `users.id` não existe.
7. **Senha tem caractere especial Unicode (emoji):** aceita até 72 bytes
   (limite Supabase). Mensagem clara se passar.
8. **Logout-all enquanto outro device estiver em request:** request em vôo
   completa, próxima request volta para login.

## Métricas de sucesso

- **Activation:** ≥ 40% dos signups criam o primeiro Event em 7 dias.
- **Conversão de trial:** ≥ 12% no semestre 1.
- **Taxa de falha de login:** < 3% das tentativas.
- **Tempo médio de signup → primeira tela:** < 8s.

Instrumentar via Sentry breadcrumbs:
`signup.started`, `signup.completed`, `signin.failed`, `reset.requested`,
`reset.completed`, `subscription.activated`, `subscription.canceled`.

## Fora de escopo (v1)

- Login social (Google, Apple). Entra na Fase 8.
- Magic link como método primário.
- 2FA para User comum (existe só para admin).
- Multi-conta / agência.
- Convite de equipe.

## Dependências

- Supabase Auth configurado.
- Stripe Customer Portal habilitado.
- Resend para e-mails transacionais.
- F10 (LGPD) para versionamento de consentimento.
