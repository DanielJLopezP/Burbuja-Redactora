'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SETTINGS = Object.freeze({
  apiKey: '',
  model: 'gpt-4o-mini',
  defaultType: 'correo',
  defaultTone: 'formal',
});

function pickKnown(obj) {
  const out = {};
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (typeof obj[key] === 'string') out[key] = obj[key];
  }
  return out;
}

function loadSettings(filePath) {
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return { ...DEFAULT_SETTINGS, ...pickKnown(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(filePath, settings) {
  const merged = { ...loadSettings(filePath), ...pickKnown(settings) };
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}

module.exports = { loadSettings, saveSettings, DEFAULT_SETTINGS };
