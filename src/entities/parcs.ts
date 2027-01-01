/** Rules of the amusement park and of the adventure park: bumper cars, the red plane, the zip line and the tightrope. No scene, so that they can be tested. */
import { angleDelta, clamp, hyp } from '../engine/math.ts';
import { Cable, PAL, type Tram } from '../worlds/cable.ts';
import type { Sis } from './control.ts';

export type Medalla = 'or' | 'plata' | 'bronze';

// ------------------------------------------------------------------ bumper cars
/** half sizes of the floor where the middle of a car can be, and radius of a car */
export const RINK = { s: 1.3, hw: 6.45, hd: 3.85, r: 0.98 } as const;
export interface Cotxe { x: number; z: number; yaw: number; vx: number; vz: number; /** seconds without balloon, 0 = it has one */ globus: number; k: number; tx: number; tz: number; tt: number }
export type XocEvent = 'xoc' | 'globus' | 'fi';
/** Everybody carries a balloon: bumping with the front of the car pops it. */
export class Xocs {
  readonly cotxes: Cotxe[];
  readonly n: number;
  readonly sis: Sis;
  petats = 0;
  t = 0;
  wait = 3;
  private readonly rnd: () => number;
  onEvent: (e: XocEvent, i: number, k: number) => void = () => {};
  constructor(sis: Sis, ajuda = 0, rnd: () => number = Math.random) {
    this.sis = sis;
    this.rnd = rnd;
    this.n = sis === 'mar' ? 6 : 10;
    this.vAltres = (sis === 'mar' ? 1.5 : 2.5) - Math.min(2, ajuda) * 0.4;
    this.cotxes = ([[0, 3, Math.PI], [-4.6, 2.2, 2], [4.8, 2, -2], [-4, -2.4, 0.8], [3.8, -2.6, -0.8]] as const).map(([x, z, yaw], i) => ({ x, z, yaw, vx: 0, vz: 0, globus: i ? 0 : 1e9, k: 0, tx: -x, tz: -z, tt: i * 0.5 }));
  }
  private readonly vAltres: number;
  get done() { return this.petats >= this.n; }
  get medalla(): Medalla {
    const per = this.t / this.n;
    return per < 3.6 ? 'or' : per < 6 ? 'plata' : 'bronze';
  }
  /** the nearest car that still has its balloon */
  get presa(): Cotxe | null {
    const a = this.cotxes[0]!;
    let best: Cotxe | null = null;
    for (const c of this.cotxes.slice(1)) if (!c.globus && (!best || hyp(c.x - a.x, c.z - a.z) < hyp(best.x - a.x, best.z - a.z))) best = c;
    return best;
  }
  step(dt: number, dx: number, dz: number) {
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    if (!this.done) this.t += dt;
    this.cotxes.forEach((c, i) => {
      if (i && c.globus > 0) c.globus = Math.max(0, c.globus - dt);
      c.k = Math.max(0, c.k - dt * 2.5);
      let [x, z, v] = [dx, dz, 5.6];
      if (i) {
        // the others wander, and change their mind when they arrive or get stuck
        c.tt -= dt;
        if (c.tt < 0 || hyp(c.tx - c.x, c.tz - c.z) < 1) {
          c.tt = 2 + this.rnd() * 2.5;
          c.tx = (this.rnd() * 2 - 1) * RINK.hw;
          c.tz = (this.rnd() * 2 - 1) * RINK.hd;
        }
        [x, z, v] = [c.tx - c.x, c.tz - c.z, this.vAltres];
      }
      const l = hyp(x, z);
      if (l > 0.15) c.yaw += clamp(angleDelta(c.yaw, Math.atan2(x, z)), -4.2 * dt, 4.2 * dt);
      const f = l > 0.15 ? v * Math.min(1, i ? 1 : l) : 0;
      const k = Math.min(1, dt * 2.4);
      c.vx += (Math.sin(c.yaw) * f - c.vx) * k;
      c.vz += (Math.cos(c.yaw) * f - c.vz) * k;
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      for (const [p, q, m] of [['x', 'vx', RINK.hw], ['z', 'vz', RINK.hd]] as const) {
        if (Math.abs(c[p]) <= m) continue;
        const hit = Math.abs(c[q]);
        c[p] = Math.sign(c[p]) * m;
        c[q] *= -0.55;
        if (hit > 1.4) {
          c.k = Math.min(1, hit / 5);
          if (!i) this.onEvent('xoc', 0, c.k);
        }
      }
    });
    for (let i = 0; i < this.cotxes.length; i++) for (let j = i + 1; j < this.cotxes.length; j++) this.topen(i, j);
  }
  private topen(i: number, j: number) {
    const a = this.cotxes[i]!;
    const b = this.cotxes[j]!;
    const d = hyp(b.x - a.x, b.z - a.z) || 0.01;
    const m = RINK.r * 2;
    if (d >= m) return;
    const [nx, nz] = [(b.x - a.x) / d, (b.z - a.z) / d];
    const s = (m - d) / 2;
    a.x -= nx * s;
    a.z -= nz * s;
    b.x += nx * s;
    b.z += nz * s;
    const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
    if (v <= 0) return;
    const p = v * 0.85 + 0.9;
    const va = a.vx * nx + a.vz * nz;
    a.vx -= nx * p;
    a.vz -= nz * p;
    b.vx += nx * p;
    b.vz += nz * p;
    const k = Math.min(1, v / 5);
    if (v > 0.8) {
      a.k = b.k = k;
      if (!i) this.onEvent('xoc', j, k);
    }
    // with her front, and really going towards it
    if (i || b.globus || this.done || va < (this.sis === 'mar' ? 0.7 : 1.5) || Math.sin(a.yaw) * nx + Math.cos(a.yaw) * nz < (this.sis === 'mar' ? 0.3 : 0.55)) return;
    b.globus = 4.5;
    this.petats++;
    this.onEvent('globus', j, this.petats);
    if (this.done) this.onEvent('fi', 0, 0);
  }
}

// ------------------------------------------------------------------ the red plane
export const AVIO = { r: 4.9, y0: 1.1, y1: 6.6, eix: 4.2, voltes: 4, w: 0.98 } as const;
export type AvioEvent = 'estrella' | 'perd' | 'volta' | 'fi';
/** Round and round the tower: hold to go up, let go to come down. */
export class Vola {
  a = 0;
  h: number = AVIO.y0;
  vh = 0;
  wait = 3;
  n = 0;
  i = 0;
  private readonly marge: number;
  readonly estrelles: readonly { a: number; h: number }[];
  onEvent: (e: AvioEvent, i: number) => void = () => {};
  constructor(facil: boolean, rnd: () => number = Math.random) {
    this.marge = facil ? 1.35 : 0.95;
    const pas = facil ? 1.55 : 1.15;
    const l: { a: number; h: number }[] = [];
    let h = 2.4;
    for (let a = 2.2; a < AVIO.voltes * Math.PI * 2 - 0.5; a += pas) {
      // never further than what she can climb or come down meanwhile
      h = clamp(h + (rnd() * 2 - 1) * (facil ? 2 : 2.7), 1.6, 5.9);
      l.push({ a, h });
    }
    this.estrelles = l;
  }
  get fi() { return AVIO.voltes * Math.PI * 2; }
  get done() { return this.a >= this.fi; }
  get propera() { return this.estrelles[this.i] ?? null; }
  get medalla(): Medalla {
    const k = this.n / this.estrelles.length;
    return k > 0.8 ? 'or' : k > 0.5 ? 'plata' : 'bronze';
  }
  step(dt: number, puja: boolean) {
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    if (this.done) {
      this.h += (AVIO.y0 - this.h) * Math.min(1, dt * 2.5);
      return;
    }
    this.vh += ((puja ? 3.4 : -3) - this.vh) * Math.min(1, dt * 5);
    this.h = clamp(this.h + this.vh * dt, AVIO.y0, AVIO.y1);
    if (this.h === AVIO.y0 || this.h === AVIO.y1) this.vh = 0;
    const v = Math.floor(this.a / (Math.PI * 2));
    this.a += AVIO.w * dt;
    const e = this.propera;
    if (e && this.a >= e.a) {
      const be = Math.abs(this.h - e.h) < this.marge;
      if (be) this.n++;
      this.onEvent(be ? 'estrella' : 'perd', this.i++);
    }
    if (this.done) this.onEvent('fi', 0);
    else if (Math.floor(this.a / (Math.PI * 2)) > v) this.onEvent('volta', v + 1);
  }
}

// ------------------------------------------------------------------ zip line
export type TiroEvent = 'espurna' | 'perd' | 'fi';
/** Hanging from the trolley: she swings to the sides to touch the stars. */
export class Tiro {
  readonly c: Cable;
  s = PAL;
  v = 0;
  /** swing, -1 to 1 */
  gir = 0;
  private w = 0;
  n = 0;
  i = 0;
  wait: number;
  readonly espurnes: readonly { s: number; lloc: number }[];
  private readonly marge: number;
  onEvent: (e: TiroEvent, i: number) => void = () => {};
  constructor(t: Tram | Cable, estrelles = false, facil = false, rnd: () => number = Math.random) {
    this.c = t instanceof Cable ? t : new Cable(t);
    this.wait = estrelles ? 1.5 : 0.15;
    this.marge = facil ? 0.85 : 0.55;
    const l: { s: number; lloc: number }[] = [];
    if (estrelles) {
      let ant = 0;
      for (let s = 8; s < this.c.fi - 3; s += facil ? 6.2 : 4.6) {
        const lloc: number = facil ? (ant ? -ant : rnd() < 0.5 ? 1 : -1) : [-1, 0, 1].filter((q) => q !== ant)[Math.floor(rnd() * 2)]!;
        l.push({ s, lloc });
        ant = lloc;
      }
    }
    this.espurnes = l;
  }
  get done() { return this.s >= this.c.fi; }
  get propera() { return this.espurnes[this.i] ?? null; }
  get medalla(): Medalla {
    const k = this.n / Math.max(1, this.espurnes.length);
    return k > 0.74 ? 'or' : k > 0.45 ? 'plata' : 'bronze';
  }
  step(dt: number, x = 0) {
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    if (this.done) return;
    // a brake at the end, as in the real ones
    const queda = this.c.fi - this.s;
    const top = Math.min(this.espurnes.length ? 7.2 : 8.8, 2.4 + queda * 1.6);
    this.v += (top - this.v) * Math.min(1, dt * (top < this.v ? 6 : 1.1));
    this.w += ((clamp(x, -1, 1) - this.gir) * 26 - this.w * 7) * dt;
    this.gir = clamp(this.gir + this.w * dt, -1.15, 1.15);
    this.s += this.v * dt;
    const e = this.propera;
    if (e && this.s >= e.s) {
      const be = Math.abs(this.gir - e.lloc) < this.marge;
      if (be) this.n++;
      this.onEvent(be ? 'espurna' : 'perd', this.i++);
    }
    if (this.done) this.onEvent('fi', 0);
  }
}

// ------------------------------------------------------------------ tightrope
export type CordaEvent = 'cau' | 'meitat' | 'fi';
/** The balance goes by itself to one side: with the stick she brings it back. She only walks while she wants to. */
export class Corda {
  readonly len: number;
  s = 0;
  /** lean, falls over 1 */
  q = 0;
  private w = 0;
  caigudes = 0;
  wait = 0.8;
  t = 0;
  v = 0;
  private readonly facil: boolean;
  onEvent: (e: CordaEvent) => void = () => {};
  constructor(len: number, sis: Sis, ajuda = 0) {
    this.len = len;
    this.facil = sis === 'mar' || ajuda > 1;
  }
  get done() { return this.s >= this.len; }
  get medalla(): Medalla { return this.caigudes ? (this.caigudes < 3 ? 'plata' : 'bronze') : 'or'; }
  step(dt: number, x: number, camina: boolean) {
    if (this.wait > 0) {
      this.wait -= dt;
      this.v = 0;
      return;
    }
    if (this.done) return;
    this.t += dt;
    const f = this.facil;
    // the rope swings more in the middle and when she walks
    const mig = Math.sin((this.s / this.len) * Math.PI);
    const vent = Math.sin(this.t * 1.7) * 0.9 + Math.sin(this.t * 0.73 + 2) * 0.7;
    const a = this.q * (f ? 1.1 : 2.6) + vent * (f ? 0.45 : 1.05) * (0.35 + 0.65 * mig) * (camina ? 1 : 0.45) + clamp(x, -1, 1) * (f ? 5 : 5.6);
    this.w += (a - this.w * 1.9) * dt;
    this.q += this.w * dt;
    this.v += ((camina ? (f ? 1.35 : 1.5) * (1 - 0.55 * Math.min(1, Math.abs(this.q))) : 0) - this.v) * Math.min(1, dt * 6);
    const abans = this.s;
    this.s = Math.min(this.len, this.s + this.v * dt);
    if (Math.abs(this.q) > 1) {
      this.caigudes++;
      this.q = this.w = 0;
      this.s = Math.max(0, this.s - 1.2);
      this.wait = 1.5;
      this.onEvent('cau');
    } else if (this.done) this.onEvent('fi');
    else if (abans < this.len / 2 && this.s >= this.len / 2) this.onEvent('meitat');
  }
}
