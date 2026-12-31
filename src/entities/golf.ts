/**
 * Minigolf on the deck over the sea. Rules only, without a scene, so that they can be tested.
 * The ball moves on a plane: curbs, mushrooms and the duck make it bounce, hills and belts push it.
 */
import { clamp, hyp } from '../engine/math.ts';
import type { Sis } from './control.ts';

export interface XZ { x: number; z: number }
/** gaussian hill: height h, size r */
export interface Turo extends XZ { r: number; h: number }
export interface Cinta { x0: number; x1: number; z0: number; z1: number; ax: number; az: number }
export interface Forat {
  nom: string;
  par: number;
  tee: XZ;
  cup: XZ;
  /** where to aim on the way to the cup */
  cami: XZ[];
  /** the curb, a closed line around the green */
  vora: XZ[];
  bolets: (XZ & { r: number })[];
  turons: Turo[];
  cintes: Cinta[];
  /** windmill: the ball goes through its door along z */
  moli?: XZ;
  /** a duck that goes from one curb to the other */
  anec?: XZ & { ample: number; r: number };
}
const q = (x: number, z: number): XZ => ({ x, z });
const rect = (x0: number, z0: number, x1: number, z1: number) => [q(x0, z0), q(x1, z0), q(x1, z1), q(x0, z1)];

export const COBERTA = { x: 22.5, z: 109, y: 1.05, w: 29, d: 22 };
export const FORATS: Forat[] = [
  { nom: 'Per començar', par: 2, tee: q(11.5, 100.7), cup: q(11.5, 109.2), cami: [], vora: rect(10.3, 99.5, 12.7, 110.5), bolets: [], turons: [{ x: 11.5, z: 105.2, r: 1, h: 0.14 }], cintes: [] },
  { nom: 'El molí', par: 3, tee: q(17, 116.8), cup: q(17, 103.4), cami: [], vora: rect(15.9, 102, 18.1, 118), bolets: [], turons: [], cintes: [], moli: q(17, 109.6) },
  { nom: 'El colze', par: 3, tee: q(22, 100.7), cup: q(29.7, 111.7), cami: [q(22, 111.9)], vora: [q(20.8, 99.5), q(23.2, 99.5), q(23.2, 110.4), q(31, 110.4), q(31, 112.9), q(22.4, 112.9), q(20.8, 111.3)], bolets: [], turons: [], cintes: [] },
  { nom: 'Els bolets', par: 3, tee: q(28.5, 107.2), cup: q(28.5, 100.8), cami: [], vora: rect(26, 99.5, 31, 108.4), bolets: [{ ...q(28.5, 103.6), r: 0.42 }, { ...q(27, 102.2), r: 0.42 }, { ...q(30, 102.2), r: 0.42 }, { ...q(26.9, 105.2), r: 0.42 }, { ...q(30.1, 105.2), r: 0.42 }], turons: [], cintes: [] },
  { nom: 'L’aneguet', par: 4, tee: q(34.3, 100.7), cup: q(26.3, 117.2), cami: [q(34.3, 117.4)], vora: [q(33, 99.5), q(35.6, 99.5), q(35.6, 116.9), q(34, 118.5), q(25, 118.5), q(25, 115.9), q(33, 115.9)], bolets: [], turons: [], cintes: [{ x0: 33.3, x1: 35.3, z0: 105, z1: 109, ax: 0, az: 4.4 }], anec: { ...q(30, 117.2), ample: 0.85, r: 0.3 } },
];

export const BOLA = 0.1;
/** hw of the door and size of the windmill around it */
export const PORTA = 0.45;
const MOLI = { hw: 1.1, hd: 0.65 };
/** strokes after which the ball goes in by itself */
export const MAX = 8;
/** cup radius and the fastest ball that it catches */
export const CUP = { mar: { r: 0.3, v: 5.2 }, mir: { r: 0.21, v: 3.9 } } as const;
export type GolfEvent = 'cop' | 'paret' | 'bolet' | 'anec' | 'porta' | 'dins' | 'parada';

export const alt = (f: Forat, x: number, z: number) => f.turons.reduce((y, t) => y + t.h * Math.exp(-((x - t.x) ** 2 + (z - t.z) ** 2) / (t.r * t.r)), 0);
/** 0 open, 1 closed */
export const portaTancada = (t: number, sis: Sis) => clamp((Math.sin(t * (sis === 'mar' ? 1.1 : 1.7)) - (sis === 'mar' ? 0.45 : 0.1)) * 5);
export const anecZ = (f: Forat, t: number, sis: Sis) => f.anec!.z + Math.sin(t * (sis === 'mar' ? 0.9 : 1.5)) * f.anec!.ample;

/** Curbs of a hole as pairs of points. */
export function parets(f: Forat): [XZ, XZ][] {
  const l = f.vora.map((a, i): [XZ, XZ] => [a, f.vora[(i + 1) % f.vora.length]!]);
  if (f.moli) {
    const { x, z } = f.moli;
    for (const s of [1, -1]) {
      const [a, b] = [x + s * PORTA, x + s * MOLI.hw];
      l.push([q(a, z - MOLI.hd), q(b, z - MOLI.hd)], [q(a, z + MOLI.hd), q(b, z + MOLI.hd)], [q(a, z - MOLI.hd), q(a, z + MOLI.hd)]);
    }
  }
  return l;
}

export class Partida {
  readonly forats: readonly Forat[];
  readonly sis: Sis;
  i = 0;
  x = 0;
  z = 0;
  vx = 0;
  vz = 0;
  /** direction of the shot, like a yaw */
  aim = 0;
  /** strokes of every hole */
  cops: number[] = [];
  /** rolling, waiting for the shot, in the cup or finished */
  estat: 'quieta' | 'roda' | 'dins' | 'fi' = 'quieta';
  t = 0;
  private walls: [XZ, XZ][] = [];
  private still = 0;
  onEvent: (e: GolfEvent, k: number) => void = () => {};

  constructor(forats: readonly Forat[], sis: Sis) {
    this.forats = forats;
    this.sis = sis;
    this.surt();
  }
  get forat() { return this.forats[this.i]!; }
  get v() { return hyp(this.vx, this.vz); }
  get total() { return this.cops.reduce((a, b) => a + b, 0); }
  private surt() {
    const f = this.forat;
    this.walls = parets(f);
    Object.assign(this, { x: f.tee.x, z: f.tee.z, vx: 0, vz: 0, estat: 'quieta' });
    this.cops[this.i] = 0;
    this.mira();
  }
  /** Aims at the next point of the way that can be seen. */
  mira() {
    const to = this.meta(this.x, this.z);
    this.aim = Math.atan2(to.x - this.x, to.z - this.z);
  }
  private meta(x: number, z: number): XZ {
    const f = this.forat;
    const l = [...f.cami, f.cup];
    for (let i = l.length - 1; i > 0; i--) if (this.veu(x, z, l[i]!)) return l[i]!;
    return l[0]!;
  }
  /** nothing but open green in between (doors and mushrooms do not count) */
  private veu(x: number, z: number, p: XZ) {
    return !this.walls.some(([a, b]) => creua(q(x, z), p, a, b));
  }
  /** Metres left to the cup, following the way. */
  resta(x = this.x, z = this.z): number {
    const f = this.forat;
    const l = [...f.cami, f.cup];
    let i = l.length - 1;
    while (i > 0 && !this.veu(x, z, l[i]!)) i--;
    let d = hyp(l[i]!.x - x, l[i]!.z - z);
    for (; i < l.length - 1; i++) d += hyp(l[i + 1]!.x - l[i]!.x, l[i + 1]!.z - l[i]!.z);
    return d;
  }
  /** power 0..1 */
  tira(power: number) {
    if (this.estat !== 'quieta') return;
    const v = 1.1 + clamp(power) * 8.4;
    this.vx = Math.sin(this.aim) * v;
    this.vz = Math.cos(this.aim) * v;
    this.cops[this.i]!++;
    this.still = 0;
    this.estat = 'roda';
    this.onEvent('cop', power);
  }
  /** On to the next one, after the ball has gone in. */
  segueix() {
    if (this.estat !== 'dins') return;
    if (this.i + 1 >= this.forats.length) {
      this.estat = 'fi';
      return;
    }
    this.i++;
    this.surt();
  }
  step(dt: number) {
    this.t += dt;
    if (this.estat !== 'roda') return;
    const n = Math.max(1, Math.ceil((this.v * dt) / 0.04));
    for (let k = 0; k < n && this.estat === 'roda'; k++) this.tros(dt / n);
  }
  private tros(dt: number) {
    const f = this.forat;
    const c = CUP[this.sis];
    let ax = 0;
    let az = 0;
    for (const t of f.turons) {
      const k = (t.h * Math.exp(-((this.x - t.x) ** 2 + (this.z - t.z) ** 2) / (t.r * t.r)) * 2 * 7) / (t.r * t.r);
      ax += (this.x - t.x) * k;
      az += (this.z - t.z) * k;
    }
    for (const b of f.cintes)
      if (this.x > b.x0 && this.x < b.x1 && this.z > b.z0 && this.z < b.z1) {
        ax += b.ax;
        az += b.az;
      }
    // for Martina the cup calls the ball a little
    const d = hyp(f.cup.x - this.x, f.cup.z - this.z);
    if (this.sis === 'mar' && d < 0.95 && d > 0.01 && this.v < 3.4) {
      ax += ((f.cup.x - this.x) / d) * 3.6;
      az += ((f.cup.z - this.z) / d) * 3.6;
    }
    this.vx += ax * dt;
    this.vz += az * dt;
    const v = this.v;
    const push = hyp(ax, az);
    const less = Math.max(0, v - (1.55 + v * 0.32) * dt);
    if (v > 0) {
      this.vx *= less / v;
      this.vz *= less / v;
    }
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    for (const [a, b] of this.walls) this.xoca(a, b, 0.72, 'paret');
    for (const b of f.bolets) this.rodo(b.x, b.z, b.r, 1.02, 'bolet');
    if (f.anec) this.rodo(f.anec.x, anecZ(f, this.t, this.sis), f.anec.r, 0.8, 'anec');
    if (f.moli && portaTancada(this.t, this.sis) > 0.5) {
      const { x, z } = f.moli;
      this.xoca(q(x - PORTA, z), q(x + PORTA, z), 0.5, 'porta');
    }
    const e = hyp(f.cup.x - this.x, f.cup.z - this.z);
    if (e < c.r && this.v < c.v) {
      this.entra();
      return;
    }
    if (this.v < 0.07 && push < 1.55) {
      if ((this.still += dt) > 0.12) this.para();
    } else this.still = 0;
  }
  private entra() {
    const { cup } = this.forat;
    Object.assign(this, { x: cup.x, z: cup.z, vx: 0, vz: 0, estat: 'dins' });
    this.onEvent('dins', this.cops[this.i]!);
  }
  private para() {
    this.vx = this.vz = 0;
    if (this.cops[this.i]! >= MAX) {
      this.entra();
      return;
    }
    this.estat = 'quieta';
    this.mira();
    this.onEvent('parada', this.cops[this.i]!);
  }
  private xoca(a: XZ, b: XZ, e: number, que: GolfEvent) {
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const u = clamp(((this.x - a.x) * dx + (this.z - a.z) * dz) / (dx * dx + dz * dz || 1));
    this.rodo(a.x + dx * u, a.z + dz * u, 0, e, que);
  }
  private rodo(x: number, z: number, r: number, e: number, que: GolfEvent) {
    const [nx, nz] = [this.x - x, this.z - z];
    const d = hyp(nx, nz);
    if (d >= r + BOLA || d < 1e-6) return;
    const [ux, uz] = [nx / d, nz / d];
    this.x = x + ux * (r + BOLA);
    this.z = z + uz * (r + BOLA);
    const vn = this.vx * ux + this.vz * uz;
    if (vn >= 0) return;
    this.vx -= (1 + e) * vn * ux;
    this.vz -= (1 + e) * vn * uz;
    if (que === 'bolet') {
      this.vx += ux * 0.8;
      this.vz += uz * 0.8;
    }
    if (-vn > 0.25) this.onEvent(que, -vn);
  }
  /** A copy to try shots without playing them. */
  copia(): Partida {
    const c = new Partida(this.forats, this.sis);
    Object.assign(c, { i: this.i, x: this.x, z: this.z, vx: this.vx, vz: this.vz, aim: this.aim, cops: [...this.cops], estat: this.estat, t: this.t, walls: this.walls, still: this.still });
    return c;
  }
}

/** Do two stretches cross? */
function creua(a: XZ, b: XZ, c: XZ, d: XZ): boolean {
  const s = (p: XZ, u: XZ, v: XZ) => (u.x - p.x) * (v.z - p.z) - (u.z - p.z) * (v.x - p.x);
  return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0;
}

/** Tries shots and says the best one: a robot for the tests, and the help for whoever is stuck. */
export function tret(p: Partida, angles = 25, forces = 14): { aim: number; power: number } {
  let best = { aim: p.aim, power: 0.5, s: 1e9 };
  for (let a = 0; a < angles; a++)
    for (let f = 1; f <= forces; f++) {
      const c = p.copia();
      const aim = (c.aim = p.aim + ((a % 2 ? 1 : -1) * Math.ceil(a / 2) * 1.5) / angles);
      c.tira(f / forces);
      for (let i = 0; i < 900 && c.estat === 'roda'; i++) c.step(1 / 60);
      const s = (c.estat === 'dins' ? -5 : c.resta()) + Math.abs(aim - p.aim) * 0.1;
      if (s < best.s) best = { aim, power: f / forces, s };
    }
  return best;
}
