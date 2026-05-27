# ADR 0005 — Stripe (cartão) como único método de assinatura na v1

Data: 2026-05-27
Status: accepted

## Contexto

No Brasil, PIX é o método de pagamento dominante (~60–70% dos fotógrafos
preferem PIX). Stripe **não suporta PIX recorrente** (suporta PIX
one-shot via Stripe BR/Pagar.me, mas não para assinatura mensal automática).

Alternativas brasileiras (Asaas, Iugu, Pagar.me) suportam PIX recorrente,
mas:
- Documentação e DX são piores que Stripe.
- Webhook menos confiável (relatos da comunidade).
- Painel admin/financeiro do Stripe (MRR, churn, dunning, billing portal)
  não tem equivalente bom.
- Migrar de PSP depois é custoso, mas viável.

A v1 já usa Stripe. Mudar para Asaas em pleno início agrega risco e atraso.

## Decisão

V1 do Fotiva v2 usa **apenas Stripe** (cartão de crédito recorrente):
- Plano Essencial R$ 29/mês.
- Plano Estúdio R$ 59/mês.
- Trial de 14 dias **sem cartão**.
- Stripe Customer Portal para o usuário trocar cartão e cancelar.
- Cupom de "founding member" 50% off vitalício 12 meses para os primeiros
  100 pagantes.

PIX (Asaas ou Pagar.me Subscriptions) entra em **avaliação na Fase 8**
(pós-GA), com critério de decisão:

> Se churn por "não tem cartão de crédito" > 15% nos primeiros 6 meses
> de operação paga, abrimos ADR para adicionar PIX recorrente.

## Alternativas consideradas

1. **Asaas desde o início.**
   - Prós: PIX recorrente nativo, cobertura brasileira completa.
   - Contras: DX pior, painel financeiro mais fraco, time menos
     experiente, dificulta atrair usuários que querem cobrar internacional.

2. **Stripe (cartão) + Asaas (PIX) em paralelo.**
   - Prós: cobre os dois.
   - Contras: complexidade 3× para um benefício duvidoso na v1 (small N de
     usuários). Adia entrega.

3. **Pagar.me Subscriptions.**
   - Prós: PIX recorrente, brasileira.
   - Contras: documentação mais escassa, integração mais densa.

4. **Boleto.**
   - Excluído. Boleto recorrente automatizado é complexo, inadimplência
     pior, experiência ruim.

## Consequências

**Positivas:**
- Time to market mais curto.
- Painel Stripe dá MRR, churn, dunning, e billing portal grátis.
- Documentação rica, comunidade grande, fewer surprises.

**Negativas:**
- Perdemos parte do mercado brasileiro que não tem cartão de crédito ou
  prefere PIX. Estimativa: 20-30% de conversão potencial deixada na mesa.
- Cupons de desconto criados dinamicamente no Stripe têm side-effect (cada
  cupom vira objeto na conta Stripe) — limpar periodicamente.

**Compromissos:**
- Marketing comunica claramente "Pagamento por cartão de crédito" antes do
  checkout, sem prometer PIX.
- Painel admin monitora "motivo de cancelamento" com opção "preferia PIX"
  para validar a hipótese.
- Asaas integration spec será escrita assim que esse motivo passar de 15%.
