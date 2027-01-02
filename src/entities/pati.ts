/** The games of the school yard: hide and seek, the long rope and hopscotch. Rules only, without a scene. */
import { Caminant } from './caminant.ts';
import type { Sis } from './control.ts';
import type { Point } from './pilot.ts';
import { hyp } from '../engine/math.ts';

export type Amiga = 'rin' | 'pig' | 'tre' | 'ull' | 'pun';
export const AMIGUES: readonly Amiga[] = ['rin', 'pig', 'tre', 'ull', 'pun'];
export const PETITES: readonly Amiga[] = ['pig', 'pun'];
type Medalla = 'or' | 'plata' | 'bronze';
const per = (errors: number): Medalla => (errors === 0 ? 'or' : errors <= 2 ? 'plata' : 'bronze');

/** A friend from school. */
export class Amic extends Caminant {
  readonly qui: Amiga;
  gest: 'normal' | 'saluda' | 'festa' | 'riu' = 'normal';
  // what the picture of a person needs (see Cos in sister.ts)
  readonly t = { speed: 5 };
  readonly floating = false;
  readonly pounding = 0;
  readonly hook = null;
  readonly jumps = 0;
  constructor(qui: Amiga) {
    super(0.22, PETITES.includes(qui) ? 1.05 : 1.4, 5);
    this.qui = qui;
  }
}

// ------------------------------------------------------------------ hide and seek
export type FetAmagar = 'numero' | 'vinc' | 'riu' | 'trobat' | 'fi';
export class Amagar {
  readonly sis: Sis;
  estat: 'compta' | 'busca' | 'fi' = 'compta';
  /** where each friend hides, and whether they have been found */
  readonly lloc: number[];
  readonly trobat: boolean[];
  /** seconds left of counting, and then seconds of looking */
  compte: number;
  t = 0;
  private pista = 0;
  private readonly cada: number;
  onEvent: ((e: FetAmagar, i: number) => void) | null = null;
  constructor(sis: Sis, n: number, llocs: number, nivell = 0, r: () => number = Math.random) {
    this.sis = sis;
    this.compte = sis === 'mar' ? 5 : 8;
    this.cada = (sis === 'mar' ? 5 : 11) / (1 + nivell * 0.5);
    const tots = Array.from({ length: llocs }, (_, i) => i);
    this.lloc = Array.from({ length: n }, () => tots.splice(Math.floor(r() * tots.length), 1)[0]!);
    this.trobat = this.lloc.map(() => false);
  }
  get n() { return this.trobat.filter(Boolean).length; }
  get done() { return this.estat === 'fi'; }
  /** veu: whether there is no wall of the school between her and a place */
  step(dt: number, me: Point, llocs: readonly Point[], veu: (p: Point) => boolean = () => true) {
    if (this.estat === 'compta') {
      const abans = Math.ceil(this.compte);
      this.compte -= dt;
      const ara = Math.ceil(this.compte);
      if (ara !== abans && ara > 0) this.onEvent?.('numero', ara);
      if (this.compte > 0) return;
      this.estat = 'busca';
      this.onEvent?.('vinc', 0);
      return;
    }
    if (this.estat === 'fi') return;
    this.t += dt;
    this.pista += dt;
    let a = -1;
    let ad = 1e9;
    for (const [i, l] of this.lloc.entries()) {
      if (this.trobat[i]) continue;
      const p = llocs[l]!;
      const d = hyp(p.x - me.x, p.z - me.z);
      if (d < 1.75 && Math.abs(p.y - me.y) < 1.4 && veu(p)) {
        this.trobat[i] = true;
        this.pista = 0;
        this.onEvent?.('trobat', i);
        if (this.n === this.lloc.length) {
          this.estat = 'fi';
          this.onEvent?.('fi', i);
        }
        return;
      }
      if (d < ad) { ad = d; a = i; }
    }
    // whoever is nearest cannot help laughing
    if (this.pista > this.cada && a >= 0) {
      this.pista = 0;
      this.onEvent?.('riu', a);
    }
  }
  medalla(or: number, plata: number): Medalla {
    const k = this.sis === 'mar' ? 1.6 : 1;
    return this.t <= or * k ? 'or' : this.t <= plata * k ? 'plata' : 'bronze';
  }
}

// ------------------------------------------------------------------ the long rope
/** jumps to win, seconds of a turn at the beginning and at the end, seconds in the air and how high */
const COMBA: Record<Sis, { n: number; lent: number; rapid: number; aire: number; alt: number }> = {
  mar: { n: 8, lent: 1.6, rapid: 1.4, aire: 0.66, alt: 0.4 },
  mir: { n: 15, lent: 1.3, rapid: 0.84, aire: 0.5, alt: 0.42 },
};
export type FetComba = 'salt' | 'passa' | 'travat' | 'torna' | 'fi';
export class Comba {
  readonly cfg: (typeof COMBA)[Sis];
  /** turn of the rope: 0 and 1 under the feet, .5 over the heads */
  a = 0.3;
  volta: number;
  wait = 3;
  pausa = 0;
  estat: 'gira' | 'travat' | 'fi' = 'gira';
  n = 0;
  caigudes = 0;
  /** seconds in the air, or -1: hers, and her sister's, who always gets it right */
  aire = -1;
  altra = -1;
  /** a moment on the ground between two jumps: hopping without looking at the rope does not work */
  private repos = 0;
  onEvent: ((e: FetComba, n: number) => void) | null = null;
  constructor(sis: Sis, nivell = 0) {
    const c = COMBA[sis];
    this.cfg = { ...c, lent: c.lent * (1 + nivell * 0.08), rapid: c.rapid * (1 + nivell * 0.12), aire: c.aire * (1 + nivell * 0.08) };
    this.volta = this.cfg.lent;
  }
  private h(t: number) {
    if (t < 0) return 0;
    const u = t / this.cfg.aire;
    return 4 * this.cfg.alt * u * (1 - u);
  }
  get alt() { return this.h(this.aire); }
  get altAltra() { return this.h(this.altra); }
  salta() {
    if (this.aire >= 0 || this.repos > 0 || this.estat !== 'gira' || this.wait > 0) return;
    this.aire = 0;
    this.onEvent?.('salt', this.n);
  }
  step(dt: number) {
    this.repos -= dt;
    if (this.aire >= 0 && (this.aire += dt) >= this.cfg.aire) {
      this.aire = -1;
      this.repos = 0.22;
    }
    if (this.altra >= 0 && (this.altra += dt) >= this.cfg.aire) this.altra = -1;
    if (this.estat === 'fi') return;
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    if (this.estat === 'travat') {
      if ((this.pausa -= dt) > 0) return;
      this.estat = 'gira';
      this.a = 0.3;
      this.onEvent?.('torna', this.n);
      return;
    }
    this.a += dt / this.volta;
    // in the middle of her jump when the rope passes
    if (this.altra < 0 && (1 - this.a) * this.volta < this.cfg.aire / 2 && this.a > 0.5) this.altra = 0;
    if (this.a < 1) return;
    this.a -= 1;
    if (this.alt > 0.1) {
      this.n++;
      const k = this.n / this.cfg.n;
      this.volta = this.cfg.lent + (this.cfg.rapid - this.cfg.lent) * Math.min(1, k);
      if (this.n >= this.cfg.n) this.estat = 'fi';
      this.onEvent?.(this.n >= this.cfg.n ? 'fi' : 'passa', this.n);
    } else {
      this.a = 0;
      this.caigudes++;
      this.estat = 'travat';
      this.pausa = 1.4;
      this.onEvent?.('travat', this.n);
    }
  }
  get medalla() { return per(this.caigudes); }
}

// ------------------------------------------------------------------ hopscotch
/** seven rows; the stone only falls on one of the single ones in the middle */
export const FILES = 7;
const PEDRES = [1, 2, 4];
export type FetXarranca = 'salt' | 'cau' | 'pedra' | 'deixada' | 'gira' | 'ronda' | 'fi';
export class Xarranca {
  readonly sis: Sis;
  readonly rondes: number;
  ronda = 0;
  /** row where she stands; -1: before the first one */
  fila = -1;
  a = -1;
  dir: 1 | -1 = 1;
  pedra: number;
  errors = 0;
  /** of the jump or of the pause, 0..1 */
  k = 0;
  estat: 'quieta' | 'salta' | 'uix' | 'fi' = 'quieta';
  private readonly ordre: number[];
  onEvent: ((e: FetXarranca) => void) | null = null;
  constructor(sis: Sis, r: () => number = Math.random) {
    this.sis = sis;
    this.rondes = sis === 'mar' ? 2 : 3;
    this.ordre = [...PEDRES].sort(() => r() - 0.5);
    this.pedra = this.ordre[0]!;
  }
  /** the row to go to next, over the stone */
  get seguent() {
    const n = this.fila + this.dir;
    return Math.max(-1, Math.min(FILES - 1, n === this.pedra ? n + this.dir : n));
  }
  salta(llarg: boolean) {
    if (this.estat !== 'quieta') return;
    this.a = this.fila + this.dir * (llarg ? 2 : 1);
    this.a = Math.max(-1, Math.min(FILES - 1, this.a));
    this.k = 0;
    this.estat = 'salta';
    this.onEvent?.('salt');
  }
  step(dt: number) {
    if (this.estat === 'quieta' || this.estat === 'fi') return;
    this.k += dt / (this.estat === 'uix' ? 0.9 : Math.abs(this.a - this.fila) > 1 ? 0.5 : 0.36);
    if (this.k < 1) return;
    this.k = 0;
    if (this.estat === 'uix') {
      // Martina goes on from the same place; Mireia begins the round again
      if (this.sis === 'mir') {
        this.fila = -1;
        this.dir = 1;
      }
      this.estat = 'quieta';
      return;
    }
    const abans = this.fila;
    const saltada = Math.abs(this.a - abans) > 1 ? abans + this.dir : -9;
    const mal = this.a === this.pedra ? 'pedra' : saltada !== -9 && saltada !== this.pedra && this.sis === 'mir' ? 'deixada' : null;
    if (mal) {
      this.errors++;
      this.estat = 'uix';
      if (this.sis === 'mir') this.fila = this.a;
      this.onEvent?.(mal);
      return;
    }
    this.fila = this.a;
    this.estat = 'quieta';
    this.onEvent?.('cau');
    if (this.fila === FILES - 1 && this.dir === 1 && this.sis === 'mir') {
      this.dir = -1;
      this.onEvent?.('gira');
    } else if (this.sis === 'mar' ? this.fila === FILES - 1 : this.dir === -1 && this.fila === -1) {
      if (++this.ronda >= this.rondes) {
        this.estat = 'fi';
        this.onEvent?.('fi');
        return;
      }
      this.pedra = this.ordre[this.ronda % this.ordre.length]!;
      this.fila = -1;
      this.dir = 1;
      this.onEvent?.('ronda');
    }
  }
  get medalla() { return per(this.errors); }
}
