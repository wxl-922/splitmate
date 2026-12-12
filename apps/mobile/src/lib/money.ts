export function sanitizeAmountInput(value: string) {
  const cleaned = value.replace(/[^0-9.]/g, '');
  const [whole = '', fraction = ''] = cleaned.split('.');

  if (cleaned.includes('.')) {
    return `${whole}.${fraction.slice(0, 2)}`;
  }

  return whole;
}

/**
 * Reads typed dollars as whole cents. The digits are read as text rather than as a float, so
 * "1.005" rounds half up to 101 instead of falling to 100 (1.005 * 100 is 100.4999… in floating point).
 */
export function parseAmountInput(value: string) {
  const match = value.trim().match(/^(\d*)(?:\.(\d*))?/);
  const whole = match?.[1] ?? '';
  const fraction = match?.[2] ?? '';

  if (!whole && !fraction) {
    return 0;
  }

  const cents = Number(whole || '0') * 100 + Number(fraction.slice(0, 2).padEnd(2, '0'));
  const roundsUp = Number(fraction[2] ?? '0') >= 5;

  return Number.isSafeInteger(cents) ? cents + (roundsUp ? 1 : 0) : 0;
}

export function formatCents(cents: number) {
  const sign = cents < 0 ? '-' : '';
  const dollars = Math.abs(cents) / 100;
  return `${sign}$${dollars.toFixed(2)}`;
}

/** A balance with an explicit sign: "+$131.00" when owed money, "−$80.00" when owing. */
export function formatSignedCents(cents: number, format: (cents: number) => string = formatCents) {
  const sign = cents > 0 ? '+' : cents < 0 ? '−' : '';

  return `${sign}${format(Math.abs(cents))}`;
}

export function centsToInput(cents: number) {
  return (cents / 100).toFixed(2);
}
