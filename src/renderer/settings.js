'use strict';

const $ = (id) => document.getElementById(id);

// --- Segmented controls ---------------------------------------------------

function makeSegmented(el) {
  const buttons = [...el.querySelectorAll('button')];
  let value = buttons[0]?.dataset.value ?? '';
  const set = (v) => {
    const match = buttons.find((b) => b.dataset.value === v) || buttons[0];
    value = match.dataset.value;
    buttons.forEach((b) => b.classList.toggle('is-active', b === match));
  };
  buttons.forEach((b) => b.addEventListener('click', () => set(b.dataset.value)));
  set(value);
  return { get: () => value, set };
}

const personaSeg = makeSegmented($('seg-persona'));
const typeSeg = makeSegmented($('seg-type'));
const toneSeg = makeSegmented($('seg-tone'));
const lengthSeg = makeSegmented($('seg-length'));
const languageSeg = makeSegmented($('seg-language'));
const creativitySeg = makeSegmented($('seg-creativity'));

// No-invent toggle (stores 'on' / 'off')
const noInventBtn = $('toggle-noinvent');
function setNoInvent(on) {
  noInventBtn.setAttribute('aria-checked', on ? 'true' : 'false');
  noInventBtn.classList.toggle('is-on', on);
}
function getNoInvent() {
  return noInventBtn.getAttribute('aria-checked') === 'true' ? 'on' : 'off';
}
noInventBtn.addEventListener('click', () => setNoInvent(getNoInvent() === 'off'));

// --- Examples -------------------------------------------------------------

let examples = [];

function renderExamples() {
  const list = $('example-list');
  list.innerHTML = '';
  if (!examples.length) {
    const empty = document.createElement('li');
    empty.className = 'examples-empty';
    empty.textContent = 'Aún no agregas ejemplos.';
    list.appendChild(empty);
    return;
  }
  examples.forEach((text, index) => {
    const li = document.createElement('li');
    li.className = 'example';

    const span = document.createElement('span');
    span.className = 'example-text';
    span.textContent = text;

    const del = document.createElement('button');
    del.className = 'icn del';
    del.title = 'Eliminar';
    del.setAttribute('aria-label', 'Eliminar ejemplo');
    del.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
    del.addEventListener('click', () => {
      examples.splice(index, 1);
      renderExamples();
    });

    li.append(span, del);
    list.appendChild(li);
  });
}

$('add-example').addEventListener('click', () => {
  const input = $('example-input');
  const text = input.value.trim();
  if (!text) { input.focus(); return; }
  examples.push(text);
  input.value = '';
  input.focus();
  renderExamples();
});

// --- Show / hide API key --------------------------------------------------

$('toggle-key').addEventListener('click', () => {
  const field = $('apikey');
  field.type = field.type === 'password' ? 'text' : 'password';
});

// --- Load / save ----------------------------------------------------------

async function load() {
  const s = await window.api.getSettings();
  $('apikey').value = s.apiKey || '';
  $('model').value = s.model || '';
  $('custom').value = s.customPrompt || '';
  personaSeg.set(s.persona || '');
  typeSeg.set(s.defaultType || 'correo');
  toneSeg.set(s.defaultTone || 'formal');
  lengthSeg.set(s.length || 'original');
  languageSeg.set(s.language || 'auto');
  creativitySeg.set(s.creativity || 'media');
  setNoInvent((s.noInvent || 'on') !== 'off');
  examples = Array.isArray(s.examples) ? [...s.examples] : [];
  renderExamples();

  const info = await window.api.getAppInfo();
  $('app-version').textContent = info.version;
}

$('save').addEventListener('click', async () => {
  await window.api.saveSettings({
    apiKey: $('apikey').value.trim(),
    model: $('model').value.trim() || 'gpt-4o-mini',
    persona: personaSeg.get(),
    defaultType: typeSeg.get(),
    defaultTone: toneSeg.get(),
    length: lengthSeg.get(),
    language: languageSeg.get(),
    creativity: creativitySeg.get(),
    noInvent: getNoInvent(),
    customPrompt: $('custom').value.trim(),
    examples,
  });
  const toast = $('saved');
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 1600);
});

$('btn-close').addEventListener('click', () => window.api.closeSettings());

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') window.api.closeSettings();
});

load();
