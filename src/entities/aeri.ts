/** Rules of the small plane, the helicopter and the hang glider. No scene, so that they can be tested. Nobody ever crashes. */
import { angleDelta, clamp, hyp } from '../engine/math.ts';
import type { Point } from './pilot.ts';

export type Nau = 'avioneta' | 'helicopter' | 'ala';
/** v: cruising speed; gir: radians in a second; clar: metres kept over whatever is below */
export const NAUS: Record<Nau, { v: number; gir: number; clar: number; r: number }> = {
  avioneta: { v: 16, gir: 1, clar: 5, r: 5.4 },
  helicopter: { v: 13, gir: 2.6, clar: 6.5, r: 5 },
  ala: { v: 9, gir: 1.05, clar: 2.2, r: 4.8 },
};
/** where one can fly: the whole map, and how high */
export const CEL = { x0: -350, x1: 136, z0: -124, z1: 120, sostre: 62 } as const;
/** rising air: its radius and up to where it lifts */
export const TERMICA = { r: 8.5, dalt: 52, v: 5.6 } as const;
/** the wing comes down one metre for each of these */
const PLANEIG = 0.135;

export type AeriEvent = 'vola' | 'punt' | 'perdut' | 'deixa' | 'lliurat' | 'fora' | 'termica' | 'rafega' | 'toca' | 'fi';
/** gir: to the right is positive; dx, dz: direction on the map, for the helicopter */
export interface Ordre { gir: number; puja: number; dx: number; dz: number; boto: boolean }
export interface Ruta {
  base: Point;
  yaw: number;
  punts: readonly Point[];
  termiques?: readonly { x: number; z: number }[];
  /** the target on the beach, for the wing */
  fi?: Point;
}
export interface Paquet { x: number; y: number; z: number; vx: number; vz: number }

export class Aeri {
  readonly nau: Nau;
  readonly ruta: Ruta;
  readonly lliure: boolean;
  readonly ajuda: number;
  x: number;
  y: number;
  z: number;
  vx = 0;
  vy = 0;
  vz = 0;
  yaw: number;
  v = 0;
  /** how much it leans, from -1 to 1 */
  inclina = 0;
  t = 0;
  wait = 3;
  fase: 'compte' | 'enlaira' | 'vola' | 'aterra' | 'fi' = 'compte';
  /** next point of the route, for the plane and the wing */
  i = 0;
  readonly fets = new Set<number>();
  paquet: Paquet | null = null;
  /** metres from the middle of the target where the wing came down */
  precisio = Infinity;
  rafegues = 0;
  private puff = 0;
  private dinsTermica = false;
  private tornada: { a: Point; b: Point; va: Point; vb: Point; len: number; k: number } | null = null;
  private readonly sota: (x: number, z: number) => number;
  onEvent: (e: AeriEvent, i: number) => void = () => {};

  /** sota: height of whatever is under a point: ground, roofs, trees or the sea */
  constructor(nau: Nau, ruta: Ruta, sota: (x: number, z: number) => number, ajuda = 0, lliure = false) {
    this.nau = nau;
    this.ruta = ruta;
    this.sota = sota;
    this.ajuda = ajuda;
    this.lliure = lliure;
    ({ x: this.x, y: this.y, z: this.z } = ruta.base);
    this.yaw = ruta.yaw;
  }
  get n() { return this.ruta.punts.length; }
  get alt() { return this.y - this.sota(this.x, this.z); }
  /** how near to pass: wider for who needs it */
  get r() { return NAUS[this.nau].r + this.ajuda * 1.1; }
  get done() { return this.fase === 'fi'; }

  /** Where point i is. The stars of the wing wait on its own slope: nobody can climb to them. */
  punt(i: number, out: Point): Point {
    const p = this.ruta.punts[i]!;
    out.x = p.x;
    out.z = p.z;
    out.y = p.y;
    if (this.nau === 'ala') out.y = Math.max(p.y, Math.min(CEL.sostre, this.y - PLANEIG * hyp(p.x - this.x, p.z - this.z)));
    return out;
  }
  private readonly q: Point = { x: 0, y: 0, z: 0 };
  /** What to fly to now. */
  get propera(): Point | null {
    if (this.lliure || this.fase === 'fi') return null;
    if (this.nau === 'helicopter') {
      let best: Point | null = null;
      let m = 1e9;
      this.ruta.punts.forEach((p, i) => {
        const d = hyp(p.x - this.x, p.z - this.z);
        if (!this.fets.has(i) && d < m) [m, best] = [d, p];
      });
      return best;
    }
    return this.i < this.n ? this.punt(this.i, this.q) : (this.ruta.fi ?? null);
  }

  step(dt: number, c: Ordre) {
    if (!dt || this.fase === 'fi') return;
    if (this.fase === 'compte') {
      this.wait -= dt;
      if (this.wait <= 0) this.fase = 'enlaira';
      return;
    }
    this.t += dt;
    if (this.fase === 'aterra') return this.torna(dt);
    const a = { x: this.x, y: this.y, z: this.z };
    if (this.fase === 'enlaira') this.enlaira(dt);
    else if (this.nau === 'helicopter') this.helicopter(dt, c);
    else this.ales(dt, c);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    this.limits(dt);
    if (this.paquet) this.cau(this.paquet, dt);
    if (this.fase === 'vola' && !this.lliure) this.passa(a);
  }

  /** Along the runway, straight up, or jumping from the mountain. */
  private enlaira(dt: number) {
    const { v } = NAUS[this.nau];
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const d = this.y - this.ruta.base.y;
    if (this.nau === 'helicopter') this.vy += (4.6 - this.vy) * Math.min(1, dt * 1.6);
    else {
      this.v = Math.min(v, this.v + dt * (this.nau === 'ala' ? 9 : 6.5));
      if (this.nau === 'ala') this.vy += ((this.v > 5 ? 1.6 : 0) - this.vy) * Math.min(1, dt * 3);
      else if (this.v > 9.5) this.vy += (5.4 - this.vy) * Math.min(1, dt * 2);
      this.vx = s * this.v;
      this.vz = c * this.v;
    }
    if (d < (this.nau === 'ala' ? 1.6 : 7)) return;
    this.fase = 'vola';
    this.onEvent('vola', 0);
  }

  /** The plane and the wing: always forward, the finger turns them. */
  private ales(dt: number, c: Ordre) {
    const k = NAUS[this.nau];
    const ala = this.nau === 'ala';
    const p = this.propera;
    let gir = clamp(c.gir, -1, 1);
    const d = p ? hyp(p.x - this.x, p.z - this.z) : 1e9;
    const falta = p ? angleDelta(this.yaw, Math.atan2(p.x - this.x, p.z - this.z)) : 0;
    // with help, whoever lets go of the stick is taken there
    if (p && this.ajuda > 0 && Math.abs(gir) < 0.15) gir = clamp(-falta * 1.5, -0.9, 0.9);
    const fora = this.x < CEL.x0 || this.x > CEL.x1 || this.z < CEL.z0 || this.z > CEL.z1;
    // the wind turns it back before leaving the map
    if (fora) gir = clamp(-angleDelta(this.yaw, Math.atan2(clamp(this.x, -290, 70) - this.x, clamp(this.z, -70, 70) - this.z)) * 2, -1.3, 1.3);
    this.inclina += (gir - this.inclina) * Math.min(1, dt * 4.5);
    this.yaw -= this.inclina * k.gir * dt;
    const lent = ala && c.boto && !this.lliure;
    this.v += ((lent ? k.v * 0.78 : k.v) - this.v) * Math.min(1, dt * 1.5);
    let vy: number;
    if (ala) {
      vy = this.lliure ? (c.boto ? 4 : -1.1) : lent ? -0.72 : -PLANEIG * k.v;
      const dins = this.y < TERMICA.dalt && !!this.ruta.termiques?.some((q) => hyp(q.x - this.x, q.z - this.z) < TERMICA.r);
      if (dins) vy = TERMICA.v;
      if (dins && !this.dinsTermica) this.onEvent('termica', 0);
      this.dinsTermica = dins;
      // the last metres to the target take care of themselves
      const fi = this.ruta.fi;
      if (fi && p === fi && d < 34 && Math.abs(falta) < 0.9) vy = clamp((-(this.y - fi.y - 0.7) * this.v) / Math.max(d, 2), -6.5, 1);
      if ((this.puff -= dt) > 0) vy = 8;
    } else {
      vy = clamp(c.puja + Number(c.boto), -1, 1) * 7.5;
      if (p && this.ajuda > 0 && Math.abs(vy) < 1) vy = clamp((p.y - this.y) * 0.9, -6, 6);
    }
    this.vy += (vy - this.vy) * Math.min(1, dt * 2.6);
    this.vx = Math.sin(this.yaw) * this.v;
    this.vz = Math.cos(this.yaw) * this.v;
  }

  /** It goes where the finger says; up with the button, and comes down without it. */
  private helicopter(dt: number, c: Ordre) {
    const { v } = NAUS.helicopter;
    let [dx, dz] = [c.dx, c.dz];
    const p = this.propera;
    if (p && this.ajuda > 0 && hyp(dx, dz) < 0.15) {
      // close to a target it stays over it
      const [ax, az] = [p.x - this.x, p.z - this.z];
      const d = hyp(ax, az);
      if (d < 15) [dx, dz] = [(ax / 15) * 0.9, (az / 15) * 0.9];
    }
    const l = Math.max(1, hyp(dx, dz));
    const k = Math.min(1, dt * 1.7);
    this.vx += ((dx / l) * v - this.vx) * k;
    this.vz += ((dz / l) * v - this.vz) * k;
    this.v = hyp(this.vx, this.vz);
    this.vy += ((c.boto ? 6.5 : -3.6) - this.vy) * Math.min(1, dt * 2);
    const ant = this.yaw;
    if (this.v > 1.2) this.yaw += angleDelta(this.yaw, Math.atan2(this.vx, this.vz)) * Math.min(1, dt * NAUS.helicopter.gir);
    this.inclina += (clamp((-angleDelta(ant, this.yaw) / dt) * 0.5, -1, 1) - this.inclina) * Math.min(1, dt * 4);
  }

  /** Over roofs and mountains in time, under the clouds and inside the map. */
  private limits(dt: number) {
    if (this.fase === 'enlaira') {
      this.y = Math.max(this.y, this.ruta.base.y);
      return;
    }
    const ala = this.nau === 'ala';
    const baixa = ala && !!this.ruta.fi && !this.lliure && this.i >= this.n && hyp(this.ruta.fi.x - this.x, this.ruta.fi.z - this.z) < 16;
    const clar = baixa ? 0 : NAUS[this.nau].clar;
    const ara = this.sota(this.x, this.z);
    let min = ara + clar;
    for (const s of ala ? [0.5, 1, 1.7] : [0.4, 0.9, 1.5, 2.3]) min = Math.max(min, this.sota(this.x + this.vx * s, this.z + this.vz * s) + (baixa ? 0 : clar));
    if (this.y < min && !baixa) {
      if (ala && !this.lliure && this.puff <= 0) {
        // too low and too far from the target: a gust takes it up again
        this.puff = 1.7;
        this.rafegues++;
        this.onEvent('rafega', this.rafegues);
      }
      const puja = clamp((min - this.y) * 2.4, 1.5, 17);
      if (this.vy < puja) {
        this.vy = Math.max(this.vy, 0) + (puja - Math.max(this.vy, 0)) * Math.min(1, dt * 7);
        this.y += Math.max(0, puja - this.vy) * dt * 0.5;
      }
    }
    const terra = ara + Math.min(clar, 1.6);
    if (this.y < terra) [this.y, this.vy] = [terra, Math.max(0, this.vy)];
    if (this.y > CEL.sostre) [this.y, this.vy] = [CEL.sostre, Math.min(0, this.vy)];
    this.x = clamp(this.x, CEL.x0 - 16, CEL.x1 + 16);
    this.z = clamp(this.z, CEL.z0 - 16, CEL.z1 + 16);
    if (!baixa || this.y > this.ruta.fi!.y + 1.3) return;
    const [fx, fz] = [this.ruta.fi!.x - this.x, this.ruta.fi!.z - this.z];
    // over the middle, or when it begins to go away from it
    if (hyp(fx, fz) < 0.6 || fx * this.vx + fz * this.vz <= 0) {
      this.precisio = hyp(fx, fz);
      this.y = this.ruta.fi!.y + 0.9;
      this.fase = 'fi';
      this.onEvent('toca', this.precisio);
      this.onEvent('fi', 0);
    }
  }

  /** Hoops and stars: through them, or past them and on to the next. */
  private passa(a: Point) {
    if (this.nau === 'helicopter' || this.i >= this.n) return;
    const p = this.punt(this.i, this.q);
    const d = this.nau === 'ala' ? (Math.abs(p.y - this.y) < 7 ? hyp(p.x - this.x, p.z - this.z) : 99) : tram(a, this, p);
    const [b, e] = [this.ruta.punts[this.i - 1] ?? this.ruta.base, this.ruta.punts[this.i + 1] ?? this.ruta.fi ?? this.ruta.base];
    const l = hyp(e.x - b.x, e.z - b.z) || 1;
    // metres beyond it, in the direction of the route
    const passat = ((this.x - p.x) * (e.x - b.x) + (this.z - p.z) * (e.z - b.z)) / l;
    const be = d < this.r;
    if (!be && passat < 11) return;
    if (be) this.fets.add(this.i);
    this.onEvent(be ? 'punt' : 'perdut', this.i++);
    if (this.i === this.n && this.nau === 'avioneta') this.tocaTornar();
  }
  /** Back to the runway by itself, along a smooth curve. */
  private tocaTornar() {
    const b = this.ruta.base;
    const len = clamp(hyp(b.x - this.x, b.z - this.z) / 11, 3, 6);
    this.tornada = { a: { x: this.x, y: this.y, z: this.z }, b: { ...b }, va: { x: this.vx * len, y: this.vy * len, z: this.vz * len }, vb: { x: Math.sin(this.ruta.yaw) * 14, y: -1.5, z: Math.cos(this.ruta.yaw) * 14 }, len, k: 0 };
    this.fase = 'aterra';
  }
  private torna(dt: number) {
    const q = this.tornada!;
    q.k = Math.min(1, q.k + dt / q.len);
    const { k } = q;
    const [h0, h1, h2, h3] = [(1 + 2 * k) * (1 - k) ** 2, k * (1 - k) ** 2, k * k * (3 - 2 * k), k * k * (k - 1)];
    const at = (e: 'x' | 'y' | 'z') => h0 * q.a[e] + h1 * q.va[e] + h2 * q.b[e] + h3 * q.vb[e];
    const [x, y, z] = [at('x'), at('y'), at('z')];
    [this.vx, this.vy, this.vz] = [(x - this.x) / dt, (y - this.y) / dt, (z - this.z) / dt];
    const gir = angleDelta(this.yaw, Math.atan2(this.vx, this.vz));
    this.yaw += gir * Math.min(1, dt * 6);
    this.inclina += (clamp(-gir * 2, -1, 1) * (1 - k) - this.inclina) * Math.min(1, dt * 4);
    this.v = hyp(this.vx, this.vz);
    this.x = x;
    this.z = z;
    this.y = Math.max(y, Math.min(q.b.y, y + 1));
    if (k < 1) return;
    this.v = this.vy = 0;
    this.fase = 'fi';
    this.onEvent('toca', 0);
    this.onEvent('fi', 0);
  }

  /** Lets a parcel go with its parachute. It keeps some of the speed: better to stop first. */
  deixa(): boolean {
    if (this.nau !== 'helicopter' || this.lliure || this.fase !== 'vola' || this.paquet) return false;
    this.paquet = { x: this.x, y: this.y - 0.6, z: this.z, vx: this.vx * 0.75, vz: this.vz * 0.75 };
    this.onEvent('deixa', 0);
    return true;
  }
  private cau(q: Paquet, dt: number) {
    q.vx -= q.vx * Math.min(1, dt * 1.6);
    q.vz -= q.vz * Math.min(1, dt * 1.6);
    q.x += q.vx * dt;
    q.z += q.vz * dt;
    q.y -= 6.2 * dt;
    if (q.y > this.sota(q.x, q.z)) return;
    this.paquet = null;
    const i = this.ruta.punts.findIndex((p, k) => !this.fets.has(k) && hyp(p.x - q.x, p.z - q.z) < this.r);
    if (i < 0) return this.onEvent('fora', 0);
    this.fets.add(i);
    this.onEvent('lliurat', i);
    if (this.fets.size < this.n) return;
    this.fase = 'fi';
    this.onEvent('fi', 0);
  }

  medalla(or: number, plata: number): 'or' | 'plata' | 'bronze' {
    const f = this.fets.size;
    if (this.nau === 'helicopter') return this.t <= or ? 'or' : this.t <= plata ? 'plata' : 'bronze';
    if (this.nau === 'ala') return f >= or && this.precisio < 4.5 ? 'or' : f >= plata ? 'plata' : 'bronze';
    return f >= this.n - Math.min(1, this.ajuda) && this.t <= or ? 'or' : f >= this.n * 0.7 && this.t <= plata ? 'plata' : 'bronze';
  }
}
/** Least distance from a point to the way travelled between two others. */
function tram(a: Point, b: Point, p: Point) {
  const d = [b.x - a.x, b.y - a.y, b.z - a.z] as const;
  const l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1;
  const u = clamp(((p.x - a.x) * d[0] + (p.y - a.y) * d[1] + (p.z - a.z) * d[2]) / l);
  return hyp(a.x + d[0] * u - p.x, a.y + d[1] * u - p.y, a.z + d[2] * u - p.z);
}

/** Somebody who flies well, for the tests. Returns the controls, and whether to let the parcel go. */
export function pilota(s: Aeri): Ordre & { deixa: boolean } {
  const o = { gir: 0, puja: 0, dx: 0, dz: 0, boto: false, deixa: false };
  const p = s.propera;
  if (!p) return o;
  const [dx, dz] = [p.x - s.x, p.z - s.z];
  const d = hyp(dx, dz);
  if (s.nau === 'helicopter') {
    const k = Math.min(1, d / 9);
    o.dx = (dx / (d || 1)) * k;
    o.dz = (dz / (d || 1)) * k;
    o.deixa = d < 2.4 && s.v < 4;
    return o;
  }
  o.gir = clamp(-angleDelta(s.yaw, Math.atan2(dx, dz)) * 2, -1, 1);
  o.puja = clamp((p.y - s.y - s.vy * 0.4) * 0.35, -1, 1);
  return o;
}
