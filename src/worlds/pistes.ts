/**
 * The snow runs of Andorra: lines that go down the mountain. The ground is carved along them (see terrain.ts),
 * so that what is seen, walked and skied is the same surface. No rendering here.
 */
import { clamp, hyp, smooth } from '../engine/math.ts';

/** x, z, height, half width */
type P4 = readonly [number, number, number, number];
export interface Punt { s: number; lat: number; y: number; d: number; hw: number }

export class Pista {
  readonly n: number;
  readonly len: number;
  readonly step: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  readonly w: Float32Array;
  readonly tx: Float32Array;
  readonly tz: Float32Array;

  constructor(pts: readonly P4[]) {
    // smooth curve through the points, then samples one metre apart
    const raw: number[][] = [];
    const at = (i: number) => pts[clamp(i, 0, pts.length - 1)]!;
    for (let i = 0; i < pts.length - 1; i++)
      for (let k = 0; k < 24; k++) {
        const t = k / 24;
        const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
        raw.push([0, 1, 2, 3].map((q) => 0.5 * (2 * b[q]! + (c[q]! - a[q]!) * t + (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * t * t + (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * t ** 3)));
      }
    raw.push([...pts.at(-1)!]);
    // even samples, then rounder bends: a ski cannot turn on the spot
    const even = [raw[0]!];
    for (let i = 1, left = 1; i < raw.length; i++) {
      let [p, q] = [raw[i - 1]!, raw[i]!];
      let d = hyp(q[0]! - p[0]!, q[1]! - p[1]!);
      while (d >= left) {
        const t = left / d;
        p = p.map((v, k) => v + (q[k]! - v) * t);
        even.push(p);
        d -= left;
        left = 1;
      }
      left -= d;
    }
    even.push(raw.at(-1)!);
    for (let r = 0; r < 14; r++)
      for (let i = 1; i < even.length - 1; i++) for (const k of [0, 1]) even[i]![k] = (even[i - 1]![k]! + 2 * even[i]![k]! + even[i + 1]![k]!) / 4;
    raw.splice(0, raw.length, ...even);
    const acc = [0];
    for (let i = 1; i < raw.length; i++) acc.push(acc[i - 1]! + hyp(raw[i]![0]! - raw[i - 1]![0]!, raw[i]![1]! - raw[i - 1]![1]!));
    this.len = acc.at(-1)!;
    const n = (this.n = Math.round(this.len) + 1);
    this.step = this.len / (n - 1);
    [this.x, this.z, this.y, this.w, this.tx, this.tz] = [0, 0, 0, 0, 0, 0].map(() => new Float32Array(n)) as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
    const to = [this.x, this.z, this.y, this.w];
    for (let i = 0, k = 0; i < n; i++) {
      const s = Math.min(i * this.step, this.len - 1e-4);
      while (acc[k + 1]! < s) k++;
      const t = (s - acc[k]!) / (acc[k + 1]! - acc[k]!);
      to.forEach((a, q) => (a[i] = raw[k]![q]! + (raw[k + 1]![q]! - raw[k]![q]!) * t));
    }
    // an even way down: no steps where the hand-made points meet
    for (let r = 0; r < 12; r++) for (let i = 1; i < n - 1; i++) this.y[i] = (this.y[i - 1]! + 2 * this.y[i]! + this.y[i + 1]!) / 4;
    for (let i = 0; i < n; i++) {
      const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
      const [dx, dz] = [this.x[b]! - this.x[a]!, this.z[b]! - this.z[a]!];
      const l = hyp(dx, dz);
      this.tx[i] = dx / l;
      this.tz[i] = dz / l;
    }
  }
  private readonly out: Punt = { s: 0, lat: 0, y: 0, d: 0, hw: 0 };
  /** Where a point falls on the run; the result is reused. near: only look around that distance, so that the row below does not count. */
  find(x: number, z: number, near = -1, reach = 9): Punt {
    const n = this.n;
    const m = near < 0 ? 0 : Math.round(near / this.step);
    const [a, b] = near < 0 ? [0, n - 1] : [Math.max(0, m - reach), Math.min(n - 1, m + reach)];
    let best = a;
    let bd = Infinity;
    for (let i = a; i <= b; i++) {
      const d = (this.x[i]! - x) ** 2 + (this.z[i]! - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    const [dx, dz] = [x - this.x[best]!, z - this.z[best]!];
    const [tx, tz] = [this.tx[best]!, this.tz[best]!];
    const along = clamp(dx * tx + dz * tz, -this.step, this.step);
    const j = clamp(best + (along >= 0 ? 1 : -1), 0, n - 1);
    const k = Math.abs(along) / this.step;
    const o = this.out;
    o.s = clamp(best * this.step + along, 0, this.len);
    o.lat = dz * tx - dx * tz;
    o.y = this.y[best]! + (this.y[j]! - this.y[best]!) * k;
    o.hw = this.w[best]! + (this.w[j]! - this.w[best]!) * k;
    o.d = Math.sqrt(bd);
    return o;
  }
  /** Point at a distance along the run and to the right of its middle. */
  at(s: number, lat = 0): { x: number; y: number; z: number; yaw: number } {
    const u = clamp(s / this.step, 0, this.n - 1.001);
    const i = Math.floor(u);
    const t = u - i;
    const f = (a: Float32Array) => a[i]! + (a[i + 1]! - a[i]!) * t;
    const [tx, tz] = [f(this.tx), f(this.tz)];
    return { x: f(this.x) - tz * lat, y: f(this.y), z: f(this.z) + tx * lat, yaw: Math.atan2(tx, tz) };
  }
  half(s: number) {
    return this.w[clamp(Math.round(s / this.step), 0, this.n - 1)]!;
  }
}

/** The ski run comes and goes four times across the face of the mountain; the sledge run goes round behind it. */
export const ESQUI = new Pista([
  [86, -113, 45, 4.6], [97, -112.5, 43.6, 4.2], [107, -111, 41.8, 4], [113.4, -105.5, 39.9, 4], [110, -98.6, 38, 4], [100, -98, 36, 4], [90, -99.5, 34, 4], [81.5, -96.5, 32, 4],
  [79.5, -89, 30.2, 4], [86, -84, 28.4, 4], [96, -85, 26.4, 4], [106, -84.5, 24.3, 4], [112.8, -79, 22.2, 4], [110, -71.8, 20.3, 4], [100, -70.6, 18.4, 4], [90, -71.5, 16.5, 4.2], [82.5, -68, 14.7, 4.4],
  [82.5, -61, 13.2, 4.8], [89, -56, 12.1, 5.4], [96, -54, 12, 6],
]);
export const TRINEU = new Pista([
  [80, -112, 45, 4], [71, -114.5, 42.4, 3], [60, -115, 39.4, 2.9], [49, -112, 36.4, 2.9], [39, -106.5, 33.4, 3], [35.5, -98, 30.6, 3], [41, -91.5, 28, 3], [51, -92, 25.4, 2.9], [60, -91.5, 23, 2.9],
  [67.5, -86, 20.6, 3], [67, -78, 18.4, 3], [62, -70.5, 16.4, 3], [65, -62.5, 14.4, 3.2], [73, -58, 12.8, 3.6], [82, -53, 12, 5],
]);
export const PISTES_NEU = [ESQUI, TRINEU] as const;

/** Level places of the resort: the village, the snow garden and the top. */
export const PLANELLS = [
  { x: 92, z: -52, r: 9.5, y: 12, b: 4 },
  { x: 109, z: -54, r: 9, y: 12, b: 4 },
  { x: 82, z: -47, r: 4, y: 12, b: 4 },
  { x: 83, z: -112.5, r: 5.6, y: 45, b: 3 },
] as const;

/** Mountain of Andorra at a point: its height, how much it counts there (0 = the old ground) and how much of a groomed run it is. */
export function andorra(x: number, z: number): { y: number; k: number; pista: number } | null {
  if (x < 14 || z > -34) return null;
  let sum = 0;
  let ws = 0;
  let run = 1e9;
  for (const p of PISTES_NEU)
    for (let i = 0; i < p.n; i++) {
      const d = hyp(p.x[i]! - x, p.z[i]! - z);
      const e = d - p.w[i]!;
      const q = 1 / (d * d * d + 2);
      sum += p.y[i]! * q;
      ws += q;
      if (e < run) run = e;
    }
  let far = run;
  for (const c of PLANELLS) far = Math.min(far, hyp(c.x - x, c.z - z) - c.r);
  if (far > 17) return null;
  // between the runs the mountain is the mean of what is around, a little higher: banks of snow
  let y = sum / ws;
  // the exact height on the run, by its closest stretch
  let pista = 0;
  for (const p of PISTES_NEU) {
    const f = p.find(x, z);
    const e = Math.abs(f.d) - f.hw;
    const k = 1 - smooth(0.7, 2.6, e);
    if (k > pista) pista = k;
    if (k > 0) y += (f.y - y) * k;
  }
  for (const c of PLANELLS) {
    const d = hyp(c.x - x, c.z - z);
    if (d < c.r + c.b) {
      const k = 1 - smooth(c.r, c.r + c.b, d);
      y += (c.y - y) * k;
      pista = Math.max(pista, k);
    }
  }
  // to the south it ends at the sea
  return { y, k: (1 - smooth(4, 17, far)) * smooth(-38.5, -43, z), pista };
}
