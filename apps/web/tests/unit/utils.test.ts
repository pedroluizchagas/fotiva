import { describe, expect, it } from 'vitest';
import { cn, formatBRL, toCents } from '@/lib/utils';

describe('cn', () => {
  it('mescla classes Tailwind sem conflito', () => {
    expect(cn('p-2 p-4')).toBe('p-4');
    expect(cn('text-zinc-500', null, undefined, false, 'font-bold')).toBe(
      'text-zinc-500 font-bold',
    );
  });
});

describe('formatBRL', () => {
  it.each([
    [0, 'R$ 0,00'],
    [100, 'R$ 1,00'],
    [1234, 'R$ 12,34'],
    [3000_00, 'R$ 3.000,00'],
  ])('formata %d centavos como %s', (input, expected) => {
    expect(formatBRL(input)).toBe(expected);
  });
});

describe('toCents', () => {
  it.each([
    [0, 0],
    [1, 100],
    [12.34, 1234],
    [29.9, 2990],
    [59.99, 5999],
  ])('converte R$ %d em %d centavos', (input, expected) => {
    expect(toCents(input)).toBe(expected);
  });
});
