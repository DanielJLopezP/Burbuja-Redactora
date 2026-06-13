'use strict';

// Rasterizes build/icon.svg into the multi-size build/icon.ico (Windows)
// and a 256px build/icon.png (Mac/Linux). Run via `npm run make-icon`.

const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const pngToIcoModule = require('png-to-ico');
const pngToIco = typeof pngToIcoModule === 'function' ? pngToIcoModule : pngToIcoModule.default;

const buildDir = path.join(__dirname, '..', 'build');
const svgPath = path.join(buildDir, 'icon.svg');

async function main() {
  const svg = fs.readFileSync(svgPath);
  const sizes = [256, 128, 64, 48, 32, 16];

  const pngBuffers = await Promise.all(
    sizes.map((size) => sharp(svg, { density: 384 }).resize(size, size).png().toBuffer())
  );

  const ico = await pngToIco(pngBuffers);
  fs.writeFileSync(path.join(buildDir, 'icon.ico'), ico);

  await sharp(svg, { density: 384 }).resize(256, 256).png().toFile(path.join(buildDir, 'icon.png'));

  console.log('Generated build/icon.ico and build/icon.png');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
