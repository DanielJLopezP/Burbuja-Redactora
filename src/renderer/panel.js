'use strict';

const $ = (id) => document.getElementById(id);

const viewEditor = $('view-editor');
const viewSettings = $('view-settings');

function showView(view) {
  const settings = view === 'settings';
  viewSettings.classList.toggle('hidden', !settings);
  viewEditor.classList.toggle('hidden', settings);
  if (settings) loadSettingsForm();
}

function setStatus(el, text, cls) {
  el.textContent = text;
  el.className = cls || '';
  el.classList.toggle('hidden', !text);
}

// --- Editor view ---

$('btn-improve').addEventListener('click', async () => {
  const text = $('input-text').value.trim();
  if (!text) {
    setStatus($('status'), 'Pega primero el mensaje que quieres mejorar.', 'error');
    return;
  }
  const btn = $('btn-improve');
  btn.disabled = true;
  setStatus($('status'), 'Mejorando tu mensaje…', 'info');
  $('result-box').classList.add('hidden');

  const res = await window.api.improveMessage({
    text,
    type: $('select-type').value,
    tone: $('select-tone').value,
  });

  btn.disabled = false;
  if (res.ok) {
    setStatus($('status'), '', '');
    $('result-text').textContent = res.result;
    $('result-box').classList.remove('hidden');
  } else {
    setStatus($('status'), res.message, 'error');
    if (res.code === 'missing_key' || res.code === 'invalid_key') showView('settings');
  }
});

$('btn-copy').addEventListener('click', async () => {
  await window.api.copyText($('result-text').textContent);
  const btn = $('btn-copy');
  btn.textContent = '¡Copiado!';
  setTimeout(() => { btn.textContent = 'Copiar'; }, 1500);
});

$('btn-settings').addEventListener('click', () => showView('settings'));
$('btn-close').addEventListener('click', () => window.api.hidePanel());

// --- Settings view ---

async function loadSettingsForm() {
  const s = await window.api.getSettings();
  $('input-apikey').value = s.apiKey;
  $('input-model').value = s.model;
  $('select-default-type').value = s.defaultType;
  $('select-default-tone').value = s.defaultTone;
}

$('btn-save').addEventListener('click', async () => {
  const saved = await window.api.saveSettings({
    apiKey: $('input-apikey').value.trim(),
    model: $('input-model').value.trim() || 'gpt-4o-mini',
    defaultType: $('select-default-type').value,
    defaultTone: $('select-default-tone').value,
  });
  $('select-type').value = saved.defaultType;
  $('select-tone').value = saved.defaultTone;
  setStatus($('settings-status'), 'Guardado ✓', 'ok');
  setTimeout(() => {
    setStatus($('settings-status'), '', '');
    showView('editor');
  }, 900);
});

$('btn-back').addEventListener('click', () => showView('editor'));

// --- Global ---

window.api.onShowView((view) => showView(view));

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') window.api.hidePanel();
});

window.addEventListener('focus', () => {
  if (!viewEditor.classList.contains('hidden')) $('input-text').focus();
});

(async function init() {
  const s = await window.api.getSettings();
  $('select-type').value = s.defaultType;
  $('select-tone').value = s.defaultTone;
  if (!s.apiKey) {
    setStatus($('status'), 'Para empezar, configura tu API key en los ajustes (⚙).', 'info');
  }
})();
