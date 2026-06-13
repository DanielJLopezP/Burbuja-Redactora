'use strict';

const { app, BrowserWindow, ipcMain, Menu, screen, clipboard, safeStorage } = require('electron');
const path = require('node:path');
const { loadSettings, saveSettings } = require('./settings');
const { buildSystemPrompt } = require('./prompt');
const { improveMessage } = require('./openai');
const { encryptApiKey, decryptApiKey } = require('./secure');

const BUBBLE_SIZE = 72;
const PANEL_W = 400;
const PANEL_H = 560;
const SETTINGS_W = 540;
const SETTINGS_H = 680;
const GAP = 14;

let bubbleWin = null;
let panelWin = null;
let settingsWin = null;
let panelHiddenAt = 0;

const settingsPath = () => path.join(app.getPath('userData'), 'settings.json');

// --- Settings with transparent API-key encryption -------------------------

function readSettings() {
  const s = loadSettings(settingsPath());
  s.apiKey = decryptApiKey(s.apiKey, safeStorage);
  return s;
}

function writeSettings(incoming) {
  const toStore = { ...incoming };
  if (typeof incoming.apiKey === 'string') {
    toStore.apiKey = encryptApiKey(incoming.apiKey, safeStorage);
  }
  saveSettings(settingsPath(), toStore);
  return readSettings();
}

// --- Windows --------------------------------------------------------------

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

// This is a tiny utility UI; software compositing is plenty and avoids spawning
// a separate GPU process, lowering the process count and memory footprint.
app.disableHardwareAcceleration();

const CREATIVITY_TEMP = { baja: 0.2, media: 0.6, alta: 0.9 };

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
    // The bubble must never take keyboard focus: it only needs mouse events,
    // and stealing focus prevents the panel from receiving Escape/blur.
    focusable: false,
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
    // Don't auto-hide while the settings window is the one taking focus.
    if (panelWin.isVisible() && !(settingsWin && settingsWin.isVisible())) {
      panelHiddenAt = Date.now();
      panelWin.hide();
    }
  });
  panelWin.on('closed', () => { panelWin = null; });
}

function createSettings() {
  settingsWin = new BrowserWindow({
    width: SETTINGS_W,
    height: SETTINGS_H,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js') },
  });
  settingsWin.setMenu(null);
  settingsWin.loadFile(path.join(__dirname, '..', 'renderer', 'settings.html'));
  settingsWin.on('closed', () => { settingsWin = null; });
}

function positionPanel() {
  const [bx, by] = bubbleWin.getPosition();
  const wa = screen.getDisplayMatching(bubbleWin.getBounds()).workArea;
  let x = bx - PANEL_W - GAP;
  if (x < wa.x) x = bx + BUBBLE_SIZE + GAP;
  x = Math.min(Math.max(x, wa.x), wa.x + wa.width - PANEL_W);
  const y = Math.min(Math.max(by, wa.y), wa.y + wa.height - PANEL_H);
  panelWin.setPosition(Math.round(x), Math.round(y));
}

function showPanel() {
  if (!panelWin) createPanel();
  positionPanel();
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

function showSettings() {
  if (!settingsWin) createSettings();
  if (panelWin && panelWin.isVisible()) panelWin.hide();
  settingsWin.center();
  settingsWin.show();
  settingsWin.focus();
}

// --- App lifecycle --------------------------------------------------------

app.whenReady().then(() => {
  // Only the bubble exists at startup; the panel is created on first use to
  // keep the idle process/memory footprint low.
  createBubble();

  ipcMain.on('bubble-click', togglePanel);

  ipcMain.on('bubble-move', (_e, x, y) => {
    if (bubbleWin) bubbleWin.setPosition(Math.round(x), Math.round(y));
  });

  ipcMain.on('bubble-menu', () => {
    Menu.buildFromTemplate([
      { label: 'Ajustes', click: showSettings },
      { type: 'separator' },
      { label: 'Salir', click: () => app.quit() },
    ]).popup({ window: bubbleWin });
  });

  ipcMain.on('open-settings', showSettings);

  ipcMain.on('close-settings', () => {
    if (settingsWin) settingsWin.hide();
  });

  ipcMain.on('hide-panel', () => {
    if (panelWin && panelWin.isVisible()) {
      panelHiddenAt = Date.now();
      panelWin.hide();
    }
  });

  ipcMain.handle('get-settings', () => readSettings());

  ipcMain.handle('save-settings', (_e, settings) => {
    const saved = writeSettings(settings);
    // Let the panel refresh its default type/tone without the key.
    if (panelWin && !panelWin.isDestroyed()) {
      panelWin.webContents.send('settings-saved', { ...saved, apiKey: saved.apiKey ? '__set__' : '' });
    }
    return saved;
  });

  ipcMain.handle('copy-text', (_e, text) => {
    clipboard.writeText(String(text));
    return true;
  });

  ipcMain.handle('get-app-info', () => ({
    version: app.getVersion(),
    creator: 'Danimex',
    name: app.getName(),
  }));

  ipcMain.handle('improve-message', async (_e, { text, type, tone }) => {
    const settings = readSettings();
    return improveMessage({
      apiKey: settings.apiKey,
      model: settings.model,
      temperature: CREATIVITY_TEMP[settings.creativity] ?? CREATIVITY_TEMP.media,
      systemPrompt: buildSystemPrompt({
        type,
        tone,
        persona: settings.persona,
        customPrompt: settings.customPrompt,
        examples: settings.examples,
        length: settings.length,
        language: settings.language,
        noInvent: settings.noInvent,
      }),
      text,
    });
  });
});

app.on('window-all-closed', () => app.quit());
