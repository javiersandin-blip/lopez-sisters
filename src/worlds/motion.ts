import type { Motion } from './layout.ts';

/** Moves platforms and records their displacement so that bodies are carried along. */
export function updateMotions(list: Motion[], t: number, dt: number) {
  for (const m of list) {
    const s = m.solid;
    const { x, z, y1 } = s;
    s.dyaw = 0;
    if (m.kind === 'spin') {
      s.dyaw = m.b.y * dt;
      s.dx = s.dy = s.dz = 0;
      continue;
    }
    const u = t / m.period + m.phase;
    let nx = m.a.x;
    let ny = m.a.y;
    let nz = m.a.z;
    if (m.kind === 'bob') ny += Math.sin(u * Math.PI * 2) * m.b.y;
    else {
      // eased back and forth, with a short rest at each end
      const k = 0.5 - 0.5 * Math.max(-1, Math.min(1, 1.25 * Math.cos(u * Math.PI * 2)));
      nx += (m.b.x - m.a.x) * k;
      ny += (m.b.y - m.a.y) * k;
      nz += (m.b.z - m.a.z) * k;
    }
    const th = s.y1 - s.y0;
    s.x = nx;
    s.z = nz;
    s.y1 = ny;
    s.y0 = ny - th;
    s.dx = nx - x;
    s.dy = ny - y1;
    s.dz = nz - z;
  }
}
