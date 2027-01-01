/** Shortcuts of the map: every activity has a safe place to appear, close to where it begins. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PhysicsWorld } from '../src/engine/physics.ts';
import { alRepte, arribada } from '../src/worlds/arribada.ts';
import { CATALUNYA, llocDe, LLOCS, situa } from '../src/ui/catalunya.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { Terrain, zoneAt } from '../src/worlds/terrain.ts';

const w = new PhysicsWorld(new Terrain());
const L = buildLayout(w.terrain as Terrain, w);
test('dreceres: s’arriba dret, a terra ferma i a prop de cada activitat', () => {
  for (const [nom, p, d] of [...L.goals.map((g) => [g.id, alRepte(g, w), (g.kind === 'punt' || g.kind === 'corda') && g.route[0] ? g.route[0] : g.at] as const), ...[...L.quadres, ...L.bicis].map((q, i) => [`quadra ${i}`, arribada({ id: 'c', nom: 'c' }, q, q, w), q] as const)]) {
    const dist = Math.hypot(p.out.x - d.x, p.out.z - d.z);
    assert.ok(dist > 1.5 && dist < 6, `${nom}: ${dist.toFixed(1)} m`);
    const s = w.support(p.out.x, p.out.z, p.out.y + 0.5);
    assert.ok(!s.water && Math.abs(s.y - p.out.y) < 0.05, `${nom}: no hi ha terra`);
  }
});

const dins = (l: readonly (readonly [number, number])[], [x, y]: readonly [number, number]) => l.reduce((d, [ax, ay], i) => {
  const [bx, by] = l[(i + 1) % l.length]!;
  return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !d : d;
}, false);
test('mapa de Catalunya: cada lloc hi és, al seu costat de la costa i sense tapar-ne cap altre', () => {
  const ids = [...L.stops.map((s) => s.id), ...L.goals.filter((g) => g.kind === 'kart').map((g) => g.id)];
  assert.deepEqual([...ids].sort(), Object.keys(LLOCS).sort());
  for (const id of ids) assert.equal(dins(CATALUNYA, LLOCS[id]!.geo), !['illes', 'kartIlles', 'andorra', 'kartPlatja', 'pirineu'].includes(id), id); // Llívia really is an island of Catalonia inside France
  for (const a of ids) for (const b of ids) if (a < b) {
    const [p, q] = [LLOCS[a]!.pin, LLOCS[b]!.pin];
    assert.ok(Math.hypot(p[0] - q[0], (p[1] - q[1]) * 0.9) > 10.5, `${a} i ${b} massa a prop`);
  }
  // north is up: the real order from north to south
  const sud = ['andorra', 'pirineu', 'garrotxa', 'girona', 'platja', 'bigues', 'ametlla', 'barcelona'];
  for (let i = 1; i < sud.length; i++) assert.ok(LLOCS[sud[i - 1]!]!.geo[1] > LLOCS[sud[i]!]!.geo[1]);
});
test('mapa: qui és a un lloc surt al seu poble, i cada joc és de la seva zona', () => {
  for (const s of L.stops) {
    const [p, q] = [situa(s, L.stops), { x: LLOCS[s.id]!.pin[0], y: LLOCS[s.id]!.pin[1] }];
    assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 0.5, s.id);
  }
  const llocs = L.stops.map((s) => ({ ...s, zone: zoneAt(s.x, s.z) }));
  for (const g of L.goals) assert.equal(llocDe(g.at, g.zone, llocs).zone, g.zone, g.id);
});
