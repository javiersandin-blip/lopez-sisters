/** Shortcuts of the map: every activity has a safe place to appear, close to where it begins. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PhysicsWorld } from '../src/engine/physics.ts';
import { alRepte, arribada } from '../src/worlds/arribada.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { Terrain } from '../src/worlds/terrain.ts';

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
