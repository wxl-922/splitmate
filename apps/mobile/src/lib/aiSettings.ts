/**
 * What the user entered for the AI bill parser: any OpenAI-compatible chat completions service.
 * There are deliberately no built-in providers or model names, since those go stale.
 */
export type AiSettings = {
  apiKey: string;
  baseUrl: string;
  model: string;
};

export function normalizeBaseUrl(value: string) {
  return value.trim().replace(/\/+$/u, '').replace(/\/chat\/completions$/u, '');
}

export function isValidBaseUrl(value: string) {
  return /^https?:\/\/[^\s/]+/u.test(normalizeBaseUrl(value));
}

/** Tidies what the user typed. */
export function normalizeAiSettings(settings: Partial<AiSettings>): AiSettings {
  return {
    apiKey: settings.apiKey?.trim() ?? '',
    baseUrl: normalizeBaseUrl(settings.baseUrl ?? ''),
    model: settings.model?.trim() ?? '',
  };
}

/** All three are needed to make a request. */
export function isCompleteAiSettings(
  settings: Partial<AiSettings> | null | undefined
): settings is Partial<AiSettings> {
  if (!settings) {
    return false;
  }

  const { apiKey, baseUrl, model } = normalizeAiSettings(settings);

  return Boolean(apiKey && model && isValidBaseUrl(baseUrl));
}

/**
 * Whether an error from the service means it does not take `json_schema` structured output,
 * so the request is worth repeating with plain JSON mode.
 */
export function isUnsupportedJsonSchemaError(status: number, message: string) {
  if (status !== 400 && status !== 422) {
    return false;
  }

  return /response_format|json_schema|json schema/iu.test(message);
}
