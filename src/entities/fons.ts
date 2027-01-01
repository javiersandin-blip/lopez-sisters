/**
 * Under the sea of Calonge: the ground, how they swim, the air of the bottles and the three games. No scene here, so that
 * the tests can dive too. Everything is measured from the middle of the bay; the game puts it far away from the land.
 */
import { clamp, hyp, smooth } from '../engine/math.ts';
import type { Point } from './pilot.ts';

export type Prova = 'perles' | 'fotos' | 'corrent';
export const PROVES: readonly Prova[] = ['perles', 'fotos', 'corrent'];
/** where the bay is in the world: out at sea, beyond everything else */
export const BADIA = { x: -30, z: 250 } as const;
export const RADI = 31;
/** they never come out: the head stays just below the surface */
export const SOSTRE = -0.9;

/** Ground: a sandy bowl, a deep channel to the north and rocks around. */
export function fonsA(x: number, z: number): number {
  const r = hyp(x, z);
  let h = -8.6 + Math.sin(x * 0.19 + 0.6) * 0.7 + Math.cos(z * 0.23 - x * 0.07) * 0.6 + Math.sin((x + z) * 1.35) * 0.05;
  h -= 3.8 * smooth(9, 2, Math.abs(z + 13 + Math.sin(x * 0.16) * 3.5)) * smooth(27, 19, Math.abs(x));
  h += 7.4 * smooth(21, 35, r);
  return h + 1.9 * smooth(6.5, 2, hyp(x - 15, z - 9));
}

/** What cannot be crossed: a place, a radius and how tall it is over the ground. */
export const ROQUES: readonly { x: number; z: number; r: number; h: number; s: number }[] = [
  { x: -17, z: -3, r: 2.3, h: 3.2, s: 2.1 }, { x: 19, z: -6, r: 2.5, h: 3.6, s: 2.3 }, { x: 6, z: 19, r: 2.2, h: 3, s: 2 }, { x: -9, z: 18, r: 1.7, h: 2.2, s: 1.5 },
  { x: 22, z: 12, r: 2, h: 2.8, s: 1.8 }, { x: -23, z: 10, r: 2.4, h: 3.3, s: 2.2 }, { x: -3, z: -22, r: 2.3, h: 3.2, s: 2.1 }, { x: 11, z: -20, r: 1.8, h: 2.4, s: 1.6 },
];
/** the sunken ship lies in the deep channel; three round columns are enough to go around it */
export const VAIXELL = { x: 3, z: -13.5, yaw: 1.25 } as const;
const CASC = [-3, 0, 3].map((k) => ({ x: VAIXELL.x + Math.sin(VAIXELL.yaw) * k, z: VAIXELL.z + Math.cos(VAIXELL.yaw) * k, r: 1.75, h: 2.5 }));
/** columns of bubbles where the air comes back */
export const BROLLADORS: readonly { x: number; z: number }[] = [{ x: 0, z: 2 }, { x: -14, z: 12 }, { x: 15, z: 1 }, { x: -12, z: -13 }, { x: 16, z: -16 }];

const damunt = (x: number, z: number, d: number): Point => ({ x, y: fonsA(x, z) + d, z });
export const SORTIDA: Point = { x: 0, y: -3, z: 9 };
/** clams with a pearl, and the chest by the ship that opens with all of them */
export const PERLES: readonly Point[] = [[-6, 4], [8, 11], [-18, 4], [14, -1], [-8, -12], [20, 5], [-2, 15], [-15, -14]].map(([x, z]) => damunt(x!, z!, 0.1));
export const COFRE: Point = damunt(8.5, -10.5, 0.1);
/** animals to photograph; some of them move */
export const BESTIES = [
  { id: 'estrella_mar', nom: 'l’estrella de mar' }, { id: 'pop', nom: 'el pop' }, { id: 'cavall_mar', nom: 'el cavallet de mar' }, { id: 'morena', nom: 'la morena' }, { id: 'peix', nom: 'el banc de peixos' }, { id: 'manta', nom: 'la manta' },
] as const;
export type Bestia = (typeof BESTIES)[number]['id'];
export function bestia(id: Bestia, t: number, out: Point & { yaw: number }) {
  const gira = (x: number, z: number, r: number, w: number, y: number) => {
    const a = t * w + Math.PI;
    out.x = x + Math.sin(a) * r;
    out.z = z + Math.cos(a) * r;
    out.y = y + Math.sin(t * 0.7) * 0.4;
    out.yaw = a + (Math.PI / 2) * Math.sign(w);
  };
  if (id === 'manta') gira(-3, -4, 12, 0.13, -4.2);
  else if (id === 'peix') gira(9, 6, 6, -0.2, -5.6);
  else {
    const [x, z, d, yaw] = id === 'pop' ? [-12, 4, 0.05, 0.8] : id === 'cavall_mar' ? [12.5, 11.5, 1.1, -2.2] : id === 'morena' ? [16.6, -5.2, 0.9, -1.35] : [4, 6, 0.08, 0.4];
    out.x = x;
    out.z = z;
    out.y = fonsA(x, z) + d + (id === 'cavall_mar' ? Math.sin(t * 1.3) * 0.18 : 0);
    out.yaw = yaw;
  }
}
/** hoops of bubbles behind the golden fish */
export const CERCLES: readonly Point[] = ([[0, 3, 3.2], [-7, -2, 3], [-13, -7, 2.4], [-11, -15, 3], [-3, -18, 3.6], [7, -17, 4.4], [14, -12, 3.2], [13, -3, 4.4], [18, 3, 2.6], [13, 11, 4], [5, 14, 3], [-3, 11, 2.2], [-11, 9, 3], [-6, 3, 4.6]] as const).map(([x, z, d]) => damunt(x, z, d));

/** What moves her: a direction on the plane (-1..1) and whether she goes up. */
export interface Ordre { x: number; z: number; puja: boolean }
export class Nedadora {
  x = SORTIDA.x;
  y = SORTIDA.y;
  z = SORTIDA.z;
  vx = 0;
  vy = 0;
  vz = 0;
  yaw = Math.PI;
  aire = 1;
  /** out of air: she goes up to breathe by herself */
  respira = false;
  /** in the bubbles right now */
  bombolles = false;
  readonly facil: boolean;
  constructor(facil: boolean) {
    this.facil = facil;
  }
  get v() { return hyp(this.vx, this.vz); }
  step(dt: number, o: Ordre) {
    const k = 1 - Math.exp(-3.2 * dt);
    const q = this.respira ? 0.35 : 1;
    this.vx += (o.x * 4.7 * q - this.vx) * k;
    this.vz += (o.z * 4.7 * q - this.vz) * k;
    const terra = fonsA(this.x, this.z);
    // she sinks slowly when the button is let go, and floats over the ground without touching it
    const baix = terra + 0.95;
    const cau = -1.5 * smooth(0, 1.6, this.y - baix);
    this.vy += ((this.respira ? 3.4 : o.puja ? 2.9 : cau) - this.vy) * k;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    if (this.v > 0.4) this.yaw = Math.atan2(this.vx, this.vz);
    // the bay ends in rocks: it pushes back, it does not stop her dead
    const r = hyp(this.x, this.z);
    if (r > RADI - 4) {
      const f = (r - (RADI - 4)) * 2.2 * dt;
      this.x -= (this.x / r) * f;
      this.z -= (this.z / r) * f;
    }
    for (const c of ROQUES) this.fora(c);
    for (const c of CASC) this.fora(c);
    this.y = Math.max(fonsA(this.x, this.z) + 0.75, this.y);
    if (this.y > SOSTRE) {
      this.y = SOSTRE;
      this.vy = Math.min(0, this.vy);
    }
    this.bombolles = BROLLADORS.some((b) => hyp(b.x - this.x, b.z - this.z) < 1.9);
    const dalt = this.y > SOSTRE - 0.25;
    this.aire = clamp(this.aire + dt * (dalt ? 0.7 : this.bombolles ? 0.45 : -1 / (this.facil ? 95 : 62)));
    if (this.aire <= 0) this.respira = true;
    if (this.respira && this.aire > 0.75) this.respira = false;
  }
  private fora(c: { x: number; z: number; r: number; h: number }) {
    const d = hyp(this.x - c.x, this.z - c.z);
    const m = c.r + 0.45;
    if (d >= m || this.y > fonsA(c.x, c.z) + c.h + 0.5) return;
    const k = d > 1e-3 ? m / d : 0;
    this.x = c.x + (this.x - c.x) * k || c.x + m;
    this.z = c.z + (this.z - c.z) * k;
  }
}

export type FonsEvent = 'perla' | 'cofre' | 'foto' | 'res' | 'cercle' | 'aire' | 'fi';
/** One dive: what is left to do, where to go next and the time. */
export class Immersio {
  t = 0;
  wait = 3;
  done = false;
  readonly fetes = new Set<number>();
  readonly n: number;
  readonly nedadora: Nedadora;
  onEvent: (e: FonsEvent, i: number) => void = () => {};
  private readonly q = { x: 0, y: 0, z: 0, yaw: 0 };
  private avis = false;
  readonly que: Prova;
  readonly facil: boolean;
  constructor(que: Prova, facil: boolean) {
    this.que = que;
    this.facil = facil;
    this.nedadora = new Nedadora(facil);
    this.n = que === 'perles' ? (facil ? 5 : PERLES.length) : que === 'fotos' ? BESTIES.length : facil ? 10 : CERCLES.length;
  }
  /** the next hoop, or the chest when all the pearls are in the bag */
  get cofreObert() { return this.que === 'perles' && this.fetes.size >= this.n; }
  /** what to point at: the next hoop, the chest, or the nearest thing that is missing */
  seguent(out: Point): number {
    const p = this.nedadora;
    if (this.que === 'corrent') return this.copia(out, CERCLES[Math.min(this.fetes.size, this.n - 1)]!, this.fetes.size);
    if (this.cofreObert) return this.copia(out, COFRE, -1);
    let [best, d0] = [-1, 1e9];
    for (let i = 0; i < this.n; i++) {
      if (this.fetes.has(i)) continue;
      this.on(i);
      const d = hyp(this.q.x - p.x, this.q.y - p.y, this.q.z - p.z);
      if (d < d0) [best, d0] = [i, d];
    }
    if (best >= 0) {
      this.on(best);
      this.copia(out, this.q, best);
    }
    return best;
  }
  private copia(out: Point, p: Point, i: number) {
    out.x = p.x;
    out.y = p.y;
    out.z = p.z;
    return i;
  }
  private on(i: number) {
    if (this.que === 'fotos') bestia(BESTIES[i]!.id, this.t, this.q);
    else this.copia(this.q, PERLES[i]!, i);
  }
  step(dt: number, o: Ordre) {
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    const p = this.nedadora;
    if (!this.done) this.t += dt;
    p.step(dt, this.done ? { x: 0, z: 0, puja: false } : o);
    if (p.respira && !this.avis) this.onEvent('aire', 0);
    this.avis = p.respira;
    if (this.done) return;
    if (this.que === 'perles') {
      for (let i = 0; i < this.n; i++) {
        const q = PERLES[i]!;
        if (!this.fetes.has(i) && hyp(q.x - p.x, q.y + 0.5 - p.y, q.z - p.z) < (this.facil ? 2.3 : 1.7)) this.fet(i, 'perla');
      }
      if (this.cofreObert && hyp(COFRE.x - p.x, COFRE.y + 0.6 - p.y, COFRE.z - p.z) < 3) this.fi('cofre');
    } else if (this.que === 'corrent') {
      const q = CERCLES[this.fetes.size]!;
      if (hyp(q.x - p.x, q.y - p.y, q.z - p.z) < (this.facil ? 2.5 : 1.75)) {
        this.fet(this.fetes.size, 'cercle');
        if (this.fetes.size >= this.n) this.fi('fi');
      }
    }
  }
  private fet(i: number, e: FonsEvent) {
    this.fetes.add(i);
    this.onEvent(e, i);
  }
  private fi(e: FonsEvent) {
    this.done = true;
    this.onEvent(e, this.fetes.size);
  }
  /** The animal in the middle of the picture from the camera at c looking along d: its number, or -1. */
  enquadra(c: Point, d: Point): number {
    let [best, k0] = [-1, this.facil ? 0.84 : 0.9];
    for (let i = 0; i < this.n; i++) {
      this.on(i);
      const [x, y, z] = [this.q.x - c.x, this.q.y + 0.3 - c.y, this.q.z - c.z];
      const l = hyp(x, y, z);
      const p = this.nedadora;
      if (hyp(this.q.x - p.x, this.q.y - p.y, this.q.z - p.z) > (this.facil ? 8.5 : 7)) continue;
      const k = (x * d.x + y * d.y + z * d.z) / Math.max(l, 1e-3);
      if (k > k0) [best, k0] = [i, k];
    }
    return best;
  }
  foto(c: Point, d: Point): number {
    if (this.que !== 'fotos' || this.done || this.wait > 0) return -1;
    const i = this.enquadra(c, d);
    if (i < 0 || this.fetes.has(i)) {
      this.onEvent('res', i);
      return -1;
    }
    this.fet(i, 'foto');
    if (this.fetes.size >= this.n) this.fi('fi');
    return i;
  }
}
