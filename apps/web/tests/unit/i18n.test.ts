import { describe, expect, it } from 'vitest';
import { t } from '@/lib/i18n';

describe('t', () => {
  it('retorna a chave literal quando não há substituições', () => {
    expect(t('Olá')).toBe('Olá');
  });

  it('aplica substituições posicionais por nome', () => {
    expect(t('Olá, {nome}', { nome: 'Marcos' })).toBe('Olá, Marcos');
  });

  it('aplica múltiplas substituições', () => {
    expect(t('{a} + {b} = {c}', { a: 1, b: 2, c: 3 })).toBe('1 + 2 = 3');
  });

  it('aceita placeholders repetidos', () => {
    expect(t('{x}-{x}', { x: 'a' })).toBe('a-a');
  });
});
