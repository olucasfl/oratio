// Gera os PNG de public/brand/ a partir dos SVG (usa o Playwright já instalado).
// Uso: node scripts/brand/rasterize.mjs
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'brand');
// [svg, png, largura] — altura segue a proporção; fundo transparente quando o SVG não tem fundo
const jobs = [
  ['icons/app-icon.svg', 'png/app-icon-1024.png', 1024], ['icons/app-icon.svg', 'png/app-icon-512.png', 512],
  ['icons/app-icon.svg', 'png/app-icon-192.png', 192], ['icons/app-icon.svg', 'png/app-icon-180.png', 180],
  ['icons/app-icon-maskable.svg', 'png/app-icon-maskable-512.png', 512],
  ['icons/favicon.svg', 'png/favicon-32.png', 32], ['icons/favicon.svg', 'png/favicon-48.png', 48],
  ['icons/notification-mono.svg', 'png/notification-96.png', 96],
  ['icons/banner.svg', 'png/banner-1300.png', 1300], ['icons/og.svg', 'png/og-1200.png', 1200],
  ['symbol/symbol-gold.svg', 'png/symbol-gold-512.png', 512],
  ['symbol/symbol-gold-on-wine.svg', 'png/symbol-gold-on-wine-512.png', 512],
  ['lockup/horizontal-on-dark.svg', 'png/horizontal-on-dark-1200.png', 1200],
  ['lockup/horizontal-on-light.svg', 'png/horizontal-on-light-1200.png', 1200],
  ['lockup/horizontal-on-wine.svg', 'png/horizontal-on-wine-1200.png', 1200],
  ['lockup/vertical-on-dark.svg', 'png/vertical-on-dark-800.png', 800],
  ['lockup/vertical-on-light.svg', 'png/vertical-on-light-800.png', 800],
  ['lockup/vertical-on-wine.svg', 'png/vertical-on-wine-800.png', 800],
  ['wordmark/wordmark-gold.svg', 'png/wordmark-gold-1000.png', 1000],
  ['wordmark/wordmark-wine.svg', 'png/wordmark-wine-1000.png', 1000],
];
mkdirSync(join(root, 'png'), { recursive: true });
const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}); const pg = await b.newPage();
for (const [src, out, w] of jobs) {
  const svg = readFileSync(join(root, src), 'utf8');
  const vb = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  const h = Math.round(w * vb[3] / vb[2]);
  await pg.setViewportSize({ width: w, height: h });
  await pg.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${w}px;height:${h}px}</style>${svg}`);
  await pg.screenshot({ path: join(root, out), omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
}
await b.close(); console.log(jobs.length, 'PNGs');
