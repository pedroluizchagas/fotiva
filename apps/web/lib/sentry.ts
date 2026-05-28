import * as Sentry from '@sentry/nextjs';

/**
 * Helpers para Sentry. Use `breadcrumb` antes de operações financeiras
 * e `captureException` em catches que conseguem se recuperar.
 */

export function breadcrumb(
  category: 'auth' | 'payment' | 'gallery' | 'contract' | 'ai_tool' | 'admin',
  message: string,
  data?: Record<string, unknown>,
) {
  Sentry.addBreadcrumb({
    category,
    message,
    data,
    level: 'info',
  });
}

export function captureException(error: unknown, context?: Record<string, unknown>) {
  Sentry.captureException(error, { extra: context });
}

export { Sentry };
