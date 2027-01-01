/** Hidden surprises: on firm ground or on open water, off the circuits and with a way to reach them. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overlaps, PhysicsWorld, topAt } from '../src/engine/physics.ts';
import { navegable, type Aigua } from '../src/entities/aigua.ts';
import { SECRETS } from '../src/entities/secretsdades.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { Terrain } from '../src/worlds/terrain.ts';

const terrain = new Terrain();
const w = new PhysicsWorld(terrain);
const L = buildLayout(terrain, w);
const aigua: Aigua = {
  heightAt: (x, z) => terrain.heightAt(x, z),
  xoca: (x, z, r) => w.query(x, z, r).some((s) => s.y0 < 1.6 && topAt(s, x, z) > -0.3 && overlaps(s, x, z, r)),
};
/** Everything that can be reached on foot from the square, one metre at a time and without jumping. */
function aPeu() {
  const seen = new Map<string, number>([['0,8', w.support(0, 8, 5).y]]);
  const q: [number, number][] = [[0, 8]];
  while (q.length) {
    const [x, z] = q.shift()!;
    const y = seen.get(`${x},${z}`)!;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const [a, b] = [x + dx, z + dz];
      if (seen.has(`${a},${b}`) || a < -245 || a > 140 || Math.abs(b) > 160) continue;
      const s = w.support(a, b, y + 0.7);
      if (s.water || Math.abs(s.y - y) > 0.7) continue;
      if (w.query(a, b, 0.35).some((o) => o.y1 > s.y + 0.6 && o.y0 < s.y + 1.4 && overlaps(o, a, b, 0.35))) continue;
      seen.set(`${a},${b}`, s.y);
      q.push([a, b]);
    }
  }
  return seen;
}
test('els secrets són al seu lloc i s’hi pot arribar', () => {
  const camp = aPeu();
  for (const s of SECRETS) {
    if (s.id === 'balena' || s.id === 'aneguet') {
      const prop = Array.from({ length: 16 }, (_, k) => navegable(aigua, 'barca', s.x + Math.sin(k * 0.39) * 9, s.z + Math.cos(k * 0.39) * 9)).filter(Boolean).length;
      assert.ok(prop >= 8 && terrain.heightAt(s.x, s.z) < -1, `${s.id}: ${prop}`);
      continue;
    }
    assert.ok(Math.abs(terrain.heightAt(s.x, s.z) - s.y) < 0.15, `${s.id} a terra: ${terrain.heightAt(s.x, s.z)}`);
    let n = 0;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) n += Number(camp.has(`${Math.round(s.x) + a},${Math.round(s.z) + b}`));
    assert.ok(n >= 12, `${s.id}: només ${n} passos lliures al voltant`);
    for (const r of L.roads) {
      let d = 99;
      for (let i = 0; i < r.x.length; i++) d = Math.min(d, Math.hypot(r.x[i]! - s.x, r.z[i]! - s.z));
      assert.ok(d > 9, `${s.id} a ${d.toFixed(1)} m d’un circuit`);
    }
  }
});
