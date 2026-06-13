'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SETTINGS = Object.freeze({
  apiKey: '',
  model: 'gpt-4o-mini',
  defaultType: 'correo',
  defaultTone: 'formal',
  persona: '',
  customPrompt: '',
  examples: [],
  length: 'original',
  language: 'auto',
  noInvent: 'on',
  creativity: 'media',
});

const STRING_KEYS = [
  'apiKey', 'model', 'defaultType', 'defaultTone', 'persona', 'customPrompt',
  'length', 'language', 'noInvent', 'creativity',
];

function pickKnown(obj) {
  const out = {};
  for (const key of STRING_KEYS) {
    if (typeof obj[key] === 'string') out[key] = obj[key];
  }
  if (Array.isArray(obj.examples)) {
    out.examples = obj.examples.filter((e) => typeof e === 'string');
  }
  return out;
}

function withDefaults(picked) {
  return { ...DEFAULT_SETTINGS, examples: [], ...picked };
}

function loadSettings(filePath) {
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return withDefaults(pickKnown(raw));
  } catch {
    return withDefaults({});
  }
}

function saveSettings(filePath, settings) {
  const merged = { ...loadSettings(filePath), ...pickKnown(settings) };
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}

module.exports = { loadSettings, saveSettings, DEFAULT_SETTINGS };
