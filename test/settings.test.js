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

test('save then load round-trips', () => {
  const file = path.join(dir, 'settings.json');
  saveSettings(file, { apiKey: 'sk-abc', model: 'gpt-4o', defaultType: 'whatsapp', defaultTone: 'informal' });
  assert.deepStrictEqual(loadSettings(file), {
    apiKey: 'sk-abc', model: 'gpt-4o', defaultType: 'whatsapp', defaultTone: 'informal',
  });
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
  assert.strictEqual('hacker' in s, false);
});

test('saveSettings creates parent directory and ignores unknown keys', () => {
  const file = path.join(dir, 'deep', 'settings.json');
  saveSettings(file, { apiKey: 'k', extra: 1 });
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.strictEqual(raw.apiKey, 'k');
  assert.strictEqual('extra' in raw, false);
});
