# F07 — Chat com IA (Function Calling)

**Fase:** 5 · **Depende de:** F01, F02, F03, F04

## Objetivo

Assistente em texto que executa ações reais no app via **function calling**
tipado. Fotógrafo descreve em português natural ("Casamento da Ana 15/06 às
16h R$3000 entrada 500") e o assistente confirma e cria. Sem parser frágil
de JSON em texto.

## Personas

- **Marcos** — quer agilizar criação de eventos, consulta rápida ("quais
  parcelas atrasaram?"), e ações rotineiras ("marca a parcela 2 do evento da
  Ana como paga").

## User stories

1. Como Marcos, quero abrir o assistente em qualquer tela.
2. Como Marcos, quero falar em linguagem natural e ele entender (datas
   relativas, valores em "mil", cliente por nome).
3. Como Marcos, quero **confirmar** antes da ação ser executada.
4. Como Marcos, quero ver o histórico das últimas conversas.
5. Como Marcos, quero limpar o histórico quando quiser.
6. Como Marcos, quero respostas com streaming (vê palavra por palavra).

## Critérios de aceitação

- [ ] Endpoint `/api/chat` aceita stream SSE com mensagens do usuário.
- [ ] Modelo default: **Gemini 2.0 Flash** (custo/latência). Fallback:
      **Claude Haiku 4.5** se Gemini falhar 2x consecutivas.
- [ ] Tools tipadas com Zod, declaradas em `lib/ai/tools/`.
- [ ] Tool execute valida input, chama Server Action equivalente, retorna
      resultado para o modelo continuar.
- [ ] Ações com efeito persistente exigem **confirmação humana**: tool
      retorna um `pending_action` que UI renderiza como botão "Confirmar".
- [ ] Histórico persistido em `chat_messages` (últimas 50 mensagens por User).
- [ ] Rate limit: 30 mensagens/hora/User.
- [ ] Latência primeiro token: < 1.5s p95.
- [ ] Erros do modelo são logados no Sentry (não no toast do user).

## Modelo de dados

`chat_messages` (ver `06-data-model.md`).

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/chat` | Stream SSE da resposta |
| GET | `/api/chat/history?limit=50` | Histórico |
| DELETE | `/api/chat/history` | Limpa |
| POST | `/api/chat/confirm` | Executa ação que estava em `pending_action` |

## Tools v1

Toda tool tem:
- Nome estável (`create_event`).
- Schema de input em Zod.
- Função `execute({ input, ctx: { user_id } })`.
- Flag `requires_confirmation: boolean`.

| Tool | Confirmação? | Descrição |
|---|---|---|
| `list_clients` | não | Lista clientes (filtros opcionais) |
| `list_upcoming_events` | não | Próximos eventos do User |
| `list_overdue_installments` | não | Parcelas atrasadas |
| `summarize_month` | não | Resumo do mês corrente |
| `create_client` | sim | Cria Client |
| `create_event` | sim | Cria Event + parcelas |
| `mark_installment_paid` | sim | Marca paga (transação) |
| `archive_event` | sim | Arquiva |
| `send_birthday_message` | sim | Abre WhatsApp pré-preenchido (retorna URL) |

### Exemplo de tool (TS)

```ts
export const createEventTool = defineTool({
  name: 'create_event',
  description: 'Cria um novo evento (trabalho fotográfico) na agenda do fotógrafo.',
  requires_confirmation: true,
  input: z.object({
    client_name: z.string(),
    event_type: z.enum(['casamento','ensaio','formatura','newborn',
      'aniversario','familia','corporativo','book','gestante','outro']),
    event_date_iso: z.string().datetime(),
    location: z.string().optional(),
    total_value_cents: z.number().int().positive(),
    amount_paid_cents: z.number().int().min(0).default(0),
    installments_count: z.number().int().min(1).max(48).default(1),
    notes: z.string().optional(),
  }),
  async execute({ input, ctx }) {
    return createEventAction({ ...input, user_id: ctx.user_id });
  },
});
```

### Confirmação humana

Quando o modelo chama uma tool com `requires_confirmation`, o handler **não
executa imediatamente**. Em vez disso:

1. Persiste a tool call em `chat_messages` com `tool_args` e
   `pending_action_id`.
2. Envia para o stream uma mensagem do tipo `pending_action` com resumo
   legível ("Vou criar: Casamento de Ana em 15/06 às 16h, R$3.000…").
3. UI renderiza botões "Confirmar" e "Cancelar".
4. Clicar Confirmar chama `POST /api/chat/confirm` com `pending_action_id`,
   que executa a Server Action e retorna o resultado ao modelo para
   continuar.

## Prompt de sistema (PT-BR)

Carregado de `lib/ai/prompts/system.md`. Contém:

- Identidade: "Você é o assistente do Fotiva, um app para fotógrafos
  brasileiros."
- Contexto: nome do usuário, plano, data de hoje, fuso `America/Sao_Paulo`.
- Regras:
  - Datas relativas → ISO.
  - "Mil" → 1000. "Quinhentos" → 500.
  - Não inventar cliente; se nome novo, propor criar.
  - Sempre confirmar ações destrutivas.
  - Responder em PT-BR cordial e curto.
  - Não dar conselho jurídico/contábil.

## UX

### Widget
- Botão flutuante "Assistente" (ícone) presente em todas as páginas autenticadas.
- Drawer abre da direita (desktop) ou bottom-sheet (mobile).
- Input em baixo, mensagens em cima.
- Mensagem `pending_action` aparece como card com botões.
- Histórico das últimas 20 mensagens visível ao abrir.

### Microcópia
- Empty state: "Oi {nome}! Posso te ajudar a criar eventos, ver parcelas
  atrasadas, marcar pagamentos. Tenta: 'meus eventos da semana'."

## Edge cases

1. Modelo alucina cliente que não existe: tool retorna erro de validação
   ("cliente não encontrado"), modelo propõe criar.
2. Modelo cria múltiplas tool calls em sequência: cada uma confirmada
   individualmente (não há batch v1).
3. User confirma mas backend falha: erro volta como mensagem do tipo
   `tool_error`; modelo continua e sugere ação.
4. Rate limit excedido: 429 amigável "tenta de novo em X minutos".
5. Streaming desconecta no meio: parcial é salvo; user vê "(conexão caiu, sua
   mensagem pode estar incompleta)".

## Métricas

- # de mensagens/dia.
- # de ações executadas via chat.
- Taxa de confirmação (% das pendings confirmadas vs canceladas).
- Tool com mais uso.
- Latência média do primeiro token.

## Fora de escopo

- Voz (speech-to-text). Pode entrar Fase 8 se houver pedido.
- Geração de imagens.
- Multi-agente (orquestração complexa).
- Reconhecimento facial via chat ("encontre fotos da noiva").

## Dependências

- Vercel AI SDK (`ai`, `@ai-sdk/google`, `@ai-sdk/anthropic`).
- F01–F04 (tools chamam Server Actions dessas features).
- F08 (notificações disparadas por ações do chat seguem o mesmo caminho).
