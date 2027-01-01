/** Rules of the balloon, the penalties, the merry-go-round and the stones that sing. No scene, so that they can be tested. */
import { angleDelta, clamp, hyp } from '../engine/math.ts';
import type { Sis } from './control.ts';
import type { Point } from './pilot.ts';

// ------------------------------------------------------------------ balloon
/** radius of the hoops in the sky */
export const CERCOL = 4.2;
export type VolEvent = 'porta' | 'meta' | 'toca';
/** Hold the button to go up, let go to come down; the stick pushes it along. */
export class Vol {
  x: number;
  y: number;
  z: number;
  vx = 0;
  vy = 0;
  vz = 0;
  yaw = Math.PI / 2;
  t = 0;
  wait = 3;
  i = 0;
  foc = 0;
  done = false;
  readonly portes: readonly Point[];
  private readonly terra: (x: number, z: number) => number;
  onEvent: (e: VolEvent, i: number) => void = () => {};
  constructor(base: Point, portes: readonly Point[], terra: (x: number, z: number) => number) {
    [this.x, this.y, this.z] = [base.x, base.y, base.z];
    this.portes = portes;
    this.terra = terra;
  }
  get lliure() { return !this.portes.length; }
  /** height of the basket over the ground, or over the sea */
  get alt() { return this.y - Math.max(0, this.terra(this.x, this.z)); }
  get propera(): Point | null { return this.portes[this.i] ?? null; }
  step(dt: number, dx: number, dz: number, foc: boolean) {
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    this.t += dt;
    this.foc += (Number(foc) - this.foc) * Math.min(1, dt * 6);
    const l = Math.max(1, hyp(dx, dz));
    const v = this.alt < 0.4 ? 1.2 : 8.2;
    const k = Math.min(1, dt * 1.25);
    this.vx += ((dx / l) * v - this.vx) * k;
    this.vz += ((dz / l) * v - this.vz) * k;
    this.vy += ((foc ? 5.2 : -3.4) - this.vy) * Math.min(1, dt * 1.5);
    const abans = { x: this.x, y: this.y, z: this.z };
    this.x = clamp(this.x + this.vx * dt, -240, -104);
    this.z = clamp(this.z + this.vz * dt, -112, 92);
    this.y = Math.min(44, this.y + this.vy * dt);
    const s = Math.max(0, this.terra(this.x, this.z));
    if (this.y < s) {
      if (this.vy < -1.5) this.onEvent('toca', -this.vy);
      this.y = s;
      this.vy = Math.max(0, this.vy);
    }
    if (hyp(this.vx, this.vz) > 0.8) this.yaw += angleDelta(this.yaw, Math.atan2(this.vx, this.vz)) * Math.min(1, dt * 2);
    const p = this.propera;
    if (!p) return;
    // the middle of the basket passes near enough to the middle of the hoop
    const q = tram(abans, this, p);
    if (q > CERCOL) return;
    this.onEvent('porta', this.i++);
    if (this.i === this.portes.length) {
      this.done = true;
      this.onEvent('meta', 0);
    }
  }
}
function tram(a: Point, b: Point, p: Point) {
  const d = [b.x - a.x, b.y - a.y, b.z - a.z] as const;
  const l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1;
  const u = clamp(((p.x - a.x) * d[0] + (p.y - a.y) * d[1] + (p.z - a.z) * d[2]) / l);
  return hyp(a.x + d[0] * u - p.x, a.y + d[1] * u - p.y, a.z + d[2] * u - p.z);
}

// ------------------------------------------------------------------ penalties
/** half width and height between the posts, radius of the ball */
export const PORTERIA = { hw: 2.42, h: 2.2 } as const;
export const PILOTA = 0.24;
export type PenalEvent = 'xut' | 'gol' | 'para' | 'pal' | 'fora';
/** Shots at goal. Local axes: x across, z towards the goal line, which is at `d`. */
export class Penals {
  readonly d: number;
  readonly n: number;
  readonly sis: Sis;
  readonly ajuda: number;
  x = 0;
  y = PILOTA;
  z = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  /** aim from -1 to 1, and where the keeper stands */
  aim = 0;
  porter = 0;
  salt = 0;
  gols = 0;
  xuts = 0;
  t = 0;
  k = 0;
  estat: 'quieta' | 'vola' | 'fet' | 'fi' = 'quieta';
  private decidit = 0;
  onEvent: (e: PenalEvent, k: number) => void = () => {};
  constructor(sis: Sis, d: number, n: number, ajuda = 0) {
    this.sis = sis;
    this.d = d;
    this.n = n;
    this.ajuda = ajuda;
  }
  /** power 0..1: a soft one stays low, a strong one goes up */
  xuta(power: number) {
    if (this.estat !== 'quieta') return;
    const p = clamp(power, 0.15, 1);
    const v = 9 + p * 8;
    const a = Math.atan2(this.aim * (PORTERIA.hw + 0.25), this.d);
    this.vx = Math.sin(a) * v;
    this.vz = Math.cos(a) * v;
    this.vy = 1.2 + p * 4.3;
    this.estat = 'vola';
    this.k = 0;
    this.xuts++;
    this.decidit = this.porter;
    this.onEvent('xut', p);
  }
  step(dt: number) {
    if (this.estat === 'fi') return;
    this.t += dt;
    this.k += dt;
    const mar = this.sis === 'mar';
    if (this.estat === 'quieta') {
      const w = (mar ? 1.1 : 1.9) * (1 - this.ajuda * 0.15);
      this.porter = Math.sin(this.t * w) * (mar ? 1.2 : 1.55);
      return;
    }
    if (this.estat === 'fet') {
      if (this.k > 1.5) {
        Object.assign(this, { x: 0, y: PILOTA, z: 0, vx: 0, vy: 0, vz: 0, salt: 0, k: 0 });
        this.estat = this.gols >= this.n ? 'fi' : 'quieta';
      }
    }
    if (this.estat === 'vola') {
      // she jumps towards the ball, a little late
      if (this.k > (mar ? 0.3 : 0.16)) {
        const vol = clamp(this.x + this.vx * 0.2, -2.1, 2.1);
        const max = (mar ? 1.8 : 3.3) * dt;
        this.porter += clamp(vol - this.porter, -max, max);
        this.salt = clamp(Math.abs(this.porter - this.decidit) * 1.4 + (this.k - 0.16));
      }
    }
    const z0 = this.z;
    this.vy -= 9.8 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    if (this.y < PILOTA) {
      this.y = PILOTA;
      this.vy *= -0.5;
      if (Math.abs(this.vy) < 0.6) this.vy = 0;
      const f = Math.exp(-1.2 * dt);
      this.vx *= f;
      this.vz *= f;
    }
    // the net stops it
    if (this.estat === 'fet' && this.z > this.d + 1.0) {
      this.z = this.d + 1.0;
      this.vz = 0;
      this.vx *= 0.9;
    }
    if (this.estat !== 'vola') return;
    const g = this.d - 0.35;
    if (z0 < g && this.z >= g && Math.abs(this.x - this.porter) < (mar ? 0.42 : 0.62) + PILOTA * 0.6 && this.y < (mar ? 1.3 : 1.75)) {
      this.vz *= -0.35;
      this.vx = (this.x - this.porter) * 3 + this.vx * 0.3;
      this.vy = Math.max(1.6, this.vy);
      this.acaba('para');
    } else if (z0 < this.d && this.z >= this.d) {
      const ax = Math.abs(this.x);
      if (ax < PORTERIA.hw - 0.08 && this.y < PORTERIA.h - 0.05) {
        this.gols++;
        this.vz *= 0.35;
        this.acaba('gol');
      } else if (ax < PORTERIA.hw + 0.26 && this.y < PORTERIA.h + 0.26) {
        this.z = this.d - 0.05;
        this.vz *= -0.5;
        this.acaba('pal');
      } else this.acaba('fora');
    } else if (this.k > 2.2 || hyp(this.vx, this.vz) < 0.4) this.acaba('fora');
  }
  private acaba(e: PenalEvent) {
    this.estat = 'fet';
    this.k = 0;
    this.onEvent(e, this.gols);
  }
  get medalla(): 'or' | 'plata' | 'bronze' {
    const falla = this.xuts - this.gols;
    return falla <= (this.sis === 'mar' ? 3 : 2) ? 'or' : falla <= 6 ? 'plata' : 'bronze';
  }
}

// ------------------------------------------------------------------ merry-go-round
/** seconds for a whole turn */
export const VOLTA = 7.5;
/** Every time her horse passes under the ring there is a moment to catch it. */
export class Anella {
  /** angle of her horse; the ring hangs at 0 */
  a = -Math.PI * 1.25;
  n = 0;
  readonly cal: number;
  readonly marge: number;
  /** passed without catching it */
  perdudes = 0;
  private agafada = false;
  constructor(cal: number, sis: Sis, ajuda = 0) {
    this.cal = cal;
    this.marge = (sis === 'mar' ? 0.42 : 0.3) + ajuda * 0.08;
  }
  get aprop() { return !this.agafada && Math.abs(angleDelta(this.a, 0)) < this.marge; }
  get done() { return this.n >= this.cal; }
  /** true when it has just been missed */
  step(dt: number): boolean {
    const abans = angleDelta(0, this.a);
    this.a += (dt * Math.PI * 2) / VOLTA;
    const ara = angleDelta(0, this.a);
    if (abans > 2 && ara < -2) this.agafada = false;
    const falla = !this.agafada && abans <= this.marge && ara > this.marge && ara < 1;
    if (falla) this.perdudes++;
    return falla;
  }
  prova(): boolean {
    if (!this.aprop || this.done) return false;
    this.agafada = true;
    this.n++;
    return true;
  }
}

// ------------------------------------------------------------------ stones
/** «Frère Jacques», from 0 (do) to 7 (high do): which stone, and how many times it sounds. Traditional. */
export const TONADA: readonly (readonly [number, number])[] = [
  [0, 1], [1, 1], [2, 1], [0, 2], [1, 1], [2, 1], [0, 1], [2, 1], [3, 1], [4, 1], [2, 1], [3, 1], [4, 2],
  [5, 1], [4, 1], [3, 1], [2, 1], [0, 1], [4, 1], [5, 1], [4, 1], [3, 1], [2, 1], [0, 1],
];
export const MITJA = 13;
/** MIDI notes of the stones */
export const NOTES = [60, 62, 64, 65, 67, 69, 71, 72] as const;
