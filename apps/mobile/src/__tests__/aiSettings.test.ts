import { describe, expect, it } from 'vitest';

import {
  fingerprintAiSettings,
  isCompleteAiSettings,
  isUnsupportedJsonSchemaError,
  isValidBaseUrl,
  normalizeAiSettings,
  normalizeBaseUrl,
} from '../lib/aiSettings';

describe('AI settings helpers', () => {
  it('normalizes base URLs pasted with a trailing slash or the full endpoint', () => {
    expect(normalizeBaseUrl(' https://api.example.com/v1/ ')).toBe('https://api.example.com/v1');
    expect(normalizeBaseUrl('https://api.example.com/v1/chat/completions')).toBe(
      'https://api.example.com/v1'
    );
  });

  it('validates base URLs', () => {
    expect(isValidBaseUrl('https://api.example.com/v1')).toBe(true);
    expect(isValidBaseUrl('api.example.com')).toBe(false);
    expect(isValidBaseUrl('')).toBe(false);
  });

  it('trims what was typed without filling anything in', () => {
    expect(normalizeAiSettings({ apiKey: ' sk-x ', baseUrl: '', model: ' ' })).toEqual({
      apiKey: 'sk-x',
      baseUrl: '',
      model: '',
    });
  });

  it('needs a key, a valid base URL and a model', () => {
    const complete = { apiKey: 'sk-x', baseUrl: 'https://api.example.com/v1', model: 'm' };

    expect(isCompleteAiSettings(complete)).toBe(true);
    expect(isCompleteAiSettings(null)).toBe(false);
    expect(isCompleteAiSettings({ ...complete, apiKey: ' ' })).toBe(false);
    expect(isCompleteAiSettings({ ...complete, baseUrl: 'example.com' })).toBe(false);
    expect(isCompleteAiSettings({ ...complete, model: undefined })).toBe(false);
  });

  it('detects services that reject json_schema output', () => {
    expect(
      isUnsupportedJsonSchemaError(400, 'This response_format type is unavailable now')
    ).toBe(true);
    expect(isUnsupportedJsonSchemaError(400, 'Invalid json_schema')).toBe(true);
    expect(isUnsupportedJsonSchemaError(401, 'response_format')).toBe(false);
    expect(isUnsupportedJsonSchemaError(400, 'Model not found')).toBe(false);
  });

  it('fingerprints settings without containing the key, and changes with any value', () => {
    const settings = {
      apiKey: 'sk-secret-123456',
      baseUrl: 'https://api.example.com/v1',
      model: 'model-a',
    };
    const fingerprint = fingerprintAiSettings(settings);

    expect(fingerprint).toBe(fingerprintAiSettings({ ...settings }));
    expect(fingerprint).not.toContain('secret');
    expect(fingerprintAiSettings({ ...settings, apiKey: 'sk-secret-123457' })).not.toBe(fingerprint);
    expect(fingerprintAiSettings({ ...settings, model: 'model-b' })).not.toBe(fingerprint);
    expect(fingerprintAiSettings({ ...settings, baseUrl: 'https://api.example.com/v2' })).not.toBe(
      fingerprint
    );
  });
});
