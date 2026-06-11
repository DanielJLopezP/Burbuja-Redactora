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
  const y = Math.min(Math.max(by, wa.y), wa.y + wa.height - PANEL_H);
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
