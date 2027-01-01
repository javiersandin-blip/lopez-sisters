/**
 * Progress stays on the device. Nothing is sent anywhere.
 *
 * Each sister has her own stars, sparks and clothes; friends and settings belong to both.
 * Whatever is read is checked field by field: one damaged value never takes the rest of the game with it.
 */
import type { Sis } from '../entities/control.ts';
import { MODELS, type Opcions } from '../entities/kart.ts';

export const SIS: readonly Sis[] = ['mar', 'mir'];
export type Medalla = 'or' | 'plata' | 'bronze' | 'si';
export interface Settings { volum: number; musica: boolean; qualitat: 'auto' | 'alta' | 'baixa'; esquerrana: boolean; tranquil: boolean; estalvi: boolean; fletxes: boolean; llum: 'auto' | 'dia' | 'nit'; control: 'auto' | 'touch' | 'keys' | 'pad' }
/** What one sister has done. */
export interface Nena {
  stars: Record<string, Medalla>;
  /** sparks to spend in the dressing room, and all the ones ever picked up (they open the presents) */
  coins: number;
  total: number;
  /** best times: races on foot by id, kart laps as volta:id, whole time trials as crono:id:laps */
  best: Record<string, number>;
  /** ghosts of the best time trials (x, y, z five times a second) and cups won */
  fantasmes: Record<string, number[]>;
  copes: number;
  seen: string[];
  /** badges won, presents opened, trail in use, soap bubbles popped */
  insignies: string[];
  regals: string[];
  /** hidden surprises found */
  secrets: string[];
  /** kinds of animals she has stroked */
  tocats: string[];
  rastre: string;
  pops: number;
  /** treasures found with the kitten and with the puppy */
  mascotes: { gatet: number; gosset: number };
  /** games finished with each of the family */
  papis: { pap: number; mam: number; tio: number; tia: number; avi: number; iai: number };
  /** bought in the dressing room, and what she wears of it */
  compres: string[];
  posat: { cap: string; cara: string; esquena: string };
}
/** What belongs to both: the friends of the square, race options and the last place visited. */
export interface Comu { friends: string[]; cursa: Record<Sis, Opcions>; lloc: string }
export interface Partida { joc: 'lopez-sisters'; v: 2; quan: number; sis: Sis; comu: Comu; nenes: Record<Sis, Nena>; set: Settings }
/** The game as one of them sees it: her own things and the shared ones, all at hand. */
export type SaveData = Nena & Comu & { sis: Sis; set: Settings };
export interface Resum { quan: number; estrelles: Record<Sis, number>; amics: number }

export const KEY = 'lopez-sisters-2';
/** the last good one of another day, the one before a big change, and one that could not be read */
export const COPIA = `${KEY}-copia`;
export const ABANS = `${KEY}-abans`;
export const MALMESA = `${KEY}-malmesa`;
/** first version: one game for both. It is read once and left as it was. */
export const ANTIGA = 'lopez-sisters';

// ------------------------------------------------------------------ reading with care
type Obj = Record<string, unknown>;
const obj = (x: unknown): Obj => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Obj) : {});
const num = (x: unknown, d: number, max = 1e9) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.min(x, max) : d);
const int = (x: unknown) => Math.floor(num(x, 0));
const bool = (x: unknown, d: boolean) => (typeof x === 'boolean' ? x : d);
const un = <T>(x: unknown, l: readonly T[], d: T): T => (l.includes(x as T) ? (x as T) : d);
const text = (x: unknown, d = '') => (typeof x === 'string' && x.length < 60 ? x : d);
const llista = (x: unknown): string[] => (Array.isArray(x) ? [...new Set(x.filter((q): q is string => typeof q === 'string' && q.length < 60))] : []);
const mapa = <T>(x: unknown, ok: (v: unknown) => v is T): Record<string, T> => Object.fromEntries(Object.entries(obj(x)).filter((e): e is [string, T] => ok(e[1])));
const MEDALLES: readonly unknown[] = ['or', 'plata', 'bronze', 'si'];
const esNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

function opcions(x: unknown, s: Sis): Opcions {
  const o = obj(x);
  return {
    mode: un(o.mode, ['cursa', 'copa', 'crono'] as const, 'cursa'),
    nivell: un(o.nivell, [0, 1, 2] as const, s === 'mar' ? 0 : 1),
    voltes: un(o.voltes, [1, 2, 3, 5] as const, s === 'mar' ? 2 : 3),
    model: un(o.model, Object.keys(MODELS) as Opcions['model'][], 'estel'),
  };
}
function nena(x: unknown): Nena {
  const o = obj(x);
  const coins = int(o.coins);
  const m = obj(o.mascotes);
  const p = obj(o.papis);
  const r = obj(o.posat);
  const compres = llista(o.compres);
  const seu = (v: unknown) => (compres.includes(text(v)) ? text(v) : '');
  return {
    stars: mapa(o.stars, (v): v is Medalla => MEDALLES.includes(v)),
    coins,
    total: Math.max(coins, int(o.total)),
    best: mapa(o.best, esNum),
    fantasmes: mapa(o.fantasmes, (v): v is number[] => Array.isArray(v) && v.length < 20000 && v.every((n) => typeof n === 'number' && Number.isFinite(n))),
    copes: int(o.copes),
    seen: llista(o.seen), insignies: llista(o.insignies), regals: llista(o.regals), secrets: llista(o.secrets), tocats: llista(o.tocats),
    rastre: text(o.rastre),
    pops: int(o.pops),
    mascotes: { gatet: int(m.gatet), gosset: int(m.gosset) },
    papis: { pap: int(p.pap), mam: int(p.mam), tio: int(p.tio), tia: int(p.tia), avi: int(p.avi), iai: int(p.iai) },
    compres,
    posat: { cap: seu(r.cap), cara: seu(r.cara), esquena: seu(r.esquena) },
  };
}
function comu(x: unknown): Comu {
  const o = obj(x);
  const c = obj(o.cursa);
  return { friends: llista(o.friends), cursa: { mar: opcions(c.mar, 'mar'), mir: opcions(c.mir, 'mir') }, lloc: text(o.lloc, 'placa') };
}
function ajustos(x: unknown): Settings {
  const o = obj(x);
  return {
    volum: num(o.volum, 0.8, 1), musica: bool(o.musica, true), qualitat: un(o.qualitat, ['auto', 'alta', 'baixa'] as const, 'auto'), esquerrana: bool(o.esquerrana, false),
    tranquil: bool(o.tranquil, false), estalvi: bool(o.estalvi, false), fletxes: bool(o.fletxes, true), llum: un(o.llum, ['auto', 'dia', 'nit'] as const, 'auto'), control: un(o.control, ['auto', 'touch', 'keys', 'pad'] as const, 'auto'),
  };
}
export const nova = (): Partida => ({ joc: 'lopez-sisters', v: 2, quan: 0, sis: 'mar', comu: comu(null), nenes: { mar: nena(null), mir: nena(null) }, set: ajustos(null) });

/** A saved game from its text, or null when it is not one. The first version is shared out: both keep everything. */
export function llegeix(raw: string | null): Partida | null {
  if (!raw) return null;
  let o: Obj;
  try {
    o = obj(JSON.parse(raw));
  } catch {
    return null;
  }
  const sis = un(o.sis, SIS, 'mar');
  if (o.v === 1 && 'stars' in o) return { ...nova(), sis, comu: comu(o), nenes: { mar: nena(o), mir: nena(o) }, set: ajustos(o.set) };
  const n = obj(o.nenes);
  if (o.v !== 2 || !('mar' in n || 'mir' in n)) return null;
  return { joc: 'lopez-sisters', v: 2, quan: num(o.quan, 0, 1e15), sis, comu: comu(o.comu), nenes: { mar: nena(n.mar), mir: nena(n.mir) }, set: ajustos(o.set) };
}
export const resum = (p: Partida): Resum => ({ quan: p.quan, estrelles: { mar: Object.keys(p.nenes.mar.stars).length, mir: Object.keys(p.nenes.mir.stars).length }, amics: p.comu.friends.length });

// ------------------------------------------------------------------ the one in use
export type Calaix = Pick<Storage, 'getItem' | 'setItem'>;
const calaix = (): Calaix | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // blocked by the browser
  }
};

export class Save {
  private p: Partida;
  private readonly st: Calaix | null;
  private vistes!: Record<Sis, SaveData>;
  /** the last game could not be read and the copy was used */
  recuperada = false;
  /** called the first time that something cannot be saved */
  onFalla: (() => void) | null = null;
  private avisada = false;

  constructor(st: Calaix | null = calaix()) {
    this.st = st;
    const raw = this.get(KEY);
    let p = llegeix(raw);
    if (p) this.put(COPIA, raw!);
    else {
      // never throw away what could not be read
      if (raw) this.put(MALMESA, raw);
      p = llegeix(this.get(COPIA));
      this.recuperada = !!p;
      p ??= llegeix(this.get(ANTIGA));
    }
    this.p = p ?? nova();
    this.mira();
  }
  private get(k: string): string | null {
    try {
      return this.st?.getItem(k) ?? null;
    } catch {
      return null;
    }
  }
  private put(k: string, v: string): boolean {
    try {
      if (!this.st) return false;
      this.st.setItem(k, v);
      return true;
    } catch {
      return false; // full or blocked: keep playing
    }
  }
  /** One view for each sister: the same objects, no copies. */
  private mira() {
    const vista = (s: Sis) => {
      const v = {} as SaveData;
      const de = (from: object, keys: string[]) => {
        for (const k of keys) Object.defineProperty(v, k, { enumerable: true, get: () => (from as Obj)[k], set: (x: unknown) => { (from as Obj)[k] = x; } });
      };
      de(this.p.nenes[s], Object.keys(this.p.nenes[s]));
      de(this.p.comu, Object.keys(this.p.comu));
      de(this.p, ['set']);
      Object.defineProperty(v, 'sis', { enumerable: true, get: () => s, set: (x: Sis) => { this.p.sis = x; } });
      return v;
    };
    this.vistes = { mar: vista('mar'), mir: vista('mir') };
  }
  /** The game of the one who is playing. Writing `sis` changes who that is. */
  get data(): SaveData {
    return this.vistes[this.p.sis];
  }
  de(s: Sis): SaveData {
    return this.vistes[s];
  }
  write() {
    this.p.quan = Date.now();
    if (this.put(KEY, JSON.stringify(this.p)) || this.avisada) return;
    this.avisada = true;
    this.onFalla?.();
  }
  /** Sparks for the one who is playing. */
  guanya(n: number) {
    this.data.coins += n;
    this.data.total += n;
  }
  /** Different stars that they have between the two of them: the great arch counts these. */
  get nStars() {
    return new Set(SIS.flatMap((s) => Object.keys(this.p.nenes[s].stars))).size;
  }
  get comencada() {
    return this.nStars > 0 || SIS.some((s) => this.p.nenes[s].total > 0);
  }

  // ---------------------------------------------------------------- copies
  private canvia(p: Partida) {
    // an empty game never takes the place of a real one
    if (this.comencada) this.put(ABANS, JSON.stringify({ ...this.p, quan: this.p.quan || Date.now() }));
    this.p = p;
    this.mira();
    this.write();
  }
  /** Erase progress, keep settings. It can be undone. */
  reset() {
    this.canvia({ ...nova(), set: this.p.set });
  }
  /** The whole game as text, to keep it somewhere else. */
  exporta(): string {
    return JSON.stringify({ ...this.p, quan: Date.now() });
  }
  /** Changes this game for another one. The sound and the controls of this device stay as they are. */
  importa(raw: string): boolean {
    const p = llegeix(raw);
    if (!p) return false;
    this.canvia({ ...p, set: this.p.set });
    return true;
  }
  /** The one there was before erasing or opening a copy. */
  get abans(): Resum | null {
    const p = llegeix(this.get(ABANS));
    return p && p.quan ? resum(p) : null;
  }
  desfes(): boolean {
    return this.importa(this.get(ABANS) ?? '');
  }
}
