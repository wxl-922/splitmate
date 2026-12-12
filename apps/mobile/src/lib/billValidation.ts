import type { AppCopy } from '../i18n';
import type { BillDraft } from '../types';
import { sumIncluded } from '../utils/display';

type ValidationCopy = Pick<
  AppCopy,
  | 'validationBillNameRequired'
  | 'validationTotalRequired'
  | 'validationParticipantsRequired'
  | 'validationPaymentsMismatch'
  | 'validationSharesMismatch'
>;

/** Why a bill draft cannot be saved yet, or null when it can. */
export function validateDraft(draft: BillDraft, copy: ValidationCopy) {
  if (!draft.name.trim()) {
    return copy.validationBillNameRequired;
  }

  if (draft.totalCents <= 0) {
    return copy.validationTotalRequired;
  }

  const paymentCount = draft.payments.filter((entry) => entry.included).length;
  const shareCount = draft.shares.filter((entry) => entry.included).length;

  if (paymentCount === 0 || shareCount === 0) {
    return copy.validationParticipantsRequired;
  }

  if (sumIncluded(draft.payments) !== draft.totalCents) {
    return copy.validationPaymentsMismatch;
  }

  if (sumIncluded(draft.shares) !== draft.totalCents) {
    return copy.validationSharesMismatch;
  }

  return null;
}
