# Prompts para Agentes IA

Prompts versionados para delegar tarefas concretas ao Claude Opus
(via Claude Code, console, ou API).

## Como usar

Para qualquer tarefa, o agente recebe **dois ou três arquivos**:

1. **Sempre:** `00-system-context.md` — contexto base (papel, princípios, stack).
2. **Sempre:** o prompt específico da tarefa (`01-*` … `05-*`).
3. **Quando aplicável:** a spec da feature (`docs/spec/features/FXX-*.md`)
   ou o ADR relevante.

## Catálogo

| Arquivo | Quando usar |
|---|---|
| `00-system-context.md` | Carregado em **toda** interação. Define quem o agente é, o que pode e o que não pode. |
| `01-bootstrap-repo.md` | Primeira vez. Cria o esqueleto Next.js + Supabase + Prisma + CI. |
| `02-implement-feature.md` | Implementar uma feature da `docs/spec/features/`. |
| `03-code-review.md` | Revisar PR contra a spec. |
| `04-write-tests.md` | Aumentar cobertura de testes em arquivo/feature. |
| `05-data-migration.md` | Migrar dados Mongo (v1) → Postgres (v2). |
| `templates/feature-spec.md` | Modelo para escrever uma nova spec de feature. |

## Convenções

- Prompts em PT-BR (mesmo idioma do produto).
- Identificação de versão no topo: `Versão: X.Y`.
- Histórico de mudanças no fim do arquivo.
- Quando mudar o sentido (não apenas redação) de um prompt, incrementar a
  versão.
