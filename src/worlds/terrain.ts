import { clamp, fbm, lerp, noise, smooth, hyp } from '../engine/math.ts';
import type { Ground } from '../engine/physics.ts';
import { andorra } from './pistes.ts';
import { MIG, PADS_P, PATHS_P, ponent } from './ponent.ts';
import { PADS_C, PATHS_C } from './campescola.ts';
import { LLEVANT, PADS_G, PATHS_G, riuAt, TALL } from './riu.ts';

/** Flat clearing: x, z, radius, height, blend width. */
export interface Pad { x: number; z: number; r: number; y: number; b: number }
/** Path: list of [x, z, y], half width, blend, and what it is made of. */
export interface Path { pts: [number, number, number][]; w: number; b: number; kind: 'terra' | 'sorra' | 'pedra' | 'neu' }

export const PATHS: Path[] = [
  // plaza -> beach
  { pts: [[0, 12, 4], [0, 24, 3.2], [-1, 34, 2.2], [0, 46, 1.0], [0, 52, 0.7]], w: 2.6, b: 7, kind: 'sorra' },
  // along the beach, up to the lighthouse
  { pts: [[-60, 58, 3], [-48, 54, 1.9], [-36, 49, 1.3], [-20, 48, 1.1], [0, 47, 1.0], [20, 48, 1.1], [36, 49, 1.2]], w: 3.4, b: 7, kind: 'sorra' },
  // plaza -> cabin meadow
  { pts: [[0, -10, 4], [-3, -24, 5.2], [-13, -35, 7.2], [-24, -43, 9]], w: 2.2, b: 6, kind: 'terra' },
  // meadow -> crates -> waterfall pool
  { pts: [[-20, -48, 9], [-8, -50, 9.8], [8, -50, 10], [20, -50, 10], [32, -50, 10]], w: 2.2, b: 5, kind: 'terra' },
  // pool -> upper plateau
  { pts: [[38, -50, 10], [47, -52, 11.2], [53, -59, 13.4], [54, -67, 16], [48, -75, 18.8], [38, -76, 20]], w: 2.2, b: 4, kind: 'terra' },
  // valley under the hanging bridge -> crates
  { pts: [[14, -78, 11], [14, -66, 10.6], [10, -56, 10]], w: 2.4, b: 4, kind: 'terra' },
  // plaza -> forest
  { pts: [[-10, 0, 4], [-24, -2, 4.4], [-40, -8, 5.4], [-54, -17, 6.5]], w: 2.2, b: 6, kind: 'terra' },
  // plaza -> the house of l'Ametlla
  { pts: [[-12, 8, 4], [-26, 12, 4.1], [-38, 15, 4.3], [-46, 15, 4.4]], w: 2.2, b: 6, kind: 'terra' },
  // pool -> Andorra
  { pts: [[53, -57.5, 12.9], [58, -53.5, 12.4], [66, -51, 12], [76, -50, 12], [86, -51, 12], [97, -52, 12], [106, -53.5, 12]], w: 2.2, b: 4, kind: 'neu' },
  // plaza -> bridge to the islands
  { pts: [[12, 0, 4], [24, 0, 4], [36, 0, 4]], w: 2.8, b: 6, kind: 'pedra' },
  ...PATHS_P,
  ...PATHS_G,
  ...PATHS_C,
];

export const PADS: Pad[] = [
  // the last ones win where two meet
  // the garden of l'Ametlla and the sea front of Calonge
  { x: -58, z: 12, r: 14.5, y: 4.4, b: 6 },
  { x: -36, z: 28, r: 11, y: 2.6, b: 5 },
  { x: 0, z: 0, r: 14, y: 4, b: 9 },
  { x: -26, z: 43, r: 7.5, y: 1.6, b: 6 },
  { x: 25, z: 43, r: 7.5, y: 1.6, b: 6 },
  { x: -62, z: 60, r: 8, y: 3, b: 7 },
  { x: -30, z: 92, r: 5, y: 1.2, b: 7 },
  { x: -32, z: -54, r: 15, y: 9, b: 7 },
  { x: 8, z: -50, r: 11, y: 10, b: 5 },
  { x: 32, z: -50, r: 8, y: 10, b: 4 },
  { x: 32, z: -60, r: 6, y: 10, b: 2.5 },
  { x: 14, z: -78, r: 6.5, y: 11, b: 3 },
  { x: 33, z: -75, r: 9, y: 20, b: 2.6 },
  { x: -8, z: -92, r: 8, y: 20, b: 4 },
  { x: -3, z: -80, r: 7.5, y: 20, b: 2.6 },
  { x: -14, z: -108, r: 7, y: 31, b: 2.6 },
  { x: -58, z: -20, r: 10, y: 6.5, b: 7 },
  ...PADS_P,
  ...PADS_G,
  ...PADS_C,
];

/** the whole world: corner and size in metres */
export const MON = { x: -358.4, z: -128, w: 486.4, d: 256 } as const;

function base(x: number, z: number): number {
  if (x < -101) return ponent(x, z);
  let h = 4 + 1.6 * (fbm(x * 0.035 + 3, z * 0.035 + 8) - 0.5);
  const n = -z;
  // mountains
  const m = smooth(26, 62, n);
  const ridge = 1 - Math.abs(fbm(x * 0.028 + 40, z * 0.028 + 11, 4) * 2 - 1);
  h += m * (4.5 + 12 * ridge * ridge) + smooth(60, 112, n) * (8 + 7 * ridge);
  // beach
  h = lerp(h, -3.2, smooth(16, 78, z));
  h += 0.35 * (noise(x * 0.12, z * 0.2) - 0.5) * smooth(28, 40, z);
  h -= 5 * smooth(78, 112, z);
  // coasts
  const east = lerp(37, 62, smooth(28, 50, n));
  h = lerp(h, -7, smooth(east, east + 15, x));
  h = lerp(h, -7, smooth(76, 98, -x + 4 * noise(z * 0.06, 2)));
  h = lerp(h, -7, smooth(114, 126, n));
  return h;
}

function segDist(px: number, pz: number, a: readonly number[], b: readonly number[]) {
  const dx = b[0]! - a[0]!;
  const dz = b[1]! - a[1]!;
  const t = clamp(((px - a[0]!) * dx + (pz - a[1]!) * dz) / (dx * dx + dz * dz));
  return { d: hyp(px - a[0]! - dx * t, pz - a[1]! - dz * t), y: lerp(a[2]!, b[2]!, t) };
}

/** Closest path: distance, height and kind. */
export function nearestPath(x: number, z: number) {
  let best = { d: 1e9, y: 0, w: 1, b: 1, kind: 'terra' as Path['kind'] };
  for (const p of PATHS)
    for (let i = 0; i < p.pts.length - 1; i++) {
      const s = segDist(x, z, p.pts[i]!, p.pts[i + 1]!);
      if (s.d - p.w < best.d - best.w) best = { d: s.d, y: s.y, w: p.w, b: p.b, kind: p.kind };
    }
  return best;
}

export function rawHeight(x: number, z: number): number {
  let h = base(x, z);
  const p = nearestPath(x, z);
  h = lerp(h, p.y, 1 - smooth(p.w, p.w + p.b, p.d));
  for (const c of PADS) {
    const d = hyp(x - c.x, z - c.z);
    if (d < c.r + c.b) h = lerp(h, c.y, 1 - smooth(c.r, c.r + c.b, d));
  }
  if (x < LLEVANT) h = riuAt(x, z, h);
  const a = andorra(x, z);
  if (a) {
    // the old paths keep their place at the foot of the mountain
    const own = Math.max(a.pista, smooth(p.w + 0.5, p.w + 5, p.d));
    h = lerp(h, a.y, a.k * own);
    h = lerp(h, -7, smooth(118.5, 126, Math.max(x, -z)));
  }
  return h;
}

export class Terrain implements Ground {
  /** cells along x and z, and the corner */
  readonly nx = 380;
  readonly nz = 200;
  readonly cell = MON.w / 380;
  readonly x0 = MON.x;
  readonly z0 = MON.z;
  readonly h: Float32Array;

  constructor() {
    const n = this.nx + 1;
    this.h = new Float32Array(n * (this.nz + 1));
    for (let j = 0; j <= this.nz; j++)
      for (let i = 0; i < n; i++) this.h[j * n + i] = rawHeight(i * this.cell + this.x0, j * this.cell + this.z0);
  }

  /** Exactly the surface of the rendered triangles. */
  heightAt(x: number, z: number): number {
    const n = this.nx + 1;
    const fx = clamp((x - this.x0) / this.cell, 0, this.nx - 1e-4);
    const fz = clamp((z - this.z0) / this.cell, 0, this.nz - 1e-4);
    const i = Math.floor(fx);
    const j = Math.floor(fz);
    const u = fx - i;
    const v = fz - j;
    const a = this.h[j * n + i]!;
    const b = this.h[j * n + i + 1]!;
    const c = this.h[(j + 1) * n + i]!;
    const d = this.h[(j + 1) * n + i + 1]!;
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
}

export type Zone = 'placa' | 'platja' | 'pirineu' | 'illes' | 'andorra' | 'garrotxa' | 'barcelona' | 'girona' | 'bigues';

export function zoneAt(x: number, z: number): Zone {
  if (x < LLEVANT) return z < TALL ? 'girona' : 'bigues';
  if (x < -101) return z < MIG ? 'garrotxa' : 'barcelona';
  const a = x > 30 && z < -42 ? andorra(x, z) : null;
  if (a && (x > 76 || (a.k > 0.6 && (x > 62 || z < -84)))) return 'andorra';
  if (x > 44 && z > -48) return 'illes';
  if (z < -27) return 'pirineu';
  if (z > 24) return 'platja';
  if (x < -26 && z < 0) return 'pirineu';
  return 'placa';
}
