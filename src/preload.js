'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Editor panel
  improveMessage: (payload) => ipcRenderer.invoke('improve-message', payload),
  copyText: (text) => ipcRenderer.invoke('copy-text', text),
  hidePanel: () => ipcRenderer.send('hide-panel'),
  openSettings: () => ipcRenderer.send('open-settings'),
  onSettingsSaved: (cb) => ipcRenderer.on('settings-saved', (_e, data) => cb(data)),

  // Settings window
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  closeSettings: () => ipcRenderer.send('close-settings'),
  getAppInfo: () => ipcRenderer.invoke('get-app-info'),

  // Bubble
  bubbleClick: () => ipcRenderer.send('bubble-click'),
  bubbleMove: (x, y) => ipcRenderer.send('bubble-move', x, y),
  bubbleMenu: () => ipcRenderer.send('bubble-menu'),
});
