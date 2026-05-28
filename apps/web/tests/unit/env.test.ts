import { describe, expect, it } from 'vitest';
import { env, clientEnv } from '@/lib/env';

describe('env', () => {
  it('parseia variáveis obrigatórias com sucesso no setup de teste', () => {
    expect(env.NEXT_PUBLIC_APP_URL).toMatch(/^https?:\/\//);
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toMatch(/^https?:\/\//);
    expect(env.NEXT_PUBLIC_SUPABASE_ANON_KEY.length).toBeGreaterThan(20);
    expect(env.SUPABASE_SERVICE_ROLE_KEY.length).toBeGreaterThan(20);
    expect(env.DATABASE_URL.startsWith('postgresql://')).toBe(true);
    expect(env.DIRECT_URL.startsWith('postgresql://')).toBe(true);
  });

  it('expõe apenas variáveis NEXT_PUBLIC_* em clientEnv', () => {
    expect(Object.keys(clientEnv)).toEqual([
      'NEXT_PUBLIC_APP_URL',
      'NEXT_PUBLIC_SUPABASE_URL',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      'NEXT_PUBLIC_SENTRY_DSN',
    ]);
  });
});
