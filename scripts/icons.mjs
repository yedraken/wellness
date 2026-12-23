// Draws every PNG icon from the SVGs. Only needed after changing the artwork: `node scripts/icons.mjs`.
// Needs Playwright (`npx playwright install chromium`) or a local Chrome.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: process.env.CHROME ? 'chrome' : undefined });
const p = await b.newPage();
async function png(svg, size, out, { bg, round } = {}) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<style>*{margin:0}body{background:${bg ?? 'transparent'}}svg{display:block;width:${size}px;height:${size}px;${round ? 'border-radius:50%' : ''}}</style>${svg}`);
  mkdirSync(out.replace(/\/[^/]+$/, ''), { recursive: true });
  writeFileSync(out, await p.screenshot({ omitBackground: !bg }));
}
const icon = readFileSync('public/icon.svg', 'utf8'), fg = readFileSync('native/android/icon-foreground.svg', 'utf8'), stat = readFileSync('native/android/icon-stat.svg', 'utf8');
await png(icon, 192, 'public/icon-192.png'); await png(icon, 512, 'public/icon-512.png'); await png(fg, 512, 'public/icon-maskable.png', { bg: '#23282C' }); await png(stat, 96, 'public/badge.png');
for (const n of [48, 128]) await png(icon, n, `extension/icon-${n}.png`);
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  const r = 'native/android/res';
  await png(icon, 48 * k, `${r}/mipmap-${d}/ic_launcher.png`); await png(icon.replace('rx="104"', 'rx="256"'), 48 * k, `${r}/mipmap-${d}/ic_launcher_round.png`);
  await png(fg, 108 * k, `${r}/mipmap-${d}/ic_launcher_foreground.png`); await png(stat, 24 * k, `${r}/drawable-${d}/ic_stat_wellness.png`);
}
await b.close();
