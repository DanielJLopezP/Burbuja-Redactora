# Burbuja Redactora Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Electron desktop app with a floating always-on-top bubble that opens a panel to improve message writing via the OpenAI API, with settings for API key, model, message type (correo/whatsapp/otro) and tone (formal/informal).

**Architecture:** Two frameless transparent BrowserWindows (bubble + panel). Main process owns settings persistence (JSON in userData), the OpenAI HTTP call, and window choreography; renderers talk to it through a contextBridge preload. Pure logic (prompt building, settings I/O, API error mapping) lives in standalone CommonJS modules tested with `node:test`.

**Tech Stack:** Electron, electron-builder (NSIS/Windows), Node built-in `fetch` and `node:test`. No runtime npm dependencies.

**Spec:** `docs/superpowers/specs/2026-06-11-burbuja-redactora-design.md`

## File structure

```
package.json                  — scripts, electron-builder config
.gitignore
src/main/main.js              — app lifecycle, windows, IPC, context menu
src/main/prompt.js            — buildSystemPrompt(type, tone)  [pure, tested]
src/main/settings.js          — loadSettings/saveSettings(filePath) [tested]
src/main/openai.js            — improveMessage() + error mapping [tested]
src/preload.js                — contextBridge API for both renderers
src/renderer/bubble.html      — bubble UI (drag + click + right-click)
src/renderer/panel.html       — panel markup (editor view + settings view)
src/renderer/panel.css        — panel styles
src/renderer/panel.js         — panel behavior
test/prompt.test.js
test/settings.test.js
test/openai.test.js
README.md
```

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`, `.gitignore`

- [ ] **Step 1: Write `.gitignore`**

```
node_modules/
dist/
*.log
```

- [ ] **Step 2: Write `package.json`**

```json
{
  "name": "burbuja-redactora",
  "version": "1.0.0",
  "description": "Burbuja flotante que mejora la redacción de tus mensajes con IA",
  "main": "src/main/main.js",
  "license": "MIT",
  "scripts": {
    "start": "electron .",
    "test": "node --test test/",
    "dist": "electron-builder --win"
  },
  "build": {
    "appId": "com.daniel.burbuja-redactora",
    "productName": "Burbuja Redactora",
    "files": ["src/**/*", "package.json"],
    "win": { "target": "nsis" },
    "nsis": {
      "oneClick": true,
      "perMachine": false,
      "deleteAppDataOnUninstall": false
    }
  }
}
```

- [ ] **Step 3: Install dev dependencies**

Run: `npm install --save-dev electron@latest electron-builder@latest`
Expected: `node_modules` created, `devDependencies` added to package.json, exit 0.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json .gitignore
git commit -m "chore: scaffold Electron project"
```

---

### Task 2: Prompt builder (`src/main/prompt.js`)

**Files:**
- Create: `src/main/prompt.js`
- Test: `test/prompt.test.js`

- [ ] **Step 1: Write the failing tests**

```js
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test test/prompt.test.js`
Expected: FAIL — `Cannot find module '../src/main/prompt'`

- [ ] **Step 3: Implement `src/main/prompt.js`**

```js
'use strict';

const MESSAGE_TYPES = {
  correo: {
    label: 'Correo',
    instruction:
      'El mensaje es un correo electrónico. Dale estructura de correo: un saludo apropiado, ' +
      'párrafos claros y una despedida adecuada. Asunto solo si el texto original lo incluye.',
  },
  whatsapp: {
    label: 'WhatsApp',
    instruction:
      'El mensaje es para WhatsApp. Hazlo breve, natural y directo, como se escribe en mensajería ' +
      'instantánea. Sin saludos ni despedidas largas. Puedes conservar emojis si el original los usa.',
  },
  otro: {
    label: 'Otro',
    instruction: 'Es un mensaje general. Mantén un formato similar al del texto original.',
  },
};

const TONES = {
  formal: {
    label: 'Formal',
    instruction:
      'Usa un tono formal y profesional: trato de usted cuando corresponda, vocabulario cuidado, sin coloquialismos.',
  },
  informal: {
    label: 'Informal',
    instruction:
      'Usa un tono informal y cercano: trato de tú, lenguaje natural y amigable, sin sonar acartonado.',
  },
};

function buildSystemPrompt(type, tone) {
  const typeDef = MESSAGE_TYPES[type] || MESSAGE_TYPES.otro;
  const toneDef = TONES[tone] || TONES.formal;
  return [
    'Eres un asistente experto en redacción. El usuario te dará un mensaje y tu trabajo es mejorar su',
    'redacción: corrige ortografía y gramática, mejora la claridad y el flujo, y conserva el significado',
    'y el idioma original del mensaje.',
    typeDef.instruction,
    toneDef.instruction,
    'Responde únicamente el texto mejorado, sin explicaciones, sin comillas y sin comentarios adicionales.',
  ].join(' ');
}

module.exports = { buildSystemPrompt, MESSAGE_TYPES, TONES };
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test test/prompt.test.js`
Expected: all 6 PASS

- [ ] **Step 5: Commit**

```bash
git add src/main/prompt.js test/prompt.test.js
git commit -m "feat: system prompt builder for message type and tone"
```

---

### Task 3: Settings persistence (`src/main/settings.js`)

**Files:**
- Create: `src/main/settings.js`
- Test: `test/settings.test.js`

Settings functions take an explicit `filePath` so tests never touch Electron's userData.

- [ ] **Step 1: Write the failing tests**

```js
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test test/settings.test.js`
Expected: FAIL — `Cannot find module '../src/main/settings'`

- [ ] **Step 3: Implement `src/main/settings.js`**

```js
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test test/settings.test.js`
Expected: all 5 PASS

- [ ] **Step 5: Commit**

```bash
git add src/main/settings.js test/settings.test.js
git commit -m "feat: local settings persistence with defaults"
```

---

### Task 4: OpenAI client (`src/main/openai.js`)

**Files:**
- Create: `src/main/openai.js`
- Test: `test/openai.test.js`

`improveMessage` accepts an injectable `fetchImpl` so tests need no network. It returns `{ ok: true, result }` or `{ ok: false, code, message }` — never throws.

- [ ] **Step 1: Write the failing tests**

```js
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test test/openai.test.js`
Expected: FAIL — `Cannot find module '../src/main/openai'`

- [ ] **Step 3: Implement `src/main/openai.js`**

```js
'use strict';

const API_URL = 'https://api.openai.com/v1/chat/completions';
const TIMEOUT_MS = 60000;

async function improveMessage({ apiKey, model, systemPrompt, text, fetchImpl = fetch }) {
  if (!apiKey || !apiKey.trim()) {
    return {
      ok: false,
      code: 'missing_key',
      message: 'No hay API key configurada. Abre los ajustes (⚙) y pega tu clave de OpenAI.',
    };
  }

  let res;
  try {
    res = await fetchImpl(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: text },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return {
      ok: false,
      code: 'network',
      message: 'No se pudo conectar con OpenAI. Revisa tu conexión a internet e inténtalo de nuevo.',
    };
  }

  let data = {};
  try { data = await res.json(); } catch { /* handled below */ }

  if (!res.ok) {
    if (res.status === 401) {
      return { ok: false, code: 'invalid_key', message: 'La API key no es válida. Revísala en los ajustes (⚙).' };
    }
    if (res.status === 429) {
      return { ok: false, code: 'rate_limit', message: 'Límite de uso alcanzado o sin crédito en tu cuenta de OpenAI. Espera un momento o revisa tu plan.' };
    }
    const detail = data && data.error && data.error.message ? ` (${data.error.message})` : '';
    return { ok: false, code: 'api_error', message: `OpenAI devolvió un error${detail}.` };
  }

  const content = data && data.choices && data.choices[0]
    && data.choices[0].message && data.choices[0].message.content;
  if (typeof content !== 'string' || !content.trim()) {
    return { ok: false, code: 'api_error', message: 'OpenAI devolvió una respuesta vacía o inesperada. Inténtalo de nuevo.' };
  }
  return { ok: true, result: content.trim() };
}

module.exports = { improveMessage };
```

- [ ] **Step 4: Run all tests to verify they pass**

Run: `node --test test/`
Expected: prompt (6) + settings (5) + openai (7) all PASS

- [ ] **Step 5: Commit**

```bash
git add src/main/openai.js test/openai.test.js
git commit -m "feat: OpenAI client with friendly error mapping"
```

---

### Task 5: Preload bridge (`src/preload.js`)

**Files:**
- Create: `src/preload.js`

- [ ] **Step 1: Write `src/preload.js`**

```js
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Panel
  improveMessage: (payload) => ipcRenderer.invoke('improve-message', payload),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  copyText: (text) => ipcRenderer.invoke('copy-text', text),
  hidePanel: () => ipcRenderer.send('hide-panel'),
  onShowView: (cb) => ipcRenderer.on('show-view', (_e, view) => cb(view)),
  // Bubble
  bubbleClick: () => ipcRenderer.send('bubble-click'),
  bubbleMove: (x, y) => ipcRenderer.send('bubble-move', x, y),
  bubbleMenu: () => ipcRenderer.send('bubble-menu'),
});
```

- [ ] **Step 2: Commit**

```bash
git add src/preload.js
git commit -m "feat: preload bridge for bubble and panel"
```

---

### Task 6: Main process (`src/main/main.js`)

**Files:**
- Create: `src/main/main.js`

Key behaviors: bubble window (transparent, always-on-top, no taskbar), panel toggling with re-open guard (blur-hide vs bubble-click race), panel positioned beside the bubble and clamped to the work area, right-click menu (Ajustes/Salir), IPC handlers delegating to the tested modules.

- [ ] **Step 1: Write `src/main/main.js`**

```js
'use strict';

const { app, BrowserWindow, ipcMain, Menu, screen, clipboard } = require('electron');
const path = require('node:path');
const { loadSettings, saveSettings } = require('./settings');
const { buildSystemPrompt } = require('./prompt');
const { improveMessage } = require('./openai');

const BUBBLE_SIZE = 72;
const PANEL_W = 390;
const PANEL_H = 580;
const GAP = 12;

let bubbleWin = null;
let panelWin = null;
let panelHiddenAt = 0;

const settingsPath = () => path.join(app.getPath('userData'), 'settings.json');

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

function createBubble() {
  bubbleWin = new BrowserWindow({
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js') },
  });
  bubbleWin.setAlwaysOnTop(true, 'screen-saver');
  bubbleWin.setMenu(null);
  const wa = screen.getPrimaryDisplay().workArea;
  bubbleWin.setPosition(
    wa.x + wa.width - BUBBLE_SIZE - 16,
    wa.y + Math.round(wa.height / 2 - BUBBLE_SIZE / 2)
  );
  bubbleWin.loadFile(path.join(__dirname, '..', 'renderer', 'bubble.html'));
  bubbleWin.on('closed', () => app.quit());
}

function createPanel() {
  panelWin = new BrowserWindow({
    width: PANEL_W,
    height: PANEL_H,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js') },
  });
  panelWin.setMenu(null);
  panelWin.loadFile(path.join(__dirname, '..', 'renderer', 'panel.html'));
  panelWin.on('blur', () => {
    if (panelWin.isVisible()) {
      panelHiddenAt = Date.now();
      panelWin.hide();
    }
  });
  panelWin.on('closed', () => { panelWin = null; });
}

function positionPanel() {
  const [bx, by] = bubbleWin.getPosition();
  const wa = screen.getDisplayMatching(bubbleWin.getBounds()).workArea;
  let x = bx - PANEL_W - GAP;
  if (x < wa.x) x = bx + BUBBLE_SIZE + GAP;
  x = Math.min(Math.max(x, wa.x), wa.x + wa.width - PANEL_W);
  let y = Math.min(Math.max(by, wa.y), wa.y + wa.height - PANEL_H);
  panelWin.setPosition(Math.round(x), Math.round(y));
}

function showPanel(view) {
  if (!panelWin) createPanel();
  positionPanel();
  if (view) panelWin.webContents.send('show-view', view);
  panelWin.show();
  panelWin.focus();
}

function togglePanel() {
  // If the panel was hidden by blur a moment ago, this same click caused it: stay hidden.
  if (Date.now() - panelHiddenAt < 300) return;
  if (panelWin && panelWin.isVisible()) {
    panelWin.hide();
    return;
  }
  showPanel();
}

app.whenReady().then(() => {
  createBubble();
  createPanel();

  ipcMain.on('bubble-click', togglePanel);

  ipcMain.on('bubble-move', (_e, x, y) => {
    if (bubbleWin) bubbleWin.setPosition(Math.round(x), Math.round(y));
  });

  ipcMain.on('bubble-menu', () => {
    Menu.buildFromTemplate([
      { label: 'Ajustes', click: () => showPanel('settings') },
      { type: 'separator' },
      { label: 'Salir', click: () => app.quit() },
    ]).popup({ window: bubbleWin });
  });

  ipcMain.on('hide-panel', () => {
    if (panelWin && panelWin.isVisible()) {
      panelHiddenAt = Date.now();
      panelWin.hide();
    }
  });

  ipcMain.handle('get-settings', () => loadSettings(settingsPath()));

  ipcMain.handle('save-settings', (_e, settings) => saveSettings(settingsPath(), settings));

  ipcMain.handle('copy-text', (_e, text) => {
    clipboard.writeText(String(text));
    return true;
  });

  ipcMain.handle('improve-message', async (_e, { text, type, tone }) => {
    const settings = loadSettings(settingsPath());
    return improveMessage({
      apiKey: settings.apiKey,
      model: settings.model,
      systemPrompt: buildSystemPrompt(type, tone),
      text,
    });
  });
});

app.on('window-all-closed', () => app.quit());
```

- [ ] **Step 2: Commit**

```bash
git add src/main/main.js
git commit -m "feat: main process with bubble/panel windows and IPC"
```

---

### Task 7: Bubble renderer (`src/renderer/bubble.html`)

**Files:**
- Create: `src/renderer/bubble.html`

Single self-contained file (markup + style + script). Manual drag: on mousedown record the cursor offset inside the window; on mousemove send the new window origin (`screenX - offset`). If total movement stays under 6 px it is a click → toggle panel. Right-click opens the context menu.

- [ ] **Step 1: Write `src/renderer/bubble.html`**

```html
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<title>Burbuja</title>
<style>
  html, body {
    margin: 0; padding: 0; background: transparent; overflow: hidden;
    width: 100%; height: 100%; user-select: none;
  }
  #bubble {
    width: 60px; height: 60px; margin: 6px; border-radius: 50%;
    background: linear-gradient(135deg, #6d5dfc, #4a90e2);
    box-shadow: 0 4px 14px rgba(20, 20, 60, 0.45);
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; transition: transform 0.12s ease;
  }
  #bubble:hover { transform: scale(1.08); }
  #bubble svg { width: 28px; height: 28px; fill: #fff; pointer-events: none; }
</style>
</head>
<body>
  <div id="bubble" title="Mejorar redacción">
    <svg viewBox="0 0 24 24">
      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
    </svg>
  </div>
<script>
  const bubble = document.getElementById('bubble');
  let dragging = false;
  let moved = 0;
  let offsetX = 0;
  let offsetY = 0;

  bubble.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    moved = 0;
    offsetX = e.clientX;
    offsetY = e.clientY;
  });

  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    moved += Math.abs(e.movementX) + Math.abs(e.movementY);
    window.api.bubbleMove(e.screenX - offsetX, e.screenY - offsetY);
  });

  window.addEventListener('mouseup', (e) => {
    if (!dragging || e.button !== 0) return;
    dragging = false;
    if (moved < 6) window.api.bubbleClick();
  });

  window.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    window.api.bubbleMenu();
  });
</script>
</body>
</html>
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/bubble.html
git commit -m "feat: draggable floating bubble UI"
```

---

### Task 8: Panel renderer (`src/renderer/panel.html`, `panel.css`, `panel.js`)

**Files:**
- Create: `src/renderer/panel.html`, `src/renderer/panel.css`, `src/renderer/panel.js`

Two views inside one window: `#view-editor` (textarea, tipo/tono, Mejorar, resultado, Copiar) and `#view-settings` (API key, modelo, valores por defecto, Guardar). `.hidden` toggles between them. Esc hides the panel.

- [ ] **Step 1: Write `src/renderer/panel.html`**

```html
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<title>Burbuja Redactora</title>
<link rel="stylesheet" href="panel.css" />
</head>
<body>
<div id="card">

  <section id="view-editor">
    <header>
      <h1>Mejorar redacción</h1>
      <div class="header-buttons">
        <button id="btn-settings" class="icon-btn" title="Ajustes">⚙</button>
        <button id="btn-close" class="icon-btn" title="Cerrar">✕</button>
      </div>
    </header>

    <textarea id="input-text" placeholder="Pega aquí tu mensaje…" spellcheck="false"></textarea>

    <div class="row">
      <label>Tipo
        <select id="select-type">
          <option value="correo">Correo</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="otro">Otro</option>
        </select>
      </label>
      <label>Tono
        <select id="select-tone">
          <option value="formal">Formal</option>
          <option value="informal">Informal</option>
        </select>
      </label>
    </div>

    <button id="btn-improve" class="primary">✨ Mejorar</button>
    <p id="status" class="hidden"></p>

    <div id="result-box" class="hidden">
      <div id="result-text"></div>
      <button id="btn-copy" class="secondary">Copiar</button>
    </div>
  </section>

  <section id="view-settings" class="hidden">
    <header>
      <h1>Ajustes</h1>
      <div class="header-buttons">
        <button id="btn-back" class="icon-btn" title="Volver">←</button>
      </div>
    </header>

    <label class="field">API key de OpenAI
      <input id="input-apikey" type="password" placeholder="sk-…" spellcheck="false" />
    </label>
    <label class="field">Modelo
      <input id="input-model" type="text" spellcheck="false" />
    </label>
    <div class="row">
      <label>Tipo por defecto
        <select id="select-default-type">
          <option value="correo">Correo</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="otro">Otro</option>
        </select>
      </label>
      <label>Tono por defecto
        <select id="select-default-tone">
          <option value="formal">Formal</option>
          <option value="informal">Informal</option>
        </select>
      </label>
    </div>

    <button id="btn-save" class="primary">Guardar</button>
    <p id="settings-status" class="hidden"></p>
    <p class="hint">Tu clave se guarda solo en esta computadora.</p>
  </section>

</div>
<script src="panel.js"></script>
</body>
</html>
```

- [ ] **Step 2: Write `src/renderer/panel.css`**

```css
* { box-sizing: border-box; }

html, body {
  margin: 0; padding: 0; background: transparent;
  font-family: "Segoe UI", system-ui, sans-serif;
  width: 100%; height: 100%;
}

#card {
  display: flex; flex-direction: column;
  width: 100%; height: 100%;
  background: #1e1f2b;
  color: #e8e8f0;
  border-radius: 14px;
  border: 1px solid #34364a;
  padding: 16px;
  overflow: hidden;
}

section { display: flex; flex-direction: column; gap: 10px; height: 100%; }

header { display: flex; align-items: center; justify-content: space-between; }
h1 { font-size: 15px; margin: 0; font-weight: 600; }
.header-buttons { display: flex; gap: 6px; }

.icon-btn {
  background: transparent; border: none; color: #9a9ab0;
  font-size: 14px; cursor: pointer; padding: 4px 6px; border-radius: 6px;
}
.icon-btn:hover { background: #2c2e3f; color: #fff; }

textarea {
  flex: 1; min-height: 110px; resize: none;
  background: #14151d; color: #e8e8f0;
  border: 1px solid #34364a; border-radius: 10px;
  padding: 10px; font-size: 13px; font-family: inherit;
}
textarea:focus, input:focus, select:focus { outline: 1px solid #6d5dfc; }

.row { display: flex; gap: 10px; }
.row label { flex: 1; display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #9a9ab0; }

select, input {
  background: #14151d; color: #e8e8f0;
  border: 1px solid #34364a; border-radius: 8px;
  padding: 7px 8px; font-size: 13px; font-family: inherit; width: 100%;
}

.primary {
  background: linear-gradient(135deg, #6d5dfc, #4a90e2);
  color: #fff; border: none; border-radius: 10px;
  padding: 10px; font-size: 14px; font-weight: 600; cursor: pointer;
}
.primary:hover { filter: brightness(1.1); }
.primary:disabled { opacity: 0.55; cursor: wait; }

.secondary {
  background: #2c2e3f; color: #e8e8f0; border: 1px solid #34364a;
  border-radius: 8px; padding: 7px; font-size: 13px; cursor: pointer;
}
.secondary:hover { background: #383b52; }

#status { font-size: 12px; margin: 0; }
#status.error, #settings-status.error { color: #ff7b7b; }
#status.info, #settings-status.ok { color: #8fd694; }

#result-box {
  flex: 1; display: flex; flex-direction: column; gap: 8px; min-height: 0;
}
#result-text {
  flex: 1; overflow-y: auto; white-space: pre-wrap;
  background: #14151d; border: 1px solid #34364a; border-radius: 10px;
  padding: 10px; font-size: 13px;
}

.field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #9a9ab0; }
.hint { font-size: 11px; color: #6f7088; margin: 0; }
#settings-status { font-size: 12px; margin: 0; }

.hidden { display: none !important; }
```

- [ ] **Step 3: Write `src/renderer/panel.js`**

```js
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

(async function init() {
  const s = await window.api.getSettings();
  $('select-type').value = s.defaultType;
  $('select-tone').value = s.defaultTone;
  if (!s.apiKey) {
    setStatus($('status'), 'Para empezar, configura tu API key en los ajustes (⚙).', 'info');
  }
})();
```

- [ ] **Step 4: Commit**

```bash
git add src/renderer/panel.html src/renderer/panel.css src/renderer/panel.js
git commit -m "feat: panel UI with editor and settings views"
```

---

### Task 9: Manual verification

- [ ] **Step 1: Run unit tests**

Run: `node --test test/`
Expected: 18 tests PASS, exit 0.

- [ ] **Step 2: Launch the app**

Run: `npm start`
Verify:
- Bubble appears near the right edge, circular, on top of other windows, not in taskbar.
- Clicking the bubble opens the panel beside it; clicking again closes it.
- Dragging moves the bubble; releasing after a drag does NOT open the panel.
- Right-click on bubble shows "Ajustes / Salir"; Salir quits the app.
- Without an API key, "Mejorar" shows the missing-key message and jumps to settings.
- Saving settings persists across an app restart (`settings.json` in userData).
- With a valid key: paste text → Mejorar → result appears → Copiar puts it on the clipboard.
- Panel hides on blur and on Esc.

- [ ] **Step 3: Fix anything found, then commit fixes**

```bash
git add -A
git commit -m "fix: manual verification adjustments"
```

---

### Task 10: README + Windows installer

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write `README.md`**

```markdown
# Burbuja Redactora

Burbuja flotante para tu escritorio (Windows/Mac/Linux) que mejora la redacción
de tus mensajes con la API de OpenAI.

## Uso

1. Haz clic en la burbuja flotante.
2. Pega tu mensaje, elige **tipo** (Correo / WhatsApp / Otro) y **tono** (Formal / Informal).
3. Pulsa **✨ Mejorar** y luego **Copiar**.

Clic derecho en la burbuja: **Ajustes** y **Salir**. Arrastra la burbuja para moverla.

## Configuración

Abre los ajustes (⚙) y pega tu API key de OpenAI
(consíguela en https://platform.openai.com/api-keys).
La clave se guarda únicamente en tu computadora.

## Desarrollo

```bash
npm install        # instalar dependencias
npm test           # pruebas unitarias
npm start          # ejecutar la app
npm run dist       # generar instalador de Windows (carpeta dist/)
```
```

- [ ] **Step 2: Build the Windows installer**

Run: `npm run dist`
Expected: `dist/Burbuja Redactora Setup 1.0.0.exe` created. (A default-icon warning from electron-builder is OK.)

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: README and Windows installer build"
```
