# ADR 0004 — Cloudflare R2 para storage de fotos

Data: 2026-05-27
Status: accepted

## Contexto

A v1 usava Backblaze B2 e fazia upload do **mesmo buffer 3 vezes** com
chaves diferentes (`_full`, `_thumb`, `_original`), sem Sharp. Storage 3×
inflado, sem thumb real, sem processamento.

Para a v2, precisamos de:
- Storage barato e escalável (potencial 10+ TB com 1.000 MAUs).
- **Sem cobrança de egress** — galerias servidas a clientes finais geram
  muito tráfego de download.
- API S3-compatible para usar AWS SDK.
- CDN integrada (para servir thumbs rapidamente).
- Plano de purge automatizado (90 dias após arquivamento).

## Decisão

Usar **Cloudflare R2** como bucket único `fotiva-galerias` em região
automática (multi-zona).

- Acesso via `@aws-sdk/client-s3` apontando para o endpoint R2.
- URLs servidas via **presigned GET** com expiração de 1h para downloads
  do original; thumbs e web podem ir via CDN público com chave
  ofuscada por token (não confiamos só no segredo do path).
- **Sharp** roda em função Node runtime da Vercel, gera 3 versões reais:
  - `_thumb.webp` (400px, qualidade 75, ~50KB)
  - `_web.webp` (1600px, qualidade 85, com marca d'água, ~300KB)
  - `_original.<ext>` (sem alterar, mantém formato)
- Free tier R2: 10 GB storage, 1M Class A ops/mês, 10M Class B ops/mês,
  egress ilimitado.

Estimativa para 1.000 MAUs:
- ~10 TB em uso ativo (após política de purge), $150/mês de storage.
- Egress: zero adicional.

## Alternativas consideradas

1. **Backblaze B2 + CDN Cloudflare.**
   - Prós: Backblaze é barato (~$6/TB), parceria com Cloudflare zera egress
     via Bandwidth Alliance.
   - Contras: requer setup CDN manual; ferramental S3-compatible às vezes
     comporta mal em multipart upload.

2. **AWS S3 + CloudFront.**
   - Prós: padrão da indústria.
   - Contras: egress caro fora da Bandwidth Alliance; preço de S3 maior;
     custo escala com tráfego.

3. **Supabase Storage.**
   - Prós: integrado, RLS no objeto, simplifica auth.
   - Contras: free só 1 GB; preço escala mal; menos otimizado para entrega
     pesada de imagem que R2 + Cloudflare CDN.

4. **DigitalOcean Spaces.**
   - Pago desde dia 1; egress incluso mas com limite; menos performático.

## Consequências

**Positivas:**
- Egress zero = previsibilidade financeira em galerias com muito download.
- API S3 standard = código portável em emergência.
- Sharp processa de verdade = thumbs leves (50KB), grids carregam rápido.
- Marca d'água real (Sharp `composite`) = piratear vira esforço.

**Negativas:**
- Mais 1 provedor para gerenciar credenciais.
- Custo de storage cresce linear com galerias ativas (mitigado pelo job
  de purge em `archived_at + 90d`).
- Sharp na função Node tem timeout 60s — limita upload a ~20 fotos por
  batch em condições normais.

**Compromissos:**
- Toda foto é apagada do R2 quando:
  - Excluída individualmente pelo fotógrafo.
  - Galeria deletada.
  - `purge_after < now()` em galeria arquivada (job noturno).
  - Exclusão de conta (F10).
- Cleanup do R2 acontece **antes** do delete da row no DB; se R2 falhar, o
  job repete na noite seguinte.
