# {FXX} — {Nome da Feature}

> Template para nova spec de feature. Copie este arquivo para
> `docs/spec/features/FXX-slug.md`, substitua `{FXX}` e os placeholders,
> apague o blockquote inicial.

**Fase:** {1-8} · **Depende de:** {F0X, F0Y ou —} · **Plano (se aplicável):** {essencial | estudio}

## Objetivo

{Uma frase de até 25 palavras. Sem jargão. O que a pessoa consegue fazer
depois desta feature que não conseguia antes?}

## Personas atendidas

- **{Persona}** — {o que ganha}.

## User stories

1. Como {persona}, quero {capacidade} para {benefício}.
2. ...

(Mínimo 3, máximo 8.)

## Critérios de aceitação

- [ ] Critério verificável 1.
- [ ] ...

(Cada critério precisa ser observável em teste ou em UX. Sem "deve ser fácil
de usar" — sem mensuração não é critério.)

## Modelo de dados

Quais tabelas são tocadas (referenciar `06-data-model.md`). Se a feature
introduz tabelas novas, esboçar aqui — versão definitiva entra na
`06-data-model.md` no mesmo PR.

## Endpoints / Server Actions

| Método | Rota | Auth | Descrição curta |
|---|---|---|---|

### Schemas Zod

```ts
const createXxx = z.object({...});
```

## Estados e regras de negócio

### Máquina de estados (se aplicável)

```
draft → active → done
```

### Invariantes

- ...

## UX

### Telas
- `/rota` — descrição.

### Padrões
- ...

## Edge cases

1. ...

(Mínimo 5. Pensar no que pode dar errado: falha de rede, concorrência, dados
incomuns, abuso do usuário, integração externa fora do ar.)

## Métricas de sucesso

- Métrica 1: definição, fonte, meta.
- ...

## Fora de escopo

- ...

(Explicitar o que **não** se entrega. Reduz expectativa e disputa de escopo.)

## Dependências

- F0X, F0Y, integração externa.
