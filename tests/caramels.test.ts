/** Sweets without a screen: where they are, and what they do. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PhysicsWorld } from '../src/engine/physics.ts';
import { Caramels, ORDRE, PODERS, TORNA } from '../src/entities/caramels.ts';
import { Mover } from '../src/entities/control.ts';
import { Pilot } from '../src/entities/pilot.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { Terrain, zoneAt } from '../src/worlds/terrain.ts';

const DT = 1 / 60;
const terrain = new Terrain();
const w = new PhysicsWorld(terrain);
const L = buildLayout(terrain, w);

test('caramels: n’hi ha a totes les zones i de tots els poders', () => {
  const z: Record<string, number> = {};
  for (const d of L.dolcos) (z[zoneAt(d.x, d.z)] ??= 0), z[zoneAt(d.x, d.z)]!++;
  console.log('   ' + JSON.stringify(z));
  for (const s of L.stops) assert.ok(L.dolcos.filter((d) => Math.hypot(d.x - s.out.x, d.z - s.out.z) < 24).length >= 3, s.id);
  for (const q of ORDRE) assert.ok(L.dolcos.filter((d) => d.que === q).length >= 5, q);
});
test('caramels: Martina arriba a peu a cada un', () => {
  const r = new Caramels(L.dolcos);
  const mal: string[] = [];
  L.dolcos.forEach((d, i) => {
    const s = L.stops.reduce((a, b) => (Math.hypot(a.out.x - d.x, a.out.z - d.z) < Math.hypot(b.out.x - d.x, b.out.z - d.z) ? a : b));
    const m = new Mover('mar');
    const p = new Pilot();
    m.place(s.out.x, w.support(s.out.x, s.out.z, s.y + 1).y, s.out.z);
    r.falta.fill(0);
    for (let t = 0; t < 9 && !r.falta[i]; t += DT) {
      p.drive(m, w, { x: d.x, y: d.y - 0.95, z: d.z }, DT, 0.2);
      m.update(w, p.cmd, DT);
      r.step(DT, m.body, true);
    }
    if (!r.falta[i]) mal.push(`${i} ${d.que} ${d.x.toFixed(1)},${d.z.toFixed(1)} (${s.id})`);
  });
  assert.deepEqual(mal, []);
});
test('caramels: el poder dura el que toca, s’acaba en pujar en algun lloc i el caramel torna', () => {
  const r = new Caramels([{ x: 0, y: 1, z: 0, que: 'geganta' }, { x: 9, y: 1, z: 0, que: 'imant' }]);
  const e: string[] = [];
  r.onEvent = (k) => e.push(k);
  const b = { x: 0, y: 0, z: 0, h: 1.2 };
  r.step(DT, b, true);
  assert.equal(r.que, 'geganta');
  b.x = 4;
  let t = 0;
  for (; r.que && t < 60; t += DT) r.step(DT, b, true);
  assert.ok(Math.abs(t - PODERS.geganta.dura) < 0.1, `${t}`);
  assert.deepEqual(e, ['agafa', 'acaba', 'fi']);
  b.x = 9;
  r.step(DT, b, true);
  assert.equal(r.que, 'imant');
  r.step(DT, b, false);
  assert.equal(r.que, null);
  for (t = 0; t < TORNA; t += DT) r.step(DT, { ...b, x: 30 }, true);
  assert.deepEqual(r.falta, [0, 0]);
});
test('caramels: el supersalt salta com a mínim el doble', () => {
  const alt = (k: number) => {
    const m = new Mover('mar');
    m.salt = k;
    m.place(0, 50, 0);
    const buit = { ...w, step: (b: typeof m.body, dt: number) => void (b.y += b.vy * dt), support: () => ({ y: -99 }), ledge: () => null } as unknown as PhysicsWorld;
    m.body.grounded = true;
    let top = 50;
    for (let i = 0; i < 90; i++) {
      m.update(buit, { mx: 0, mz: 0, jump: i === 0, hold: true }, DT);
      if (i === 0) m.body.grounded = false;
      top = Math.max(top, m.body.y);
    }
    return top - 50;
  };
  assert.ok(alt(PODERS.supersalt.salt) > alt(1) * 2, `${alt(1)} ${alt(1.5)}`);
});
