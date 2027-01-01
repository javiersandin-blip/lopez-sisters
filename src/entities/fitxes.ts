/** The game of tiles: rows of the same colour and groups of the same number. Rules only, without a screen. */
import type { Sis } from './control.ts';

/** c: colour, or -1 for the wild star */
export interface Fitxa { id: number; n: number; c: number }
/** sac: tiles left in the bag, few so that a game does not last too long */
export const NIVELL = {
  mar: { max: 5, colors: 3, copies: 2, estels: 2, ma: 7, sac: 12, refer: false },
  mir: { max: 8, colors: 4, copies: 2, estels: 3, ma: 10, sac: 18, refer: true },
} as const;
export const MIN = 3;
export type Tipus = 'fila' | 'grup';

export function tipus(s: readonly Fitxa[], colors = 4, max = 10): Tipus | null {
  if (s.length < MIN) return null;
  const v = s.filter((f) => f.c >= 0);
  if (!v.length) return null;
  const ns = v.map((f) => f.n);
  if (ns.every((n) => n === ns[0])) {
    if (s.length <= colors && new Set(v.map((f) => f.c)).size === v.length) return 'grup';
    if (v.length > 1) return null;
  }
  if (v.some((f) => f.c !== v[0]!.c) || new Set(ns).size !== ns.length) return null;
  return Math.max(...ns) - Math.min(...ns) < s.length && s.length <= max ? 'fila' : null;
}
/** In the order in which it is read, with the stars in their gaps. */
export function ordena(s: readonly Fitxa[], colors = 4, max = 10): Fitxa[] {
  const v = s.filter((f) => f.c >= 0).sort((a, b) => a.n - b.n || a.c - b.c);
  if (tipus(s, colors, max) !== 'fila') return [...v, ...s.filter((f) => f.c < 0)];
  const e = s.filter((f) => f.c < 0);
  const out: Fitxa[] = [];
  for (const f of v) {
    const prev = out.length ? v[v.indexOf(f) - 1]!.n : f.n - 1;
    for (let k = prev + 1; k < f.n; k++) out.push(e.pop()!);
    out.push(f);
  }
  while (e.length) {
    if (v[v.length - 1]!.n + (out.length - 1 - out.indexOf(v[v.length - 1]!)) < max) out.push(e.pop()!);
    else out.unshift(e.pop()!);
  }
  return out;
}

/** Why some tiles do not go together, to be able to explain it. */
export function perque(s: readonly Fitxa[], colors = 4, max = 10): 'poques' | 'repetida' | 'salt' | 'barreja' | 'massa' | null {
  if (tipus(s, colors, max)) return null;
  const v = s.filter((f) => f.c >= 0);
  const n = new Set(v.map((f) => f.n)).size;
  const c = new Set(v.map((f) => f.c)).size;
  if (v.length > 1 && n === 1 && c < v.length) return 'repetida';
  if (v.length > 1 && n > 1 && c > 1) return 'barreja';
  if (v.length > 1 && c === 1 && n < v.length) return 'repetida';
  // two or less that could still grow into something good
  if (s.length < MIN) return 'poques';
  if (n === 1 || s.length > max) return 'massa';
  return 'salt';
}

/** a: index of the set on the table, or -1 for a new one. With a = -1 some of the tiles may come from the table. */
export interface Jugada { fitxes: Fitxa[]; a: number }

/** Every set that can be made with these tiles only. */
function conjunts(ma: readonly Fitxa[], colors: number, max: number): Fitxa[][] {
  const e = ma.filter((f) => f.c < 0);
  const by = new Map<number, Fitxa>();
  for (const f of ma) if (f.c >= 0) by.set(f.c * 100 + f.n, f);
  const out: Fitxa[][] = [];
  for (let c = 0; c < colors; c++)
    for (let a = 1; a <= max - MIN + 1; a++)
      for (let b = a + MIN - 1; b <= max; b++) {
        const s: Fitxa[] = [];
        let falta = 0;
        for (let n = a; n <= b; n++) {
          const f = by.get(c * 100 + n);
          if (f) s.push(f);
          else falta++;
        }
        if (falta <= e.length && s.length > falta) out.push([...s, ...e.slice(0, falta)]);
      }
  for (let n = 1; n <= max; n++) {
    const s = Array.from({ length: colors }, (_, c) => by.get(c * 100 + n)).filter((f) => !!f);
    if (s.length === 4) for (let k = 0; k < 4; k++) out.push(s.filter((_, i) => i !== k));
    for (let k = 0; k <= e.length; k++) if (s.length + k >= MIN && s.length + k <= colors && s.length > k) out.push([...s, ...e.slice(0, k)]);
  }
  return out;
}
/** What a good player would put down now. With refer, she also borrows a spare tile from a long set. */
export function millor(ma: readonly Fitxa[], taula: readonly (readonly Fitxa[])[], colors: number, max: number, refer = false): Jugada[] {
  let best: Fitxa[][] = [];
  let bestN = 0;
  let passos = 0;
  const cerca = (rest: readonly Fitxa[], fets: Fitxa[][], n: number) => {
    if (n > bestN) [best, bestN] = [fets, n];
    if (++passos > 600) return;
    for (const s of conjunts(rest, colors, max)) cerca(rest.filter((f) => !s.includes(f)), [...fets, s], n + s.length);
  };
  cerca(ma, [], 0);
  const out: Jugada[] = best.map((fitxes) => ({ fitxes, a: -1 }));
  let rest = ma.filter((f) => !best.some((s) => s.includes(f)));
  const t = [...taula.map((s) => [...s]), ...best.map((s) => [...s])];
  for (let more = true; more; ) {
    more = false;
    for (const f of rest) {
      // the star waits for a set of its own
      if (f.c < 0 && rest.length > 1) continue;
      const a = t.findIndex((s) => tipus([...s, f], colors, max));
      if (a < 0) continue;
      t[a]!.push(f);
      out.push({ fitxes: [f], a });
      rest = rest.filter((q) => q !== f);
      more = true;
      break;
    }
    if (more || !refer || !rest.length) continue;
    // tiles that can leave their set, which still is right without them
    const sobres = t.flatMap((s, k) => (s.length > MIN ? s.filter((f) => f.c >= 0 && tipus(s.filter((q) => q !== f), colors, max)).map((f) => ({ f, k })) : []));
    let tria: Fitxa[] | null = null;
    let val = 0;
    const prova = (l: readonly { f: Fitxa; k: number }[]) => {
      const nous = l.map((q) => q.f);
      for (const s of conjunts([...rest.filter((f) => f.c >= 0), ...nous], colors, max)) {
        const meves = s.filter((f) => rest.includes(f)).length;
        if (meves > val && nous.every((f) => s.includes(f))) [tria, val] = [s, meves];
      }
    };
    for (const [i, a] of sobres.entries()) {
      prova([a]);
      for (const b of sobres.slice(i + 1)) if (b.k !== a.k) prova([a, b]);
    }
    if (!tria) continue;
    const s: Fitxa[] = tria;
    for (const q of t) for (const f of s) if (q.includes(f)) q.splice(q.indexOf(f), 1);
    t.push([...s]);
    out.push({ fitxes: s, a: -1 });
    rest = rest.filter((f) => !s.includes(f));
    more = true;
  }
  return out;
}

export class Joc {
  readonly sis: Sis;
  readonly colors: number;
  readonly max: number;
  /** may the sets on the table be taken apart? */
  readonly refer: boolean;
  readonly sac: Fitxa[] = [];
  /** 0: her, 1: the sister who plays against her */
  readonly mans: [Fitxa[], Fitxa[]] = [[], []];
  taula: Fitxa[][] = [];
  torn: 0 | 1 = 0;
  passades = 0;
  guanya: 0 | 1 | 2 | null = null;
  /** has she taken a tile in this turn? */
  agafada = false;
  private abans: { taula: Fitxa[][]; ma: Fitxa[] };

  constructor(sis: Sis, rnd: () => number = Math.random) {
    const q = NIVELL[sis];
    this.sis = sis;
    this.colors = q.colors;
    this.max = q.max;
    this.refer = q.refer;
    const l: Fitxa[] = [];
    for (let k = 0; k < q.copies; k++) for (let c = 0; c < q.colors; c++) for (let n = 1; n <= q.max; n++) l.push({ id: l.length, n, c });
    for (let k = 0; k < q.estels; k++) l.push({ id: l.length, n: 0, c: -1 });
    // the first hand always lets her begin
    do {
      for (let i = l.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [l[i], l[j]] = [l[j]!, l[i]!];
      }
    } while (!millor(l.slice(0, q.ma), [], q.colors, q.max).length);
    this.mans[0] = l.slice(0, q.ma);
    this.mans[1] = l.slice(q.ma, q.ma * 2);
    this.sac.push(...l.slice(q.ma * 2, q.ma * 2 + q.sac));
    this.abans = this.foto();
  }
  private foto() {
    return { taula: this.taula.map((s) => [...s]), ma: [...this.mans[this.torn]] };
  }
  get ma() { return this.mans[this.torn]; }
  val(s: readonly Fitxa[]) { return tipus(s, this.colors, this.max); }
  /** Tiles that left the hand in this turn. */
  get posades() { return this.abans.ma.length - this.ma.length; }
  get bo() { return this.taula.every((s) => this.val(s)); }
  /** Was it put down in this turn? */
  nova(f: Fitxa) { return this.abans.ma.includes(f) && !this.ma.includes(f); }
  /** Can she touch it? Her own tiles always; the ones that were on the table, only when the sets may be taken apart. */
  mou(f: Fitxa) { return this.refer || this.ma.includes(f) || this.nova(f); }
  /** Moves tiles from the hand or from the table to a set, or to a new one (a = -1). Half-made sets are fine until the turn ends. */
  posa(ids: ReadonlySet<number>, a: number): boolean {
    const f = [...this.ma, ...this.taula.flat()].filter((q) => ids.has(q.id));
    if (!f.length || this.guanya !== null || !f.every((q) => this.mou(q))) return false;
    const desti = a >= 0 ? this.taula[a]! : [];
    if (a >= 0 && f.every((q) => desti.includes(q))) return false;
    const nou = ordena([...desti.filter((q) => !ids.has(q.id)), ...f], this.colors, this.max);
    this.mans[this.torn] = this.ma.filter((q) => !ids.has(q.id));
    this.taula = [...this.taula.map((s, k) => (k === a ? nou : s.filter((q) => !ids.has(q.id)))), ...(a < 0 ? [nou] : [])].filter((s) => s.length);
    return true;
  }
  /** Back to the hand, only what was put down in this turn. */
  torna(ids: ReadonlySet<number>): boolean {
    const f = this.taula.flat().filter((q) => ids.has(q.id) && this.nova(q));
    if (!f.length || this.guanya !== null) return false;
    this.taula = this.taula.map((s) => s.filter((q) => !f.includes(q))).filter((s) => s.length);
    this.ma.push(...f);
    return true;
  }
  desfes() {
    this.taula = this.abans.taula.map((s) => [...s]);
    this.mans[this.torn] = [...this.abans.ma];
  }
  /** End of the turn, with something put down and everything right. */
  fet(): boolean {
    if (!this.posades || !this.bo || this.guanya !== null) return false;
    this.taula = this.taula.map((s) => ordena(s, this.colors, this.max));
    this.passades = 0;
    if (!this.ma.length) this.guanya = this.torn;
    this.passa();
    return true;
  }
  /** Takes a tile, or just passes when the bag is empty. If the new one is of use she may play it right now: the turn goes on. */
  agafa(): Fitxa | null {
    if (this.guanya !== null) return null;
    this.desfes();
    if (this.agafada) {
      this.passa();
      return null;
    }
    // a kind bag: among the next few, she gets one that is of some use, so that there are not many turns without playing
    const q = this.torn === 0 ? 5 : 2;
    const k = this.sac.slice(-q).findLastIndex((t) => millor([...this.ma, t], this.taula, this.colors, this.max).length > 0);
    const i = k < 0 ? this.sac.length - 1 : Math.max(0, this.sac.length - q) + k;
    const f = this.sac.splice(i, 1)[0] ?? null;
    if (f) {
      this.ma.push(f);
      this.passades = 0;
      if (this.ajuda().length) {
        this.agafada = true;
        this.abans = this.foto();
        return f;
      }
    } else if (++this.passades >= 2) {
      const [a, b] = this.mans;
      this.guanya = a.length === b.length ? 2 : a.length < b.length ? 0 : 1;
    }
    this.passa();
    return f;
  }
  private passa() {
    this.agafada = false;
    this.torn = this.torn ? 0 : 1;
    this.abans = this.foto();
  }
  ajuda() { return millor(this.ma, this.taula, this.colors, this.max, this.refer); }
  /** What the other sister is going to do: calm with Martina, she only puts down one thing at a time. */
  pla(): Jugada[] { return this.ajuda().slice(0, this.sis === 'mar' ? 1 : 2); }
  /** Her whole turn at once. */
  maquina(): Fitxa[] {
    let l = this.pla();
    if (!l.length) {
      this.agafa();
      if (!this.agafada) return [];
      l = this.pla();
    }
    for (const j of l) this.posa(new Set(j.fitxes.map((f) => f.id)), j.a);
    this.fet();
    return l.flatMap((j) => j.fitxes);
  }
}
