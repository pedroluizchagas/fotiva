# F05 — Galerias

**Fase:** 3 · **Depende de:** F01, F03 (opcional para vinculação) · **Plano:** estudio

## Objetivo

Galeria online onde o Cliente Final acessa por link único + senha, visualiza
fotos com marca d'água, seleciona favoritas e (opcionalmente) baixa
originais. Diferencial competitivo principal vs Pixieset/WeTransfer.

## Personas

- **Marcos** — sobe as fotos, configura, manda link.
- **Cliente Final** — recebe link, abre no celular, seleciona, baixa.

## User stories

1. Como Marcos, quero criar uma galeria com título, nome/e-mail do cliente
   e senha. O sistema gera link único.
2. Como Marcos, quero enviar 500 fotos em até 3 batches; o sistema processa
   3 versões (thumb 400px, web 1600px com marca d'água, original).
3. Como Marcos, quero configurar: download habilitado/não, limite de N
   downloads, marca d'água on/off, data de expiração.
4. Como Marcos, quero ver quantas fotos a cliente selecionou e qual o status.
5. Como Marcos, quero arquivar a galeria após entrega (fotos permanecem 90
   dias e são apagadas automaticamente).
6. Como Cliente Final, quero abrir o link no celular, entrar com meu e-mail
   + senha simples, ver as fotos em grid, dar tap para selecionar e enviar
   minha seleção para o fotógrafo.
7. Como Cliente Final, quero baixar minhas fotos (se permitido) sem fricção.

## Critérios de aceitação

- [ ] Acesso ao recurso restrito a User com plano `estudio` (ou trial).
- [ ] Senha de galeria salva **apenas** como bcrypt em `password_hash`.
- [ ] Upload aceita JPEG, PNG, HEIC, até 50MB cada, 20 por request.
- [ ] Sharp processa em paralelo (3 versões), persiste em R2:
  - `galleries/<id>/<photoId>_thumb.webp` (400px, qualidade 75)
  - `galleries/<id>/<photoId>_web.webp` (1600px, qualidade 85, com marca d'água
    se habilitada — texto = `studio_name || user.name`)
  - `galleries/<id>/<photoId>_original.<ext>` (sem alterações)
- [ ] Falha de processamento em uma foto não afeta outras (erros por foto).
- [ ] URL pública `/galeria/[access_token]` é mobile-first.
- [ ] Login do Cliente: e-mail + senha → cookie de sessão da galeria (httpOnly,
      escopo `/galeria/[token]`).
- [ ] Grid lazy-load com thumbnails. Tap abre lightbox com swipe.
- [ ] Toggle de seleção persistido em `photos.selected`.
- [ ] Botão "Enviar seleção" notifica fotógrafo (push + WhatsApp).
- [ ] Download (se permitido) usa signed URL R2 de 1h, conta `download_count`
      atomicamente, respeita `download_limit`.
- [ ] Arquivamento marca `archived_at = now()` e `purge_after = now() + 90d`.
- [ ] Job noturno apaga fotos no R2 e fotos no DB quando `purge_after < now()`.

## Modelo de dados

`galleries`, `photos`. Sessão do Cliente é cookie JWT curto (HS256, segredo
do servidor, expira 1h, refresh em cada request enquanto válido).

## Endpoints

### Fotógrafo (autenticado)

| Método | Rota | Runtime | Descrição |
|---|---|---|---|
| GET | `/api/galleries` | edge | Lista |
| POST | `/api/galleries` | edge | Cria + gera token |
| GET | `/api/galleries/:id` | edge | Detalhe com fotos |
| PATCH | `/api/galleries/:id` | edge | Atualiza configs |
| DELETE | `/api/galleries/:id` | edge | Exclui (R2 + DB) |
| POST | `/api/galleries/:id/upload` | **nodejs** | Upload + Sharp |
| DELETE | `/api/galleries/:id/photos/:photoId` | edge | Remove foto |
| PATCH | `/api/galleries/:id/archive` | edge | Arquiva |

### Cliente Final (público)

| Método | Rota | Runtime | Descrição |
|---|---|---|---|
| POST | `/api/public/galleries/:token/auth` | edge | Login (e-mail + senha) |
| GET | `/api/public/galleries/:token` | edge | Lista de fotos (sessão) |
| POST | `/api/public/galleries/:token/select` | edge | Toggle seleção |
| POST | `/api/public/galleries/:token/submit` | edge | Envia seleção |
| GET | `/api/public/galleries/:token/download/:photoId` | edge | Signed URL R2 |

### Schemas Zod

```ts
const createGalleryInput = z.object({
  title: z.string().min(2).max(100),
  description: z.string().max(1000).optional(),
  client_id: z.string().uuid().optional(),
  client_name: z.string().min(2).max(100),
  client_email: z.string().email(),
  password: z.string().min(4).max(40),  // senha do CLIENTE para acessar
  download_enabled: z.boolean().default(false),
  download_limit: z.number().int().positive().nullable().default(null),
  watermark_enabled: z.boolean().default(true),
  expires_at: z.string().datetime().optional(),
});

const galleryAuthInput = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(40),
});

const selectInput = z.object({
  photo_id: z.string().uuid(),
  selected: z.boolean(),
});
```

## Pipeline de imagem (Sharp)

```ts
// runtime = 'nodejs'; maxDuration = 60
async function processPhoto(buffer: Buffer, watermarkText?: string) {
  const img = sharp(buffer).rotate();           // respeita EXIF
  const meta = await img.metadata();

  const [thumb, web, original] = await Promise.all([
    img.clone().resize(400, 400, { fit: 'inside' }).webp({ quality: 75 }).toBuffer(),
    img.clone()
       .resize(1600, 1600, { fit: 'inside' })
       .composite(watermarkText ? [{ input: makeWatermarkSvg(watermarkText, meta), gravity: 'southeast' }] : [])
       .webp({ quality: 85 })
       .toBuffer(),
    buffer,  // original sem mexer
  ]);

  // upload paralelo para R2
  const [thumbKey, webKey, originalKey] = await Promise.all([
    putR2(thumb, `${path}_thumb.webp`),
    putR2(web,   `${path}_web.webp`),
    putR2(original, `${path}_original.${extFromMime(meta.format)}`),
  ]);

  return { thumbKey, webKey, originalKey, width: meta.width, height: meta.height };
}
```

`makeWatermarkSvg` gera SVG com texto rotacionado em 30° em cinza translúcido.
Tamanho proporcional à largura da imagem.

## Estados e regras

### Máquina de estados `gallery.status`

```
active ──archive──► archived ──+90d──► purged (registro mantido só com flag)
active ──expire──► expired ──+90d──► purged
```

### Invariantes

- `download_count` só incrementa em transação atômica que valida
  `download_limit`. Implementado via `UPDATE galleries SET download_count =
  download_count + 1 WHERE id = ? AND (download_limit IS NULL OR download_count < download_limit) RETURNING ...`
  — se 0 linhas, atingiu limite.
- Foto deletada apaga 3 objetos R2 antes do delete da row.
- Galeria deletada faz `ListObjectsV2 + DeleteObjects` em batch antes do
  delete da row.

## UX

### Telas — Fotógrafo
- `/galerias` — grid de galerias com thumbnail de capa.
- `/galerias/novo` — form.
- `/galerias/[id]` — detalhe com upload, grid de fotos, configs.

### Telas — Cliente Final (público)
- `/galeria/[token]` — login (e-mail + senha).
- `/galeria/[token]/fotos` — grid (após login).
- `/galeria/[token]/lightbox?photo=` — visualização.
- `/galeria/[token]/concluido` — confirmação de seleção enviada.

### Padrões
- Branding do fotógrafo no topo (logo se houver, nome do estúdio).
- "Powered by Fotiva" discreto no rodapé.
- Botão de WhatsApp do fotógrafo grande no header (mobile).

## Edge cases

1. Cliente esqueceu senha: fotógrafo regera no painel, manda por WhatsApp.
2. Upload de HEIC: Sharp libvips converte para webp. Aceitar.
3. Foto com EXIF rotacionado: Sharp `.rotate()` aplica corretamente.
4. Cliente seleciona, fecha sem submeter: seleção persistida; ele volta e
   continua.
5. Cliente passa do limite de download: erro amigável + sugestão de comprar
   pacote extra (texto livre, não há cobrança automática v1).
6. Upload falha no meio: response retorna `{uploaded: N, errors: [...]}` para
   o front decidir.
7. Galeria expirada com seleção ainda não enviada: bloqueia, mostra "Galeria
   expirada — contate o fotógrafo".
8. Token de acesso vazado: fotógrafo regenera (`POST /api/galleries/:id/rotate-token`).

## Métricas

- Galerias criadas por mês.
- Fotos médias por galeria.
- % das galerias com seleção enviada.
- Tempo médio entre criação e submit do cliente.
- Storage R2 total (alerta acima de 80% do orçamento).

## Fora de escopo

- Reconhecimento facial (placeholder de UI "em breve").
- Carrinho de fotos extras com cobrança automática.
- Compartilhamento em redes sociais com 1 toque.
- Edição online (filtros).
- Comentários do cliente em foto.

## Dependências

- R2 bucket configurado + credenciais via env.
- Plano Estúdio ativo (gating via middleware).
- F08 (Notifications — submit envia push + WhatsApp).
- Job Inngest para purga noturna.
