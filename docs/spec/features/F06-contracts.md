# F06 — Contratos

**Fase:** 4 · **Depende de:** F03

## Objetivo

Geração de contrato PDF a partir de um Event, com cláusulas configuráveis,
envio por link único ao cliente, e assinatura via canvas (mouse/touch) com
registro de IP, hora, hash do PDF e user-agent — para validade probatória
razoável (não substitui ICP-Brasil, mas resolve 95% dos casos).

## Personas

- **Marcos** — gera, edita cláusulas, envia.
- **Cliente Final** — abre link, lê, assina.

## User stories

1. Como Marcos, quero gerar contrato de um Event existente com 1 toque.
2. Como Marcos, quero editar cláusulas chave (entrega, revisões, multa,
   cancelamento) por evento.
3. Como Marcos, quero baixar PDF e/ou enviar por WhatsApp com mensagem
   pré-preenchida.
4. Como Marcos, quero saber se o cliente abriu o link e quando assinou.
5. Como Cliente Final, quero abrir o link no celular, ler, assinar
   desenhando no dedo e confirmar.

## Critérios de aceitação

- [ ] Contrato é 1-1 com Event (`unique(event_id)`).
- [ ] Numeração sequencial por User (`{counter}/{ano}`, ex: `042/2026`).
- [ ] Cláusulas em `clauses_json` com defaults sensatos.
- [ ] Geração PDF (Puppeteer-core + Chromium na função Node ou react-pdf).
- [ ] PDF tem: identificação do fotógrafo (com logo se houver),
      dados do cliente, descrição do serviço, valor + parcelamento, cláusulas,
      campo de assinatura.
- [ ] Magic link `/contrato/[signing_token]` válido por 14 dias.
- [ ] Página de assinatura captura: canvas → base64, IP do request, user-agent,
      hash SHA-256 do PDF assinado.
- [ ] Após assinatura, PDF final inclui imagem da assinatura + footer com
      hash + timestamp.
- [ ] Tentar editar Event após contrato assinado bloqueia campos críticos
      (valor, parcelas); permite apenas `notes`, `location` e datas futuras.
- [ ] Lembrete automático D-3 se contrato ainda não foi assinado.

## Modelo de dados

`contracts` (ver `06-data-model.md`).

`clauses_json` default:
```json
{
  "entrega_dias": 30,
  "revisoes_incluidas": 2,
  "cancelamento_dias": 30,
  "multa_pct": 50,
  "direitos_uso_pessoal": true,
  "direitos_uso_comercial": false,
  "clausula_extra": null
}
```

## Endpoints

| Método | Rota | Auth | Runtime |
|---|---|---|---|
| POST | `/api/events/:id/contract` | user | edge (cria) / nodejs (gera PDF) |
| GET | `/api/contracts/:id` | user | edge |
| PATCH | `/api/contracts/:id/clauses` | user | edge |
| GET | `/api/contracts/:id/pdf` | user | nodejs |
| POST | `/api/contracts/:id/send` | user | edge |
| POST | `/api/contracts/:id/rotate-token` | user | edge |
| **Público:** | | | |
| GET | `/api/public/contracts/:token` | público | edge |
| POST | `/api/public/contracts/:token/sign` | público | nodejs |

### Schemas Zod

```ts
const clausesSchema = z.object({
  entrega_dias: z.number().int().min(1).max(365),
  revisoes_incluidas: z.number().int().min(0).max(10),
  cancelamento_dias: z.number().int().min(0).max(180),
  multa_pct: z.number().min(0).max(100),
  direitos_uso_pessoal: z.boolean(),
  direitos_uso_comercial: z.boolean(),
  clausula_extra: z.string().max(2000).nullable(),
});

const signInput = z.object({
  signature_data_url: z.string().regex(/^data:image\/png;base64,/),
  consent_signed_name: z.string().min(2).max(100),
});
```

## Geração de PDF

Stack: `@react-pdf/renderer` (mais leve que Puppeteer, sem Chromium).

```ts
// runtime = 'nodejs'; maxDuration = 30
async function generateContractPdf({ contract, event, client, user }) {
  const stream = await renderToStream(
    <ContractDocument
      contract={contract}
      event={event}
      client={client}
      user={user}
      signature={contract.signed_at ? contract.signed_signature : null}
      footer={contract.signed_at ? `Assinado em ${fmt(contract.signed_at)} · IP ${contract.signed_ip} · Hash ${contract.signed_hash}` : null}
    />
  );
  const buffer = await streamToBuffer(stream);
  const hash = sha256(buffer);
  return { buffer, hash };
}
```

PDF é salvo no R2 em `contracts/<contract_id>/v<n>.pdf` (versionado se
re-gerado).

## Estados e regras

### Máquina de estados

```
draft (criado, não enviado) → sent → signed
                                ↘
                                  expired (14d sem assinatura)
```

### Invariantes
- Após `signed`, edição de cláusulas bloqueada.
- Após `signed`, Event tem campos críticos travados.
- `signing_token` é único, regenerável via `rotate-token`.

## UX

### Telas — Fotógrafo
- `/eventos/[id]/contrato` — form de cláusulas + preview + botões:
  "Gerar PDF", "Enviar para cliente", "Baixar".
- Status visível: rascunho / enviado / assinado.

### Telas — Cliente Final
- `/contrato/[token]` — exibe PDF inline (iframe ou render-PDF) + botão
  "Assinar".
- `/contrato/[token]/assinar` — canvas de assinatura + checkbox de aceite +
  campo "Confirme seu nome".
- `/contrato/[token]/concluido` — confirmação + download do PDF assinado.

## Edge cases

1. Cliente abre link expirado: mostra "Expirado — peça um novo link".
2. Cliente assina mas perde rede no submit: refresh re-exibe pendente.
3. Fotógrafo gera contrato 2x: substitui PDF não-assinado; assinado vira
   versão imutável.
4. Edição de cláusula após envio (não assinado): regenera PDF, mantém
   `signing_token` se ainda válido.
5. WhatsApp do cliente errado: link continua acessível, fotógrafo pode
   reenviar via novo `rotate-token`.
6. IP do cliente atrás de NAT (vários clientes mesmo IP): ok, é registro
   probatório.

## Métricas

- % de eventos confirmed com contrato gerado.
- % de contratos enviados que são assinados em 7 dias.
- Tempo médio de envio → assinatura.

## Fora de escopo

- ICP-Brasil (Certificado Digital).
- DocuSign integração.
- Modelos de contrato compartilháveis entre fotógrafos (marketplace).
- Cláusulas dinâmicas via IA (futuro).

## Dependências

- F03 (Events).
- R2 para PDFs.
- Resend para e-mail de envio.
- Evolution API para mensagem WhatsApp pré-preenchida.
