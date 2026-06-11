const { test } = require('node:test');
const assert = require('node:assert');
const { buildSystemPrompt, MESSAGE_TYPES, TONES } = require('../src/main/prompt');

test('includes email-specific guidance for correo', () => {
  const p = buildSystemPrompt('correo', 'formal');
  assert.match(p, /correo electrónico/i);
  assert.match(p, /saludo/i);
});

test('includes whatsapp-specific guidance', () => {
  const p = buildSystemPrompt('whatsapp', 'informal');
  assert.match(p, /WhatsApp/i);
  assert.match(p, /breve/i);
});

test('includes tone guidance', () => {
  assert.match(buildSystemPrompt('otro', 'formal'), /formal/i);
  assert.match(buildSystemPrompt('otro', 'informal'), /informal|cercano/i);
});

test('always instructs to return only the improved text', () => {
  const p = buildSystemPrompt('correo', 'formal');
  assert.match(p, /únicamente el texto mejorado/i);
});

test('falls back to defaults on unknown type/tone', () => {
  const p = buildSystemPrompt('zzz', 'zzz');
  assert.ok(p.length > 50);
  assert.match(p, /mensaje/i);
});

test('exports option lists for the UI', () => {
  assert.deepStrictEqual(Object.keys(MESSAGE_TYPES), ['correo', 'whatsapp', 'otro']);
  assert.deepStrictEqual(Object.keys(TONES), ['formal', 'informal']);
});
