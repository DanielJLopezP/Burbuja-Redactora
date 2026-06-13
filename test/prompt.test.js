const { test } = require('node:test');
const assert = require('node:assert');
const { buildSystemPrompt, MESSAGE_TYPES, TONES, PERSONAS } = require('../src/main/prompt');

test('includes email-specific guidance for correo', () => {
  const p = buildSystemPrompt({ type: 'correo', tone: 'formal' });
  assert.match(p, /correo electrónico/i);
  assert.match(p, /saludo/i);
});

test('includes whatsapp-specific guidance', () => {
  const p = buildSystemPrompt({ type: 'whatsapp', tone: 'informal' });
  assert.match(p, /WhatsApp/i);
  assert.match(p, /breve/i);
});

test('includes tone guidance', () => {
  assert.match(buildSystemPrompt({ type: 'otro', tone: 'formal' }), /formal/i);
  assert.match(buildSystemPrompt({ type: 'otro', tone: 'informal' }), /informal|cercano/i);
});

test('includes persona guidance when set', () => {
  assert.match(buildSystemPrompt({ persona: 'primera' }), /primera persona/i);
  assert.match(buildSystemPrompt({ persona: 'segunda' }), /segunda persona/i);
  assert.match(buildSystemPrompt({ persona: 'tercera' }), /tercera persona/i);
});

test('omits persona guidance when empty or unknown', () => {
  const p = buildSystemPrompt({ persona: '' });
  assert.doesNotMatch(p, /primera persona|segunda persona|tercera persona/i);
});

test('appends custom prompt instructions when provided', () => {
  const p = buildSystemPrompt({ customPrompt: 'Evita tecnicismos y usa frases cortas.' });
  assert.match(p, /Evita tecnicismos y usa frases cortas\./);
});

test('embeds non-empty examples as style references', () => {
  const p = buildSystemPrompt({ examples: ['Hola equipo, paso el reporte.', '  ', 'Saludos cordiales.'] });
  assert.match(p, /ejemplo/i);
  assert.match(p, /Hola equipo, paso el reporte\./);
  assert.match(p, /Saludos cordiales\./);
});

test('ignores examples that are empty or whitespace', () => {
  const p = buildSystemPrompt({ examples: ['   ', ''] });
  assert.doesNotMatch(p, /ejemplo \d/i);
});

test('length option: breve and detallada change guidance, original keeps length', () => {
  assert.match(buildSystemPrompt({ length: 'breve' }), /breve|conciso/i);
  assert.match(buildSystemPrompt({ length: 'detallada' }), /desarroll|detalla/i);
  assert.match(buildSystemPrompt({ length: 'original' }), /longitud similar/i);
});

test('language option forces output language', () => {
  assert.match(buildSystemPrompt({ language: 'es' }), /en español/i);
  assert.match(buildSystemPrompt({ language: 'en' }), /en inglés|English/i);
  assert.doesNotMatch(buildSystemPrompt({ language: 'auto' }), /devuelve el resultado en (español|inglés)/i);
});

test('noInvent on adds a do-not-invent instruction; off does not', () => {
  assert.match(buildSystemPrompt({ noInvent: 'on' }), /no inventes/i);
  assert.doesNotMatch(buildSystemPrompt({ noInvent: 'off' }), /no inventes/i);
});

test('always instructs to return only the improved text', () => {
  const p = buildSystemPrompt({ type: 'correo', tone: 'formal' });
  assert.match(p, /únicamente el texto mejorado/i);
});

test('falls back to defaults on unknown type/tone or no args', () => {
  const p = buildSystemPrompt({ type: 'zzz', tone: 'zzz' });
  assert.ok(p.length > 50);
  assert.match(p, /mensaje/i);
  assert.ok(buildSystemPrompt().length > 50);
});

test('exports option lists for the UI', () => {
  assert.deepStrictEqual(Object.keys(MESSAGE_TYPES), ['correo', 'whatsapp', 'otro']);
  assert.deepStrictEqual(Object.keys(TONES), ['formal', 'informal']);
  assert.deepStrictEqual(Object.keys(PERSONAS), ['primera', 'segunda', 'tercera']);
});
