/**
 * Setup global do Vitest. Carregado antes de cada suite.
 *
 * Aqui definimos defaults de envs para que `lib/env.ts` consiga parsear
 * sem precisar de Supabase real durante testes unitários.
 *
 * Testes de integração que precisam de DB real devem sobrescrever
 * DATABASE_URL antes do import.
 */

process.env.NODE_ENV ??= 'test';
process.env.NEXT_PUBLIC_APP_URL ??= 'http://localhost:3000';
process.env.NEXT_PUBLIC_SUPABASE_URL ??= 'https://example.supabase.co';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= 'placeholder_anon_key_with_more_than_20_chars';
process.env.SUPABASE_SERVICE_ROLE_KEY ??= 'placeholder_service_role_with_more_than_20_chars';
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/fotiva?pgbouncer=true&connection_limit=1';
process.env.DIRECT_URL ??= 'postgresql://postgres:postgres@localhost:5432/fotiva';
