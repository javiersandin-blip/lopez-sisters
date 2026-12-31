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
  /** x, z, height and, where the road is wider or narrower than hw, half its width there */
  pts: [number, number, number, number?][];
  /** where she stands to start the race, and the way there on foot */
  at: P3;
  route: P3[];
  /** fractions of the lap */
  caixes: number[];
  turbos: [number, number][];
  rampes: [number, number][];
  /** what gets in the way: fraction of the lap, side, how far it moves to each side and seconds to go and come back */
  nosa: [number, number, number, number][];
}
const P = (x: number, y: number, z: number): P3 => ({ x, y, z });

export const PISTES: PistaDef[] = [
  {
    id: 'kartPlatja', nom: 'El circuit del far', zone: 'platja', tema: 'sorra', hw: 4.6,
    pista: 'Puja al kart al costat del far i fes tres voltes sobre el mar',
    pts: [[-76, 68, 3.1], [-76, 56, 3.1], [-81, 43, 2.8], [-92, 33, 2.4], [-105, 35, 2.6], [-113, 47, 3.4], [-106, 61, 4.6], [-114.5, 75, 5.2], [-104, 88, 4.4], [-114.5, 101, 3.6], [-104, 114.5, 3, 5.4], [-88, 113, 3, 6.4], [-70, 105, 3.4, 5.4], [-54, 110, 4.6], [-36, 113, 6], [-18, 109, 6.4], [-9, 98, 5.6], [-13, 84, 4.8], [-26, 74, 4.4], [-41, 73, 4], [-50, 82, 3.4], [-58, 92, 3], [-70, 92, 2.8], [-76, 81, 3]],
    at: P(-68.5, 3, 64), route: [P(-54, 2.6, 57), P(-55.5, 2.9, 61), P(-58.5, 3, 66.2), P(-64, 3, 66.8), P(-68.5, 3, 64)],
    caixes: [0.1, 0.3, 0.52, 0.72, 0.9], turbos: [[0.05, 0], [0.2, 1.8], [0.36, -1.8], [0.58, 0], [0.8, 1.8]], rampes: [[0.16, 0], [0.46, 0], [0.66, 0], [0.95, 0]],
    nosa: [[0.24, 0, 2.6, 5], [0.39, 0, 3.6, 6], [0.62, 0, 2.6, 4.6], [0.86, 0, 2.6, 5.4]],
  },
  {
    id: 'kartPirineu', nom: 'El circuit de la neu', zone: 'pirineu', tema: 'neu', hw: 4.8,
    pista: 'Darrere el bosc de les flors hi ha un circuit nevat',
    pts: [[-77, -14, 6.8], [-77, -27, 7.6], [-83, -41, 9.6], [-90, -55, 12], [-89, -70, 14.4], [-94, -84, 16.6], [-90, -98, 18.6], [-95, -113, 19.8, 5.4], [-110, -114, 19, 5.4], [-114.5, -100, 17.4], [-105.5, -86, 15.8], [-114.5, -72, 14.2], [-105.5, -59, 12.8], [-114.5, -46, 11.6], [-105, -36, 10.8, 5.4], [-97, -25, 10.2, 5.8], [-105, -12, 9.6, 5.4], [-115.5, 0, 9], [-112, 15, 8.4], [-98, 21, 7.8], [-88, 11, 7.2], [-80, 0, 6.8]],
    at: P(-67.6, 6.5, -17.6), route: [P(-54, 6.5, -17), P(-61, 6.5, -13.6), P(-67.6, 6.5, -17.6)],
    caixes: [0.1, 0.29, 0.5, 0.7, 0.88], turbos: [[0.05, 0], [0.2, -1.9], [0.44, 1.9], [0.6, -1.9], [0.82, 0]], rampes: [[0.15, 0], [0.38, 0], [0.56, 0], [0.94, 0]],
    nosa: [[0.24, 0, 2.7, 5.4], [0.47, 0, 2.7, 4.8], [0.66, 0, 3.2, 6], [0.78, 0, 2.7, 5]],
  },
  {
    id: 'kartIlles', nom: 'El circuit dels núvols', zone: 'illes', tema: 'nuvol', hw: 5,
    pista: 'Un circuit de colors entre els núvols, passada l’illa del Lloro',
    pts: [[80, 50, 9.7], [95, 50, 9.7], [107, 57, 10.4], [113, 70, 11.4], [108, 84, 11.4], [114, 98, 11.4], [109, 111, 11.4], [97, 113, 11.4], [93, 101, 11.4], [89, 90, 11.6], [76, 84, 12], [62, 86, 12.2, 5.6], [50, 91, 12, 6], [44, 104, 12.4, 5.4], [56, 115, 13.6], [71, 113, 15.6], [81, 101, 17.4], [87, 89, 18.6], [87, 76, 18.6], [77, 67, 17], [63, 70, 14.8], [51, 66, 12.6], [51, 54, 10.8], [64, 48, 9.8]],
    at: P(88.6, 9.4, 38.4), route: [P(88.5, 9.4, 33), P(88.6, 9.4, 38.4)],
    caixes: [0.1, 0.29, 0.49, 0.68, 0.88], turbos: [[0.05, 0], [0.18, 2], [0.36, 0], [0.55, -2], [0.74, 0]], rampes: [[0.14, 0], [0.33, 0], [0.8, 0], [0.94, 0]],
    nosa: [[0.22, 0, 2.8, 5], [0.42, 0, 3.4, 5.6], [0.6, 0, 2.8, 4.8], [0.84, 0, 2.8, 5.4]],
  },
];

const CELL = 8;
/** Pavement outside the kerbs, where the palms and lamps stand. */
export const VORA = 1.7;

export interface Lloc { i: number; s: number; lat: number; y: number; d: number; hw: number }
/** Under a bridge there are two roads in the same place: what is this far up or down is the other one. */
const PIS = 3.2;

/** half windows, in metres, of the averages that round the bends */
const SUAU = [5, 4, 3];
/** The same closed line with points every d metres. */
function remostra(l: number[][], d: number): number[][] {
  const out: number[][] = [];
  let left = 0;
  for (let i = 0; i < l.length; i++) {
    const [p, q] = [l[i]!, l[(i + 1) % l.length]!];
    const m = hyp(q[0]! - p[0]!, q[2]! - p[2]!);
    for (; left < m; left += d) out.push(p.map((v, k) => v + (q[k]! - v) * (left / m)));
    left -= m;
  }
  return out;
}

export class Road {
  readonly def: PistaDef;
  readonly hw: number;
  readonly n: number;
  readonly len: number;
  readonly step: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  /** half width */
  readonly w: Float32Array;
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
        const [wb, wd] = [b[3] ?? def.hw, d[3] ?? def.hw];
        const f = (q: 0 | 1 | 2) => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t);
        const u = t * t * (3 - 2 * t);
        raw.push([f(0), f(2), f(1), wb + (wd - wb) * u]);
      }
    }
    // the bends are rounded off: no inner kerb folds over itself
    const even = remostra(raw, 1);
    for (let pass = 0; pass < SUAU.length; pass++) {
      const from = even.map((p) => [...p]);
      const r = SUAU[pass]!;
      for (let i = 0; i < even.length; i++) for (let q = 0; q < 4; q++) {
        let sum = 0;
        for (let k = -r; k <= r; k++) sum += from[(i + k + even.length) % even.length]![q]!;
        even[i]![q] = sum / (2 * r + 1);
      }
    }
    raw.splice(0, raw.length, ...even);
    const acc = [0];
    for (let i = 1; i <= raw.length; i++) {
      const [p, q] = [raw[i - 1]!, raw[i % raw.length]!];
      acc.push(acc[i - 1]! + hyp(q[0]! - p[0]!, q[2]! - p[2]!));
    }
    this.len = acc.at(-1)!;
    const n = (this.n = Math.round(this.len));
    this.step = this.len / n;
    [this.x, this.y, this.z, this.w, this.tx, this.tz] = [0, 0, 0, 0, 0, 0].map(() => new Float32Array(n)) as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
    for (let i = 0, k = 0; i < n; i++) {
      const s = i * this.step;
      while (acc[k + 1]! < s) k++;
      const t = (s - acc[k]!) / (acc[k + 1]! - acc[k]!);
      const [p, q] = [raw[k]!, raw[(k + 1) % raw.length]!];
      this.x[i] = p[0]! + (q[0]! - p[0]!) * t;
      this.y[i] = p[1]! + (q[1]! - p[1]!) * t;
      this.z[i] = p[2]! + (q[2]! - p[2]!) * t;
      this.w[i] = p[3]! + (q[3]! - p[3]!) * t;
    }
    const w = Math.max(...this.w) + VORA + 1;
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

  private readonly out: Lloc = { i: 0, s: 0, lat: 0, y: 0, d: 0, hw: 0 };
  /** Closest sample to a point; with y, on that floor if there is a bridge. -1 far from the road. */
  private closest(x: number, z: number, far: boolean, y: number, up: boolean): number {
    const l = this.cells.get((Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512);
    if (!l && !far) return -1;
    let best = -1;
    let bd = Infinity;
    for (let k = 0, n = l ? l.length : this.n; k < n; k++) {
      const i = l ? l[k]! : k;
      const h = this.y[i]! - y;
      if (up ? h < PIS : Math.abs(h) > PIS) continue;
      const d = (this.x[i]! - x) ** 2 + (this.z[i]! - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  }
  /** Where a point falls on the road. The result is reused. Null far from it. y tells which floor of a bridge. */
  find(x: number, z: number, far = false, y = NaN): Lloc | null {
    let best = this.closest(x, z, far, y, false);
    if (best < 0) best = this.closest(x, z, far, NaN, false);
    return best < 0 ? null : this.place(best, x, z);
  }
  private place(best: number, x: number, z: number): Lloc {
    const [dx, dz] = [x - this.x[best]!, z - this.z[best]!];
    const [tx, tz] = [this.tx[best]!, this.tz[best]!];
    const along = Math.max(-this.step, Math.min(this.step, dx * tx + dz * tz));
    const j = (best + (along >= 0 ? 1 : this.n - 1)) % this.n;
    const k = Math.abs(along) / this.step;
    const o = this.out;
    o.i = best;
    o.s = (((best * this.step + along) % this.len) + this.len) % this.len;
    o.lat = dz * tx - dx * tz;
    o.y = this.y[best]! + (this.y[j]! - this.y[best]!) * k;
    o.hw = this.w[best]! + (this.w[j]! - this.w[best]!) * k;
    o.d = hyp(dx, dz);
    return o;
  }
  /** Height of the pavement at a point, or -Infinity outside it. With a bridge, the floor that y stands on. */
  top(x: number, z: number, y = NaN): number {
    const i = this.closest(x, z, false, NaN, false);
    if (i < 0) return -Infinity;
    let h = this.on(this.place(i, x, z));
    if (y === y) {
      // the other floor, if the closest one is not the one under these feet
      for (const up of [true, false]) {
        const j = up ? this.closest(x, z, false, this.y[i]!, true) : h > y ? this.closest(x, z, false, y - PIS, false) : -1;
        if (j < 0) continue;
        const q = this.on(this.place(j, x, z));
        if (q <= y && (q > h || h > y)) h = q;
      }
    }
    return h;
  }
  private on(l: Lloc) {
    return Math.abs(l.lat) <= l.hw + VORA && l.d < l.hw + VORA + 1 ? l.y : -Infinity;
  }
  /** Half width at a distance along the lap. */
  half(s: number) {
    const u = ((((s / this.step) % this.n) + this.n) % this.n);
    const i = Math.floor(u) % this.n;
    return this.w[i]! + (this.w[(i + 1) % this.n]! - this.w[i]!) * (u - Math.floor(u));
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
