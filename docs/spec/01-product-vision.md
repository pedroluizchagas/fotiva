# Visão de Produto — Fotiva v2

## Problema

O fotógrafo solo brasileiro hoje opera num Frankenstein de ferramentas: agenda
no Google Calendar, contatos no WhatsApp, financeiro em planilha, contrato em
PDF do amigo advogado, galeria no Pixieset (em inglês, em dólar) ou WeTransfer
(sem seleção). Cada cliente passa por 5 ferramentas. Erros são frequentes,
horas administrativas são perdidas, e o cliente final recebe uma experiência
inconsistente.

## Solução

Um único SaaS em português brasileiro que cobre o ciclo completo:

```
captação → orçamento → contrato → sinal → realização → galeria → entrega → cobrança
```

Sem precisar abrir outra ferramenta entre uma etapa e a próxima.

## Diferenciais defensáveis

1. **Galeria nativa em português** com seleção de fotos pelo cliente, link com
   senha, marca d'água real (não CSS), limite de download configurável. Mata
   Pixieset e WeTransfer com preço em real.
2. **Cobrança automática com lembrete por WhatsApp**. 3 dias antes / no dia /
   1 dia depois. Reduz inadimplência sem o fotógrafo precisar lembrar.
3. **Contrato gerado a partir do evento**. PDF com numeração sequencial,
   assinatura por link único, registro de IP/hora/hash. Vale mais que o
   contrato genérico do amigo advogado e custa zero.
4. **Assistente IA com ações reais**. "Casamento da Ana 15/06 às 16h R$3000
   entrada 500" cria o evento. Não é chatbot decorativo — são function calls
   tipadas que executam no app.

## Posicionamento

| Concorrente | Onde ele perde |
|---|---|
| Pixieset | Em inglês, dólar, sem CRM, sem cobrança. |
| Studio Ninja | Inglês, dólar, sem galeria nativa, foco em casamento. |
| Honeybook | Inglês, dólar, complexo demais. |
| Planilha Excel | Não envia lembrete, não gera galeria, não recebe pagamento. |
| Sistemas brasileiros tradicionais | UX antiga, sem PWA, sem IA, sem PIX/cartão moderno. |

## Métricas que importam (Norte)

- **Ativação:** % dos cadastros que criam o primeiro evento real em 7 dias.
  Meta: >40%.
- **Conversão de trial:** % dos cadastros que pagam ao fim dos 14 dias.
  Meta: >12% no primeiro semestre, >20% após product-market fit.
- **Retenção m1:** % dos pagantes que renovam mês 2.
  Meta: >85%.
- **MRR.** Não como meta vaidosa, como combustível.
- **NPS dos pagantes.** Pesquisa mensal automática a partir do dia 30.
  Meta: >50 no primeiro semestre.

## Métricas que NÃO orientam decisão

- DAU (não é app de engajamento; fotógrafo entra 2-3x/semana e tá ótimo).
- Tempo de sessão.
- Page views.

## Estratégia de preço (v1)

Dois planos. Trial 14 dias sem cartão.

| Plano | Preço/mês | Para quem |
|---|---|---|
| **Essencial** | R$ 29 | Solo até 30 eventos/ano. Sem galerias. |
| **Estúdio** | R$ 59 | Quem precisa entregar galeria pro cliente. 100GB R2. |

Cupom de "founding member" 50% off por 12 meses para os primeiros 100 pagantes.

## Não-objetivos explícitos

- Não ser ERP. Não emitimos nota fiscal nem fazemos conciliação bancária.
- Não ser editor de fotos. Lightroom/Photoshop continuam fazendo o trabalho.
- Não ser site/portfolio. O fotógrafo já tem Instagram e site próprio.
- Não ser marketplace de fotógrafos para clientes finais.

## Roadmap de visão (12 meses)

Detalhado em `09-roadmap.md`. Resumo:

- **Fase 1 (mês 1-2):** Auth, clientes, eventos, dashboard. Pagamento manual.
- **Fase 2 (mês 3):** Parcelas com cobrança Stripe + lembretes.
- **Fase 3 (mês 4):** Galerias com R2 + Sharp.
- **Fase 4 (mês 5):** Contratos PDF assináveis.
- **Fase 5 (mês 6):** Chat com IA + function calling. Beta fechado abre.
- **Fase 6 (mês 7-12):** LGPD honesta, painel admin, escala, NPS, GA.
