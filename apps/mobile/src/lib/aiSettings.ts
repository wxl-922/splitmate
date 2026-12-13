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

/**
 * A short, one-way tag for a set of settings, so code can tell whether they changed without
 * keeping the API key itself in memory. cyrb53: fast and well spread; it only has to tell
 * configurations apart, not resist attackers.
 */
export function fingerprintAiSettings({ apiKey, baseUrl, model }: AiSettings) {
  const text = [baseUrl, model, apiKey].join('\n');
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;

  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }

  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);

  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
