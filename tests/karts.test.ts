/** Whole kart races without a screen: roads, driving, rivals and objects. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../src/engine/math.ts';
import { PhysicsWorld } from '../src/engine/physics.ts';
import { CursaKarts, follow, Kart, type KartCmd } from '../src/entities/kart.ts';
import type { Sis } from '../src/entities/control.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { VORA } from '../src/worlds/roads.ts';
import { Terrain } from '../src/worlds/terrain.ts';

const terrain = new Terrain();
const w = new PhysicsWorld(terrain);
const L = buildLayout(terrain, w);
const DT = 1 / 60;

for (const r of L.roads) {
  test(`${r.def.id}: la pista no es toca, no s’enfonsa i no xoca amb res`, () => {
    let slope = 0;
    for (let i = 0; i < r.n; i++) {
      slope = Math.max(slope, Math.abs(r.y[(i + 1) % r.n]! - r.y[i]!) / r.step);
      for (let j = i + 25; j < r.n; j++) {
        if (r.n - j + i < 25) continue;
        assert.ok(Math.hypot(r.x[i]! - r.x[j]!, r.z[i]! - r.z[j]!) > 2 * (r.hw + VORA), `overlap at ${i} and ${j}`);
      }
      for (const lat of [-r.hw - VORA + 0.1, -r.hw, 0, r.hw, r.hw + VORA - 0.1]) {
        const p = r.at(i * r.step, lat);
        assert.ok(Math.abs(p.x) < 121 && Math.abs(p.z) < 121, 'outside the map');
        const h = terrain.heightAt(p.x, p.z);
        assert.ok(h < p.y + (Math.abs(lat) > r.hw - 0.1 ? 0.3 : -0.02), `ground above the road at ${p.x.toFixed(0)},${p.z.toFixed(0)}: ${h.toFixed(1)} > ${p.y.toFixed(1)}`);
        for (const s of w.query(p.x, p.z, 0.3)) if (s.tag !== 'rampa' && Math.hypot(s.x - p.x, s.z - p.z) < Math.max(s.hw, s.hd)) assert.ok(s.y1 < p.y + 0.35 || s.y0 > p.y + 4, `solid in the way at ${p.x.toFixed(0)},${p.z.toFixed(0)}`);
      }
    }
    assert.ok(slope < 0.3, `slope ${slope.toFixed(2)}`);
    console.log(`   ${r.def.id}: ${r.len.toFixed(0)} m, pendent màxim ${(slope * 100).toFixed(0)} %`);
  });
}

type Style = (k: Kart, t: number) => KartCmd;
/** Martina: thumb forward, sometimes to a side. */
const loose: Style = (_k, t) => ({ steer: Math.sin(t * 1.3) > 0.6 ? 0.5 : 0, gas: 1, hop: false, hold: false });
/** Nobody touches anything. */
const none: Style = () => ({ steer: 0, gas: 1, hop: false, hold: false });
/** Mireia: follows the road and drifts on the bends. */
const good: Style = (k) => {
  const s = follow(k, k.road!, 0);
  const on = k.drift ? s * k.drift > -0.15 && k.charge < 1.9 : Math.abs(s) > 0.5;
  return { steer: s, gas: 1, hop: on && !k.drift && k.body.grounded, hold: on };
};
const plain: Style = (k) => ({ steer: follow(k, k.road!, 0), gas: 1, hop: false, hold: false });

function race(road: (typeof L.roads)[number], sis: Sis, style: Style, help: number, seed = 3) {
  const c = new CursaKarts(w, road, 3, sis, [sis, 'a', 'b', 'c'], help, rng(seed));
  let turbos = 0;
  c.me.kart.onEvent = (e) => (turbos += e === 'turbo' ? 1 : 0);
  let far = 0;
  while (!c.finished && c.t < 200) {
    if (c.me.item && c.me.roll <= 0) c.use(c.me);
    c.step(DT, style(c.me.kart, c.t));
    for (const q of c.list) far = Math.max(far, Math.abs(road.find(q.kart.body.x, q.kart.body.z, true)!.lat));
  }
  return { c, t: c.t, place: c.me.place, turbos, far };
}
for (const r of L.roads) {
  const cases: [string, Sis, Style, number][] = [['Martina juga', 'mar', loose, 1], ['Martina només mira', 'mar', none, 1], ['Mireia normal', 'mir', plain, 0], ['Mireia derrapa', 'mir', good, 0]];
  for (const [nom, sis, style, help] of cases)
    test(`${r.def.id}: ${nom}`, () => {
      const l = [1, 2, 3].map((s) => race(r, sis, style, help, s));
      console.log(`   ${r.def.id} · ${nom}: ${l.map((q) => `${q.t.toFixed(0)} s ${q.place}a, ${q.turbos} turbos, ${q.c.coin} llumetes`).join(' | ')}`);
      for (const q of l) {
        assert.ok(q.c.finished, 'never finished');
        assert.ok(q.t > 25 && q.t < 110, `takes ${q.t.toFixed(0)} s`);
        assert.ok(q.far < r.hw + 0.3, `left the road: ${q.far.toFixed(1)}`);
      }
    });
}

test('kart lliure: circula pel món, no travessa parets i surt de l’aigua', () => {
  for (const p of L.karts) {
    const k = new Kart();
    k.place(p.x, p.y, p.z, p.yaw);
    for (let i = 0; i < 60 * 25; i++) k.update(w, { steer: Math.sin(i / 90) * 0.6, gas: 1, hop: i % 200 === 0, hold: false }, DT);
    assert.ok(Number.isFinite(k.body.x + k.body.y) && k.body.y > -1, `ended at ${k.body.x},${k.body.y},${k.body.z}`);
  }
});
test('kart: gir a la dreta amb el dit a la dreta, i el derrapatge dona turbo', () => {
  const k = new Kart();
  const f = new PhysicsWorld({ heightAt: () => 1 });
  k.place(0, 1, 0, 0);
  // yaw 0 looks along +z, so her right hand is -x
  for (let i = 0; i < 60; i++) k.update(f, { steer: 1, gas: 1, hop: false, hold: false }, DT);
  assert.ok(k.body.x < -0.5, `x ${k.body.x}`);
  let t = 0;
  k.onEvent = (e, q) => { if (e === 'turbo') t = q; };
  for (let i = 0; i < 110; i++) k.update(f, { steer: 1, gas: 1, hop: i === 0, hold: true }, DT);
  k.update(f, { steer: 0, gas: 1, hop: false, hold: false }, DT);
  assert.ok(t > 1, `turbo ${t}`);
});
