# ADR 0006 — Vercel AI SDK para chat com function calling

Data: 2026-05-27
Status: accepted

## Contexto

A v1 tinha "chat IA" baseado em Gemini 1.5 Flash com prompt enorme em PT-BR
pedindo ao modelo para devolver **JSON puro**. O cliente então fazia
`JSON.parse` removendo ```` ```json ```` à mão. Resultado:

- Falhas frequentes de parse (modelo inserindo texto extra).
- Sem tipos.
- Sem streaming.
- Sem confirmação humana antes da ação.
- Histórico não persistido.

Para a v2, queremos:
- Function calling tipado.
- Streaming SSE.
- Troca de modelo (provider) em 1 linha.
- Confirmação humana antes de ações destrutivas.
- Histórico em DB.

## Decisão

Usar o **Vercel AI SDK** (`ai` + `@ai-sdk/google` + `@ai-sdk/anthropic`):

- Default: **Google Gemini 2.0 Flash** (custo/latência ótimos para chat).
- Fallback / ações sensíveis: **Anthropic Claude Haiku 4.5** quando o
  prompt envolve dinheiro ou decisão crítica.
- Tools declaradas com `tool({ description, parameters: zodSchema, execute })`.
- Streaming via `streamText({ ... })` e `pipeAIStreamToResponse`.
- Confirmação humana implementada como tool que retorna `pending_action`
  ao invés de executar; UI mostra confirm/cancel e dispara `POST
  /api/chat/confirm`.

## Alternativas consideradas

1. **OpenAI SDK direto.**
   - Prós: maduro.
   - Contras: vincula provider; sem streaming-tool-call abstrato pronto.

2. **LangChain.js.**
   - Prós: muitas integrações.
   - Contras: overhead grande, abstrações que vazam, time menos experiente.

3. **Mastra / outros frameworks novos.**
   - Bom para uso interno avançado; ainda imaturos para produção.

4. **Continuar com prompt + parse manual.**
   - Já provou ser frágil na v1.

## Consequências

**Positivas:**
- Trocar provider muda 1 import.
- Streaming SSE first-class.
- Tools tipadas com Zod compartilham o mesmo schema que validamos do
  cliente HTTP — uma fonte da verdade.
- Custo previsível: tokens medidos por chamada; logamos em Sentry.

**Negativas:**
- Dependência de pacote do Vercel (mais um). Mitigação: API simples,
  trocável.
- Limites de timeout de função (60s no plano Hobby Pro) podem cortar
  respostas muito longas. Mitigação: prompts pedem respostas curtas.

**Compromissos:**
- Toda tool com efeito (cria/altera/apaga) tem `requires_confirmation: true`.
- Logs de tool calls vão para Sentry com `category: 'ai_tool'`.
- Custo de token monitorado mensalmente; alerta em $30/mês inicialmente.
- Reconhecimento facial **não** é implementado via tool; UI apenas mostra
  "em breve" para alinhar com a Constituição (Artigo IV).
