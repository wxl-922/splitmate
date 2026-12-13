import {
  type AiSettings,
  fingerprintAiSettings,
  isCompleteAiSettings,
  isUnsupportedJsonSchemaError,
  normalizeAiSettings,
} from '../lib/aiSettings';
import type { ParsedBillCreationDraft } from '../lib/expenseParser';
import { centsToInput, parseAmountInput } from '../lib/money';

import { loadStoredAiSettings } from './aiSettingsStore';
import { BILL_PARSER_SYSTEM_PROMPT } from './billParserPrompt';

/** Settings has no complete API key, base URL and model. */
export class AiKeyMissingError extends Error {
  constructor() {
    super('No AI service is set up.');
    this.name = 'AiKeyMissingError';
  }
}

/** The AI service answered with an HTTP error. */
export class AiRequestError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'AiRequestError';
    this.status = status;
  }
}

type QwenRole = 'system' | 'user' | 'assistant' | 'tool';

type QwenMessage = {
  role: QwenRole;
  content: string;
};

type QwenJsonSchemaResponseFormat = {
  type: 'json_schema';
  json_schema: {
    name: string;
    schema: Record<string, unknown>;
    strict?: boolean;
  };
};

type QwenTextResponseFormat = {
  type: 'text' | 'json_object';
};

type QwenResponseFormat = QwenJsonSchemaResponseFormat | QwenTextResponseFormat;

type QwenChatRequest = {
  messages: QwenMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: QwenResponseFormat;
  signal?: AbortSignal;
};

type QwenChatChoice = {
  index: number;
  finish_reason?: string;
  message: {
    role: QwenRole;
    content: string;
  };
};

type QwenChatResponse = {
  id: string;
  model: string;
  created?: number;
  choices: QwenChatChoice[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
};

type AiBillParticipant = {
  name: string;
  amount: number | null;
};

type AiBillParseResult = {
  billName: string;
  date: string;
  totalAmount: number | null;
  paidBy: AiBillParticipant[];
  sharedBy: AiBillParticipant[];
};

type BillParserOptions = {
  signal?: AbortSignal;
  model?: string;
  memberNames?: string[];
};

const BILL_PARSER_RESPONSE_FORMAT: QwenJsonSchemaResponseFormat = {
  type: 'json_schema',
  json_schema: {
    name: 'splitmate_bill_parse',
    strict: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        billName: { type: 'string' },
        date: { type: 'string' },
        totalAmount: { type: ['number', 'null'] },
        paidBy: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              name: { type: 'string' },
              amount: { type: ['number', 'null'] },
            },
            required: ['name', 'amount'],
          },
        },
        sharedBy: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              name: { type: 'string' },
              amount: { type: ['number', 'null'] },
            },
            required: ['name', 'amount'],
          },
        },
      },
      required: ['billName', 'date', 'totalAmount', 'paidBy', 'sharedBy'],
    },
  },
};

/** The AI service the user set up in Settings; there is no other source. */
async function getAiConfig(): Promise<AiSettings> {
  const stored = await loadStoredAiSettings();

  if (!isCompleteAiSettings(stored)) {
    throw new AiKeyMissingError();
  }

  return normalizeAiSettings(stored);
}

// The configuration that last answered a request, so the AI bill screen does not check it again
// on every visit. Kept in memory only, as a one-way tag rather than the key itself, and it lapses
// as soon as any of the three values change.
let verifiedConfigFingerprint: string | null = null;

/** Forgets the configuration that last worked, so nothing of cleared settings stays in memory. */
export function forgetVerifiedAiConfig() {
  verifiedConfigFingerprint = null;
}

function buildChatCompletionsUrl(baseUrl: string) {
  return `${baseUrl}/chat/completions`;
}

function formatPromptDate(date: Date) {
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const year = date.getFullYear();

  return `${month}/${day}/${year}`;
}

function parsePromptDate(value: string | undefined) {
  const match = value?.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/u);

  if (!match) {
    return undefined;
  }

  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);

  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined;
  }

  return date.getTime();
}

// The keypad's limit: 9,999,999.99.
const MAX_AMOUNT = 9999999.99;

/** Whole cents for an amount from the model; read from three decimals so float noise rounds away. */
function amountToCents(value: number) {
  return parseAmountInput(value.toFixed(3));
}

function formatCentsText(cents: number) {
  return centsToInput(cents).replace(/\.00$/u, '').replace(/(\.\d)0$/u, '$1');
}

function formatAmountText(value: number | null) {
  if (value === null || !Number.isFinite(value)) {
    return undefined;
  }

  return formatCentsText(amountToCents(value));
}

/**
 * The total the model gave, or else what the payers add up to when every payer has an amount.
 * The prompt asks the model to fill it in that way, but a missing total would zero the whole bill.
 */
function resolveTotalAmountText(result: AiBillParseResult) {
  if (result.totalAmount !== null) {
    return formatAmountText(result.totalAmount);
  }

  const payerAmounts = result.paidBy.map((participant) => participant.amount);

  if (payerAmounts.length === 0 || payerAmounts.some((amount) => amount === null)) {
    return undefined;
  }

  const totalCents = payerAmounts.reduce<number>(
    (total, amount) => total + amountToCents(amount as number),
    0
  );

  return totalCents > 0 ? formatCentsText(totalCents) : undefined;
}

function aiResultToDraft(result: AiBillParseResult): ParsedBillCreationDraft {
  const totalAmountText = resolveTotalAmountText(result);
  const billDate = parsePromptDate(result.date);

  return {
    title: result.billName,
    totalAmountText,
    dateText: result.date,
    billDate,
    paidBy: result.paidBy.map((participant) => ({
      name: participant.name,
      amountText: formatAmountText(participant.amount),
    })),
    sharedBy: result.sharedBy.map((participant) => ({
      name: participant.name,
      amountText: formatAmountText(participant.amount),
    })),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function parseRequiredString(value: unknown, fieldName: string) {
  if (typeof value !== 'string') {
    throw new Error(`AI returned invalid bill JSON: ${fieldName} must be a string.`);
  }

  return value;
}

function parseRequiredNumberOrNull(value: unknown, fieldName: string) {
  if (value === null) {
    return null;
  }

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`AI returned invalid bill JSON: ${fieldName} must be a number or null.`);
  }

  // A negative amount would lose its sign on the way into the amount field.
  if (value < 0 || value > MAX_AMOUNT) {
    throw new Error(
      `AI returned invalid bill JSON: ${fieldName} must be between 0 and ${MAX_AMOUNT}.`
    );
  }

  return value;
}

function parseAiBillParticipants(value: unknown, fieldName: string) {
  if (!Array.isArray(value)) {
    throw new Error(`AI returned invalid bill JSON: ${fieldName} must be an array.`);
  }

  return value.map((participant, index) => {
    if (!isRecord(participant)) {
      throw new Error(
        `AI returned invalid bill JSON: ${fieldName}[${index}] must be an object.`
      );
    }

    return {
      name: parseRequiredString(participant.name, `${fieldName}[${index}].name`),
      amount: parseRequiredNumberOrNull(participant.amount, `${fieldName}[${index}].amount`),
    };
  });
}

function parseAiBillParseResultJson(response: string): AiBillParseResult {
  try {
    const parsedResult = JSON.parse(response) as unknown;

    if (!isRecord(parsedResult)) {
      throw new Error('AI returned invalid bill JSON: response must be an object.');
    }

    const result = {
      billName: parseRequiredString(parsedResult.billName, 'billName'),
      date: parseRequiredString(parsedResult.date, 'date'),
      totalAmount: parseRequiredNumberOrNull(parsedResult.totalAmount, 'totalAmount'),
      paidBy: parseAiBillParticipants(parsedResult.paidBy, 'paidBy'),
      sharedBy: parseAiBillParticipants(parsedResult.sharedBy, 'sharedBy'),
    } satisfies AiBillParseResult;

    if (parsePromptDate(result.date) === undefined) {
      throw new Error('AI returned invalid bill JSON: date must use MM/DD/YYYY.');
    }

    return result;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('AI returned invalid bill JSON')) {
      throw error;
    }

    throw new Error('AI returned a response that could not be parsed as bill JSON.');
  }
}

async function parseQwenError(response: Response) {
  try {
    const body = (await response.json()) as {
      error?: { message?: string };
      message?: string;
    };

    return body.error?.message || body.message || `AI request failed with ${response.status}`;
  } catch {
    return `AI request failed with ${response.status}`;
  }
}

async function postChatCompletion(
  config: AiSettings,
  request: QwenChatRequest,
  responseFormat: QwenResponseFormat | undefined
) {
  // There is no backend: the request goes straight from the device to the user's own provider.
  return fetch(buildChatCompletionsUrl(config.baseUrl), {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: request.model || config.model,
      messages: request.messages,
      temperature: request.temperature ?? 0.2,
      max_tokens: request.maxTokens,
      response_format: responseFormat,
    }),
    signal: request.signal,
  });
}

async function createQwenChatCompletion(
  request: QwenChatRequest,
  config?: AiSettings
): Promise<QwenChatResponse> {
  const resolvedConfig = config ?? (await getAiConfig());
  let response = await postChatCompletion(resolvedConfig, request, request.responseFormat);

  if (!response.ok) {
    let message = await parseQwenError(response);

    // Not every OpenAI-compatible service takes json_schema (DeepSeek only has JSON mode).
    // The prompt already asks for JSON, and the reply is validated below either way.
    if (
      request.responseFormat?.type === 'json_schema' &&
      isUnsupportedJsonSchemaError(response.status, message)
    ) {
      response = await postChatCompletion(resolvedConfig, request, { type: 'json_object' });
      message = response.ok ? '' : await parseQwenError(response);
    }

    if (!response.ok) {
      throw new AiRequestError(response.status, message);
    }
  }

  const body = (await response.json()) as QwenChatResponse;
  verifiedConfigFingerprint = fingerprintAiSettings(resolvedConfig);

  return body;
}

async function createQwenTextResponse(request: QwenChatRequest): Promise<string> {
  const response = await createQwenChatCompletion(request);
  const content = response.choices[0]?.message.content?.trim() || '';

  // Some models wrap JSON in a Markdown fence even when told not to.
  return content.replace(/^```(?:json)?\s*/iu, '').replace(/\s*```$/u, '');
}

function sendConnectionProbe(config: AiSettings, signal?: AbortSignal) {
  return createQwenChatCompletion(
    {
      messages: [{ role: 'user', content: 'Reply with OK.' }],
      maxTokens: 5,
      temperature: 0,
      signal,
    },
    config
  );
}

/** Sends the smallest possible request, to check settings before they are saved. */
export async function testAiConnection(settings: AiSettings, signal?: AbortSignal) {
  await sendConnectionProbe(normalizeAiSettings(settings), signal);
}

/**
 * Checks the configuration in use before the user writes a description for nothing.
 * Throws AiKeyMissingError or AiRequestError; skips the request if it already worked this session.
 */
export async function checkAiConnection(signal?: AbortSignal) {
  const config = await getAiConfig();

  if (verifiedConfigFingerprint === fingerprintAiSettings(config)) {
    return;
  }

  await sendConnectionProbe(config, signal);
}

export async function parseBillCreationMessageWithQwen(
  userMessage: string,
  options?: BillParserOptions
): Promise<ParsedBillCreationDraft> {
  const currentDate = formatPromptDate(new Date());
  const groupMembers = options?.memberNames?.map((name) => name.trim()).filter(Boolean) ?? [];
  const response = await createQwenTextResponse({
    model: options?.model,
    temperature: 0.1,
    signal: options?.signal,
    responseFormat: BILL_PARSER_RESPONSE_FORMAT,
    messages: [
      {
        role: 'system',
        content: BILL_PARSER_SYSTEM_PROMPT,
      },
      {
        role: 'user',
        content: JSON.stringify({
          currentDate,
          groupMembers,
          userMessage,
        }),
      },
    ],
  });

  return aiResultToDraft(parseAiBillParseResultJson(response));
}
