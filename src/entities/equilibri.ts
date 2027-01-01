/** The ball on the tilting board: levels and rules. No scene, so that it can be tested. One cell is one unit. */
import { clamp, hyp } from '../engine/math.ts';
import type { Sis } from './control.ts';

/** '#' wall, 'o' hole, '*' spark, 'S' start, 'M' goal, ' ' nothing: with no rim the ball falls off there too. */
export interface Nivell { nom: string; vora: boolean; files: readonly string[] }
export const NIVELLS: Record<Sis, readonly Nivell[]> = {
  mar: [
    { nom: 'El prat', vora: true, files: ['S...*....', '.........', '.##...##.', '....o....', '*........', '.##...##.', '........M'] },
    { nom: 'El passadís', vora: true, files: ['S..#.*...', '...#.....', '.o.#..#..', '...#..#.o', '......#..', '.*....#..', '...o..#.M'] },
    { nom: 'Els forats', vora: true, files: ['S...o...*', '.........', '..o...o..', '....*....', 'o...o...o', '.........', '*..o....M'] },
  ],
  mir: [
    { nom: 'El laberint', vora: true, files: ['S.#...o.*', '..#.#....', 'o...#.##.', '..#.#.#..', 'o.#...#.o', '..#####..', '.*....o.M'] },
    { nom: 'El pont', vora: false, files: ['S..   .*.', '...   ...', ' ..... . ', '  .o.  ..', ' ..... .o', '..   ... ', '*..  ...M'] },
    { nom: 'El cargol', vora: false, files: ['S........', '.#####o#.', '.#*..... ', '.#.###.#.', '.o.#M..#.', '.#.#####.', '....o....'] },
  ],
};
export const BOLA = 0.3;
const FORAT = 0.42;
/** steepest tilt, what it pulls, and how soon the ball gets tired */
export const TO: Record<Sis, { max: number; g: number; frena: number }> = { mar: { max: 0.17, g: 26, frena: 1.5 }, mir: { max: 0.24, g: 30, frena: 0.7 } };
/** seconds that a fall costs on the clock */
export const PENA = 5;
export type TaulerEvent = 'paret' | 'cau' | 'espurna' | 'meta' | 'nivell' | 'fi';

export class Tauler {
  readonly sis: Sis;
  /** extra help: less slope */
  readonly ajuda: number;
  i = 0;
  x = 0;
  z = 0;
  vx = 0;
  vz = 0;
  /** tilt of the board, in radians: to the right and towards the player */
  tx = 0;
  tz = 0;
  t = 0;
  caigudes = 0;
  espurnes = 0;
  estat: 'espera' | 'rodola' | 'cau' | 'meta' | 'fi' = 'espera';
  /** seconds in this state */
  k = 0;
  /** sparks of this board, still there */
  coses: { x: number; z: number }[] = [];
  private mapa: number[] = [];
  onEvent: (e: TaulerEvent, k: number) => void = () => {};

  constructor(sis: Sis, ajuda = 0) {
    this.sis = sis;
    this.ajuda = ajuda;
    this.posa(0);
  }
  get nivell() { return NIVELLS[this.sis][this.i]!; }
  get n() { return NIVELLS[this.sis].length; }
  get w() { return this.nivell.files[0]!.length; }
  get h() { return this.nivell.files.length; }
  cella(cx: number, cz: number): string {
    return this.nivell.files[cz]?.[cx] ?? (this.nivell.vora ? '#' : ' ');
  }
  private troba(c: string) {
    const z = this.nivell.files.findIndex((f) => f.includes(c));
    return { x: this.nivell.files[z]!.indexOf(c) + 0.5, z: z + 0.5 };
  }
  get meta() { return this.troba('M'); }
  private posa(i: number) {
    this.i = i;
    this.coses = [];
    this.nivell.files.forEach((f, z) => [...f].forEach((c, x) => c === '*' && this.coses.push({ x: x + 0.5, z: z + 0.5 })));
    this.cami();
    this.torna();
  }
  private torna() {
    const s = this.troba('S');
    Object.assign(this, { x: s.x, z: s.z, vx: 0, vz: 0, estat: 'espera', k: 0 });
  }
  /** Steps to the goal from every cell that is safe. */
  private cami() {
    const { w, h } = this;
    const m = (this.mapa = Array<number>(w * h).fill(Infinity));
    const g = this.meta;
    const q = [[Math.floor(g.x), Math.floor(g.z)] as const];
    m[q[0]![1] * w + q[0]![0]] = 0;
    while (q.length) {
      const [x, z] = q.shift()!;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const [a, b] = [x + dx, z + dz];
        if ('#o '.includes(this.cella(a, b)) || a < 0 || b < 0 || a >= w || b >= h || m[b * w + a]! < Infinity) continue;
        m[b * w + a] = m[z * w + x]! + 1;
        q.push([a, b]);
      }
    }
  }
  /** The middle of the next cell of the way: for the arrows that help, and for the tests. */
  guia(passos = 1): { x: number; z: number } | null {
    let [x, z] = [Math.floor(this.x), Math.floor(this.z)];
    for (let k = 0; k < passos; k++) {
      let best = this.mapa[z * this.w + x] ?? Infinity;
      let to: readonly [number, number] | null = null;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const [a, b] = [x + dx, z + dz];
        const d = a < 0 || b < 0 || a >= this.w || b >= this.h ? Infinity : this.mapa[b * this.w + a]!;
        if (d < best) [best, to] = [d, [a, b]];
      }
      if (!to) break;
      [x, z] = to;
    }
    return Number.isFinite(this.mapa[z * this.w + x] ?? Infinity) ? { x: x + 0.5, z: z + 0.5 } : null;
  }

  /** dx, dz: where the stick points, from -1 to 1 */
  step(dt: number, dx: number, dz: number) {
    if (this.estat === 'fi') return;
    this.k += dt;
    const to = TO[this.sis];
    const max = to.max * (1 - this.ajuda * 0.12);
    const viu = this.estat === 'rodola';
    const l = Math.max(1, hyp(dx, dz));
    const a = Math.min(1, dt * 9);
    this.tx += ((viu ? (dx / l) * max : 0) - this.tx) * a;
    this.tz += ((viu ? (dz / l) * max : 0) - this.tz) * a;
    if (this.estat === 'espera') {
      if (this.k > 0.7) [this.estat, this.k] = ['rodola', 0];
      return;
    }
    if (this.estat === 'cau') {
      if (this.k > 0.8) this.torna();
      return;
    }
    if (this.estat === 'meta') {
      if (this.k < 1.3) return;
      if (this.i + 1 < this.n) {
        this.posa(this.i + 1);
        this.onEvent('nivell', this.i);
      } else {
        this.estat = 'fi';
        this.onEvent('fi', 0);
      }
      return;
    }
    this.t += dt;
    // small steps: a fast ball does not go through a corner
    const n = Math.max(1, Math.ceil((hyp(this.vx, this.vz) * dt) / 0.1));
    for (let i = 0; i < n && this.estat === 'rodola'; i++) this.mou(dt / n, to.g, to.frena);
  }
  private mou(dt: number, g: number, frena: number) {
    this.vx += Math.sin(this.tx) * g * dt;
    this.vz += Math.sin(this.tz) * g * dt;
    const f = Math.exp(-frena * dt);
    this.vx *= f;
    this.vz *= f;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    const [cx, cz] = [Math.floor(this.x), Math.floor(this.z)];
    for (let b = cz - 1; b <= cz + 1; b++)
      for (let a = cx - 1; a <= cx + 1; a++) {
        if (this.cella(a, b) !== '#') continue;
        const px = this.x - clamp(this.x, a, a + 1);
        const pz = this.z - clamp(this.z, b, b + 1);
        const d = hyp(px, pz);
        if (d >= BOLA || d === 0) continue;
        const [nx, nz] = [px / d, pz / d];
        this.x += nx * (BOLA - d);
        this.z += nz * (BOLA - d);
        const v = this.vx * nx + this.vz * nz;
        if (v >= 0) continue;
        this.vx -= 1.35 * v * nx;
        this.vz -= 1.35 * v * nz;
        if (v < -0.8) this.onEvent('paret', -v);
      }
    const c = this.cella(Math.floor(this.x), Math.floor(this.z));
    const al = hyp(this.x - Math.floor(this.x) - 0.5, this.z - Math.floor(this.z) - 0.5);
    if (c === ' ' || (c === 'o' && al < FORAT)) {
      this.caigudes++;
      [this.estat, this.k] = ['cau', 0];
      this.onEvent('cau', this.caigudes);
      return;
    }
    const e = this.coses.findIndex((q) => hyp(q.x - this.x, q.z - this.z) < 0.55);
    if (e >= 0) {
      this.coses.splice(e, 1);
      this.onEvent('espurna', ++this.espurnes);
    }
    if (c === 'M' && al < 0.38) {
      const m = this.meta;
      Object.assign(this, { x: m.x, z: m.z, vx: 0, vz: 0, estat: 'meta', k: 0 });
      this.onEvent('meta', this.i);
    }
  }
  /** Seconds plus what the falls cost. */
  get total() { return this.t + this.caigudes * PENA; }
  get medalla(): 'or' | 'plata' | 'bronze' {
    if (this.sis === 'mar') return this.caigudes <= 1 ? 'or' : this.caigudes <= 4 ? 'plata' : 'bronze';
    return this.total <= 60 ? 'or' : this.total <= 100 ? 'plata' : 'bronze';
  }
}
