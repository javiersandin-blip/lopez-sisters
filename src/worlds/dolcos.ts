/** Where the sweets are: three or four around every stop of the map, always on firm ground that can be reached on foot. */
import type { PhysicsWorld } from '../engine/physics.ts';
import { hyp } from '../engine/math.ts';
import { ORDRE, type Dolc } from '../entities/caramels.ts';
import type { Layout } from './layout.ts';

/** Can she walk in a straight line, without anything in the way? */
function pla(w: PhysicsWorld, x0: number, y0: number, z0: number, x: number, z: number): number | null {
  const n = Math.ceil(hyp(x - x0, z - z0) / 0.6);
  let y = y0;
  for (let i = 1; i <= n; i++) {
    const [px, pz] = [x0 + ((x - x0) * i) / n, z0 + ((z - z0) * i) / n];
    const s = w.support(px, pz, y + 0.5);
    if (s.water || Math.abs(s.y - y) > 0.5 || w.blocked(px, s.y + 0.9, pz, 0.35)) return null;
    y = s.y;
  }
  return y;
}
export function dolcos(L: Layout, w: PhysicsWorld): Dolc[] {
  const l: Dolc[] = [];
  const ocupat = (x: number, z: number) => l.some((q) => hyp(q.x - x, q.z - z) < 7) || L.goals.some((g) => hyp(g.at.x - x, g.at.z - z) < 2.6) || L.coins.some((c) => hyp(c.x - x, c.z - z) < 1.2) || L.friends.some((f) => hyp(f.x - x, f.z - z) < 2.5) || L.cases.some((c) => x > c.x0 - 1 && x < c.x1 + 1 && z > c.z0 - 1 && z < c.z1 + 1);
  let k = 0;
  const volta = (x0: number, y: number, z0: number, n: number) => {
    const y0 = w.support(x0, z0, y + 1).y;
    for (let i = 0; i < 260 && n > 0; i++) {
      const a = i * 2.39996;
      const d = 6 + (i % 13) * 1.35;
      const [x, z] = [x0 + Math.sin(a) * d, z0 + Math.cos(a) * d];
      if (ocupat(x, z)) continue;
      const t = pla(w, x0, y0, z0, x, z);
      if (t === null) continue;
      l.push({ x, y: t + 0.95, z, que: ORDRE[k++ % ORDRE.length]! });
      n--;
    }
  };
  for (const s of L.stops) volta(s.out.x, s.y, s.out.z, 4);
  return l;
}
