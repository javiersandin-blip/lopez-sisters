// Measures every zone in Chrome with the dev server running: npm run dev, then npm run perf [url] [out.json]
// CPU and GPU times are from this computer, not from an iPad: use them to compare versions, and ?perf on the iPad.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://localhost:5173/?prova';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const p = await (await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true, locale: 'ca-ES' })).newPage();
await p.goto(url);
await p.waitForSelector('#juga', { timeout: 30000 });
await p.click('#juga');
await p.click('.carta.mir');
await p.waitForTimeout(700);
const out = await p.evaluate(async () => {
  const g = joc;
  const r = g.renderer;
  r.setAnimationLoop(null);
  const gl = r.getContext();
  const px = new Uint8Array(4);
  const spots = { 'plaça': [0, 8.5, 0], 'casa de l’arbre': [-15, -7, 1], platja: [0, 48, 0.3], port: [25, 60, 2.6], cabana: [-32, -38, 0], cascada: [30, -44, 0], cim: [-14, -106, 3], illes: [62, 6, -1.4], bosc: [-50, -14, 1.4], calonge: [-36, 38, 0], ametlla: [-56, 20, 0.2], 'dins de casa': [-36.5, -60, 0, 10], 'neu d’Andorra': [92, -54, 0.4], 'cim d’Andorra': [84, -109, 0.6], garrotxa: [-134, -40, 0.6], fageda: [-176, -12, 1.2], 'dins del volcà': [-188, -60, 0], barcelona: [-142, 46, 0.3], temple: [-158, 30, 0.6], fira: [-198, 42, 1.2], 'autos de xoc': [-190, 25, 0], 'parc d’aventures': [-140, -84, 0.6], 'cim del volcà': [-168, -77, -0.9], 'circuit del far': [-104, 88, 2.4], 'circuit de la neu': [-92, -84, 2.6], 'circuit dels núvols': [96, 112, 2.2], girona: [-272, -2, 0.3], bigues: [-280, 64, 0.4], campament: [-224, -79, 0], escola: [26, -6, 0] };
  const res = {};
  for (const [n, [x, z, yaw, h = 99]] of Object.entries(spots)) {
    const y = g.world.support(x, z, h).y;
    g.finishFlights?.();
    g.me.place(x, y, z, yaw + Math.PI);
    g.pal.place(x + 1.2, y, z + 0.4, yaw + Math.PI);
    g.crumbs = [];
    g.cam.snap(x, y, z, yaw);
    for (let i = 0; i < 60; i++) g.frame(1 / 60);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    // whole turn of the camera: the average and the worst view
    let calls = 0, tris = 0, mc = 0, mt = 0, cpu = 0;
    for (let i = 0; i < 40; i++) {
      g.cam.yaw += Math.PI / 20;
      const t = performance.now();
      g.frame(1 / 60);
      cpu += performance.now() - t;
      const c = r.info.render;
      calls += c.calls; tris += c.triangles; mc = Math.max(mc, c.calls); mt = Math.max(mt, c.triangles);
    }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t = performance.now();
    for (let i = 0; i < 40; i++) { g.cam.yaw += Math.PI / 20; g.frame(1 / 60); }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    res[n] = { crides: Math.round(calls / 40), 'crides màx': mc, 'milers triangles': Math.round(tris / 40000), 'triangles màx': Math.round(mt / 1000), 'CPU ms': +(cpu / 40).toFixed(2), 'total ms': +((performance.now() - t) / 40).toFixed(2) };
  }
  // the whole tour of the plane, from the air
  {
    const { pilota } = await import('/src/entities/aeri.ts');
    const v = g.challenges.find((c) => c.g.id === 'avioneta');
    v.start(false);
    v.control = () => (Object.assign(v.ordre, pilota(v.sim)), true);
    let n = 0, calls = 0, tris = 0, mc = 0, mt = 0, cpu = 0;
    const t0 = performance.now();
    for (let i = 0; v.running && !v.sim.done && i < 6000; i++) {
      const see = i % 15 === 0;
      const q = r.render;
      if (!see) r.render = () => {};
      const t = performance.now();
      g.frame(1 / 60);
      r.render = q;
      if (!see) continue;
      cpu += performance.now() - t; n++;
      const c = r.info.render;
      calls += c.calls; tris += c.triangles; mc = Math.max(mc, c.calls); mt = Math.max(mt, c.triangles);
    }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    res['volant'] = { crides: Math.round(calls / n), 'crides màx': mc, 'milers triangles': Math.round(tris / n / 1000), 'triangles màx': Math.round(mt / 1000), 'CPU ms': +(cpu / n).toFixed(2), 'total ms': +((performance.now() - t0) / n).toFixed(2) };
    delete v.control;
    v.abort();
  }
  // garbage made by the game logic, without drawing
  g.me.place(0, 4, 8.5); g.pal.place(1, 4, 8.5);
  const draw = r.render; r.render = () => {};
  for (let i = 0; i < 200; i++) g.frame(1 / 60);
  gc();
  const m0 = performance.memory.usedJSHeapSize;
  for (let i = 0; i < 600; i++) g.frame(1 / 60);
  const kb = (performance.memory.usedJSHeapSize - m0) / 600 / 1024;
  r.render = draw;
  let geo = 0;
  const seen = new Set();
  const add = (t) => { if (!t || seen.has(t)) return; seen.add(t); geo += t.count * t.itemSize * (t.array?.BYTES_PER_ELEMENT ?? { 5126: 4, 5125: 4, 5123: 2, 5122: 2, 5121: 1 }[t.gpuType] ?? 2); };
  g.scene.traverse((o) => { if (!o.geometry) return; for (const t of Object.values(o.geometry.attributes)) add(t); add(o.geometry.index); add(o.instanceMatrix); });
  if (g.bytes) geo = g.bytes;
  gc();
  return { zones: res, 'KB brossa per fotograma': +kb.toFixed(2), 'MB geometria GPU': +(geo / 1e6).toFixed(1), geometries: r.info.memory.geometries, textures: r.info.memory.textures, programes: r.info.programs.length, 'MB memòria JS': +(performance.memory.usedJSHeapSize / 1e6).toFixed(1) };
});
console.table(out.zones);
const { zones, ...rest } = out;
console.log(rest);
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
await b.close();
