export const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'] as const;

export type KeypadKey = (typeof KEYPAD_KEYS)[number];

const VALID_AMOUNT = /^\d{1,7}(\.\d{0,2})?$/;

/**
 * Returns the amount text after a key press. With `replace`, the first digit
 * starts a new amount instead of extending the current one.
 */
export function applyKeypadKey(current: string, key: KeypadKey, replace = false) {
  if (key === 'back') {
    return current.slice(0, -1);
  }

  const start = replace ? '' : current;

  if (key === '.') {
    return start.includes('.') ? start : `${start || '0'}.`;
  }

  const next = start === '0' ? key : `${start}${key}`;

  return VALID_AMOUNT.test(next) ? next : start;
}
