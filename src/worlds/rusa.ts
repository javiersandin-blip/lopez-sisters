/** The roller coaster of the fair: its track and how a car runs on it. No scene, so that it can be tested. */
import { clamp, hyp } from '../engine/math.ts';
import { FIRA } from './ponent.ts';

/** x, height of the rails over a ground at 6, z: a closed loop that begins in the station. Lifted by a chain up to the top. */
const PUNTS: readonly (readonly [number, number, number])[] = [
  [-206, 7, 30], [-206, 7, 23], [-206.4, 7.4, 16.5], [-209, 9.6, 10], [-214.5, 13, 5.5], [-222, 16.6, 4], [-229.5, 18.6, 6],
  [-234.5, 16.6, 12], [-235.5, 11.2, 19.5], [-232, 7.9, 26.5], [-225.5, 9.2, 29], [-219.5, 13.4, 26], [-217.5, 15.2, 19.5], [-220.5, 13, 13.5],
  [-226.5, 9.3, 12.5], [-229, 7.9, 18], [-225, 7.9, 22.6], [-218.5, 7.9, 23.2], [-213.4, 7.6, 27], [-212.6, 7.3, 33], [-209.3, 7, 36.2],
];
/** the hill of the park is higher than that */
const PUJA = FIRA.y - 6;
/** where the chain lets go, as a part of the whole lap */
const CIM = 6;
const G = 9.5;

export class Rails {
  readonly len: number;
  /** distance of the highest point */
  readonly cim: number;
  /** six numbers a point: position and direction, one every PAS metres */
  private readonly p: Float32Array;
  private readonly n: number;
  static readonly PAS = 0.25;

  constructor() {
    const q = PUNTS;
    const N = q.length;
    const at = (t: number, k: 0 | 1 | 2) => {
      const i = Math.floor(t);
      const u = t - i;
      const [a, b, c, d] = [-1, 0, 1, 2].map((j) => q[(i + j + N) % N]![k]) as [number, number, number, number];
      return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
    };
    const fi: [number, number, number, number][] = [[at(0, 0), at(0, 1) + PUJA, at(0, 2), 0]];
    let s = 0;
    let cim = 0;
    for (let k = 1; k <= N * 80; k++) {
      const t = k / 80;
      const a = fi[k - 1]!;
      const b = [at(t % N, 0), at(t % N, 1) + PUJA, at(t % N, 2)] as const;
      s += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      fi.push([...b, s]);
      if (k === CIM * 80) cim = s;
    }
    this.len = s;
    this.cim = cim;
    this.n = Math.floor(s / Rails.PAS);
    this.p = new Float32Array(this.n * 3);
    let j = 0;
    for (let i = 0; i < this.n; i++) {
      const d = (i * s) / this.n;
      while (fi[j + 1]![3] < d) j++;
      const [a, b] = [fi[j]!, fi[j + 1]!];
      const u = (d - a[3]) / (b[3] - a[3]);
      for (let k = 0; k < 3; k++) this.p[i * 3 + k] = a[k]! + (b[k]! - a[k]!) * u;
    }
  }
  private cord(s: number, k: number) {
    const f = ((((s / this.len) % 1) + 1) % 1) * this.n;
    const i = Math.floor(f);
    const u = f - i;
    return this.p[(i % this.n) * 3 + k]! * (1 - u) + this.p[((i + 1) % this.n) * 3 + k]! * u;
  }
  /** Position, heading, slope (up is positive) and how much it turns (to the left is positive). */
  at(s: number) {
    const [x, y, z] = [this.cord(s, 0), this.cord(s, 1), this.cord(s, 2)];
    const d = 0.8;
    const dx = this.cord(s + d, 0) - this.cord(s - d, 0);
    const dy = this.cord(s + d, 1) - this.cord(s - d, 1);
    const dz = this.cord(s + d, 2) - this.cord(s - d, 2);
    const yaw = Math.atan2(dx, dz);
    const e = Math.atan2(this.cord(s + 2.4, 0) - x, this.cord(s + 2.4, 2) - z) - Math.atan2(x - this.cord(s - 2.4, 0), z - this.cord(s - 2.4, 2));
    return { x, y, z, yaw, puja: Math.atan2(dy, hyp(dx, dz)), gir: clamp((Math.atan2(Math.sin(e), Math.cos(e)) / 2.4) * 1.0, -1, 1) };
  }
}

export type RusaEvent = 'espurna' | 'perd' | 'cim' | 'fi';
/** Side where each spark hangs: to catch it she leans that way, or raises her arms when it is above. */
export interface Espurna { s: number; lloc: -1 | 0 | 1 }

/** One lap: the car runs by itself and she leans to catch the sparks. */
export class Rusa {
  readonly r: Rails;
  readonly espurnes: Espurna[] = [];
  s = 0;
  v = 0;
  wait = 2.2;
  t = 0;
  fetes = 0;
  /** -1 left, 1 right; up: arms raised */
  lean = 0;
  up = 0;
  done = false;
  private i = 0;
  private cim = false;
  onEvent: (e: RusaEvent, i: number) => void = () => {};

  constructor(r: Rails, facil: boolean) {
    this.r = r;
    const pas = facil ? 11 : 7.5;
    const ordre = [1, 0, -1, 1, -1, 0, 1, 1, -1, 0, -1, 1, 0, -1] as const;
    for (let s = r.cim * 0.45, k = 0; s < r.len - 9; s += pas, k++) this.espurnes.push({ s, lloc: ordre[k % ordre.length]! });
  }
  /** x: where the stick points, amunt: button held */
  step(dt: number, x: number, amunt: boolean) {
    if (this.done) return;
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    this.t += dt;
    const k = Math.min(1, dt * 11);
    this.up += (Number(amunt) - this.up) * k;
    this.lean += (clamp(x * 1.5, -1, 1) * (1 - this.up * 0.7) - this.lean) * k;
    const { r } = this;
    const q = r.at(this.s);
    const falta = r.len - this.s;
    if (this.s < r.cim) this.v += (Math.min(5.2, 2 + this.s) - this.v) * Math.min(1, dt * 3);
    else {
      this.v += (-Math.sin(q.puja) * G - 0.018 * this.v * this.v) * dt;
      this.v = clamp(this.v, 5, 15.5);
      if (falta < 15) this.v = Math.min(this.v, 1.4 + falta * 0.75);
    }
    const abans = this.s;
    this.s = Math.min(r.len, this.s + this.v * dt);
    if (!this.cim && this.s >= r.cim - 1) {
      this.cim = true;
      this.onEvent('cim', 0);
    }
    for (let e = this.espurnes[this.i]; e && e.s >= abans && e.s < this.s; e = this.espurnes[this.i]) {
      const be = this.agafa(e);
      if (be) this.fetes++;
      this.onEvent(be ? 'espurna' : 'perd', this.i++);
    }
    if (this.s >= r.len - 0.05) {
      this.done = true;
      this.onEvent('fi', 0);
    }
  }
  private agafa(e: Espurna) {
    return e.lloc === 0 ? this.up > 0.5 : this.lean * e.lloc > 0.45;
  }
  /** The one that comes next. */
  get propera(): Espurna | null { return this.espurnes[this.i] ?? null; }
}
