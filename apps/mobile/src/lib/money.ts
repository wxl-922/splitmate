export function sanitizeAmountInput(value: string) {
  const cleaned = value.replace(/[^0-9.]/g, '');
  const [whole = '', fraction = ''] = cleaned.split('.');

  if (cleaned.includes('.')) {
    return `${whole}.${fraction.slice(0, 2)}`;
  }

  return whole;
}

export function parseAmountInput(value: string) {
  if (!value.trim()) {
    return 0;
  }

  const numericValue = Number.parseFloat(value);

  if (!Number.isFinite(numericValue) || numericValue < 0) {
    return 0;
  }

  return Math.round(numericValue * 100);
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
