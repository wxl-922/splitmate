import { describe, expect, it } from 'vitest';

import { getCopy } from '../i18n';
import { validateDraft } from '../lib/billValidation';
import type { BillDraft } from '../types';
import { editable, emptyDraft, member } from './helpers/fixtures';

const copy = getCopy('en');

function validDraft(): BillDraft {
  return {
    ...emptyDraft([member('a', 0), member('b', 1)]),
    name: 'Dinner',
    totalCents: 1001,
    payments: [editable('a', 0, 1001, true), editable('b', 1, 0, false, false)],
    shares: [editable('a', 0, 501), editable('b', 1, 500)],
  };
}

describe('validateDraft', () => {
  it('accepts a balanced bill', () => {
    expect(validateDraft(validDraft(), copy)).toBeNull();
  });

  it.each(['', '   ', '\n\t'])('rejects the bill name %j', (name) => {
    expect(validateDraft({ ...validDraft(), name }, copy)).toBe(copy.validationBillNameRequired);
  });

  it.each([0, -100])('rejects a total of %i cents', (totalCents) => {
    expect(validateDraft({ ...validDraft(), totalCents }, copy)).toBe(copy.validationTotalRequired);
  });

  it('rejects a bill with no payer or no participant', () => {
    const draft = validDraft();

    expect(
      validateDraft(
        { ...draft, payments: draft.payments.map((entry) => ({ ...entry, included: false })) },
        copy
      )
    ).toBe(copy.validationParticipantsRequired);
    expect(
      validateDraft(
        { ...draft, shares: draft.shares.map((entry) => ({ ...entry, included: false })) },
        copy
      )
    ).toBe(copy.validationParticipantsRequired);
  });

  it('rejects payments or shares that are off by a single cent', () => {
    const draft = validDraft();

    expect(
      validateDraft({ ...draft, payments: [editable('a', 0, 1000, true)] }, copy)
    ).toBe(copy.validationPaymentsMismatch);
    expect(
      validateDraft({ ...draft, shares: [editable('a', 0, 501), editable('b', 1, 501)] }, copy)
    ).toBe(copy.validationSharesMismatch);
  });

  it('does not count amounts left on excluded members', () => {
    const draft = validDraft();

    expect(
      validateDraft(
        {
          ...draft,
          payments: [editable('a', 0, 1001, true), editable('b', 1, 5000, true, false)],
        },
        copy
      )
    ).toBeNull();
  });
});
