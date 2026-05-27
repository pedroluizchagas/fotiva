# Fotiva v2

SaaS de gestão para fotógrafos profissionais brasileiros: agenda, clientes,
financeiro (parcelas), galerias para seleção de fotos, contratos e cobrança
recorrente. Refatoração completa do MVP v1 (`~/Documentos/fotiva`).

Meta declarada: **1.000 MAUs pagantes em 12 meses**, mantendo custo operacional
abaixo de R$ 1.000/mês.

## Como este repositório está organizado

```
fotiva-v2/
├── README.md                # Este arquivo
├── CONTRIBUTING.md          # Fluxo de contribuição e padrões
├── docs/
│   ├── spec/                # Spec-Driven Development — fonte da verdade
│   │   ├── 00-constitution.md
│   │   ├── 01-product-vision.md
│   │   ├── 02-personas.md
│   │   ├── 03-glossary.md
│   │   ├── 04-domain-model.md
│   │   ├── 05-architecture.md
│   │   ├── 06-data-model.md
│   │   ├── 07-api-contracts.md
│   │   ├── 08-non-functional.md
│   │   ├── 09-roadmap.md
│   │   ├── features/        # Uma spec por feature, prontas para delegar
│   │   └── prompts/         # Prompts versionados para agentes Claude Opus
│   └── adr/                 # Architecture Decision Records
└── (código virá em apps/web depois que o esqueleto for criado)
```

## Por onde começar

1. **Quem entra no projeto pela primeira vez** lê, em ordem:
   `00-constitution.md` → `01-product-vision.md` → `04-domain-model.md` →
   `05-architecture.md` → `09-roadmap.md`.
2. **Quem vai implementar uma feature** abre a spec em `docs/spec/features/`
   e o prompt em `docs/spec/prompts/02-implement-feature.md`.
3. **Quem vai delegar para um agente Claude Opus** carrega
   `docs/spec/prompts/00-system-context.md` + o prompt da tarefa.

## Princípio que sustenta tudo

> Spec é a fonte da verdade. Código segue spec. ADR documenta divergência.

Se o código diverge da spec, ou a spec é atualizada com aprovação, ou um ADR
registra a exceção. Não se aceita "o código está certo, a spec está velha".

## Status

- [x] Análise da v1 e diagnóstico
- [x] Decisão de stack (ADRs 0001–0006)
- [x] Spec inicial v0.1 (este commit)
- [ ] Bootstrap do repositório de código (`apps/web`)
- [ ] Implementação Fase 1 — Fundação (auth, clients, events)
- [ ] Implementação Fase 2 — Financeiro
- [ ] Implementação Fase 3 — Galerias
- [ ] Beta fechado (30 fotógrafos pagantes)
- [ ] GA
