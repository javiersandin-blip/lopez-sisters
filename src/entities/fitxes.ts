/** The game of tiles: rows of the same colour and groups of the same number. Rules only, without a screen. */
/** c: colour, or -1 for the wild star */
export interface Fitxa { id: number; n: number; c: number }
/**
 * The three ways to play. «real» follows the rules of the box: numbers up to 13 in four colours, twice each, and two stars;
 * fourteen tiles each, a first move of thirty points from the hand alone, and who cannot play takes a tile and waits.
 * sac: tiles left in the bag in the short games; the real one uses them all.
 */
export const NIVELL = {
  facil: { max: 6, colors: 3, copies: 2, estels: 2, ma: 7, sac: 16, refer: false, obre: 0 },
  mitja: { max: 9, colors: 4, copies: 2, estels: 2, ma: 10, sac: 30, refer: true, obre: 0 },
  real: { max: 13, colors: 4, copies: 2, estels: 2, ma: 14, sac: 99, refer: true, obre: 30 },
} as const;
export type Nivell = keyof typeof NIVELL;
export const MIN = 3;
export type Tipus = 'fila' | 'grup';

export function tipus(s: readonly Fitxa[], colors = 4, max = 13): Tipus | null {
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
export function ordena(s: readonly Fitxa[], colors = 4, max = 13): Fitxa[] {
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

/** What a good set is worth: a star counts as the tile it stands for. */
export function punts(s: readonly Fitxa[], colors = 4, max = 13): number {
  const t = tipus(s, colors, max);
  if (!t) return 0;
  if (t === 'grup') return s.find((f) => f.c >= 0)!.n * s.length;
  const o = ordena(s, colors, max);
  const k = o.findIndex((f) => f.c >= 0);
  return o.reduce((a, _, i) => a + o[k]!.n - k + i, 0);
}
/** What is left in a hand when somebody else wins: a star weighs thirty. */
export const pes = (ma: readonly Fitxa[]) => ma.reduce((a, f) => a + (f.c < 0 ? 30 : f.n), 0);
/** A tile dropped in the middle of a long row breaks it in two good ones: 3 4 5 6 7 and another 5. */
export function parteix(s: readonly Fitxa[], f: Fitxa, colors = 4, max = 13): [Fitxa[], Fitxa[]] | null {
  if (f.c < 0 || tipus(s, colors, max) !== 'fila') return null;
  const o = ordena(s, colors, max);
  for (let k = 1; k < o.length; k++) {
    for (const [a, b] of [[[...o.slice(0, k), f], o.slice(k)], [o.slice(0, k), [f, ...o.slice(k)]]] as [Fitxa[], Fitxa[]][])
      if (tipus(a, colors, max) === 'fila' && tipus(b, colors, max) === 'fila') return [a, b];
  }
  return null;
}

/** Why some tiles do not go together, to be able to explain it. */
export function perque(s: readonly Fitxa[], colors = 4, max = 13): 'poques' | 'repetida' | 'salt' | 'barreja' | 'massa' | null {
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
export function millor(ma: readonly Fitxa[], taula: readonly (readonly Fitxa[])[], colors: number, max: number, refer = false, obre = 0): Jugada[] {
  let best: Fitxa[][] = [];
  let bestN = 0;
  let passos = 0;
  const cerca = (rest: readonly Fitxa[], fets: Fitxa[][], n: number) => {
    if (n > bestN && (!obre || fets.reduce((a, s) => a + punts(s, colors, max), 0) >= obre)) [best, bestN] = [fets, n];
    if (++passos > 900) return;
    for (const s of conjunts(rest, colors, max)) cerca(rest.filter((f) => !s.includes(f)), [...fets, s], n + s.length);
  };
  cerca(ma, [], 0);
  const out: Jugada[] = best.map((fitxes) => ({ fitxes, a: -1 }));
  // before the first move of her own the table is not hers to touch
  if (obre) return out;
  let rest = ma.filter((f) => !best.some((s) => s.includes(f)));
  const t = [...taula.map((s) => [...s]), ...best.map((s) => [...s])];
  for (let more = true; more; ) {
    more = false;
    for (const f of rest) {
      // the star waits for a set of its own
      if (f.c < 0 && rest.length > 1) continue;
      let a = t.findIndex((s) => tipus([...s, f], colors, max));
      const dos = a < 0 && refer ? t.map((s) => parteix(s, f, colors, max)) : [];
      if (a < 0) a = dos.findIndex((q) => q);
      if (a < 0) continue;
      const parts = dos[a];
      if (parts) t.splice(a, 1, ...parts);
      else t[a]!.push(f);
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

interface Foto { taula: Fitxa[][]; ma: Fitxa[] }
export class Joc {
  readonly nivell: Nivell;
  readonly colors: number;
  readonly max: number;
  /** may the sets on the table be taken apart? */
  readonly refer: boolean;
  /** points of the first move */
  readonly minim: number;
  readonly sac: Fitxa[] = [];
  /** 0: her; the others play by themselves */
  readonly mans: Fitxa[][] = [];
  /** who has made the first move already */
  readonly oberta: boolean[] = [];
  taula: Fitxa[][] = [];
  torn = 0;
  passades = 0;
  /** number of the winner, or -1 when nobody wins */
  guanya: number | null = null;
  private abans: Foto;
  /** every move of this turn, to go back one by one */
  private passos: Foto[] = [];

  constructor(nivell: Nivell, rnd: () => number = Math.random, jugadores = 2) {
    const q = NIVELL[nivell];
    this.nivell = nivell;
    this.colors = q.colors;
    this.max = q.max;
    this.refer = q.refer;
    this.minim = q.obre;
    const l: Fitxa[] = [];
    for (let k = 0; k < q.copies; k++) for (let c = 0; c < q.colors; c++) for (let n = 1; n <= q.max; n++) l.push({ id: l.length, n, c });
    for (let k = 0; k < q.estels; k++) l.push({ id: l.length, n: 0, c: -1 });
    // in the short games the first hand always lets her begin
    do {
      for (let i = l.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [l[i], l[j]] = [l[j]!, l[i]!];
      }
    } while (!q.obre && !millor(l.slice(0, q.ma), [], q.colors, q.max).length);
    for (let k = 0; k < jugadores; k++) {
      this.mans.push(l.slice(q.ma * k, q.ma * (k + 1)));
      this.oberta.push(!q.obre);
    }
    this.sac.push(...l.slice(q.ma * jugadores, q.ma * jugadores + q.sac));
    this.abans = this.foto();
  }
  private foto(): Foto {
    return { taula: this.taula.map((s) => [...s]), ma: [...this.ma] };
  }
  private posaFoto(f: Foto) {
    this.taula = f.taula.map((s) => [...s]);
    this.mans[this.torn] = [...f.ma];
  }
  get ma() { return this.mans[this.torn]!; }
  val(s: readonly Fitxa[]) { return tipus(s, this.colors, this.max); }
  /** Tiles that left the hand in this turn. */
  get posades() { return this.abans.ma.length - this.ma.length; }
  /** Points put down in this turn, which only matter for the first move. */
  get suma() { return this.taula.filter((s) => s.every((f) => this.nova(f))).reduce((a, s) => a + punts(s, this.colors, this.max), 0); }
  /** Points still needed to begin: 0 when she has begun. */
  get falten() { return this.oberta[this.torn] ? 0 : Math.max(0, this.minim - this.suma); }
  get bo() { return this.taula.every((s) => this.val(s)); }
  /** Was it put down in this turn? */
  nova(f: Fitxa) { return this.abans.ma.includes(f) && !this.ma.includes(f); }
  /** Can she touch it? Her own tiles always; the ones that were on the table, only after her first move and when the sets may be taken apart. */
  mou(f: Fitxa) { return (this.refer && this.oberta[this.torn]!) || this.ma.includes(f) || this.nova(f); }
  /** Can something be added to this set? The first move comes from the hand alone. */
  obert(a: number) { return this.oberta[this.torn]! || this.taula[a]!.every((f) => this.nova(f)); }
  /** Moves tiles from the hand or from the table to a set, or to a new one (a = -1). Half-made sets are fine until the turn ends. */
  posa(ids: ReadonlySet<number>, a: number): boolean {
    const f = [...this.ma, ...this.taula.flat()].filter((q) => ids.has(q.id));
    if (!f.length || this.guanya !== null || !f.every((q) => this.mou(q))) return false;
    if (a >= 0 && !this.obert(a)) return false;
    const desti = a >= 0 ? this.taula[a]! : [];
    if (a >= 0 && f.every((q) => desti.includes(q))) return false;
    this.passos.push(this.foto());
    const resta = desti.filter((q) => !ids.has(q.id));
    const junts = [...resta, ...f];
    const dos = f.length === 1 && a >= 0 && !this.val(junts) ? parteix(resta, f[0]!, this.colors, this.max) : null;
    const nou = dos ?? [ordena(junts, this.colors, this.max)];
    this.mans[this.torn] = this.ma.filter((q) => !ids.has(q.id));
    this.taula = [...this.taula.flatMap((s, k) => (k === a ? nou : [s.filter((q) => !ids.has(q.id))])), ...(a < 0 ? nou : [])].filter((s) => s.length);
    return true;
  }
  /** Back to the hand, only what was put down in this turn. */
  torna(ids: ReadonlySet<number>): boolean {
    const f = this.taula.flat().filter((q) => ids.has(q.id) && this.nova(q));
    if (!f.length || this.guanya !== null) return false;
    this.passos.push(this.foto());
    this.taula = this.taula.map((s) => s.filter((q) => !f.includes(q))).filter((s) => s.length);
    this.ma.push(...f);
    return true;
  }
  /** Moves made in this turn. */
  get moguts() { return this.passos.length; }
  /** One move back. */
  enrere(): boolean {
    const p = this.passos.pop();
    if (p) this.posaFoto(p);
    return !!p;
  }
  /** The whole turn from the beginning. */
  desfes() {
    this.posaFoto(this.abans);
    this.passos = [];
  }
  /** Everything right to end the turn? */
  get llest() { return this.posades > 0 && this.bo && !this.falten; }
  fet(): boolean {
    if (!this.llest || this.guanya !== null) return false;
    this.taula = this.taula.map((s) => ordena(s, this.colors, this.max));
    this.oberta[this.torn] = true;
    this.passades = 0;
    if (!this.ma.length) this.guanya = this.torn;
    this.passa();
    return true;
  }
  /** Takes a tile, or just passes when the bag is empty. The turn ends: it can be played in the next one. */
  agafa(): Fitxa | null {
    if (this.guanya !== null) return null;
    this.desfes();
    let i = this.sac.length - 1;
    if (this.nivell !== 'real') {
      // a kind bag: among the next few, she gets one that is of some use, so that there are not many turns without playing
      const q = this.torn === 0 ? 6 : 2;
      const k = this.sac.slice(-q).findLastIndex((t) => millor([...this.ma, t], this.taula, this.colors, this.max).length > 0);
      if (k >= 0) i = Math.max(0, this.sac.length - q) + k;
    }
    const f = i < 0 ? null : this.sac.splice(i, 1)[0]!;
    if (f) {
      this.ma.push(f);
      this.passades = 0;
    } else if (++this.passades >= this.mans.length) {
      // nobody can play and the bag is empty: who has less in the hand wins
      const p = this.mans.map(pes);
      const m = Math.min(...p);
      this.guanya = p.filter((q) => q === m).length > 1 ? -1 : p.indexOf(m);
    }
    this.passa();
    return f;
  }
  private passa() {
    this.torn = (this.torn + 1) % this.mans.length;
    this.passos = [];
    this.abans = this.foto();
  }
  ajuda() { return millor(this.ma, this.taula, this.colors, this.max, this.refer, this.falten); }
  /** What the one whose turn it is puts down: in the short games, one or two things at a time. */
  pla(): Jugada[] { return this.nivell === 'real' ? this.ajuda() : this.ajuda().slice(0, this.nivell === 'facil' ? 1 : 2); }
  /** A whole turn at once. */
  maquina(): Fitxa[] {
    const l = this.pla();
    if (!l.length) {
      this.agafa();
      return [];
    }
    for (const j of l) this.posa(new Set(j.fitxes.map((f) => f.id)), j.a);
    this.fet();
    return l.flatMap((j) => j.fitxes);
  }
}
