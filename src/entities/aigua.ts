/**
 * On the sea of Calonge: the paddle boards, the boat and the sand castle. Rules only, without a scene, so that they can be tested.
 * A craft goes where the finger points: it turns that way little by little and pushes itself forward.
 */
import { angleDelta, clamp, damp, hyp } from '../engine/math.ts';
import type { Sis } from './control.ts';

export type Vaixell = 'taula' | 'barca';
/** v: top speed · acc: how soon it gets there · gir: turning · fons: depth it needs · r: size */
export const NAUS = {
  taula: { v: 5, acc: 1.9, gir: 2.8, fons: -0.3, r: 0.6 },
  barca: { v: 9, acc: 1.3, gir: 1.9, fons: -0.5, r: 1.3 },
} as const;
/** Water where they can go. */
export const MAR = { x0: -56, x1: 66, z0: 55, z1: 134 };
export interface XZ { x: number; z: number }
export interface Aigua { heightAt(x: number, z: number): number; xoca(x: number, z: number, r: number): boolean }
export type NauEvent = 'xoc' | 'salt' | 'xap' | 'impuls';

/** Height of the sea, the same waves as the shader in water.ts. */
export const ona = (x: number, z: number, t: number) => Math.sin(x * 0.22 + t * 1.1) * 0.045 + Math.cos(z * 0.27 + t * 0.9) * 0.045;

export function navegable(m: Aigua, q: Vaixell, x: number, z: number): boolean {
  const n = NAUS[q];
  if (x < MAR.x0 || x > MAR.x1 || z < MAR.z0 || z > MAR.z1 || m.heightAt(x, z) > n.fons) return false;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (m.heightAt(x + dx * n.r, z + dz * n.r) > n.fons + 0.12) return false;
  return !m.xoca(x, z, n.r);
}

export class Nau {
  readonly que: Vaixell;
  readonly aigua: Aigua;
  x = 0;
  z = 0;
  yaw = 0;
  v = 0;
  /** leaning into the turn, -1..1 */
  lean = 0;
  /** hop over the waves */
  y = 0;
  vy = 0;
  /** push left, and time until the next one */
  boost = 0;
  cool = 0;
  /** strokes of the paddle, in radians */
  rem = 0;
  onEvent: (e: NauEvent) => void = () => {};

  constructor(que: Vaixell, aigua: Aigua) {
    this.que = que;
    this.aigua = aigua;
  }
  posa(x: number, z: number, yaw: number) {
    Object.assign(this, { x, z, yaw, v: 0, lean: 0, y: 0, vy: 0, boost: 0 });
  }
  salta() {
    if (this.y > 0 || this.v < 1) return;
    this.vy = 4.6;
    this.y = 0.01;
    this.onEvent('salt');
  }
  impuls() {
    if (this.cool > 0) return false;
    this.boost = 1.1;
    this.cool = 3.2;
    this.onEvent('impuls');
    return true;
  }
  /** (dx, dz): where to go, in the world, up to length 1 */
  step(dt: number, dx: number, dz: number) {
    const n = NAUS[this.que];
    const want = Math.min(1, hyp(dx, dz));
    let turn = 0;
    let vt = 0;
    if (want > 0.08) {
      const d = angleDelta(this.yaw, Math.atan2(dx, dz));
      turn = clamp(d * 3, -n.gir, n.gir);
      this.yaw += clamp(turn * dt, -Math.abs(d), Math.abs(d));
      vt = n.v * want * Math.max(0.22, Math.cos(d));
    }
    this.boost = Math.max(0, this.boost - dt);
    this.cool = Math.max(0, this.cool - dt);
    if (this.boost > 0) vt = Math.max(vt, n.v * 0.6) * 1.5;
    this.v += (vt - this.v) * damp(vt > this.v ? n.acc * (this.boost > 0 ? 2.5 : 1) : 1.1, dt);
    this.lean += (clamp((turn / n.gir) * Math.min(1, this.v / n.v), -1, 1) - this.lean) * damp(5, dt);
    this.rem += dt * (want > 0.08 || this.boost > 0 ? 2.2 + 3 * want : 0.4);
    if (this.y > 0) {
      this.vy -= 13 * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = this.vy = 0;
        this.onEvent('xap');
      }
    }
    const mx = Math.sin(this.yaw) * this.v * dt;
    const mz = Math.cos(this.yaw) * this.v * dt;
    const ok = (x: number, z: number) => navegable(this.aigua, this.que, x, z);
    if (ok(this.x + mx, this.z + mz) || !ok(this.x, this.z)) {
      this.x += mx;
      this.z += mz;
      return;
    }
    // along the shore or around the buoy instead of stopping dead
    const fort = this.v > 2.5;
    for (const k of [0.5, -0.5, 1, -1, 1.5, -1.5]) {
      const c = Math.cos(k);
      const s = Math.sin(k);
      const [ax, az] = [mx * c + mz * s, mz * c - mx * s];
      if (!ok(this.x + ax * c, this.z + az * c)) continue;
      this.x += ax * c;
      this.z += az * c;
      this.yaw += k * Math.min(1, dt * 5);
      if (fort && Math.abs(k) >= 1) this.onEvent('xoc');
      this.v *= 1 - Math.min(1, dt * (1 + Math.abs(k)));
      return;
    }
    if (fort) this.onEvent('xoc');
    this.v = 0;
  }
}

// ------------------------------------------------------------------ games on the water
export interface Porta extends XZ { yaw: number }
export type Regata = 'anecs' | 'portes' | 'dofi';
export const PAS_BOIA = 2.1;
/** The sister who does not steer the board, close behind and to one side. */
export function segueix(p: Nau, me: Nau, dt: number) {
  const s = Math.sin(me.yaw);
  const c = Math.cos(me.yaw);
  const [gx, gz] = [me.x - s * 2.4 - c * 1.9, me.z - c * 2.4 + s * 1.9];
  const [dx, dz] = [gx - p.x, gz - p.z];
  const d = hyp(dx, dz);
  if (d > 16) p.posa(gx, gz, me.yaw);
  const k = d > 0.5 ? Math.min(1, 0.3 + d * 0.35) / d : 0;
  p.step(dt, dx * k, dz * k);
  if (d > 4) p.v = Math.max(p.v, Math.min(me.v * 1.12 + 0.6, 7));
}

export class Prova {
  readonly que: Regata;
  readonly punts: readonly XZ[];
  readonly portes: readonly Porta[];
  readonly casa: XZ;
  readonly nau: Nau;
  readonly help: number;
  wait = 3;
  t = 0;
  /** next gate or leap */
  i = 0;
  readonly fets: boolean[];
  /** order in which the ducklings were found */
  readonly fila: number[] = [];
  private readonly rastre: XZ[] = [];
  done = false;
  /** how far the dolphin is ahead along its way */
  s = 0;
  private readonly llargs: number[] = [0];
  onEvent: (e: 'punt' | 'tots' | 'meta', i: number) => void = () => {};

  constructor(que: Regata, punts: readonly XZ[], casa: XZ, nau: Nau, help = 0) {
    this.que = que;
    this.punts = punts;
    this.casa = casa;
    this.nau = nau;
    this.help = help;
    this.fets = punts.map(() => false);
    this.portes = punts.map((p, i) => {
      const a = punts[i - 1] ?? nau;
      const b = punts[i + 1] ?? p;
      return { ...p, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
    });
    const l = [nau as XZ, ...punts];
    for (let i = 1; i < l.length; i++) this.llargs.push(this.llargs[i - 1]! + hyp(l[i]!.x - l[i - 1]!.x, l[i]!.z - l[i - 1]!.z));
    this.cami = l.map((p) => ({ x: p.x, z: p.z }));
  }
  private readonly cami: XZ[];
  get n() { return this.punts.length; }
  get fetes() { return this.que === 'anecs' ? this.fila.length : this.i; }
  /** where to go now */
  get target(): XZ {
    if (this.que !== 'anecs') return this.punts[Math.min(this.i, this.n - 1)]!;
    if (this.fila.length === this.n) return this.casa;
    let best = this.casa;
    let d = 1e9;
    this.punts.forEach((p, i) => {
      const q = hyp(p.x - this.nau.x, p.z - this.nau.z);
      if (!this.fets[i] && q < d) {
        d = q;
        best = p;
      }
    });
    return best;
  }
  /** Way of the dolphin at a distance from the start. */
  al(s: number): XZ & { yaw: number } {
    const L = this.llargs;
    let i = 1;
    while (i < L.length - 1 && L[i]! < s) i++;
    const [a, b] = [this.cami[i - 1]!, this.cami[i]!];
    const k = clamp((s - L[i - 1]!) / (L[i]! - L[i - 1]!));
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
  }
  /** Place of a duckling in the line behind the board. */
  lloc(k: number): XZ {
    let left = 1.9 + k * 0.85;
    let a: XZ = this.nau;
    for (let i = this.rastre.length - 1; i >= 0; i--) {
      const b = this.rastre[i]!;
      const d = hyp(a.x - b.x, a.z - b.z);
      if (d >= left) return { x: a.x + ((b.x - a.x) * left) / d, z: a.z + ((b.z - a.z) * left) / d };
      left -= d;
      a = b;
    }
    return a;
  }
  step(dt: number, dx: number, dz: number) {
    if (this.wait > 0) {
      this.wait -= dt * 1.35;
      return;
    }
    const { nau } = this;
    const [px, pz] = [nau.x, nau.z];
    nau.step(dt, dx, dz);
    if (this.done) return;
    this.t += dt;
    const last = this.rastre.at(-1);
    if (!last || hyp(last.x - nau.x, last.z - nau.z) > 0.3) {
      this.rastre.push({ x: nau.x, z: nau.z });
      if (this.rastre.length > 60) this.rastre.shift();
    }
    if (this.que === 'anecs') {
      const r = 1.7 + this.help * 0.5;
      this.punts.forEach((p, i) => {
        if (this.fets[i] || hyp(p.x - nau.x, p.z - nau.z) > r) return;
        this.fets[i] = true;
        this.fila.push(i);
        this.onEvent(this.fila.length === this.n ? 'tots' : 'punt', i);
      });
      if (this.fila.length === this.n && hyp(this.casa.x - nau.x, this.casa.z - nau.z) < 3) this.fi();
      return;
    }
    const p = this.portes[this.i]!;
    if (this.que === 'dofi') {
      // the dolphin waits when they are far behind
      const mig = this.llargs[this.i]!;
      const lim = this.llargs[this.i + 1]! + 7;
      const d = hyp(p.x - nau.x, p.z - nau.z);
      const goal = Math.min(lim, Math.max(mig + 4, this.llargs[this.i + 1]! - d + 11));
      this.s += clamp(goal - this.s, 0, 13 * dt);
      if (d < 3.4 + this.help) this.passa();
      return;
    }
    // through the gate: from one side of its line to the other, between the buoys
    const s = Math.sin(p.yaw);
    const c = Math.cos(p.yaw);
    const a = (px - p.x) * s + (pz - p.z) * c;
    const b = (nau.x - p.x) * s + (nau.z - p.z) * c;
    const lat = Math.abs((nau.x - p.x) * c - (nau.z - p.z) * s);
    if (a <= 0 && b > 0 && lat < PAS_BOIA + 0.35 + this.help * 0.5) this.passa();
  }
  private passa() {
    this.fets[this.i] = true;
    this.onEvent('punt', this.i);
    if (++this.i === this.n) this.fi();
  }
  private fi() {
    this.done = true;
    this.onEvent('meta', 0);
  }
}

// ------------------------------------------------------------------ sand castle
export const ANELL = 0.62;
/** Bucket after bucket: fill it at the shore, and turn it over when the ring fits the tower. */
export class Castell {
  readonly n: number;
  readonly facil: boolean;
  /** 0 crooked, 1 good, 2 perfect */
  readonly torres: number[] = [];
  plena = false;
  private phase = 0;

  constructor(n: number, sis: Sis) {
    this.n = n;
    this.facil = sis === 'mar';
  }
  get done() { return this.torres.length >= this.n; }
  get perfectes() { return this.torres.filter((q) => q === 2).length; }
  /** radius of the ring that closes and opens */
  get anell() { return 0.95 + Math.cos(this.phase) * 0.6; }
  marge(help: number) { return (this.facil ? 0.2 : 0.11) + help * 0.07; }
  omple() {
    this.plena = true;
    this.phase = 0;
  }
  step(dt: number) {
    if (this.plena) this.phase += dt * (this.facil ? 1.7 : 2.7);
  }
  posa(help = 0): number {
    const e = Math.abs(this.anell - ANELL);
    const m = this.marge(help);
    const q = e < m ? 2 : e < m * 2.6 ? 1 : 0;
    this.torres.push(q);
    this.plena = false;
    return q;
  }
}

/** Where a good player would point now: straight at the target, and square through the gates. For the tests. */
export function rumb(p: Prova): XZ {
  const { nau } = p;
  let to = p.target;
  if (p.que === 'portes' && !p.done) {
    const g = p.portes[p.i]!;
    const s = Math.sin(g.yaw);
    const c = Math.cos(g.yaw);
    const a = (nau.x - g.x) * s + (nau.z - g.z) * c;
    const lat = Math.abs((nau.x - g.x) * c - (nau.z - g.z) * s);
    const k = a > -0.2 && a < 6 ? -3 : lat > 1.2 ? -Math.min(2.4, lat) : 1.5;
    to = { x: g.x + s * k, z: g.z + c * k };
  }
  const [x, z] = [to.x - nau.x, to.z - nau.z];
  const d = hyp(x, z) || 1;
  return { x: x / d, z: z / d };
}
