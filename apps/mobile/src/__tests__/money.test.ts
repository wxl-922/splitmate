import { describe, expect, it } from 'vitest';

import { centsToInput, formatCents, parseAmountInput, sanitizeAmountInput } from '../lib/money';

describe('money helpers', () => {
  it('parses dollar input into integer cents without keeping floating point amounts', () => {
    expect(parseAmountInput('')).toBe(0);
    expect(parseAmountInput('0')).toBe(0);
    expect(parseAmountInput('0.01')).toBe(1);
    expect(parseAmountInput('0.03')).toBe(3);
    expect(parseAmountInput('100')).toBe(10000);
    expect(parseAmountInput('100.00')).toBe(10000);
  });

  it('rounds to the nearest cent when input has more precision than cents', () => {
    expect(parseAmountInput('0.005')).toBe(1);
    expect(parseAmountInput('10.235')).toBe(1024);
    expect(parseAmountInput('10.234')).toBe(1023);
  });

  it('sanitizes display input to at most two decimal places', () => {
    expect(sanitizeAmountInput('$12.3456')).toBe('12.34');
    expect(sanitizeAmountInput('abc0.03xyz')).toBe('0.03');
    expect(sanitizeAmountInput('100')).toBe('100');
  });

  it('formats and serializes integer cents deterministically', () => {
    expect(formatCents(0)).toBe('$0.00');
    expect(formatCents(1)).toBe('$0.01');
    expect(formatCents(-1)).toBe('-$0.01');
    expect(centsToInput(3)).toBe('0.03');
    expect(centsToInput(10000)).toBe('100.00');
  });
});
