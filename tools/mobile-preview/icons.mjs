// Reproduce the three icon sizes with the game's own Purple medallion.
// Run manually with node tools/mobile-preview/icons.mjs, never in the game
// build. No Mixamo portrait, production assets or remote sources are read.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';

const source = readFileSync(new URL('../../public/ui/purple.webp', import.meta.url));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-background-networking'] });
try {
  const page = await browser.newPage();
  const icons = await page.evaluate(async source => {
    const img = new Image();
    img.src = 'data:image/webp;base64,' + source;
    await img.decode();
    return [180, 192, 512].map(size => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.fillStyle = '#100c22';
      ctx.fillRect(0, 0, size, size);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, size, size);
      return [size, canvas.toDataURL('image/png').split(',')[1]];
    });
  }, source.toString('base64'));
  for (const [size, data] of icons) {
    const name = size === 180 ? 'apple-touch-icon.png' : 'icon-' + size + '.png';
    writeFileSync(new URL(name, import.meta.url), Buffer.from(data, 'base64'));
  }
} finally { await browser.close(); }
