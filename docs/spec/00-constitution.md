# Constituição do Fotiva v2

Versão: 1.0  ·  Aprovada em: 2026-05-27  ·  Quórum: founder + tech lead

Este documento define os princípios não-negociáveis do projeto. Quando houver
conflito entre uma decisão de produto ou técnica e esta constituição, esta
constituição prevalece — a menos que ela própria seja alterada por uma nova
versão deste documento, com PR específico e justificativa.

---

## Artigo I — Propósito

Fotiva existe para **substituir a planilha de Excel do fotógrafo brasileiro**.
Cada feature é avaliada por uma única pergunta: "isso reduz tempo administrativo
ou aumenta receita de um fotógrafo solo, hoje?". Se a resposta é "talvez no
futuro", a feature fica fora do escopo.

## Artigo II — Princípios de produto

1. **Foco no solo.** O usuário-alvo é um fotógrafo de 1 a 3 pessoas. Recursos
   de "agência" só entram depois de 1.000 MAUs pagantes.
2. **Mobile-first, mas não mobile-only.** PWA instalável + responsivo. Sem app
   nativo na primeira ano.
3. **Português brasileiro é o padrão.** Internacionalização não é prioridade.
4. **Cada tela tem uma ação primária.** Listas sem botão claro de "novo X" são
   defeito de UX.
5. **Onboarding em 3 telas até o primeiro evento criado.** Trial 14 dias sem
   cartão.

## Artigo III — Princípios técnicos

1. **Spec antes de código.** Toda feature começa em `docs/spec/features/`.
2. **TypeScript estrito em tudo.** `strict: true`, `noUncheckedIndexedAccess: true`.
3. **Boundaries de validação.** Toda entrada externa passa por Zod. Toda saída
   serializada é tipada.
4. **RLS é a linha de defesa primária.** Postgres do Supabase com RLS ligado em
   todas as tabelas com `user_id`. Aplicação confia mas valida.
5. **Idempotência onde houver dinheiro ou e-mail.** Webhook Stripe, envio de
   lembrete de pagamento, e-mail transacional — todos com chave idempotente.
6. **Transações SQL em operações financeiras.** Marcar parcela paga, ajustar
   saldo, refund — sempre dentro de `prisma.$transaction`.
7. **Migrations versionadas e reversíveis.** Toda mudança de schema vem com
   migration Prisma. Sem `db push` em produção.
8. **Observabilidade desde o dia 1.** Sentry obrigatório, breadcrumbs em ações
   financeiras, métricas customizadas (MRR, churn, eventos criados/dia).
9. **Sem flags de feature sem dono e data de remoção.** Toda flag tem entrada
   no roadmap dizendo quando sai.
10. **Dados pessoais são tratados como passivo, não ativo.** A constituição
    LGPD é vinculante (ver Artigo VII).

## Artigo IV — O que está fora de escopo até GA

- Reconhecimento facial em galerias (placeholder de UI marca "em breve",
  back-end não implementa).
- Aplicativo nativo iOS/Android.
- Multi-idioma.
- Plano "agência" (multi-usuário por conta).
- Integração com Google Calendar (entra na fase 4, após GA).
- Marketplace de parceiros.
- Calculadora de precificação avançada com depreciação de equipamentos (entra
  como ferramenta gratuita no marketing site, não no SaaS).

## Artigo V — Stack canônica

A stack é fixada nos ADRs 0001–0006. Mudanças exigem novo ADR com:

- Problema com a stack atual (com dados).
- Alternativas consideradas.
- Custo de migração.
- Aprovação por escrito do tech lead.

| Camada | Escolha |
|---|---|
| Frontend + API | Next.js 14 App Router em Vercel |
| Banco + Auth | Supabase (Postgres + Auth + RLS) |
| ORM | Prisma |
| Storage | Cloudflare R2 (S3-compatible) |
| Imagens | Sharp em Node runtime (Vercel Function) |
| Billing | Stripe Subscriptions (cartão) |
| IA | Vercel AI SDK + Gemini Flash / Claude Haiku |
| E-mail | Resend |
| Push | Web Push + Evolution API (WhatsApp) |
| Observabilidade | Sentry |
| Testes | Vitest + Playwright |

## Artigo VI — Definição de qualidade

Código não está pronto sem:

1. Tipos completos (sem `any` sem comentário justificando).
2. Teste para o golden path.
3. Teste para o erro mais provável.
4. Spec atualizada.

Qualidade não é negociável por prazo. Atrasar uma entrega é preferível a
entregar com débito não-registrado.

## Artigo VII — Compromisso LGPD

1. Dados pessoais minimizados: só coletamos o que a feature exige hoje.
2. Exclusão de conta apaga **todos** os dados em até 30 dias: User, Client,
   Event, Payment, Gallery (DB + R2), Expense, AccessLog, sessões.
3. Senha de acesso a galeria pelo cliente final não é armazenada em texto
   plano. Nunca.
4. Versão do termo de uso aceita é gravada na conta. Mudança de termo dispara
   re-consentimento.
5. Endpoint `/api/me/data` exporta JSON com todos os dados do titular em até
   30 dias úteis (entrega imediata sempre que possível).
6. Logs de acesso (auditoria) ficam separados do log de aplicação, com TTL
   automático de 90 dias.

## Artigo VIII — Como esta constituição muda

1. Abrir PR alterando este arquivo, incrementando o número da versão.
2. Descrever no PR: o que muda, por que, impacto em código existente.
3. Aprovação por founder + tech lead.
4. Atualizar `09-roadmap.md` se a mudança afeta entregas.

Versões anteriores ficam no git history. Não removemos texto antigo; apenas
incrementamos.
