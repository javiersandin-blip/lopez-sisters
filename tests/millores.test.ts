/** Feel, help and guidance: the rules that make the game kind to a five-year-old. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stick } from '../src/engine/math.ts';
import { makeSolid, PhysicsWorld } from '../src/engine/physics.ts';
import { Governor } from '../src/engine/quality.ts';
import type { SaveData } from '../src/engine/save.ts';
import { Ajuda } from '../src/entities/ajuda.ts';
import { Mover, type Sis } from '../src/entities/control.ts';
import { noves, REGALS } from '../src/entities/premis.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { Nav } from '../src/worlds/nav.ts';
import { Terrain } from '../src/worlds/terrain.ts';

const o = { x: 0, y: 0 };
const len = (x: number, y: number) => Math.hypot(stick(x, y, o).x, o.y);

test('palanca: zona morta rodona, sense salt i velocitat plena abans de la vora', () => {
  assert.equal(len(0.1, 0.05), 0);
  assert.ok(len(0.13, 0) < 0.02, 'starts from zero, without a jump');
  assert.ok(len(0.5, 0) > 0.25 && len(0.5, 0) < 0.4, 'fine control in the middle');
  assert.ok(Math.abs(len(0.93, 0) - 1) < 1e-9 && Math.abs(len(3, 4) - 1) < 1e-9);
  // the direction never changes: with a square dead zone small diagonals became straight lines
  stick(0.4, 0.1, o);
  assert.ok(Math.abs(Math.atan2(o.y, o.x) - Math.atan2(0.1, 0.4)) < 1e-9);
});

test('qualitat: els fotogrames molt lents també baixen la resolució', () => {
  const g = new Governor(1.75, 1, 2);
  let ms = 70;
  for (let i = 0; i < 12; i++) {
    g.tick(ms);
    ms = 70 * (g.ratio / 1.75) ** 2;
  }
  assert.ok(g.ratio < 1.2, `ratio ${g.ratio}`);
});
test('qualitat: a 30 imatges per segon imposades pel sistema no es perd nitidesa', () => {
  const g = new Governor(1.75, 1, 2);
  for (let i = 0; i < 40; i++) g.tick(33.3);
  assert.equal(g.ratio, 1.75);
  assert.ok(g.capped);
  g.tick(16.7);
  assert.ok(!g.capped, 'back to 60 when the limit goes away');
});
test('qualitat: puja quan sobra marge', () => {
  const g = new Governor(1.5, 1, 2);
  for (let i = 0; i < 60; i++) g.tick(16.7);
  assert.equal(g.ratio, 2);
});

/** Runs to an edge, jumps late and short towards a higher platform. */
function short(sis: Sis, help: number, miss: number) {
  const w = new PhysicsWorld({ heightAt: () => -20 });
  const m = new Mover(sis);
  m.help = help;
  w.add(makeSolid({ x: 0, z: 0, y1: 0, hw: 2, hd: 2 }));
  // highest point of a full jump, minus nothing: the platform is `miss` above it
  const apex = m.t.jump ** 2 / 48;
  w.add(makeSolid({ x: 0, z: 5.2, y1: apex + miss, y0: apex + miss - 0.5, hw: 2, hd: 2, oneWay: true }));
  m.place(0, 0, 1.2);
  for (let i = 0; i < 5; i++) m.update(w, { mx: 0, mz: 0, jump: false, hold: false }, 1 / 60);
  for (let i = 0; i < 110; i++) {
    m.update(w, { mx: 0, mz: 1, jump: i === 2, hold: i < 30 }, 1 / 60);
    if (m.body.grounded && m.body.z > 3 && m.body.y > 1) return true;
  }
  return false;
}
test('vora: un salt que es queda curt per poc arriba igualment, i més amb ajuda', () => {
  assert.ok(short('mar', 1, 0.1), 'Martina gets over an edge she misses by a little');
  assert.ok(short('mar', 2, 0.25), 'and by more with extra help');
  assert.ok(!short('mar', 2, 1.2), 'but nobody climbs walls');
});

test('ajuda: puja amb dues caigudes seguides i baixa quan tot va bé', () => {
  const a = new Ajuda();
  assert.deepEqual([a.level('mar'), a.level('mir')], [1, 0]);
  a.fail('mir', 0);
  assert.ok(!a.fail('mir', 200), 'far apart in time: not a problem');
  assert.ok(a.fail('mir', 210));
  assert.equal(a.level('mir'), 1);
  a.win('mir');
  a.win('mir');
  assert.equal(a.level('mir'), 0);
  for (let i = 0; i < 9; i++) a.win('mar');
  assert.equal(a.level('mar'), 1, 'Martina always keeps some help');
});

const terrain = new Terrain();
const world = new PhysicsWorld(terrain);
const L = buildLayout(terrain, world);
const nav = new Nav(L, terrain, world);
for (const g of L.goals)
  test(`fletxes: hi ha camí des de la plaça fins a ${g.id}`, () => {
    const from = L.spawn;
    const way = nav.way(from, g.at);
    assert.ok(way.length > 2 || Math.hypot(g.at.x - from.x, g.at.z - from.z) < 20, 'only a straight line');
    let big = 0;
    const { a, b } = L.telecadira;
    // the chairlift is the only long leg
    const up = (p: { x: number; z: number }, q: { x: number; z: number }) => Math.hypot(p.x - a.x, p.z - a.z) < 4 && Math.hypot(q.x - b.x, q.z - b.z) < 4;
    for (let i = 1; i < way.length; i++) if (!up(way[i - 1]!, way[i]!)) big = Math.max(big, Math.hypot(way[i]!.x - way[i - 1]!.x, way[i]!.z - way[i - 1]!.z));
    assert.ok(big < 26, `a leg of ${big.toFixed(0)} m`);
    if (g.zone === 'illes') assert.ok(way.some((p) => p.x > 30 && p.x < 56 && Math.abs(p.z) < 2), 'goes over the bridge');
  });

test('fletxes: mai no fan tornar enrere', () => {
  // walking along the way, the next point stays ahead
  const to = L.goals.find((g) => g.id === 'cascada')!.at;
  const p = { ...L.spawn };
  let left = Infinity;
  for (let i = 0; i < 400 && Math.hypot(p.x - to.x, p.z - to.z) > 4; i++) {
    const way = nav.way(p, to);
    const q = way.find((k, n) => n && Math.hypot(k.x - p.x, k.z - p.z) > 0.8) ?? to;
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    p.x += ((q.x - p.x) / d) * 0.8;
    p.z += ((q.z - p.z) / d) * 0.8;
    p.y = world.support(p.x, p.z, p.y + 1).y;
    let total = 0;
    for (let k = 1; k < way.length; k++) total += Math.hypot(way[k]!.x - way[k - 1]!.x, way[k]!.z - way[k - 1]!.z);
    assert.ok(total < left + 6, `the way grew at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
    left = total;
  }
  assert.ok(Math.hypot(p.x - to.x, p.z - to.z) < 5, `stopped at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
});

test('insígnies: cada una es guanya un sol cop', () => {
  const d = { stars: { a: 'or' }, friends: ['x', 'y', 'z'], pops: 30, mascotes: { gatet: 0, gosset: 0 }, papis: { pap: 0, mam: 0 }, insignies: [], tocats: [], secrets: [] as string[] } as unknown as SaveData;
  assert.deepEqual(noves(d, L.goals).map((b) => b.id), ['primera', 'bombolles', 'amics', 'or']);
  assert.equal(noves(d, L.goals).length, 0);
});
test('regals: es poden obrir amb les llumetes que hi ha al món', () => {
  assert.ok(REGALS[1]!.need <= L.coins.length, `${L.coins.length} coins`);
  for (const r of REGALS) assert.ok(Math.abs(world.support(r.x, r.z, 99).y - 9) < 0.6, `${r.id} is not on the ground`);
});
