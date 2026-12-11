import { describe, expect, it } from 'vitest';

import { applyKeypadKey, type KeypadKey } from '../lib/keypad';

function type(keys: KeypadKey[], current = '', replaceFirst = false) {
  return keys.reduce(
    (value, key, index) => applyKeypadKey(value, key, replaceFirst && index === 0),
    current
  );
}

describe('applyKeypadKey', () => {
  it('builds a decimal amount', () => {
    expect(type(['1', '3', '2', '.', '5', '0'])).toBe('132.50');
  });

  it('replaces the existing amount on the first key only', () => {
    expect(type(['3', '0'], '264.00', true)).toBe('30');
  });

  it('removes one character even when the next digit would replace the amount', () => {
    expect(applyKeypadKey('264.00', 'back', true)).toBe('264.0');
    expect(applyKeypadKey('', 'back')).toBe('');
  });

  it('ignores a second decimal point and a third decimal digit', () => {
    expect(type(['1', '.', '2', '.', '3', '4'])).toBe('1.23');
  });

  it('normalizes leading zeros and a leading decimal point', () => {
    expect(type(['0', '5'])).toBe('5');
    expect(type(['.', '5'])).toBe('0.5');
  });

  it('caps the whole part', () => {
    expect(type(['1', '2', '3', '4', '5', '6', '7', '8'])).toBe('1234567');
  });
});
