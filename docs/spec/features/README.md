# Specs de Feature

Cada feature tem uma spec auto-contida que um agente Claude Opus consegue
implementar lendo só ela + os specs estruturais (`00-09`) + o prompt de
implementação.

## Índice

| ID | Feature | Fase | Status |
|---|---|---|---|
| F01 | Auth, Conta e Assinatura | F1 | spec v1 |
| F02 | Clientes | F1 | spec v1 |
| F03 | Eventos | F1 | spec v1 |
| F04 | Pagamentos e Parcelas | F2 | spec v1 |
| F05 | Galerias | F3 | spec v1 |
| F06 | Contratos | F4 | spec v1 |
| F07 | Chat com IA | F5 | spec v1 |
| F08 | Notificações | F2 (parcial) / F5 | spec v1 |
| F09 | Painel Admin | F6 | spec v1 |
| F10 | LGPD | F6 | spec v1 |

## Estrutura de cada spec

Toda spec segue o template `prompts/templates/feature-spec.md`:

1. **Objetivo** — uma frase.
2. **Personas atendidas** — quem ganha o quê.
3. **User stories** — formato Connextra.
4. **Critérios de aceitação** — checklist verificável.
5. **Modelo de dados** — quais tabelas e campos.
6. **Endpoints / Server Actions** — contratos.
7. **Estados e regras de negócio** — máquinas de estado, invariantes.
8. **UX** — telas envolvidas e fluxos.
9. **Edge cases** — o que pode dar errado.
10. **Métricas de sucesso** — como saberemos que funcionou.
11. **Fora de escopo** — o que **não** entrega.
12. **Dependências** — outras features.
