/**
 * Hook do Next 14+ chamado uma vez ao iniciar o runtime.
 * Carrega o Sentry no runtime correto (node ou edge).
 */
export async function register() {
  if (!process.env.SENTRY_DSN) return;
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config');
  }
  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./sentry.edge.config');
  }
}
