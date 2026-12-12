import { describe, expect, it } from 'vitest';

import { applyKeypadKey, type KeypadKey } from '../lib/keypad';
import {
  centsToInput,
  formatCents,
  formatSignedCents,
  parseAmountInput,
  sanitizeAmountInput,
} from '../lib/money';
import { createRandom } from './helpers/prng';

describe('parseAmountInput: floating point traps', () => {
  it.each([
    ['0.29', 29],
    ['0.07', 7],
    ['1.10', 110],
    ['19.99', 1999],
    ['4.35', 435],
    ['1.15', 115],
    ['8.2', 820],
    ['9999999.99', 999999999],
  ])('reads %s as exactly %i cents', (input, cents) => {
    expect(parseAmountInput(input)).toBe(cents);
  });

  it('rounds half a cent up even where the float sits just below it', () => {
    // 1.005 * 100 is 100.49999999999999 in floating point.
    expect(parseAmountInput('1.005')).toBe(101);
    expect(parseAmountInput('2.675')).toBe(268);
  });

  it('round-trips every cent value through the text field', () => {
    const random = createRandom(20261211);

    for (let index = 0; index < 2000; index += 1) {
      const cents = random.int(0, 999999999);
      expect(parseAmountInput(centsToInput(cents))).toBe(cents);
    }
  });
});

describe('parseAmountInput: invalid and empty input', () => {
  it.each(['', '   ', 'abc', '.', '-5', '-0.01', 'NaN', 'Infinity', '-Infinity'])(
    'treats %j as zero',
    (input) => {
      expect(parseAmountInput(input)).toBe(0);
    }
  );
});

describe('sanitizeAmountInput', () => {
  it.each([
    ['1.2.3', '1.2'],
    ['..5', '.'],
    ['$1,234.5', '1234.5'],
    ['-5', '5'],
    ['', ''],
    ['abc', ''],
  ])('turns %j into %j', (input, output) => {
    expect(sanitizeAmountInput(input)).toBe(output);
  });

  it('never yields more than two decimals', () => {
    const random = createRandom(7);
    const characters = '0123456789..$,- a';

    for (let index = 0; index < 500; index += 1) {
      const length = random.int(0, 12);
      const input = Array.from({ length }, () => random.pick([...characters])).join('');
      const output = sanitizeAmountInput(input);

      expect(output).toMatch(/^\d*(\.\d{0,2})?$/);
    }
  });
});

describe('formatting', () => {
  it('formats large and negative amounts', () => {
    expect(formatCents(999999999)).toBe('$9999999.99');
    expect(formatCents(-12345)).toBe('-$123.45');
  });

  it('puts an explicit sign on balances', () => {
    expect(formatSignedCents(13100)).toBe('+$131.00');
    expect(formatSignedCents(-8000)).toBe('−$80.00');
    expect(formatSignedCents(0)).toBe('$0.00');
  });
});

describe('keypad limits', () => {
  function type(keys: KeypadKey[], start = '') {
    return keys.reduce((current, key) => applyKeypadKey(current, key), start);
  }

  it('stops at the largest amount it allows', () => {
    const max = type(['9', '9', '9', '9', '9', '9', '9', '.', '9', '9']);

    expect(max).toBe('9999999.99');
    expect(applyKeypadKey(max, '9')).toBe(max);
    expect(type(['9', '9', '9', '9', '9', '9', '9', '9'])).toBe('9999999');
  });

  it('does not build a leading double zero', () => {
    expect(type(['0', '0'])).toBe('0');
  });

  it('starts over cleanly after deleting everything', () => {
    expect(type(['1', 'back', 'back', '5'])).toBe('5');
  });

  it('every amount the keypad allows parses to the same cents it shows', () => {
    const random = createRandom(42);
    const keys: KeypadKey[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', 'back'];

    for (let index = 0; index < 500; index += 1) {
      let value = '';

      for (let press = 0; press < random.int(1, 14); press += 1) {
        value = applyKeypadKey(value, random.pick(keys));
      }

      const cents = parseAmountInput(value);
      expect(cents).toBeLessThanOrEqual(999999999);
      expect(cents).toBe(Math.round(Number(value || '0') * 100));
    }
  });
});
