/**
 * Going down the snow runs, on skis or on the sledge. Rules only, so that they can be tested without a scene.
 * The one who goes down is a point on the run: how far, how much to the right and which way she is turned.
 */
import { clamp, damp, hyp, rng } from '../engine/math.ts';
import type { Pista } from '../worlds/pistes.ts';
import type { Sis } from './control.ts';

export type Estil = 'esqui' | 'trineu';
export interface Porta { s: number; lat: number }
export interface Floc { s: number; lat: number; up: number }
export interface Bony { s: number; lat: number }
export interface Recorregut {
  estil: Estil;
  /** pairs of flags to go through */
  portes: Porta[];
  /** snowflakes to pick */
  flocs: Floc[];
  /** jumps across the whole run */
  salts: number[];
  /** heaps of snow in the way */
  bonys: Bony[];
}
export interface Mando { steer: number; brake: boolean; hop: boolean }
export type NeuEvent = 'salt' | 'terra' | 'gir' | 'vora' | 'porta' | 'falla' | 'floc' | 'xoc' | 'rampa' | 'impuls' | 'meta';

interface Forma { drag: number; push: number; turn: number; quick: number; out: number; jump: number }
/** Martina: slower, the bends do not throw her out. Mireia: fast, she has to hold every bend. */
const FORMES: Record<Estil, Record<Sis, Forma>> = {
  esqui: {
    mar: { drag: 0.062, push: 4, turn: 0.62, quick: 6, out: 0.1, jump: 4.4 },
    mir: { drag: 0.036, push: 5, turn: 0.86, quick: 5, out: 0.42, jump: 5.4 },
  },
  trineu: {
    mar: { drag: 0.060, push: 4, turn: 0.52, quick: 4, out: 0.2, jump: 3.4 },
    mir: { drag: 0.044, push: 5, turn: 0.62, quick: 3, out: 0.5, jump: 3.8 },
  },
};
export const PAS_PORTA = 1.45;
/** length and height of the ramps */
export const RAMPA = { l: 2.2, h: 0.5 };
const GRAVETAT = 17;

export class Baixant {
  readonly sis: Sis;
  readonly f: Forma;
  s = 0;
  lat = 0;
  v = 0;
  /** turned to the right of the line, radians */
  off = 0;
  /** height over the snow and its speed */
  up = 0;
  vy = 0;
  /** turn in the air: 0 = none, up to 1 */
  gir = 0;
  boost = 0;
  /** seconds without knocking again */
  safe = 0;
  lean = 0;
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  pitch = 0;
  constructor(sis: Sis, estil: Estil) {
    this.sis = sis;
    this.f = FORMES[estil][sis];
  }
  get air() {
    return this.up > 0.02 || this.vy > 0;
  }
}

/** How sharply the run turns to the right at a distance, in radians per metre. */
export function gir(p: Pista, s: number): number {
  const a = p.at(s - 1.5).yaw;
  const b = p.at(s + 1.5).yaw;
  return -Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 3;
}

export class Baixada {
  readonly pista: Pista;
  readonly r: Recorregut;
  readonly me: Baixant;
  /** the sister that comes behind on her own skis; on the sledge they sit together */
  readonly pal: Baixant | null;
  readonly ground: (x: number, z: number) => number;
  help: number;
  /** countdown, then seconds of the run with its penalties */
  wait = 3;
  t = 0;
  done = false;
  /** next gate, and what happened to each one: 0 to come, 1 passed, 2 missed */
  porta = 0;
  readonly fetes: Uint8Array;
  readonly agafats: Uint8Array;
  flocs = 0;
  passades = 0;
  cool = 0;
  readonly meta: number;
  onEvent: ((e: NeuEvent, q: Baixant, k: number) => void) | null = null;

  constructor(pista: Pista, r: Recorregut, sis: Sis, help: number, ground: (x: number, z: number) => number) {
    this.pista = pista;
    this.r = r;
    this.help = help;
    this.ground = ground;
    this.me = new Baixant(sis, r.estil);
    this.pal = r.estil === 'esqui' ? new Baixant(sis === 'mar' ? 'mir' : 'mar', r.estil) : null;
    this.fetes = new Uint8Array(r.portes.length);
    this.agafats = new Uint8Array(r.flocs.length);
    this.meta = pista.len - 6;
    this.me.s = 2.4;
    this.me.lat = this.pal ? 0.8 : 0;
    if (this.pal) {
      this.pal.s = 1.6;
      this.pal.lat = -1;
    }
    this.place(this.me);
    if (this.pal) this.place(this.pal);
  }
  /** Ground with its ramps. */
  private terra(x: number, z: number, s: number) {
    let y = this.ground(x, z);
    for (const r of this.r.salts) if (s > r - RAMPA.l && s < r) y += (1 - (r - s) / RAMPA.l) * RAMPA.h;
    return y;
  }
  private place(q: Baixant) {
    const p = this.pista.at(q.s, q.lat);
    const g = this.terra(p.x, p.z, q.s);
    q.x = p.x;
    q.z = p.z;
    q.y = g + q.up;
    q.yaw = p.yaw - q.off;
    const a = this.pista.at(q.s + 0.7, q.lat);
    const b = this.pista.at(q.s - 0.7, q.lat);
    q.pitch = Math.atan2(this.ground(b.x, b.z) - this.ground(a.x, a.z), Math.max(0.4, hyp(a.x - b.x, a.z - b.z)));
  }
  /** Push with the poles, or with the feet. */
  impuls() {
    if (this.wait > 0 || this.done || this.cool > 0) return false;
    this.cool = 3.2;
    this.me.boost = 1.1;
    this.onEvent?.('impuls', this.me, 0);
    return true;
  }

  private move(q: Baixant, c: Mando, dt: number, k: number): number {
    const { f } = q;
    const p = this.pista;
    const was = q.s;
    const slope = Math.max(0, -(p.at(q.s + 1.5).y - p.at(q.s - 1.5).y) / 3);
    q.safe -= dt;
    q.boost = Math.max(0, q.boost - dt);
    if (!q.air) {
      let a = 13 * slope - f.drag * q.v * q.v;
      if (q.v < 4) a += f.push;
      if (q.boost > 0) a += 6;
      if (c.brake) a = q.v > 2.4 ? -9 : 0;
      a -= Math.abs(q.off) * q.v * 0.22;
      q.v = Math.max(0, q.v + a * dt);
    }
    // turning is choosing how much across the slope to go; in the air there is little to do
    const want = clamp(c.steer, -1, 1) * f.turn;
    q.off += (want - q.off) * damp(q.air ? 1.2 : f.quick, dt);
    const turn = gir(p, q.s);
    q.lean += ((-turn * q.v * 0.12 - q.off * 0.5) - q.lean) * damp(7, dt);
    const ds = (q.v * Math.cos(q.off) * k * dt) / clamp(1 - turn * q.lat, 0.6, 1.5);
    q.s = Math.min(p.len - 0.5, q.s + ds);
    // the bends push outwards
    q.lat += (q.v * Math.sin(q.off) - turn * q.v * q.v * f.out * (q.air ? 0 : 0.35)) * k * dt;
    const lim = p.half(q.s) - 0.5;
    if (Math.abs(q.lat) > lim) {
      q.lat = clamp(q.lat, -lim, lim);
      q.off *= 1 - damp(6, dt);
      if (q.v > 5) {
        q.v -= 9 * dt;
        this.onEvent?.('vora', q, 0);
      }
    }
    if (c.hop) {
      if (!q.air) {
        q.vy = f.jump;
        this.onEvent?.('salt', q, 0);
      } else if (this.r.estil === 'esqui' && q.gir === 0 && q.up > 0.35) q.gir = 0.01;
    }
    if (!q.air)
      for (const s of this.r.salts)
        if (was < s && q.s >= s) {
          q.vy = 2.6 + q.v * 0.34;
          q.up = RAMPA.h;
          this.onEvent?.('rampa', q, 0);
        }
    if (q.air) {
      q.vy -= GRAVETAT * dt;
      q.up += q.vy * dt;
      if (q.gir > 0 && q.gir < 1) q.gir = Math.min(1, q.gir + dt * 2.1);
      if (q.up <= 0) {
        const whole = q.gir >= 0.8;
        q.up = q.vy = q.gir = 0;
        if (whole) {
          q.boost = 0.9;
          this.onEvent?.('gir', q, 0);
        } else this.onEvent?.('terra', q, 0);
      }
    }
    return was;
  }

  step(dt: number, c: Mando) {
    const { me, pal, r } = this;
    if (this.wait > 0) {
      this.wait -= dt * 1.35;
      this.place(me);
      if (pal) this.place(pal);
      return;
    }
    this.cool -= dt;
    if (this.done) c = { steer: -me.lat * 0.3, brake: true, hop: false };
    else this.t += dt;
    const near = 0.9 + this.help * 0.25 + (me.sis === 'mar' ? 0.35 : 0);
    let steer = c.steer;
    if (!this.done) {
      // a gentle hand: towards the next gate and away from the heaps
      const hand = (me.sis === 'mar' ? 0.4 : 0) + this.help * 0.22;
      if (hand > 0) {
        for (const b of r.bonys) {
          const d = b.s - me.s;
          if (d > 0 && d < 9 && Math.abs(b.lat - me.lat) < 1.3) steer += (b.lat > me.lat || (b.lat === me.lat && b.lat > 0) ? -1 : 1) * hand * 1.6;
        }
        const g = r.portes[this.porta];
        if (g && Math.abs(c.steer) < 0.25) steer += clamp((g.lat - me.lat) * 0.5, -1, 1) * hand;
      }
    }
    const was = this.move(me, { steer: clamp(steer, -1, 1), brake: c.brake, hop: c.hop }, dt, 1);
    // gates
    const g = r.portes[this.porta];
    if (g && me.s >= g.s) {
      const ok = Math.abs(me.lat - g.lat) < PAS_PORTA + this.help * 0.25;
      this.fetes[this.porta++] = ok ? 1 : 2;
      if (ok) {
        this.passades++;
        me.boost = Math.max(me.boost, 0.35);
      } else this.t += 1;
      this.onEvent?.(ok ? 'porta' : 'falla', me, this.porta - 1);
    }
    r.flocs.forEach((q, i) => {
      if (this.agafats[i] || q.s < was - 0.7 || q.s > me.s + 0.7 || Math.abs(q.lat - me.lat) > near || Math.abs(q.up - me.up) > 1.3) return;
      this.agafats[i] = 1;
      this.flocs++;
      me.boost = Math.max(me.boost, 0.25);
      this.onEvent?.('floc', me, i);
    });
    if (me.safe <= 0 && me.up < 0.55)
      for (const b of r.bonys)
        if (Math.abs(b.s - me.s) < 0.8 && Math.abs(b.lat - me.lat) < 0.95) {
          me.v *= 0.45;
          me.safe = 1.3;
          me.vy = 2.4;
          this.onEvent?.('xoc', me, 0);
        }
    if (!this.done && me.s >= this.meta) {
      this.done = true;
      this.onEvent?.('meta', me, 0);
    }
    this.place(me);
    if (pal) {
      // the other one follows her tracks, a little behind and to one side
      const side = me.lat > 0 ? -1.5 : 1.5;
      const gap = me.s - 2.6 - pal.s;
      const st = clamp((clamp(me.lat + side, -3, 3) - pal.lat) * 0.6, -1, 1);
      const s0 = pal.s;
      this.move(pal, { steer: st, brake: this.done && pal.s > this.meta - 1, hop: false }, dt, clamp(1 + gap * 0.09, 0.35, 2));
      if (Math.abs(me.s - pal.s) < 1.4 && Math.abs(me.lat - pal.lat) < 0.8) pal.s = Math.max(s0, Math.min(pal.s, me.s - 0.6));
      this.place(pal);
    }
  }
}

/** Someone who knows the way: goes through the gates, picks what is close and goes round the heaps. */
export function guia(b: Baixada, hand = 1): Mando {
  const { me, r } = b;
  const g = r.portes[b.porta];
  let to = 0;
  if (g && g.s - me.s < 14) to = g.lat;
  else {
    const i = r.flocs.findIndex((q, k) => !b.agafats[k] && q.s > me.s + 1 && q.s < me.s + 12);
    if (i >= 0) to = r.flocs[i]!.lat;
  }
  for (const q of r.bonys) if (q.s > me.s && q.s < me.s + 8 && Math.abs(q.lat - to) < 1.3) to = q.lat + (q.lat > 0 ? -1.7 : 1.7);
  // lean into the bend before it throws her out
  const hold = gir(b.pista, me.s + me.v * 0.15) * me.v * me.f.out * 0.35;
  return { steer: clamp(((to - me.lat) * 0.35 + hold / me.f.turn) * hand, -1, 1), brake: false, hop: false };
}

// ------------------------------------------------------------------ what there is on each run
const zig = (from: number, to: number, n: number, lat: (i: number) => number) => Array.from({ length: n }, (_, i) => ({ s: from + ((to - from) * i) / (n - 1), lat: lat(i) }));
export function recorregut(id: string, p: Pista): Recorregut {
  const L = p.len;
  if (id === 'eslalom') return { estil: 'esqui', portes: zig(15, L - 15, 14, (i) => (i % 2 ? 1 : -1) * (1.5 + (i % 3) * 0.25)), flocs: [], salts: [L * 0.3, L * 0.72], bonys: [] };
  if (id === 'trineu') {
    const flocs = zig(12, L - 12, 26, (i) => Math.sin(i * 0.9) * 1.5).map((q, i) => ({ ...q, up: i % 9 === 4 ? 1.1 : 0.2 }));
    return { estil: 'trineu', portes: [], flocs, salts: [L * 0.36, L * 0.66], bonys: [0.2, 0.29, 0.47, 0.57, 0.8].map((k, i) => ({ s: L * k, lat: [1.1, -1.2, 1.2, -1, 0.9][i]! })) };
  }
  const flocs = zig(11, L - 11, 24, (i) => Math.sin(i * 0.55) * 2.3).map((q) => ({ ...q, up: 0.2 }));
  return { estil: 'esqui', portes: [], flocs, salts: [L * 0.5], bonys: [] };
}

// ------------------------------------------------------------------ the snowman
export const MIDES = [0.74, 0.58, 0.42] as const;
/** One ball at a time: it grows while it rolls and, when it is big enough, it goes on the circle. */
export class Ninot {
  readonly at: { x: number; z: number };
  readonly R: number;
  readonly starts: readonly { x: number; z: number }[];
  i = 0;
  x = 0;
  z = 0;
  r = 0.24;
  /** how far it has rolled, for the picture */
  roda = { x: 0, z: 0 };
  constructor(at: { x: number; z: number }, R: number, starts: readonly { x: number; z: number }[]) {
    this.at = at;
    this.R = R;
    this.starts = starts;
    this.next();
  }
  private next() {
    const s = this.starts[this.i % this.starts.length]!;
    this.x = s.x;
    this.z = s.z;
    this.r = 0.24;
  }
  reset() {
    this.i = 0;
    this.next();
  }
  get fet() {
    return this.i >= MIDES.length;
  }
  get gran() {
    return !this.fet && this.r >= MIDES[this.i]!;
  }
  /** Pushed by somebody at a point. Returns 1 when the ball becomes big enough, 2 when it is on its place. */
  step(px: number, pz: number, help = 0): 0 | 1 | 2 {
    if (this.fet) return 0;
    const d = hyp(this.x - px, this.z - pz);
    const reach = this.r + 0.36;
    const was = this.gran;
    if (d < reach && d > 1e-4) {
      const k = Math.min(reach - d, 0.3);
      let [mx, mz] = [((this.x - px) / d) * k, ((this.z - pz) / d) * k];
      if (this.gran) {
        // a big ball almost finds its way
        const [tx, tz] = [this.at.x - this.x, this.at.z - this.z];
        const l = hyp(tx, tz) || 1;
        if (mx * tx + mz * tz > 0) {
          const h = k * (0.35 + help * 0.15);
          mx = mx * 0.7 + (tx / l) * h;
          mz = mz * 0.7 + (tz / l) * h;
        }
      }
      this.x += mx;
      this.z += mz;
      const c = hyp(this.x - this.at.x, this.z - this.at.z);
      if (c > this.R) {
        this.x = this.at.x + ((this.x - this.at.x) / c) * this.R;
        this.z = this.at.z + ((this.z - this.at.z) / c) * this.R;
      }
      this.roda.x = mx;
      this.roda.z = mz;
      this.r = Math.min(MIDES[this.i]!, this.r + hyp(mx, mz) * (0.055 + help * 0.012));
    } else this.roda.x = this.roda.z = 0;
    if (this.gran && hyp(this.x - this.at.x, this.z - this.at.z) < 0.95 + help * 0.2) {
      this.i++;
      if (!this.fet) this.next();
      return 2;
    }
    return !was && this.gran ? 1 : 0;
  }
}

// ------------------------------------------------------------------ snowballs
export interface Diana { x: number; y: number; z: number; /** 0 hidden .. 1 out */ k: number; up: number; next: number; hit: number }
export interface Bola { x: number; y: number; z: number; x0: number; y0: number; z0: number; t: number; T: number; to: number }
/** Cheeky faces peep over the walls of snow. The nearest one to where she looks gets the ball. */
export class Boles {
  readonly dianes: Diana[];
  readonly boles: Bola[] = [];
  readonly meta: number;
  tocades = 0;
  t = 0;
  cool = 0;
  private readonly rand = rng(31);
  readonly facil: boolean;
  onHit: ((i: number, ok: boolean) => void) | null = null;
  onUp: ((i: number) => void) | null = null;
  constructor(at: readonly { x: number; y: number; z: number }[], facil: boolean) {
    this.dianes = at.map((p) => ({ ...p, k: 0, up: 0, next: 0, hit: 0 }));
    this.facil = facil;
    this.meta = facil ? 8 : 14;
    this.dianes.forEach((d, i) => (d.next = 0.3 + ((i * 7) % 5) * 0.55));
  }
  get done() {
    return this.tocades >= this.meta;
  }
  /** Which face would get a ball thrown from here, -1 none. */
  mira(x: number, z: number, yaw: number): number {
    let best = -1;
    let bs = this.facil ? 9 : 0.95;
    this.dianes.forEach((d, i) => {
      if (d.up <= 0.15 || d.hit > 0) return;
      const a = Math.atan2(d.x - x, d.z - z) - yaw;
      const s = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      if (s < bs) {
        bs = s;
        best = i;
      }
    });
    return best;
  }
  llanca(x: number, y: number, z: number, yaw: number): boolean {
    if (this.cool > 0 || this.done) return false;
    this.cool = this.facil ? 0.4 : 0.32;
    const to = this.mira(x, z, yaw);
    const d = this.dianes[to];
    const end = d ? d : { x: x + Math.sin(yaw) * 9, y: y - 1.2, z: z + Math.cos(yaw) * 9 };
    const T = Math.max(0.22, hyp(end.x - x, end.z - z) / 21);
    this.boles.push({ x, y, z, x0: x, y0: y, z0: z, t: 0, T, to });
    return true;
  }
  step(dt: number) {
    this.cool -= dt;
    if (!this.done) this.t += dt;
    this.dianes.forEach((d, i) => {
      if (d.hit > 0) d.hit -= dt;
      else if (d.up > 0) d.up -= dt;
      else if ((d.next -= dt) <= 0 && !this.done) {
        d.up = (this.facil ? 3.4 : 1.7) + this.rand() * 0.7;
        d.next = 0.7 + this.rand() * (this.facil ? 1.4 : 1.9);
        this.onUp?.(i);
      }
      d.k += ((d.up > 0 && d.hit <= 0 ? 1 : 0) - d.k) * damp(d.hit > 0 ? 7 : 12, dt);
    });
    for (let i = this.boles.length - 1; i >= 0; i--) {
      const b = this.boles[i]!;
      b.t += dt;
      const u = Math.min(1, b.t / b.T);
      const d = this.dianes[b.to];
      const e = d ? { x: d.x, y: d.y + 0.85, z: d.z } : { x: b.x0 + (b.x - b.x0), y: b.y0 - 1.2, z: b.z };
      if (d) {
        b.x = b.x0 + (e.x - b.x0) * u;
        b.z = b.z0 + (e.z - b.z0) * u;
      }
      b.y = b.y0 + (e.y - b.y0) * u + Math.sin(u * Math.PI) * 0.9;
      if (u < 1) continue;
      this.boles.splice(i, 1);
      if (!d) continue;
      const ok = d.hit <= 0 && d.k > 0.35 && !this.done;
      if (ok) {
        d.hit = 0.9;
        d.up = 0;
        this.tocades++;
      }
      this.onHit?.(b.to, ok);
    }
  }
}
