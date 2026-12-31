// Opens index.html and dist/index.html straight from disk, as with a double click, and starts a game.
// npm run build, then node tests/disc.mjs [other index.html]
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
const root = join(import.meta.dirname, '..');
const pages = process.argv[2] ? [resolve(process.argv[2])] : [join(root, 'index.html'), join(root, 'dist/index.html')];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
let bad = 0;
const check = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, x); };
for (const f of pages) {
  console.log(f, existsSync(f) ? '' : '(no hi és)');
  const p = await b.newPage({ viewport: { width: 1180, height: 820 } });
  const errors = [];
  // the blocked module is expected here; anything else is a fault
  p.on('console', (m) => m.type() === 'error' && !/CORS policy|ERR_FAILED|ERR_FILE_NOT_FOUND/.test(m.text()) && errors.push(m.text()));
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(pathToFileURL(f).href);
  await p.waitForSelector('#juga', { timeout: 20000 });
  check('portada', await p.evaluate(() => document.querySelector('#carrega img')?.naturalWidth !== 0));
  await p.click('#juga');
  await p.click('.carta.mir');
  await p.waitForTimeout(1500);
  check('joc', await p.isVisible('#bPausa'));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  await p.reload();
  await p.waitForSelector('#juga', { timeout: 20000 });
  check('partida desada', await p.evaluate(() => localStorage.length > 0));
  check('consola neta', errors.length === 0, errors.join(' | '));
  await p.close();
}
await b.close();
process.exit(bad ? 1 : 0);
