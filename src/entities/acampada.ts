/** Camping: the marshmallow over the fire and the sky of a summer night. Rules only, without a scene. */
import type { Sis } from './control.ts';
import { CONSTEL, type Estels } from '../ui/estels.ts';

// ------------------------------------------------------------------ marshmallows
export const NUVOLS = 3;
/** how golden: from where it is good, until where, and how fast it gets there */
const PUNT: Record<Sis, { a: number; b: number; v: number }> = { mar: { a: 0.45, b: 0.86, v: 0.2 }, mir: { a: 0.56, b: 0.8, v: 0.27 } };
export type Cuit = 'ros' | 'torrat' | 'cremat';
export type FetTorrat = Cuit | 'cru' | 'punt' | 'seguent' | 'fi';

export class Torrat {
  readonly sis: Sis;
  readonly nivell: number;
  /** of this one: 0 white, 1 coal */
  c = 0;
  /** eaten, golden and burnt */
  n = 0;
  rossos = 0;
  cremats = 0;
  /** seconds of eating, or of blowing out the burnt one */
  pausa = 0;
  estat: 'torra' | 'menja' | 'crema' | 'fi' = 'torra';
  /** over the flames right now */
  foc = false;
  private t = 0;
  private avisat = false;
  onEvent: ((e: FetTorrat) => void) | null = null;
  constructor(sis: Sis, nivell = 0) {
    this.sis = sis;
    this.nivell = nivell;
  }
  /** limits of the golden moment: wider after each mistake */
  get punt() {
    const p = PUNT[this.sis];
    const k = 0.05 * Math.min(2, this.nivell + this.cremats * 0.5);
    return { a: p.a - k, b: p.b + k };
  }
  get ros() { return this.c >= this.punt.a && this.c <= this.punt.b; }
  /** the wind stirs the flames of the big one */
  get vent() { return this.sis === 'mar' ? 0 : Math.sin(this.t * 1.7) * 0.6 + Math.sin(this.t * 0.73 + 1) * 0.4; }
  get medalla(): 'or' | 'plata' | 'bronze' { return this.rossos >= NUVOLS && !this.cremats ? 'or' : this.rossos >= 2 ? 'plata' : 'bronze'; }
  step(dt: number, prem: boolean) {
    this.t += dt;
    if (this.estat === 'menja' || this.estat === 'crema') {
      this.foc = false;
      if ((this.pausa -= dt) > 0) return;
      this.c = 0;
      this.avisat = false;
      if (this.n >= NUVOLS) {
        this.estat = 'fi';
        this.onEvent?.('fi');
      } else {
        this.estat = 'torra';
        this.onEvent?.('seguent');
      }
      return;
    }
    if (this.estat === 'fi') return;
    const abans = this.foc;
    this.foc = prem;
    if (prem) {
      this.c += PUNT[this.sis].v * (1 + this.vent * 0.55) * dt;
      if (!this.avisat && this.ros) {
        this.avisat = true;
        this.onEvent?.('punt');
      }
      if (this.c >= 1) {
        this.c = 1;
        this.cremats++;
        this.estat = 'crema';
        this.pausa = 1.6;
        this.onEvent?.('cremat');
      }
      return;
    }
    if (!abans) return;
    if (this.c < this.punt.a) {
      // still white: back to the fire
      this.onEvent?.('cru');
      return;
    }
    const e = this.ros ? 'ros' : 'torrat';
    this.n++;
    if (e === 'ros') this.rossos++;
    this.estat = 'menja';
    this.pausa = 1.5;
    this.onEvent?.(e);
  }
}

/** Blowing on the embers until there is a flame. */
export class Brases {
  k = 0;
  readonly bufs: number;
  constructor(sis: Sis) { this.bufs = sis === 'mar' ? 4 : 7; }
  bufa() { this.k = Math.min(1, this.k + 1 / this.bufs + 0.001); }
  step(dt: number) { if (this.k < 1) this.k = Math.max(0, this.k - dt * 0.05); }
  get enceses() { return this.k >= 1; }
}

// ------------------------------------------------------------------ the sky
const NOUS: readonly Estels[] = [
  { id: 'aguila', nom: 'L’Àguila', diu: 'L’Altair, la més brillant, fa un gran triangle amb la Vega i la Deneb.', estels: [[19.846, 8.87, 0.8], [19.771, 10.61, 2.7], [19.922, 6.41, 3.7], [19.09, 13.86, 3], [19.425, 3.11, 3.4], [19.104, -4.88, 3.4], [20.188, -0.82, 3.2]], tracos: [[1, 0, 2, 6], [3, 1], [0, 4, 5]] },
  { id: 'dofi', nom: 'El Dofí', diu: 'És petitó: quatre estrelles fan el cos i una, la cua.', estels: [[20.66, 15.91, 3.8], [20.625, 14.6, 3.6], [20.777, 16.12, 3.9], [20.724, 15.07, 4.4], [20.553, 11.3, 4]], tracos: [[4, 1, 0, 2, 3, 1]] },
  { id: 'ossa', nom: 'L’Óssa Menor', diu: 'La punta de la cua és l’estrella polar, que sempre assenyala el nord.', estels: [[2.53, 89.26, 2], [17.537, 86.59, 4.4], [16.766, 82.04, 4.2], [15.734, 77.79, 4.3], [14.845, 74.16, 2.1], [15.345, 71.83, 3], [16.292, 75.76, 4.9]], tracos: [[0, 1, 2, 3, 4, 5, 6, 3]] },
];
const de = (id: string) => CONSTEL.find((c) => c.id === id)!;
/** what can be seen from the clearing, from the easiest to the hardest */
export const CEL: readonly Estels[] = [de('cigne'), de('lira'), NOUS[0]!, de('cassiopea'), de('carro'), NOUS[2]!, NOUS[1]!];
/** sidereal hour of an evening in August, and the latitude of la Garrotxa */
const HORA = 19.4;
const LAT = (42.2 * Math.PI) / 180;

export type Dir = readonly [number, number, number];
/** Where a star is over the clearing: x east, y up, z south. gir: hours that the sky has turned since then. */
export function direccio(ra: number, dec: number, gir = 0): Dir {
  const h = ((HORA + gir - ra) * Math.PI) / 12;
  const d = (dec * Math.PI) / 180;
  const alt = Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(h);
  const est = -Math.cos(d) * Math.sin(h);
  const nord = Math.sin(d) * Math.cos(LAT) - Math.cos(d) * Math.cos(h) * Math.sin(LAT);
  return [est, alt, -nord];
}
/** the axis of the sky: it goes around the pole star */
export const POL: Dir = direccio(0, 90);
/** the Milky Way goes around at right angles to this: north pole of the galaxy */
export const VIA: Dir = direccio(12.857, 27.13);
export function centre(c: Estels): Dir {
  const s = [0, 0, 0];
  for (const [a, d] of c.estels) direccio(a, d).forEach((v, i) => { s[i]! += v; });
  const l = Math.hypot(...s);
  return [s[0]! / l, s[1]! / l, s[2]! / l];
}
export const angle = (a: Dir, b: Dir) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));

/** Martina finds four of them, any. Mireia, the seven, one at a time. */
export class Cerca {
  readonly sis: Sis;
  readonly fetes: string[] = [];
  private readonly centres = CEL.map(centre);
  /** how long the eyes have been on the same one */
  fixa = 0;
  sobre = -1;
  /** seconds without finding anything, and times that the arrow had to help */
  espera = 0;
  ajudes = 0;
  private ajudant = false;
  onTroba: ((i: number) => void) | null = null;
  constructor(sis: Sis) { this.sis = sis; }
  get n() { return this.sis === 'mar' ? 4 : CEL.length; }
  get done() { return this.fetes.length >= this.n; }
  /** the one that Mireia has to find now; for Martina, the nearest one that is left */
  objectiu(d: Dir): number {
    if (this.done) return -1;
    if (this.sis === 'mir') return this.fetes.length;
    let best = -1;
    let bd = 9;
    for (const [i, c] of this.centres.entries()) {
      if (this.fetes.includes(CEL[i]!.id)) continue;
      const a = angle(d, c);
      if (a < bd) { bd = a; best = i; }
    }
    return best;
  }
  centreDe(i: number): Dir { return this.centres[i]!; }
  /** is the arrow on? */
  get fletxa() { return !this.done && (this.sis === 'mar' ? this.espera > 1.5 : this.espera > 14); }
  step(dt: number, d: Dir) {
    if (this.done) return;
    this.espera += dt;
    if (this.fletxa && !this.ajudant) {
      this.ajudant = true;
      if (this.sis === 'mir') this.ajudes++;
    }
    const i = this.objectiu(d);
    const r = this.sis === 'mar' ? 0.2 : 0.14;
    if (i >= 0 && angle(d, this.centres[i]!) < r) {
      this.sobre = i;
      this.fixa += dt / (this.sis === 'mar' ? 0.7 : 0.9);
    } else {
      this.fixa = Math.max(0, this.fixa - dt * 2);
      if (!this.fixa) this.sobre = -1;
    }
    if (this.fixa >= 1) {
      this.fixa = this.espera = 0;
      this.ajudant = false;
      this.sobre = -1;
      this.fetes.push(CEL[i]!.id);
      this.onTroba?.(i);
    }
  }
  get medalla(): 'or' | 'plata' | 'bronze' { return this.ajudes <= 1 ? 'or' : this.ajudes <= 4 ? 'plata' : 'bronze'; }
}
