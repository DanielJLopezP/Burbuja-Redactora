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
