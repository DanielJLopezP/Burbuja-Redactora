const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadSettings, saveSettings, DEFAULT_SETTINGS } = require('../src/main/settings');

let dir;
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'burbuja-')); });
afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); });

test('returns defaults when file does not exist', () => {
  const s = loadSettings(path.join(dir, 'nope.json'));
  assert.deepStrictEqual(s, DEFAULT_SETTINGS);
});

test('defaults expose all configurable fields', () => {
  assert.deepStrictEqual(Object.keys(DEFAULT_SETTINGS).sort(), [
    'apiKey', 'creativity', 'customPrompt', 'defaultTone', 'defaultType', 'examples',
    'language', 'length', 'model', 'noInvent', 'persona',
  ]);
  assert.deepStrictEqual(DEFAULT_SETTINGS.examples, []);
});

test('save then load round-trips all fields', () => {
  const file = path.join(dir, 'settings.json');
  const value = {
    apiKey: 'sk-abc', model: 'gpt-4o', defaultType: 'whatsapp', defaultTone: 'informal',
    persona: 'tercera', customPrompt: 'Sé conciso.', examples: ['uno', 'dos'],
    length: 'breve', language: 'es', noInvent: 'off', creativity: 'alta',
  };
  saveSettings(file, value);
  assert.deepStrictEqual(loadSettings(file), value);
});

test('returns defaults when file is corrupted', () => {
  const file = path.join(dir, 'settings.json');
  fs.writeFileSync(file, '{not json');
  assert.deepStrictEqual(loadSettings(file), DEFAULT_SETTINGS);
});

test('merges partial file with defaults and drops unknown keys', () => {
  const file = path.join(dir, 'settings.json');
  fs.writeFileSync(file, JSON.stringify({ apiKey: 'sk-x', hacker: true }));
  const s = loadSettings(file);
  assert.strictEqual(s.apiKey, 'sk-x');
  assert.strictEqual(s.model, DEFAULT_SETTINGS.model);
  assert.strictEqual(s.persona, DEFAULT_SETTINGS.persona);
  assert.deepStrictEqual(s.examples, []);
  assert.strictEqual('hacker' in s, false);
});

test('keeps only string entries inside examples array', () => {
  const file = path.join(dir, 'settings.json');
  fs.writeFileSync(file, JSON.stringify({ examples: ['ok', 5, null, 'bien', { x: 1 }] }));
  assert.deepStrictEqual(loadSettings(file).examples, ['ok', 'bien']);
});

test('ignores examples when it is not an array', () => {
  const file = path.join(dir, 'settings.json');
  fs.writeFileSync(file, JSON.stringify({ examples: 'no soy array' }));
  assert.deepStrictEqual(loadSettings(file).examples, []);
});

test('saveSettings creates parent directory and ignores unknown keys', () => {
  const file = path.join(dir, 'deep', 'settings.json');
  saveSettings(file, { apiKey: 'k', extra: 1 });
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.strictEqual(raw.apiKey, 'k');
  assert.strictEqual('extra' in raw, false);
});

test('returned defaults are isolated copies (mutating examples does not leak)', () => {
  const a = loadSettings(path.join(dir, 'none.json'));
  a.examples.push('mutado');
  const b = loadSettings(path.join(dir, 'none.json'));
  assert.deepStrictEqual(b.examples, []);
});
