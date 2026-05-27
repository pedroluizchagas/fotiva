# Requisitos Não-Funcionais

Qualidades transversais do sistema. Cada NFR tem **métrica observável** e
**limite aceitável**. Se uma feature não atende, ela não vai para produção.

## Performance

| Métrica | Meta | Onde medir |
|---|---|---|
| Tempo até primeira interação no Dashboard | < 2s p75 | Vercel Web Vitals |
| Resposta de API CRUD | < 250ms p75 (cold), < 80ms p75 (warm) | Sentry Performance |
| Upload + processamento de foto | < 8s por foto p95 | Métrica custom Sentry |
| Carregamento da galeria do Cliente (50 fotos) | < 3s p75 | Web Vitals |
| Webhook Stripe (processamento) | < 1s p95 | Sentry |
| Geração de PDF de contrato | < 4s p95 | Sentry |

**Estratégias previstas:**
- Imagens em R2 servidas via Cloudflare CDN com cache imutável.
- Thumbnails 400px webp para grid; 1600px web para preview; original só no download.
- Cursor pagination em galerias com muitas fotos.
- React Server Components para shells; client components só onde precisa.

## Disponibilidade

| Componente | SLO | Como mantemos |
|---|---|---|
| App (Vercel) | 99.9%/mês | Vercel SLA; multi-região por padrão |
| Supabase Postgres | 99.9%/mês | Plano Pro com PITR; pooler dedicado |
| R2 | 99.9%/mês | Cloudflare; multi-região nativa |
| Stripe webhook | 99.5%/mês | Retry automático Stripe + idempotência nossa |

Quando algo cair, o estado financeiro **não pode** ficar inconsistente. Designe:
- Transações curtas no Postgres.
- Webhook armazena evento antes de processar (idempotência).
- Jobs de lembrete são idempotentes em chave `(installment_id, type, date)`.

## Segurança

### Autenticação
- Senhas via Supabase Auth (bcrypt internamente, fora da nossa responsabilidade).
- Sessão em cookie `httpOnly`, `Secure`, `SameSite=Lax`.
- Sem JWT em `localStorage`.
- Reset de senha com token de 1h, single-use, invalida todas as sessões.

### Autorização
- RLS habilitado em todas tabelas com `user_id`.
- Camadas: middleware Next → `requireUser()` server-side → RLS.
- Admin em tabela separada, com 2FA TOTP obrigatório.

### Entrada
- Toda entrada externa validada por Zod.
- `body limit` 4MB padrão; rota de upload de foto: 50MB por arquivo,
  máximo 20 arquivos por request.
- HTML user-generated escapado por padrão React; nenhum `dangerouslySetInnerHTML`
  sem revisão.

### Saída
- Headers: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, CSP definida.
- CORS restrito ao próprio domínio + domínios de admin.

### Segredos
- Vercel Env Vars (criptografados em repouso).
- Nenhum segredo no repositório, mesmo `.env.example`.
- `STRIPE_WEBHOOK_SECRET` rotacionado se houver suspeita.
- Cron secret separado do JWT secret (corrigir o erro da v1).

### Auditoria
- `access_log` registra acesso a dados pessoais (LGPD).
- `notifications` registra envios feitos (auditoria de comunicação).
- Logs de aplicação não armazenam dados pessoais (apenas user_id).

### Dados sensíveis
- Senha de galeria do Cliente: bcrypt cost 10. **Nunca** texto plano.
- Documento (CPF/CNPJ) do User: opcional, sem mascaramento adicional v1.
- IPs em log de auditoria: armazenados sem hashing por 90 dias.

## Privacidade (LGPD)

Detalhes em `features/F10-lgpd.md`. Resumo:

- Consentimento explícito no signup, com versão registrada.
- Exportação completa de dados em até 30 dias úteis (idealmente imediata).
- Exclusão completa em 30 dias após o pedido (DB + R2 + sessões).
- Avisos de mudança em política disparam re-consentimento.
- Cookies: apenas funcionais; sem rastreamento de terceiros (sem GA até GA).

## Acessibilidade

- WCAG 2.1 AA como meta.
- Contraste mínimo 4.5:1 (texto < 18px) e 3:1 (texto grande).
- Foco visível em todos elementos interativos.
- Navegação por teclado nas ações principais (criar evento, marcar parcela).
- `aria-label` em ícones-só (botões WhatsApp, deletar).
- Form errors associados via `aria-describedby`.

Auditoria automática no CI com `@axe-core/playwright` em 5 telas-chave.

## Internacionalização

V1 é PT-BR somente. Mas **toda string visível** sai por um helper
`t('chave')` em `lib/i18n.ts`, mesmo que retorne valor literal hardcoded. Isso
deixa caminho aberto sem custo grande.

Datas, moedas, números: formatadas via `Intl.*` com `pt-BR` constante.

## Compatibilidade

| Plataforma | Versão mínima |
|---|---|
| Chrome / Edge | últimas 2 versões |
| Safari (desktop e iOS) | 16+ |
| Firefox | últimas 2 versões |
| Web Push iOS | iOS 16.4+ (PWA instalado) |

Sem suporte a IE11. Sem suporte a navegadores embutidos suspeitos
(`webview`s desatualizados de in-app de redes sociais — fallback com aviso).

## Limites operacionais (planejamento de capacidade)

A meta é 1.000 MAUs pagantes. Dimensionamento alvo:

| Recurso | Por User típico | Total a 1.000 MAU |
|---|---|---|
| Eventos/ano | 60 | 60.000 |
| Clientes total | 200 | 200.000 |
| Parcelas em aberto | 30 | 30.000 |
| Galerias por mês | 2 | 2.000 |
| Fotos por galeria | 500 | — |
| Storage de fotos | 30 GB | 30 TB |

⚠️ 30 TB no R2 a 1.000 MAUs custa ~$450/mês. **Política:** galerias arquivam
90 dias após a entrega, purgam fisicamente 90 dias depois. Galeria ativa
típica em dado instante: ~10 GB por User. Storage real esperado: 8–12 TB.

## Resiliência

- Stripe webhook falha → Stripe tenta de novo automaticamente; nosso código
  é idempotente.
- Resend cai → fallback para WhatsApp (Evolution) em e-mails críticos de
  cobrança.
- R2 cai → upload retorna erro amigável; tentar de novo depois. Fotos já
  enviadas continuam servidas (CDN).
- Supabase cai → app fica em modo somente-leitura via Cache, exibe aviso de
  manutenção. Mutações devolvem erro 503 explícito.

## Observabilidade

- **Sentry** para erros + tracing.
- **Vercel Analytics** para Web Vitals.
- **Postgres `pg_stat_statements`** habilitado para diagnosticar queries lentas.
- **Painel admin** com MRR, MAU, churn, conversão de trial, NPS, erros 24h.
- **Alertas:**
  - Erro 5xx > 1% em 5min → Slack.
  - Webhook Stripe falha 3x consecutivas → Slack.
  - Cron de lembrete não rodou em 24h → e-mail founder.
  - MRR queda > 5% em 24h → e-mail founder.
