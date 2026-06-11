'use strict';

// Renders the app icon (same gradient circle + pencil as src/renderer/bubble.html)
// with Electron offscreen rendering and writes build/icon.png and build/icon.ico.
// Run with: npx electron scripts/generate-icon.js

const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const SIZE = 256;

const html = `<!DOCTYPE html>
<html>
<head>
<style>
  html, body { margin: 0; padding: 0; width: ${SIZE}px; height: ${SIZE}px; background: transparent; overflow: hidden; }
  #bubble {
    width: 240px; height: 240px; margin: 8px; border-radius: 50%;
    background: linear-gradient(135deg, #6d5dfc, #4a90e2);
    display: flex; align-items: center; justify-content: center;
  }
  #bubble svg { width: 112px; height: 112px; fill: #fff; }
</style>
</head>
<body>
  <div id="bubble">
    <svg viewBox="0 0 24 24">
      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
    </svg>
  </div>
</body>
</html>`;

// ICO container with a single 256x256 PNG-compressed entry (valid since Vista).
function pngToIco(png) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: 1 = icon
  header.writeUInt16LE(1, 4); // image count
  const entry = Buffer.alloc(16);
  entry.writeUInt8(0, 0); // width: 0 means 256
  entry.writeUInt8(0, 1); // height: 0 means 256
  entry.writeUInt8(0, 2); // palette size
  entry.writeUInt8(0, 3); // reserved
  entry.writeUInt16LE(1, 4); // color planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(header.length + entry.length, 12); // data offset
  return Buffer.concat([header, entry, png]);
}

app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: SIZE,
    height: SIZE,
    show: false,
    frame: false,
    transparent: true,
    webPreferences: { offscreen: true },
  });
  // capturePage can flatten transparency; the offscreen paint event keeps alpha.
  // Paint images are only safe to use inside the handler, so snapshot to PNG there.
  let png = null;
  let cornerAlpha = null;
  let centerPixel = null;
  let size = null;
  win.webContents.on('paint', (_e, _dirty, img) => {
    let icon = img;
    const s = icon.getSize();
    if (s.width === 0) return;
    if (s.width !== SIZE) icon = icon.resize({ width: SIZE, height: SIZE });
    const bitmap = icon.toBitmap(); // BGRA
    cornerAlpha = bitmap[3];
    const center = (SIZE / 2) * SIZE * 4 + (SIZE / 2) * 4;
    centerPixel = [bitmap[center + 2], bitmap[center + 1], bitmap[center]];
    png = icon.toPNG();
    size = icon.getSize();
  });

  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  win.webContents.invalidate();
  await new Promise((r) => setTimeout(r, 1500));

  if (!png) {
    console.error('No non-empty paint frame received');
    app.exit(1);
    return;
  }
  const outDir = path.join(__dirname, '..', 'build');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'icon.png'), png);
  fs.writeFileSync(path.join(outDir, 'icon.ico'), pngToIco(png));

  console.log(JSON.stringify({ size, cornerAlpha, centerPixelRGB: centerPixel }));
  app.quit();
});
