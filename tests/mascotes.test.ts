/** Visits of the kitten and the puppy, on the real map and without a screen. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBody, PhysicsWorld } from '../src/engine/physics.ts';
import type { SaveData } from '../src/engine/save.ts';
import { Mascota, pla, RONDES, type Fet, type Peluda, type Permis } from '../src/entities/mascotes.ts';
import { noves } from '../src/entities/premis.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { Terrain } from '../src/worlds/terrain.ts';

const DT = 1 / 60;
function mon() {
  const t = new Terrain();
  const w = new PhysicsWorld(t);
  return { w, L: buildLayout(t, w) };
}
/** Soap bubbles without a picture. */
const sabo = () => {
  const l: { x: number; y: number; z: number }[] = [];
  return {
    l,
    hunt: (x: number, _y: number, z: number, r: number) => l.filter((b) => Math.hypot(b.x - x, b.z - z) < r).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] ?? null,
    burst: (x: number, y: number, z: number, r: number) => { for (let i = l.length - 1; i >= 0; i--) if (Math.hypot(l[i]!.x - x, l[i]!.y - y, l[i]!.z - z) < r) l.splice(i, 1); },
    party: (x: number, y: number, z: number, n = 9) => { for (let i = 0; i < n; i++) l.push({ x: x + Math.sin(i * 2) * 0.9, y: y + (i % 3) * 0.4, z: z + Math.cos(i * 2) * 0.9 }); },
  };
};
function visita(w: PhysicsWorld, at: { x: number; y: number; z: number }, qui: Peluda) {
  const m = new Mascota();
  const s = sabo();
  const me = makeBody(0.3, 1.05);
  Object.assign(me, { x: at.x, z: at.z, y: w.support(at.x, at.z, at.y + 1).y, grounded: true });
  const fets: Fet[] = [];
  m.onFet = (f) => fets.push(f);
  m.qui = qui;
  m.wait = 0;
  const run = (sec: number, permis: Permis = 'si') => {
    for (let i = 0; i < sec * 60; i++) {
      m.update(DT, w, me, 0, permis, s);
      const can = m.pot(me);
      if (can === 'acaricia') m.acaricia();
      else if (can === 'juga') m.juga(w, me, 0, s);
    }
  };
  return { m, me, fets, run };
}

test('mascotes: una visita sencera, amb tres jocs, tresor i comiat, a cada zona', () => {
  const { w, L } = mon();
  for (const stop of L.stops) for (const qui of ['gatet', 'gosset'] as const) {
    const v = visita(w, { x: stop.out.x, y: stop.y, z: stop.out.z }, qui);
    for (let i = 0; i < 100 && (!i || v.m.aqui); i++) v.run(1);
    const n = (f: Fet) => v.fets.filter((q) => q === f).length;
    const que = `${stop.id} ${qui}: ${v.fets.join(' ')}`;
    assert.equal(n('amic'), 1, que);
    assert.equal(n(qui === 'gatet' ? 'ronda' : 'torna'), RONDES, que);
    assert.equal(n('tresor'), 1, que);
    assert.equal(n('adeu'), 1, que);
    assert.ok(!v.m.aqui && v.m.wait > 0, que);
    if (qui === 'gatet') assert.ok(n('peta') >= RONDES, que);
  }
});

test('mascotes: ningú li fa cas i marxa sola', () => {
  const { w } = mon();
  const v = visita(w, { x: 0, y: 5, z: 14 }, 'gosset');
  v.me.vx = 1; // always on the move: the button never appears
  v.run(60);
  assert.ok(v.fets.includes('adeu') && !v.fets.includes('caricia'), v.fets.join(' '));
});

test('mascotes: en una cursa se’n va, i en una escena s’espera', () => {
  const { w } = mon();
  const v = visita(w, { x: 0, y: 5, z: 14 }, 'gatet');
  v.run(4);
  assert.ok(v.m.aqui);
  const { estat, t } = v.m;
  v.run(3, 'pausa');
  assert.equal(v.m.estat, estat);
  assert.equal(v.m.t, t);
  v.run(0.1, 'no');
  assert.ok(!v.m.aqui && v.m.wait > 60);
});

test('mascotes: segueix la nena quan salta lluny i no cau mai a l’aigua', () => {
  const { w, L } = mon();
  const [a, b] = [L.stops[1]!, L.stops[2]!];
  const v = visita(w, { x: a.out.x, y: a.y, z: a.out.z }, 'gosset');
  v.run(5);
  Object.assign(v.me, { x: b.out.x, z: b.out.z, y: w.support(b.out.x, b.out.z, b.y + 1).y });
  v.run(4);
  assert.ok(Math.hypot(v.m.body.x - b.out.x, v.m.body.z - b.out.z) < 9 || !v.m.aqui, `${v.m.body.x} ${v.m.body.z}`);
  assert.ok(!v.m.body.swimming);
  assert.equal(pla(w, 0, 0.5, 60, 0, 40) < 40, true, 'the sea is not easy ground');
});

test('insígnia de les mascotes: cal jugar amb totes dues', () => {
  const d = { stars: {}, friends: [], pops: 0, insignies: [], tocats: [], secrets: [], mascotes: { gatet: 2, gosset: 0 }, papis: { pap: 0, mam: 0 } } as unknown as SaveData;
  assert.deepEqual(noves(d, []).map((q) => q.id).filter((q) => q === 'peluts'), []);
  d.mascotes.gosset = 1;
  assert.ok(noves(d, []).some((q) => q.id === 'peluts'));
});
