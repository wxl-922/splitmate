import type { ParsedBillCreationDraft } from '../lib/expenseParser';

import { BILL_PARSER_SYSTEM_PROMPT } from './billParserPrompt';

const EXPO_PUBLIC_QWEN_API_KEY = process.env.EXPO_PUBLIC_QWEN_API_KEY;
const EXPO_PUBLIC_QWEN_BASE_URL = process.env.EXPO_PUBLIC_QWEN_BASE_URL;
const EXPO_PUBLIC_QWEN_MODEL = process.env.EXPO_PUBLIC_QWEN_MODEL;

const DEFAULT_QWEN_BASE_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1';
const DEFAULT_QWEN_MODEL = 'qwen-plus';

export type QwenRole = 'system' | 'user' | 'assistant' | 'tool';

export type QwenMessage = {
  role: QwenRole;
  content: string;
};

export type QwenJsonSchemaResponseFormat = {
  type: 'json_schema';
  json_schema: {
    name: string;
    schema: Record<string, unknown>;
    strict?: boolean;
  };
};

export type QwenTextResponseFormat = {
  type: 'text';
};

export type QwenResponseFormat = QwenJsonSchemaResponseFormat | QwenTextResponseFormat;

export type QwenChatRequest = {
  messages: QwenMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: QwenResponseFormat;
  signal?: AbortSignal;
};

export type QwenChatChoice = {
  index: number;
  finish_reason?: string;
  message: {
    role: QwenRole;
    content: string;
  };
};

export type QwenChatResponse = {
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

type QwenRuntimeConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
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

function getQwenConfig(): QwenRuntimeConfig {
  const apiKey = EXPO_PUBLIC_QWEN_API_KEY?.trim();

  if (!apiKey) {
    throw new Error(
      'Missing EXPO_PUBLIC_QWEN_API_KEY. Add it to apps/mobile/.env for local development.'
    );
  }

  return {
    apiKey,
    baseUrl: (EXPO_PUBLIC_QWEN_BASE_URL || DEFAULT_QWEN_BASE_URL).trim().replace(/\/+$/, ''),
    model: (EXPO_PUBLIC_QWEN_MODEL || DEFAULT_QWEN_MODEL).trim(),
  };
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

function formatAmountText(value: number | null) {
  if (value === null || !Number.isFinite(value)) {
    return undefined;
  }

  return value.toFixed(2).replace(/\.00$/u, '').replace(/(\.\d)0$/u, '$1');
}

function aiResultToDraft(result: AiBillParseResult): ParsedBillCreationDraft {
  const totalAmountText = formatAmountText(result.totalAmount);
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
    throw new Error(`Qwen returned invalid bill JSON: ${fieldName} must be a string.`);
  }

  return value;
}

function parseRequiredNumberOrNull(value: unknown, fieldName: string) {
  if (value === null) {
    return null;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  throw new Error(`Qwen returned invalid bill JSON: ${fieldName} must be a number or null.`);
}

function parseAiBillParticipants(value: unknown, fieldName: string) {
  if (!Array.isArray(value)) {
    throw new Error(`Qwen returned invalid bill JSON: ${fieldName} must be an array.`);
  }

  return value.map((participant, index) => {
    if (!isRecord(participant)) {
      throw new Error(
        `Qwen returned invalid bill JSON: ${fieldName}[${index}] must be an object.`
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
      throw new Error('Qwen returned invalid bill JSON: response must be an object.');
    }

    const result = {
      billName: parseRequiredString(parsedResult.billName, 'billName'),
      date: parseRequiredString(parsedResult.date, 'date'),
      totalAmount: parseRequiredNumberOrNull(parsedResult.totalAmount, 'totalAmount'),
      paidBy: parseAiBillParticipants(parsedResult.paidBy, 'paidBy'),
      sharedBy: parseAiBillParticipants(parsedResult.sharedBy, 'sharedBy'),
    } satisfies AiBillParseResult;

    if (parsePromptDate(result.date) === undefined) {
      throw new Error('Qwen returned invalid bill JSON: date must use MM/DD/YYYY.');
    }

    return result;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Qwen returned invalid bill JSON')) {
      throw error;
    }

    throw new Error('Qwen returned a response that could not be parsed as bill JSON.');
  }
}

async function parseQwenError(response: Response) {
  try {
    const body = (await response.json()) as {
      error?: { message?: string };
      message?: string;
    };

    return body.error?.message || body.message || `Qwen request failed with ${response.status}`;
  } catch {
    return `Qwen request failed with ${response.status}`;
  }
}

export async function createQwenChatCompletion(
  request: QwenChatRequest
): Promise<QwenChatResponse> {
  const config = getQwenConfig();

  // Local development only:
  // This app currently calls Qwen directly from the client because there is no backend yet.
  // EXPO_PUBLIC_* variables are embedded in the frontend bundle, so this is not secure for production.
  const response = await fetch(buildChatCompletionsUrl(config.baseUrl), {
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
      response_format: request.responseFormat,
    }),
    signal: request.signal,
  });

  if (!response.ok) {
    throw new Error(await parseQwenError(response));
  }

  return (await response.json()) as QwenChatResponse;
}

export async function createQwenTextResponse(request: QwenChatRequest): Promise<string> {
  const response = await createQwenChatCompletion(request);
  return response.choices[0]?.message.content?.trim() || '';
}

export async function parseBillCreationMessageWithQwen(
  userMessage: string,
  options?: BillParserOptions
): Promise<ParsedBillCreationDraft> {
  // Local development only:
  // This direct frontend AI call is meant to help bill creation before a backend exists.
  // It is not secure for production and should later move to a server-side integration.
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
