/**
 * Kart circuits: closed roads on their own height, over the sea, the cliffs and the clouds.
 * Data and geometry only, no rendering: the same class answers "is there road under these wheels?"
 * to the physics, "where should I steer?" to the rivals and "who is first?" to the race.
 */
import { makeSolid, type PhysicsWorld, type Solid } from '../engine/physics.ts';
import type { Zone } from './terrain.ts';
import { hyp } from '../engine/math.ts';

interface P3 { x: number; y: number; z: number }
export type Tema = 'sorra' | 'neu' | 'nuvol';
export interface PistaDef {
  id: string;
  nom: string;
  zone: Zone;
  tema: Tema;
  pista: string;
  /** half width between the kerbs */
  hw: number;
  /** x, z, height */
  pts: [number, number, number][];
  /** where she stands to start the race, and the way there on foot */
  at: P3;
  route: P3[];
  /** fractions of the lap */
  caixes: number[];
  turbos: [number, number][];
  rampes: [number, number][];
}
const P = (x: number, y: number, z: number): P3 => ({ x, y, z });

export const PISTES: PistaDef[] = [
  {
    id: 'kartPlatja', nom: 'El circuit del far', zone: 'platja', tema: 'sorra', hw: 4.6,
    pista: 'Puja al kart al costat del far i fes tres voltes sobre el mar',
    pts: [[-76, 68, 3.1], [-76, 57, 3.1], [-81, 43, 2.8], [-92, 33, 2.4], [-106, 36, 2.6], [-113, 50, 3.4], [-105, 63, 4.4], [-111, 78, 4.2], [-105, 93, 3], [-91, 99, 2.4], [-79, 91, 2.6], [-80, 79, 3]],
    at: P(-68.5, 3, 64), route: [P(-54, 2.6, 57), P(-55.5, 2.9, 61), P(-58.5, 3, 66.2), P(-64, 3, 66.8), P(-68.5, 3, 64)],
    caixes: [0.17, 0.5, 0.8], turbos: [[0.08, 0], [0.42, 1.8], [0.66, -1.8]], rampes: [[0.29, 0], [0.9, 0]],
  },
  {
    id: 'kartPirineu', nom: 'El circuit de la neu', zone: 'pirineu', tema: 'neu', hw: 4.8,
    pista: 'Darrere el bosc de les flors hi ha un circuit nevat',
    pts: [[-77, -14, 6.8], [-77, -27, 7.5], [-84, -42, 9.4], [-90, -58, 11.4], [-95, -76, 13.4], [-105, -84, 13.8], [-113.5, -73, 12.6], [-110, -59, 11.2], [-102, -48, 10.2], [-108, -34, 9.4], [-113, -19, 8.8], [-107, -5, 8], [-92, -1, 7.2], [-82, -4, 6.8]],
    at: P(-67.6, 6.5, -17.6), route: [P(-54, 6.5, -17), P(-61, 6.5, -13.6), P(-67.6, 6.5, -17.6)],
    caixes: [0.14, 0.46, 0.76], turbos: [[0.06, 0], [0.38, -1.9], [0.62, 1.9]], rampes: [[0.25, 0], [0.87, 0]],
  },
  {
    id: 'kartIlles', nom: 'El circuit dels núvols', zone: 'illes', tema: 'nuvol', hw: 5,
    pista: 'Un circuit de colors entre els núvols, passada l’illa del Lloro',
    pts: [[80, 50, 9.7], [95, 50, 9.7], [107, 57, 10.8], [112, 70, 12.8], [106, 82, 14], [108, 96, 13.2], [98, 107, 11.4], [83, 107, 10.6], [73, 97, 11.4], [77, 83, 13], [69, 73, 13], [62, 62, 11.2], [67, 52, 9.9]],
    at: P(88.6, 9.4, 38.4), route: [P(88.5, 9.4, 33), P(88.6, 9.4, 38.4)],
    caixes: [0.15, 0.47, 0.78], turbos: [[0.07, 0], [0.36, 2], [0.58, -2], [0.72, 0]], rampes: [[0.27, 0], [0.88, 0]],
  },
];

const CELL = 8;
/** Pavement outside the kerbs, where the palms and lamps stand. */
export const VORA = 1.7;

export interface Lloc { i: number; s: number; lat: number; y: number; d: number }

export class Road {
  readonly def: PistaDef;
  readonly hw: number;
  readonly n: number;
  readonly len: number;
  readonly step: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  /** unit direction on the plane */
  readonly tx: Float32Array;
  readonly tz: Float32Array;
  readonly solid: Solid;
  readonly rampes: { solid: Solid; s: number }[] = [];
  private readonly cells = new Map<number, number[]>();

  constructor(def: PistaDef) {
    this.def = def;
    this.hw = def.hw;
    // dense closed Catmull-Rom, then one sample per metre
    const c = def.pts;
    const N = c.length;
    const raw: number[][] = [];
    for (let i = 0; i < N; i++) {
      const [a, b, d, e] = [c[(i + N - 1) % N]!, c[i]!, c[(i + 1) % N]!, c[(i + 2) % N]!];
      for (let k = 0; k < 40; k++) {
        const t = k / 40;
        const f = (q: 0 | 1 | 2) => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t);
        raw.push([f(0), f(2), f(1)]);
      }
    }
    const acc = [0];
    for (let i = 1; i <= raw.length; i++) {
      const [p, q] = [raw[i - 1]!, raw[i % raw.length]!];
      acc.push(acc[i - 1]! + hyp(q[0]! - p[0]!, q[2]! - p[2]!));
    }
    this.len = acc.at(-1)!;
    const n = (this.n = Math.round(this.len));
    this.step = this.len / n;
    [this.x, this.y, this.z, this.tx, this.tz] = [0, 0, 0, 0, 0].map(() => new Float32Array(n)) as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
    for (let i = 0, k = 0; i < n; i++) {
      const s = i * this.step;
      while (acc[k + 1]! < s) k++;
      const t = (s - acc[k]!) / (acc[k + 1]! - acc[k]!);
      const [p, q] = [raw[k]!, raw[(k + 1) % raw.length]!];
      this.x[i] = p[0]! + (q[0]! - p[0]!) * t;
      this.y[i] = p[1]! + (q[1]! - p[1]!) * t;
      this.z[i] = p[2]! + (q[2]! - p[2]!) * t;
    }
    const w = def.hw + VORA + 1;
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i + n - 1) % n, (i + 1) % n];
      const dx = this.x[b]! - this.x[a]!;
      const dz = this.z[b]! - this.z[a]!;
      const l = hyp(dx, dz);
      this.tx[i] = dx / l;
      this.tz[i] = dz / l;
      for (let u = Math.floor((this.x[i]! - w) / CELL); u <= Math.floor((this.x[i]! + w) / CELL); u++)
        for (let v = Math.floor((this.z[i]! - w) / CELL); v <= Math.floor((this.z[i]! + w) / CELL); v++) {
          const k = (u + 512) * 1024 + v + 512;
          const q = this.cells.get(k);
          if (q) q.push(i);
          else this.cells.set(k, [i]);
        }
    }
    this.solid = makeSolid({ x: 0, z: 0, y1: 0, tag: 'pista', surf: def.tema === 'neu' ? 'neu' : def.tema === 'nuvol' ? 'nuvol' : 'fusta', oneWay: true, thin: true });
  }

  private readonly out: Lloc = { i: 0, s: 0, lat: 0, y: 0, d: 0 };
  /** Where a point falls on the road. The result is reused. Null far from it. */
  find(x: number, z: number, far = false): Lloc | null {
    let l = this.cells.get((Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512);
    let best = -1;
    let bd = Infinity;
    if (!l) {
      if (!far) return null;
      l = Array.from({ length: this.n }, (_, i) => i);
    }
    for (const i of l) {
      const d = (this.x[i]! - x) ** 2 + (this.z[i]! - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    const [dx, dz] = [x - this.x[best]!, z - this.z[best]!];
    const [tx, tz] = [this.tx[best]!, this.tz[best]!];
    const along = Math.max(-this.step, Math.min(this.step, dx * tx + dz * tz));
    const j = (best + (along >= 0 ? 1 : this.n - 1)) % this.n;
    const o = this.out;
    o.i = best;
    o.s = (((best * this.step + along) % this.len) + this.len) % this.len;
    o.lat = dz * tx - dx * tz;
    o.y = this.y[best]! + ((this.y[j]! - this.y[best]!) * Math.abs(along)) / this.step;
    o.d = Math.sqrt(bd);
    return o;
  }
  /** Height of the pavement at a point, or -Infinity outside it. */
  top(x: number, z: number): number {
    const l = this.find(x, z);
    return l && Math.abs(l.lat) <= this.hw + VORA && l.d < this.hw + VORA + 1 ? l.y : -Infinity;
  }
  /** Point at a distance along the lap and to the right of the centre. */
  at(s: number, lat = 0): { x: number; y: number; z: number; yaw: number } {
    const u = ((((s / this.step) % this.n) + this.n) % this.n);
    const i = Math.floor(u) % this.n;
    const j = (i + 1) % this.n;
    const t = u - Math.floor(u);
    const f = (a: Float32Array) => a[i]! + (a[j]! - a[i]!) * t;
    const [tx, tz] = [f(this.tx), f(this.tz)];
    return { x: f(this.x) - tz * lat, y: f(this.y), z: f(this.z) + tx * lat, yaw: Math.atan2(tx, tz) };
  }
  slope(s: number) {
    return (this.at(s + 1.5).y - this.at(s - 1.5).y) / 3;
  }

  /** Adds the pavement and the ramps to the world. */
  build(w: PhysicsWorld) {
    w.roads.push(this);
    for (const [f, lat] of this.def.rampes) {
      const s = f * this.len;
      const p = this.at(s, lat);
      const solid = w.add(makeSolid({ x: p.x, z: p.z, y0: p.y - 0.2, y1: p.y + 0.46, hw: 2.1, hd: 1.5, sz: 0.3 + this.slope(s), oneWay: true, thin: true, tag: 'rampa', surf: 'fusta' }, p.yaw));
      this.rampes.push({ solid, s });
    }
  }
}
