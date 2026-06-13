'use strict';

const $ = (id) => document.getElementById(id);

const stageInput = $('input');
const stageLoading = $('loading');
const stageResult = $('result');
const resultText = $('result-text');
const controls = $('controls');
const resultBar = $('result-bar');
const notice = $('notice');
const copyHint = $('copy-hint');

// --- Segmented controls ---------------------------------------------------

function makeSegmented(el) {
  const buttons = [...el.querySelectorAll('button')];
  let value = buttons[0]?.dataset.value;
  const set = (v) => {
    const match = buttons.find((b) => b.dataset.value === v) || buttons[0];
    value = match.dataset.value;
    buttons.forEach((b) => b.classList.toggle('is-active', b === match));
  };
  buttons.forEach((b) => b.addEventListener('click', () => set(b.dataset.value)));
  set(value);
  return { get: () => value, set };
}

const typeSeg = makeSegmented($('seg-type'));
const toneSeg = makeSegmented($('seg-tone'));

// --- View state -----------------------------------------------------------

function showState(state) {
  stageInput.classList.toggle('hidden', state !== 'input');
  stageLoading.classList.toggle('hidden', state !== 'loading');
  stageResult.classList.toggle('hidden', state !== 'result');
  controls.classList.toggle('hidden', state === 'result');
  resultBar.classList.toggle('hidden', state !== 'result');
}

function setNotice(text, isError) {
  notice.textContent = text || '';
  notice.classList.toggle('hidden', !text);
  notice.classList.toggle('error', !!isError);
}

// --- Improve flow ---------------------------------------------------------

$('btn-improve').addEventListener('click', async () => {
  const text = stageInput.value.trim();
  if (!text) {
    setNotice('Escribe o pega primero el mensaje que quieres mejorar.', true);
    stageInput.focus();
    return;
  }
  setNotice('');
  showState('loading');

  const res = await window.api.improveMessage({
    text,
    type: typeSeg.get(),
    tone: toneSeg.get(),
  });

  if (res.ok) {
    resultText.textContent = res.result;
    resetCopyHint();
    showState('result');
  } else {
    showState('input');
    setNotice(res.message, true);
    if (res.code === 'missing_key' || res.code === 'invalid_key') {
      window.api.openSettings();
    }
  }
});

$('btn-back').addEventListener('click', () => {
  setNotice('');
  showState('input');
  stageInput.focus();
});

// --- Select-to-copy -------------------------------------------------------

function resetCopyHint() {
  copyHint.textContent = 'Selecciona el texto para copiarlo';
  copyHint.classList.remove('copied');
}

resultText.addEventListener('mouseup', async () => {
  const selected = (window.getSelection()?.toString() || '').trim();
  if (!selected) return;
  await window.api.copyText(selected);
  copyHint.textContent = '✓ Copiado al portapapeles';
  copyHint.classList.add('copied');
});

// --- Header actions -------------------------------------------------------

$('btn-settings').addEventListener('click', () => window.api.openSettings());
$('btn-close').addEventListener('click', () => window.api.hidePanel());

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') window.api.hidePanel();
});

window.addEventListener('focus', () => {
  if (!stageInput.classList.contains('hidden')) stageInput.focus();
});

// --- Defaults / settings sync --------------------------------------------

function applyDefaults(s) {
  if (s.defaultType) typeSeg.set(s.defaultType);
  if (s.defaultTone) toneSeg.set(s.defaultTone);
}

window.api.onSettingsSaved((s) => {
  applyDefaults(s);
  if (s.apiKey === '__set__') setNotice('');
});

(async function init() {
  const s = await window.api.getSettings();
  applyDefaults(s);
  if (!s.apiKey) {
    setNotice('Para empezar, agrega tu clave de OpenAI en Ajustes (arriba a la derecha).');
  }
})();
