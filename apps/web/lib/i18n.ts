/**
 * Helper de internacionalização. Por enquanto retorna a chave literal
 * (todo texto está em PT-BR no código). Mantém o caminho aberto para
 * adicionar dicionários sem refactor amplo no futuro.
 *
 * Uso: `t('dashboard.welcome', { nome: 'Marcos' })`
 */

type Replacements = Record<string, string | number>;

export function t(key: string, replacements?: Replacements): string {
  if (!replacements) return key;
  return Object.entries(replacements).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    key,
  );
}
