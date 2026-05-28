import { z } from 'zod';

/**
 * Schema de variáveis de ambiente. Valida no boot e falha cedo.
 * Server-only — não importar de Client Components.
 *
 * Variáveis NEXT_PUBLIC_* também são expostas em `clientEnv` abaixo,
 * que pode ser importado em Client Components.
 */

const serverSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),

  // Postgres
  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url(),

  // App
  NEXT_PUBLIC_APP_URL: z.string().url(),

  // Sentry (opcionais em dev)
  SENTRY_DSN: z.string().url().optional().or(z.literal('')),
  NEXT_PUBLIC_SENTRY_DSN: z.string().url().optional().or(z.literal('')),
  SENTRY_ORG: z.string().optional(),
  SENTRY_PROJECT: z.string().optional(),
  SENTRY_AUTH_TOKEN: z.string().optional(),

  // Stripe (placeholders na fase 0 — virarão obrigatórios na F01)
  STRIPE_SECRET_KEY: z.string().startsWith('sk_').optional(),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_').optional(),

  // R2 (placeholders na fase 0)
  R2_ENDPOINT: z.string().url().optional().or(z.literal('')),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().optional(),

  // Resend (placeholder)
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM: z.string().optional(),

  // AI (placeholders — F07)
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
});

const parsed = serverSchema.safeParse(process.env);

if (!parsed.success) {
  // Fail fast no boot — mostra TODAS as variáveis faltando/inválidas.
  console.error('❌ Variáveis de ambiente inválidas:');
  console.error(parsed.error.flatten().fieldErrors);
  throw new Error('Configuração de ambiente inválida — veja .env.example');
}

export const env = parsed.data;

/** Subconjunto seguro para Client Components. */
export const clientEnv = {
  NEXT_PUBLIC_APP_URL: env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_SUPABASE_URL: env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SENTRY_DSN: env.NEXT_PUBLIC_SENTRY_DSN,
} as const;

export type Env = typeof env;
