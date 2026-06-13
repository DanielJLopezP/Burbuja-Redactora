const { test } = require('node:test');
const assert = require('node:assert');
const { improveMessage } = require('../src/main/openai');

const base = { apiKey: 'sk-test', model: 'gpt-4o-mini', systemPrompt: 'mejora', text: 'hola' };

test('fails fast without api key', async () => {
  const r = await improveMessage({ ...base, apiKey: '' });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.code, 'missing_key');
});

test('success extracts trimmed message content and sends key + payload', async () => {
  let captured;
  const fetchImpl = async (url, opts) => {
    captured = { url, opts };
    return {
      ok: true,
      json: async () => ({ choices: [{ message: { content: '  Hola, ¿cómo estás?  ' } }] }),
    };
  };
  const r = await improveMessage({ ...base, fetchImpl });
  assert.deepStrictEqual(r, { ok: true, result: 'Hola, ¿cómo estás?' });
  assert.strictEqual(captured.url, 'https://api.openai.com/v1/chat/completions');
  assert.strictEqual(captured.opts.headers.Authorization, 'Bearer sk-test');
  const body = JSON.parse(captured.opts.body);
  assert.strictEqual(body.model, 'gpt-4o-mini');
  assert.deepStrictEqual(body.messages[0], { role: 'system', content: 'mejora' });
  assert.deepStrictEqual(body.messages[1], { role: 'user', content: 'hola' });
});

test('includes temperature in the body only when given as a number', async () => {
  let body;
  const fetchImpl = async (_url, opts) => {
    body = JSON.parse(opts.body);
    return { ok: true, json: async () => ({ choices: [{ message: { content: 'ok' } }] }) };
  };
  await improveMessage({ ...base, temperature: 0.2, fetchImpl });
  assert.strictEqual(body.temperature, 0.2);

  await improveMessage({ ...base, fetchImpl });
  assert.strictEqual('temperature' in body, false);
});

test('401 maps to invalid_key', async () => {
  const fetchImpl = async () => ({ ok: false, status: 401, json: async () => ({}) });
  const r = await improveMessage({ ...base, fetchImpl });
  assert.strictEqual(r.code, 'invalid_key');
  assert.match(r.message, /API key/i);
});

test('429 maps to rate_limit', async () => {
  const fetchImpl = async () => ({ ok: false, status: 429, json: async () => ({}) });
  const r = await improveMessage({ ...base, fetchImpl });
  assert.strictEqual(r.code, 'rate_limit');
});

test('other API errors surface the API message', async () => {
  const fetchImpl = async () => ({
    ok: false, status: 400,
    json: async () => ({ error: { message: 'model not found' } }),
  });
  const r = await improveMessage({ ...base, fetchImpl });
  assert.strictEqual(r.code, 'api_error');
  assert.match(r.message, /model not found/);
});

test('network failure maps to network error', async () => {
  const fetchImpl = async () => { throw new TypeError('fetch failed'); };
  const r = await improveMessage({ ...base, fetchImpl });
  assert.strictEqual(r.code, 'network');
});

test('unexpected response shape maps to api_error', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({}) });
  const r = await improveMessage({ ...base, fetchImpl });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.code, 'api_error');
});
