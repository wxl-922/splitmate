import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../services/aiSettingsStore', () => ({
  loadStoredAiSettings: vi.fn(async () => ({
    apiKey: 'test-key',
    baseUrl: 'https://ai.example.test/v1',
    model: 'test-model',
  })),
}));

import { loadStoredAiSettings } from '../services/aiSettingsStore';
import { AiKeyMissingError, parseBillCreationMessageWithQwen } from '../services/qwen';

type Reply = { status?: number; content?: string; body?: unknown };

function chatResponse({ status = 200, content = '', body }: Reply) {
  return new Response(
    JSON.stringify(
      body ?? { id: 'r', model: 'test-model', choices: [{ index: 0, message: { role: 'assistant', content } }] }
    ),
    { status, headers: { 'Content-Type': 'application/json' } }
  );
}

const fetchMock = vi.fn<[string, RequestInit], Promise<Response>>();

function replyWith(...replies: Reply[]) {
  for (const reply of replies) {
    fetchMock.mockResolvedValueOnce(chatResponse(reply));
  }
}

function billJson(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    billName: '火锅',
    date: '12/10/2026',
    totalAmount: 120,
    paidBy: [
      { name: '张三', amount: 20 },
      { name: '李四', amount: 100 },
    ],
    sharedBy: [
      { name: '张三', amount: 40 },
      { name: '李四', amount: 40 },
      { name: '王五', amount: 40 },
    ],
    ...overrides,
  });
}

function parse() {
  return parseBillCreationMessageWithQwen('昨天吃火锅', { memberNames: ['张三', '李四', '王五'] });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AI bill reply parsing', () => {
  it('turns a well-formed reply into a draft', async () => {
    replyWith({ content: billJson() });

    const draft = await parse();

    expect(draft).toMatchObject({
      title: '火锅',
      totalAmountText: '120',
      paidBy: [
        { name: '张三', amountText: '20' },
        { name: '李四', amountText: '100' },
      ],
    });
    expect(new Date(draft.billDate!).getDate()).toBe(10);
  });

  it('reads JSON wrapped in a Markdown fence the same way', async () => {
    replyWith({ content: billJson() }, { content: '```json\n' + billJson() + '\n```' });

    expect(await parse()).toEqual(await parse());
  });

  it('keeps cents exact when the model returns float noise', async () => {
    replyWith({
      content: billJson({
        totalAmount: 0.1 + 0.2,
        paidBy: [{ name: '张三', amount: 0.1 + 0.2 }],
        sharedBy: [{ name: '张三', amount: 33.3 }],
      }),
    });

    const draft = await parse();

    expect(draft.totalAmountText).toBe('0.3');
    expect(draft.sharedBy[0].amountText).toBe('33.3');
  });

  it('leaves amounts the model did not know empty', async () => {
    replyWith({
      content: billJson({
        totalAmount: 90,
        paidBy: [{ name: '张三', amount: 90 }],
        sharedBy: [{ name: '李四', amount: null }],
      }),
    });

    expect((await parse()).sharedBy[0].amountText).toBeUndefined();
  });

  it.each([
    ['a negative amount', { paidBy: [{ name: '张三', amount: -5 }] }],
    ['a negative total', { totalAmount: -120 }],
    ['an amount above the keypad limit', { totalAmount: 1e21 }],
  ])('rejects %s instead of flipping or truncating it', async (_label, overrides) => {
    replyWith({ content: billJson(overrides) });

    await expect(parse()).rejects.toThrow(/AI returned invalid bill JSON/);
  });

  it('adds up the payers when the model leaves the total out', async () => {
    replyWith({
      content: billJson({
        totalAmount: null,
        paidBy: [
          { name: '张三', amount: 20.1 },
          { name: '李四', amount: 0.2 },
        ],
      }),
    });

    expect((await parse()).totalAmountText).toBe('20.3');
  });

  it('keeps the total empty when a payer amount is missing', async () => {
    replyWith({
      content: billJson({
        totalAmount: null,
        paidBy: [
          { name: '张三', amount: 20 },
          { name: '李四', amount: null },
        ],
      }),
    });

    expect((await parse()).totalAmountText).toBeUndefined();
  });

  it.each([
    ['not JSON', 'sorry, I cannot help'],
    ['an empty reply', ''],
    ['an array', '[]'],
    ['a missing field', JSON.stringify({ billName: 'x', date: '12/10/2026', totalAmount: 1 })],
    ['a string amount', billJson({ totalAmount: '120' })],
    ['a bad date', billJson({ date: '2026-12-10' })],
    ['an impossible date', billJson({ date: '02/30/2026' })],
    ['a participant that is not an object', billJson({ paidBy: ['张三'] })],
  ])('rejects %s', async (_label, content) => {
    replyWith({ content });

    await expect(parse()).rejects.toThrow(/AI returned/);
  });

  it('rejects a reply with no choices', async () => {
    replyWith({ body: { id: 'r', model: 'm', choices: [] } });

    await expect(parse()).rejects.toThrow(/AI returned/);
  });

  it('retries once in JSON mode when the service has no json_schema support', async () => {
    replyWith(
      { status: 400, body: { error: { message: 'response_format json_schema is not supported' } } },
      { content: billJson() }
    );

    await parse();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const bodies = fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init.body)));
    expect(bodies[0].response_format.type).toBe('json_schema');
    expect(bodies[1].response_format).toEqual({ type: 'json_object' });
  });

  it('asks for the settings when nothing usable is stored', async () => {
    vi.mocked(loadStoredAiSettings).mockResolvedValueOnce(null);

    await expect(parse()).rejects.toBeInstanceOf(AiKeyMissingError);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
