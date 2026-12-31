// Visual check: opens the game in Chrome with iPad size and touch, runs a script and saves screenshots.
// node tests/captures.mjs <output folder> [url]
import { chromium } from 'playwright-core';
const out = process.argv[2];
const url = process.argv[3] ?? 'http://localhost:5173/?prova';
const steps = process.argv[4] ? (await import(process.argv[4])).default : null;
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true, locale: 'ca-ES' });
const p = await ctx.newPage();
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(`[${m.type()}]`, m.text().slice(0, 900)));
p.on('pageerror', (e) => console.log('[pageerror]', e.stack?.slice(0, 900)));
await p.goto(url);
await p.waitForSelector('#juga', { timeout: 60000 }).catch(() => console.log('no title'));
await p.waitForTimeout(1500);
const shot = (n) => p.screenshot({ path: `${out}/${n}.png` });
if (steps) await steps(p, shot);
else {
  await shot('01-portada');
  await p.click('#juga').catch(() => {});
  await p.waitForTimeout(500);
  await shot('02-tria');
  await p.click('.carta.mar').catch(() => {});
  await p.waitForTimeout(1500);
  await shot('03-joc');
  console.log(await p.evaluate(() => JSON.stringify({ gpu: (() => { const g = joc.renderer.getContext(); const e = g.getExtension('WEBGL_debug_renderer_info'); return e && g.getParameter(e.UNMASKED_RENDERER_WEBGL); })(), ...joc.renderer.info.render, fps: joc.quality.fps, progs: joc.renderer.info.programs.length })));
}
await b.close();
