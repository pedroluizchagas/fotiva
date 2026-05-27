# Roadmap de Execução

Plano de 12 meses para sair do zero a 1.000 MAUs pagantes. Datas absolutas
calculadas a partir de **2026-06-01** (kickoff de implementação).

## Visão por fase

| Fase | Duração | Marcos |
|---|---|---|
| F0 — Bootstrap | 2 semanas | Repo, CI, Supabase, primeiro deploy |
| F1 — Fundação | 4 semanas | Auth, Clients, Events, Dashboard |
| F2 — Financeiro | 4 semanas | Parcelas, Stripe, Cobrança, Lembretes |
| F3 — Galerias | 4 semanas | Upload + Sharp + R2 + UX do Cliente |
| F4 — Contratos | 3 semanas | PDF, assinatura por link |
| F5 — Chat IA | 3 semanas | Vercel AI SDK + tools tipadas |
| F6 — LGPD & Admin | 3 semanas | Exclusão completa, painel admin |
| F7 — Beta fechado | 4 semanas | 30 fotógrafos pagantes, NPS, ajustes |
| F8 — GA & escala | contínuo | Marketing, otimização, novas features |

## Fase 0 — Bootstrap (2 semanas) · 01-06-2026 → 14-06-2026

**Objetivo:** repositório pronto, primeira página deployada, todos os
serviços externos integrados em test mode.

Entregáveis:
- [ ] Repo `fotiva-v2` no GitHub com main + branch protection.
- [ ] Next.js 14 + TS + Tailwind + shadcn/ui inicializado.
- [ ] Supabase projeto (DB + Auth) configurado.
- [ ] Prisma com schema vazio, primeira migration `0001_init` aplicada.
- [ ] Vercel projeto conectado, preview por PR.
- [ ] Sentry conectado (server + client).
- [ ] Stripe test mode + webhook endpoint placeholder.
- [ ] R2 bucket criado + credenciais.
- [ ] GitHub Actions: lint + typecheck + test em cada PR.
- [ ] Página `/` com health check, deploy verde.

## Fase 1 — Fundação (4 semanas) · 15-06-2026 → 12-07-2026

**Objetivo:** Marcos consegue se cadastrar, criar clientes, criar eventos e
ver seu dashboard.

Specs implementadas: F01 (Auth), F02 (Clients), F03 (Events).

Entregáveis:
- [ ] Signup com consentimento LGPD.
- [ ] Login + reset de senha por e-mail.
- [ ] Trial de 14 dias automático.
- [ ] CRUD de clientes com busca por nome (unaccent).
- [ ] CRUD de eventos com 4 status.
- [ ] Lista de eventos com filtros (status, mês).
- [ ] Dashboard com 4 cards (faturamento mês, eventos futuros, clientes,
      pendentes).
- [ ] Lista de aniversariantes do mês.
- [ ] Cobertura mínima: unit dos schemas + integration dos endpoints
      principais + e2e do signup-criar-evento.

**Gate de fase:** founder consegue usar como usuário real para 1 evento próprio.

## Fase 2 — Financeiro (4 semanas) · 13-07-2026 → 09-08-2026

**Objetivo:** Marcos consegue parcelar evento, marcar parcela paga, cobrar
via Stripe, receber lembretes automáticos.

Specs implementadas: F04 (Payments / Subscription).

Entregáveis:
- [ ] Geração de parcelas ao criar/editar evento.
- [ ] Marcar parcela paga em transação (cria Payment).
- [ ] Tela de pagamentos com filtros (hoje, semana, atraso, mês).
- [ ] Despesas (entry e listagem).
- [ ] Checkout Stripe para assinatura do próprio fotógrafo.
- [ ] Webhook Stripe idempotente (5 eventos).
- [ ] Portal do cliente Stripe.
- [ ] Job Inngest: lembrete D-3, D-0, D+1 por e-mail e Web Push.
- [ ] Relatório mensal por e-mail no dia 1 de cada mês.

**Gate:** founder paga sua própria assinatura no Stripe e recebe lembrete real
da parcela 3 dias antes.

## Fase 3 — Galerias (4 semanas) · 10-08-2026 → 06-09-2026

**Objetivo:** Marcos sobe 500 fotos, cliente entra com senha, seleciona,
download funciona, marca d'água real, limite respeitado.

Specs implementadas: F05 (Galleries).

Entregáveis:
- [ ] Criar galeria + gerar token de acesso + hash de senha.
- [ ] Upload com Sharp gerando 3 versões (thumb, web com watermark, original).
- [ ] R2 com chaves organizadas em `galleries/<id>/<photoId>_{thumb,web,original}.webp`.
- [ ] Página pública `/galeria/[token]` mobile-first.
- [ ] Login do Cliente (e-mail + senha).
- [ ] Seleção persistida + envio para fotógrafo (notificação WhatsApp).
- [ ] Download com contagem atômica e limite respeitado.
- [ ] Job de purga: `archived_at + 90d` apaga R2 e DB.

**Gate:** founder cria galeria real com 200 fotos, manda link pra noiva de
verdade, ela seleciona e baixa.

## Fase 4 — Contratos (3 semanas) · 07-09-2026 → 27-09-2026

**Objetivo:** Marcos gera contrato PDF a partir do evento, manda por
WhatsApp, cliente assina por link único, fica registrado IP+hora+hash.

Specs: F06 (Contracts).

Entregáveis:
- [ ] Form de cláusulas configuráveis (entrega, revisões, multa…).
- [ ] Geração PDF (react-pdf ou puppeteer-core na função Node).
- [ ] Numeração sequencial por User.
- [ ] Magic link de assinatura (14 dias de validade).
- [ ] Página pública de assinatura com canvas + checkboxes.
- [ ] Registro de IP, user-agent, hash do PDF assinado.
- [ ] Botão WhatsApp pré-preenchido.

## Fase 5 — Chat IA (3 semanas) · 28-09-2026 → 18-10-2026

**Objetivo:** Marcos diz "casamento Ana 15/06 16h R$3000 entrada 500" e o
sistema cria o evento.

Specs: F07 (Chat IA).

Entregáveis:
- [ ] Vercel AI SDK integrado, streaming SSE.
- [ ] Tools tipadas: `createEvent`, `createClient`, `listOverdueInstallments`,
      `markInstallmentPaid`, `listUpcomingEvents`, `summarizeMonth`.
- [ ] Confirmação humana antes de executar (`tool_call` + tela de "Confirmar").
- [ ] Histórico persistido em `chat_messages`.
- [ ] Placeholder visível "Reconhecimento facial — em breve" (não implementa
      back-end; apenas card "preview" no menu).

## Fase 6 — LGPD & Admin (3 semanas) · 19-10-2026 → 08-11-2026

Specs: F09 (Admin), F10 (LGPD).

Entregáveis:
- [ ] Exportação de dados completa em JSON.
- [ ] Pedido de exclusão + agendamento 30 dias.
- [ ] Job de execução: apaga User, Clients, Events, Galleries (DB+R2),
      Expenses, Notifications, AccessLog, sessão.
- [ ] Página `/termos` versionada; mudança dispara re-consentimento.
- [ ] Admin com login separado + 2FA TOTP.
- [ ] Painel admin: MRR, MAU, churn, conversão, lista de Users com filtros.

## Fase 7 — Beta fechado (4 semanas) · 09-11-2026 → 06-12-2026

**Objetivo:** validar product-market fit com fotógrafos reais pagando.

Entregáveis:
- [ ] Recrutamento de 30 founding members (50% off vitalício 12 meses).
- [ ] Onboarding manual (call de 30min com cada um).
- [ ] NPS quinzenal automatizado.
- [ ] Ajustes UX baseados em uso real.
- [ ] Documentação pública (help.fotiva.com.br) com 10 artigos essenciais.

**Gate de GA:** NPS médio ≥ 50, churn mês 1 < 15%, ≥ 25 dos 30 ainda ativos.

## Fase 8 — GA & escala (contínuo) · 07-12-2026 em diante

Aberto ao público. Foco em:

1. **Marketing de conteúdo** (artigos para fotógrafos brasileiros, SEO).
2. **Indicação** (Marcos ganha 1 mês free por indicação que vira pagante).
3. **Otimização** (LCP, conversão de trial, redução de churn).
4. **Features pedidas no NPS** que não estavam na v1:
   - Google Calendar sync.
   - Multi-fotógrafo (plano Agência).
   - Pacotes (combos pré-definidos).
   - Reconhecimento facial real (avaliar custo vs receita).

## Mudanças no roadmap

Movimentação de itens requer:
1. Edição deste arquivo via PR.
2. Justificativa: por que adiantou/atrasou, qual o impacto em
   métricas-alvo.
3. Aprovação de founder + tech lead.

Datas absolutas, não relativas. Quando atrasar, atualizar este arquivo no
mesmo PR que entrega o item atrasado.
