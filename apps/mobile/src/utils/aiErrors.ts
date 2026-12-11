import type { AppCopy } from '../i18n';
import { AiKeyMissingError, AiRequestError } from '../services/qwen';

/** A message the user can act on, in place of the provider's raw error text where we know better. */
export function describeAiError(error: unknown, copy: AppCopy, fallback: string) {
  if (error instanceof AiKeyMissingError) {
    return copy.aiKeyMissing;
  }

  if (error instanceof AiRequestError) {
    if (error.status === 401 || error.status === 403) {
      return copy.aiKeyRejected;
    }

    if (error.status === 429 || error.status === 402) {
      return copy.aiRateLimited;
    }

    if (error.status === 404) {
      return copy.aiModelNotFound;
    }
  }

  // React Native's fetch rejects with a TypeError when the request never got an answer.
  if (error instanceof TypeError) {
    return copy.aiNetworkError;
  }

  return error instanceof Error && error.message ? error.message : fallback;
}
