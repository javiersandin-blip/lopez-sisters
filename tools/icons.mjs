// Draws the app icons from the real 3D models. Needs the dev server running: npm run dev, then npm run icons
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1100, height: 1100 } });
await p.goto(process.argv[2] ?? 'http://localhost:5173/?prova');
await p.waitForSelector('#juga', { timeout: 60000 });
const out = await p.evaluate(async () => {
  joc.renderer.setAnimationLoop(null);
  const pics = joc.portraits(['estrella'], 1024);
  const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; });
  const [mar, mir, star] = await Promise.all([pics.mar, pics.mir, pics.estrella].map(load));
  const draw = (size, inset) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.scale(size / 1024, size / 1024);
    const sky = g.createLinearGradient(0, 0, 0, 1024);
    sky.addColorStop(0, '#2f9be8');
    sky.addColorStop(1, '#a5e3f7');
    g.fillStyle = sky;
    g.fillRect(0, 0, 1024, 1024);
    g.save();
    g.translate(512, 560);
    g.fillStyle = 'rgba(255,255,255,.17)';
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-130, -1000); g.lineTo(130, -1000); g.fill(); }
    g.restore();
    g.translate(512, 1024);
    g.scale(inset, inset);
    g.translate(-512, -1024);
    const put = (im, x, y, s, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.shadowColor = 'rgba(20,40,90,.35)'; g.shadowBlur = 26; g.shadowOffsetY = 10; g.drawImage(im, -s / 2, -s / 2, s, s); g.restore(); };
    put(mir, 300, 555, 985, -0.05);
    put(mar, 742, 722, 800, 0.05);
    put(star, 800, 185, 300, 0.2);
    return c.toDataURL('image/png').split(',')[1];
  };
  return { 32: draw(32, 1), 180: draw(180, 1), 192: draw(192, 1), 512: draw(512, 1), 'mascara-512': draw(512, 0.86) };
});
for (const [k, v] of Object.entries(out)) writeFileSync(new URL(`../public/icons/icona-${k}.png`, import.meta.url), Buffer.from(v, 'base64'));
await b.close();
