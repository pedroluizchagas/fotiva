# ADR 0001 — Refatorar v1 ao invés de evoluir

Data: 2026-05-27
Status: accepted

## Contexto

A v1 do Fotiva (em `~/Documentos/fotiva`) tem ~11.500 linhas (3.700 backend,
7.800 frontend), funcionou como MVP e capta poucos usuários reais. A análise
revelou defeitos estruturais incompatíveis com a meta de 1.000 MAUs:

- Galeria duplica cada foto **3 vezes** no Backblaze B2 (`lib/b2.js` faz o
  mesmo upload com 3 chaves), sem Sharp/thumbnail real. Custo de storage
  vira inviável em escala.
- Dois caminhos diferentes para "marcar parcela paga", um atualiza
  `event.amountPaid`, outro não. Resultado: saldos errados ao usuário.
- AccessLog grava no Mongo por **toda** requisição autenticada — satura
  M0 em semanas com tráfego real.
- LGPD: exclusão deixa órfãos em Gallery, R2, Expense.
- `passwordPlain` de galeria em texto plano.
- Senha de admin acoplada a `JWT_SECRET` (vazar JWT cria admin).
- Frontend 7.800 linhas em inline styles, sem TypeScript, sem cache de
  queries, sem code split por rota.
- Render free dorme; cold start de 30s é inaceitável.

A questão é: **evoluímos a v1 corrigindo, ou refatoramos do zero?**

## Decisão

**Refatorar.** Iniciar `fotiva-v2` como repositório novo, mantendo a v1
no ar para os poucos usuários atuais até a migração estar pronta. Migração
de dados via script unidirecional (ADR 0003 detalha banco; spec
`prompts/05-data-migration.md` detalha procedimento).

## Alternativas consideradas

1. **Evoluir a v1 em PRs incrementais.**
   - Prós: usuários atuais não notam corte; reaproveita conhecimento.
   - Contras: arrastar Mongo + CRA + inline styles + débito acumulado é mais
     caro que escrever de novo. Cada PR de correção ficaria preso a 3
     padrões legados ao mesmo tempo.
   - Tempo estimado: 6–8 meses para chegar onde a refatoração chega em 3.

2. **Refatorar com mesma stack (Node/Express + Mongo + CRA).**
   - Prós: menor curva.
   - Contras: mantém limitações fundamentais (Mongo sem RLS, sem
     transações cross-document garantidas; CRA sem SSR; sem CDN/edge).
   - Não resolve o problema do storage de fotos nem da arquitetura
     financeira.

3. **Refatorar trocando peças (escolhido).** Ver ADRs 0002–0006.

## Consequências

**Positivas:**
- Código novo, com TypeScript, RLS, Sharp, R2, Vercel/Supabase free tier que
  cobre 1.000 MAUs.
- Velocidade alta na construção das primeiras features (sem débito).
- Quebra mental claro entre "v1 — MVP demonstrável" e "v2 — produto pago".

**Negativas:**
- 2-3 meses sem nova feature na v1 (manutenção mínima).
- Custo de migração de dados (script + validação + comunicação aos
  usuários).
- Risco de over-engineering — mitigar com revisão de spec a cada feature.

**Compromissos:**
- v1 fica em modo "somente correções de bug crítico" durante a construção
  da v2.
- Marcos beta da v1 são informados antecipadamente da migração e ganham
  cupom "founding member" 50% off vitalício 12 meses na v2.
