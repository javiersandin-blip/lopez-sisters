/** The songs, written note by note. Data only: who plays them is in banda.ts, and tests/musica.test.ts reads them too. */
import type { Zone } from '../worlds/terrain.ts';

export type Instrument = 'ukulele' | 'pizzicato' | 'marimba' | 'campanetes' | 'steel' | 'xiulet' | 'flauta' | 'clarinet' | 'acordio' | 'piano' | 'trompeta' | 'baix' | 'tuba';
export type Groove = 'saltiro' | 'calipso' | 'giga' | 'neu' | 'rumba' | 'vals' | 'motor' | 'calma' | 'nit' | 'polca';
export type Canco = Zone | 'fira' | 'curses' | 'cavall' | 'taula' | 'vol' | 'acampada';

interface Escrita {
  /** quarters in a minute */
  bpm: number;
  /** how late the second half of each pair of eighths comes: 0 straight, .33 like a horse */
  swing: number;
  /** eighths in a bar */
  per: 6 | 8;
  groove: Groove;
  lead: readonly [Instrument, Instrument];
  coixi: Instrument;
  baix: 'baix' | 'tuba';
  /** chords: one or two for each bar */
  a: string;
  b: string;
  /** tunes: an eighth each, - goes on, . is silent, | between bars */
  ma: string;
  mb: string;
}
export const CANCONS: Record<Canco, Escrita> = {
  placa: {
    bpm: 116, swing: 0.16, per: 8, groove: 'saltiro', lead: ['xiulet', 'marimba'], coixi: 'ukulele', baix: 'baix',
    a: 'C | G | Am | F | C | G | F G | C',
    ma: 'e5 . g5 . e5 c5 d5 e5 | d5 . b4 . g4 . . . | c5 . e5 . c5 a4 b4 c5 | a4 . c5 . f5 - e5 d5 | e5 . g5 . e5 c5 d5 e5 | d5 . g5 . b5 - a5 g5 | a5 . f5 . g5 . f5 d5 | c5 . c5 c5 c5 - . .',
    b: 'F | C | G | C | F | C | D | G',
    mb: 'a5 - - f5 a5 - c6 - | g5 - - e5 g5 - . . | f5 . e5 . d5 . b4 . | c5 d5 e5 f5 g5 - . . | a5 - - f5 a5 - c6 - | g5 - - e5 c5 - e5 - | f#5 . e5 . f#5 . a5 . | g5 . g5 g5 g5 - . .',
  },
  platja: {
    bpm: 108, swing: 0.08, per: 8, groove: 'calipso', lead: ['steel', 'xiulet'], coixi: 'ukulele', baix: 'baix',
    a: 'D | G | A | D | D | G | A | D',
    ma: 'f#5 . f#5 a5 . f#5 d5 . | g5 . g5 b5 . g5 d5 . | e5 . e5 a5 . g5 f#5 e5 | f#5 - - . . a4 d5 e5 | f#5 . f#5 a5 . f#5 d5 . | g5 . g5 b5 . a5 g5 . | a5 . g5 e5 . e5 c#5 . | d5 - . d5 d5 . . .',
    b: 'G | D | A | D | G | D | Em | A',
    mb: 'b5 - a5 g5 - . d5 . | a5 - f#5 d5 - . . . | g5 f#5 e5 . g5 f#5 e5 . | f#5 . a5 . d6 - . . | b5 - a5 g5 - . b5 . | a5 - f#5 d5 - . f#5 . | g5 . f#5 . e5 . b4 . | c#5 . e5 . a5 - . .',
  },
  pirineu: {
    bpm: 138, swing: 0, per: 6, groove: 'giga', lead: ['flauta', 'pizzicato'], coixi: 'pizzicato', baix: 'baix',
    a: 'G | C | D | G | Em | C | D | G',
    ma: 'd5 - b4 d5 - g5 | e5 - g5 e5 - c5 | d5 - a4 d5 e5 f#5 | g5 - - d5 - . | g5 - b5 g5 - e5 | e5 - g5 c6 - b5 | a5 - g5 f#5 - d5 | g5 - - g5 - .',
    b: 'C | G | D | G | C | G | A | D',
    mb: 'c6 - b5 g5 - e5 | b5 - a5 g5 - d5 | a5 - g5 f#5 - a5 | g5 - a5 b5 - . | c6 - b5 g5 - e5 | b5 - a5 g5 - b5 | a5 - e5 c#5 - e5 | d5 - e5 f#5 - .',
  },
  illes: {
    bpm: 108, swing: 0.1, per: 8, groove: 'saltiro', lead: ['campanetes', 'clarinet'], coixi: 'pizzicato', baix: 'baix',
    a: 'F | Dm | Bb | C | F | Dm | Gm C | F',
    ma: 'c5 f5 a5 c6 - a5 f5 . | d5 f5 a5 d6 - a5 f5 . | bb5 - a5 f5 - f5 d5 . | g5 - e5 c5 - . . . | c5 f5 a5 c6 - a5 f5 . | d5 f5 a5 d6 - c6 a5 . | bb5 . g5 . e5 . g5 . | f5 - . f5 f5 . . .',
    b: 'Bb | F | C | F | Bb | F | G | C',
    mb: 'd6 - bb5 - f5 - bb5 - | c6 - a5 - f5 - . . | e5 f5 g5 a5 c6 - g5 - | a5 - f5 - a5 - . . | d6 - bb5 - f5 - bb5 - | c6 - a5 - f5 - a5 - | g5 . b5 . d6 . b5 . | c6 . c6 . c6 - . .',
  },
  andorra: {
    bpm: 128, swing: 0.1, per: 8, groove: 'neu', lead: ['campanetes', 'clarinet'], coixi: 'pizzicato', baix: 'tuba',
    a: 'G | G | C | G | Em | Am | D | G',
    ma: 'b4 d5 g5 . b5 . g5 . | a5 g5 f#5 . g5 . d5 . | c5 e5 g5 . c6 . g5 . | b5 - a5 - g5 - . . | g5 . e5 . b4 . e5 . | a5 . e5 . c5 . e5 . | f#5 g5 a5 . c6 . a5 . | g5 . b5 . g5 - . .',
    b: 'C | G | D | Em | C | G | A | D',
    mb: 'e5 - g5 . c6 - b5 . | d5 - g5 . b5 - a5 . | f#5 a5 f#5 a5 d6 - c6 . | b5 - g5 - e5 - . . | e5 - g5 . c6 - b5 . | d5 - g5 . b5 - g5 . | c#5 e5 a5 . g5 . e5 . | f#5 . d5 . d5 - . .',
  },
  garrotxa: {
    bpm: 106, swing: 0.14, per: 8, groove: 'polca', lead: ['clarinet', 'acordio'], coixi: 'pizzicato', baix: 'tuba',
    a: 'Dm | C | Dm | Am | Dm | C | Bb C | Dm',
    ma: 'd5 . f5 . a5 . f5 d5 | e5 . g5 . e5 . c5 . | d5 e5 f5 g5 a5 . d6 . | c6 . a5 . e5 - . . | d5 . f5 . a5 . f5 d5 | e5 . g5 . c6 . g5 . | f5 . d5 . e5 . c5 . | d5 . d5 . d5 - . .',
    b: 'F | C | Bb | F | Gm | Dm | A | A',
    mb: 'a5 - c6 a5 f5 - . . | g5 - c6 g5 e5 - . . | f5 g5 a5 bb5 d6 - bb5 . | c6 - a5 - f5 - . . | bb5 - g5 bb5 d6 - . . | a5 - f5 a5 d6 - . . | c#6 . a5 . e5 . c#5 . | e5 . g5 . a5 - . .',
  },
  barcelona: {
    bpm: 120, swing: 0.06, per: 8, groove: 'rumba', lead: ['trompeta', 'marimba'], coixi: 'ukulele', baix: 'baix',
    a: 'C | G | G | C | C | F | G | C',
    ma: 'g5 . e5 g5 . e5 c5 . | d5 . f5 d5 . b4 g4 . | b4 d5 f5 . g5 . f5 . | e5 - . c5 e5 - . . | g5 . e5 g5 . a5 bb5 . | a5 . f5 a5 . c6 a5 . | g5 . f5 d5 . d5 b4 . | c5 . g5 . c6 - . .',
    b: 'Am | G | F | E | Am | G | F | G',
    mb: 'c6 - b5 a5 - . e5 . | b5 - a5 g5 - . d5 . | a5 - g5 f5 - . c5 . | g#5 - f5 e5 - . . . | c6 - b5 a5 - . c6 . | b5 - a5 g5 - . b5 . | a5 g5 f5 . a5 . c6 . | b5 . d6 . g5 - . .',
  },
  girona: {
    bpm: 100, swing: 0.12, per: 8, groove: 'saltiro', lead: ['clarinet', 'campanetes'], coixi: 'pizzicato', baix: 'baix',
    a: 'G | D | Em | C | G | C | D | G',
    ma: 'b4 . d5 . g5 - f#5 e5 | d5 . f#5 . a5 - . . | g5 f#5 e5 . b4 . e5 . | g5 - e5 - c5 - . . | b4 . d5 . g5 - a5 b5 | c6 . b5 a5 g5 - e5 . | f#5 . a5 . d5 - f#5 . | g5 - . d5 g5 - . .',
    b: 'Em | Bm | C | G | Am | Em | A | D',
    mb: 'e5 - g5 . b5 - g5 . | d5 - f#5 . b5 - . . | e5 g5 c6 - b5 - g5 . | d5 - g5 - b5 - . . | c6 - b5 a5 - . e5 . | g5 - f#5 e5 - . b4 . | c#5 . e5 . a5 . g5 . | f#5 . e5 . d5 - . .',
  },
  bigues: {
    bpm: 112, swing: 0.2, per: 8, groove: 'polca', lead: ['flauta', 'pizzicato'], coixi: 'ukulele', baix: 'baix',
    a: 'F | C | F | Bb | F | Dm | Gm C | F',
    ma: 'a4 . c5 . f5 . e5 f5 | g5 . e5 . c5 - . . | a5 . g5 f5 c5 . f5 . | d5 - f5 - bb5 - . . | a5 . c6 . a5 . f5 . | a5 . f5 . d5 - f5 . | g5 . bb5 . g5 . e5 . | f5 . a5 . f5 - . .',
    b: 'Bb | F | C | Dm | Bb | F | G | C',
    mb: 'd5 f5 bb5 . a5 . f5 . | c5 f5 a5 . g5 . f5 . | e5 . g5 . c6 . g5 . | a5 - f5 - d5 - . . | bb5 . a5 . f5 . d5 . | c5 . f5 . a5 - . . | b5 . g5 . d5 . g5 . | e5 . g5 . c6 - . .',
  },
  acampada: {
    bpm: 96, swing: 0, per: 6, groove: 'nit', lead: ['flauta', 'campanetes'], coixi: 'ukulele', baix: 'baix',
    a: 'G | Em | C | D | G | Em | Am D | G',
    ma: 'd5 - - g5 - b5 | b5 - a5 g5 - . | e5 - g5 c6 - g5 | a5 - - f#5 - . | d5 - - g5 - b5 | b5 - a5 g5 - e5 | c5 - e5 d5 - f#5 | g5 - - - . .',
    b: 'C | G | D | Em | C | G | A | D',
    mb: 'e5 - g5 c6 - . | d5 - g5 b5 - . | a5 - f#5 d5 - f#5 | g5 - e5 b4 - . | c5 - e5 g5 - e5 | d5 - b4 g5 - . | e5 - c#5 a5 - g5 | f#5 - - d5 - .',
  },
  fira: {
    bpm: 172, swing: 0, per: 6, groove: 'vals', lead: ['acordio', 'campanetes'], coixi: 'acordio', baix: 'tuba',
    a: 'C | C | G | G | G | G | C | C',
    ma: 'g5 - e5 - g5 - | c6 - g5 - e5 - | f5 - d5 - f5 - | b5 - - - g5 - | f5 - d5 - f5 - | g5 - f5 - d5 - | e5 - g5 - c6 - | c6 - - - . .',
    b: 'F | F | C | C | D | D | G | G',
    mb: 'a5 - c6 - a5 - | f5 - a5 - c6 - | g5 - c6 - g5 - | e5 - g5 - c6 - | f#5 - a5 - d6 - | c6 - a5 - f#5 - | g5 - b5 - d6 - | b5 - g5 - . .',
  },
  curses: {
    bpm: 152, swing: 0, per: 8, groove: 'motor', lead: ['trompeta', 'steel'], coixi: 'piano', baix: 'baix',
    a: 'A | D | E | A | A | D | E | A',
    ma: 'a4 . c#5 e5 . c#5 e5 . | f#5 . e5 d5 . f#5 a5 . | g#5 . f#5 e5 . g#5 b5 . | a5 . e5 . c#5 . e5 . | a5 . a5 e5 . a5 c#6 . | d6 . c#6 a5 . f#5 a5 . | b5 . a5 g#5 . b5 e5 . | a5 . . a5 a5 - . .',
    b: 'F#m | D | A | E | F#m | D | B | E',
    mb: 'c#6 - a5 . f#5 . a5 . | d6 - a5 . f#5 . a5 . | c#6 - a5 . e5 . a5 . | b5 - g#5 . e5 - . . | c#6 - a5 . f#5 . a5 . | d6 - a5 . d6 . e6 . | d#6 . b5 . f#5 . b5 . | e6 - b5 - g#5 - . .',
  },
  cavall: {
    bpm: 134, swing: 0.3, per: 8, groove: 'polca', lead: ['xiulet', 'acordio'], coixi: 'ukulele', baix: 'tuba',
    a: 'G | D | D | G | G | C | D | G',
    ma: 'd5 . d5 g5 . g5 b5 . | a5 . g5 f#5 . e5 d5 . | a4 . d5 f#5 . f#5 a5 . | g5 - . d5 b4 - . . | d5 . d5 g5 . g5 b5 . | c6 . b5 g5 . g5 e5 . | d5 . e5 f#5 . a5 f#5 . | g5 . g5 g5 g5 - . .',
    b: 'Em | Bm | C | G | Am | G | A | D',
    mb: 'e5 - g5 - b5 - g5 . | d5 - f#5 - b5 - . . | c5 - e5 - g5 - e5 . | b4 - d5 - g5 - . . | a5 . g5 . e5 . c5 . | b5 . a5 . g5 . d5 . | c#5 . e5 . a5 . g5 . | f#5 . e5 . d5 - . .',
  },
  vol: {
    bpm: 132, swing: 0, per: 6, groove: 'giga', lead: ['flauta', 'campanetes'], coixi: 'ukulele', baix: 'baix',
    a: 'D | A | G | D | Bm | G | A | D',
    ma: 'a5 - - f#5 - a5 | c#6 - - a5 - - | b5 - a5 g5 - b5 | a5 - - - . . | b5 - - f#5 - b5 | d6 - - b5 - g5 | e5 - a5 c#6 - b5 | d6 - - - . .',
    b: 'G | D | Em | A | G | F#m | E | A',
    mb: 'g5 - b5 d6 - - | a5 - f#5 d5 - - | e5 - g5 b5 - g5 | a5 - - e5 - . | b5 - d6 b5 - g5 | a5 - c#6 a5 - f#5 | g#5 - b5 e6 - b5 | c#6 - - a5 - .',
  },
  taula: {
    bpm: 88, swing: 0.16, per: 8, groove: 'calma', lead: ['piano', 'campanetes'], coixi: 'piano', baix: 'baix',
    a: 'F | Bb | C | F | Dm | Bb | C | F',
    ma: 'a5 - - c6 - - a5 - | bb5 - f5 - d5 - . . | e5 - - g5 - - c6 - | a5 - - - f5 - . . | f5 - - a5 - - d6 - | d6 - c6 - bb5 - . . | g5 - a5 - bb5 - g5 - | f5 - - - . . . .',
    b: 'Bb | F | Gm | C | Bb | Am | Gm | C',
    mb: 'd5 - f5 - bb5 - . . | c5 - f5 - a5 - . . | bb5 - a5 - g5 - d5 - | e5 - g5 - c5 - . . | d5 - f5 - bb5 - . . | c6 - a5 - e5 - . . | g5 - bb5 - d6 - bb5 - | c6 - - - . . . .',
  },
};

const CLASSE: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** 'f#5' -> 78 */
export function nota(s: string): number {
  const m = /^([a-g])(#|b)?(\d)$/.exec(s);
  if (!m) throw new Error(`nota desconeguda: ${s}`);
  return CLASSE[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1);
}
/** 'F#m' -> the classes of its three notes, root first */
export function acord(s: string): [number, number, number] {
  const m = /^([A-G])(#|b)?(m)?$/.exec(s);
  if (!m) throw new Error(`acord desconegut: ${s}`);
  const r = (CLASSE[m[1]!.toLowerCase()]! + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12;
  return [r, (r + (m[3] ? 3 : 4)) % 12, (r + 7) % 12];
}
export interface So { tic: number; n: number; len: number }
export interface Compas { acords: [number, number, number][]; notes: So[] }
const talla = (chords: string, tune: string, per: number): Compas[] => {
  const c = chords.split('|').map((q) => q.trim().split(/\s+/).map(acord));
  const t = tune.split('|').map((q) => q.trim().split(/\s+/));
  if (c.length !== t.length) throw new Error('acords i melodia no fan el mateix nombre de compassos');
  return t.map((l, i) => {
    if (l.length !== per) throw new Error(`compàs ${i + 1}: ${l.length} temps en lloc de ${per}`);
    const notes: So[] = [];
    l.forEach((q, k) => {
      if (q === '-') notes[notes.length - 1]!.len++;
      else if (q !== '.') notes.push({ tic: k, n: nota(q), len: 1 });
    });
    return { acords: c[i]!, notes };
  });
};
export interface Peca extends Omit<Escrita, 'a' | 'b' | 'ma' | 'mb'> { parts: Record<'a' | 'b', Compas[]> }
const llegides = new Map<Canco, Peca>();
export function llegeix(id: Canco): Peca {
  let p = llegides.get(id);
  if (!p) {
    const s = CANCONS[id];
    p = { ...s, parts: { a: talla(s.a, s.ma, s.per), b: talla(s.b, s.mb, s.per) } };
    llegides.set(id, p);
  }
  return p;
}
/** How a song goes: which half, who leads, a second voice, how many play (0..3). null: only the band, for a rest. */
export interface Tram { part: 'a' | 'b'; veu: 0 | 1 | null; segona: boolean; ple: 0 | 1 | 2 | 3; n: number }
export const FORMA: readonly Tram[] = [
  { part: 'a', veu: 0, segona: false, ple: 1, n: 8 },
  { part: 'a', veu: 0, segona: true, ple: 2, n: 8 },
  { part: 'b', veu: 1, segona: false, ple: 2, n: 8 },
  { part: 'a', veu: 0, segona: true, ple: 3, n: 8 },
  { part: 'a', veu: null, segona: false, ple: 1, n: 4 },
  { part: 'b', veu: 0, segona: true, ple: 3, n: 8 },
  { part: 'a', veu: 1, segona: true, ple: 3, n: 8 },
];
/** Note of the chord under the tune, at least a third below. */
export function sota(n: number, c: readonly number[]): number {
  for (let q = n - 3; q > n - 12; q--) if (c.includes(((q % 12) + 12) % 12)) return q;
  return n - 12;
}
/** The class of a note in the octave that begins at `des`. */
export const aOctava = (cl: number, des: number) => des + ((((cl - des) % 12) + 12) % 12);

/** Who plays what in each rhythm. Percussion: one letter for each eighth, x strong, o soft. */
export interface Ritme { baix: [number, 0 | 1 | 2, number][]; coixi: [number, number][]; perc: Partial<Record<Perc, string>>; arpegi?: boolean }
export type Perc = 'bombo' | 'caixa' | 'maraca' | 'mans' | 'fusta' | 'picarols' | 'pandereta';
export const RITMES: Record<Groove, Ritme> = {
  saltiro: { baix: [[0, 0, 2], [4, 2, 2], [6, 0, 1]], coixi: [[2, 1], [3, 0.5], [6, 1], [7, 0.5]], perc: { bombo: 'x...x...', maraca: 'oxoxoxox', mans: '..x...x.', fusta: '...o..o.' } },
  calipso: { baix: [[0, 0, 2], [3, 2, 1], [6, 0, 1]], coixi: [[0, 0.6], [2, 1], [3, 0.5], [5, 0.7], [6, 1]], perc: { bombo: 'x..o..x.', maraca: 'xoxoxoxo', fusta: 'x..x..x.', mans: '....x...' } },
  giga: { baix: [[0, 0, 2], [3, 2, 2]], coixi: [[0, 0.7], [1, 0.5], [2, 0.6], [3, 0.7], [4, 0.5], [5, 0.6]], arpegi: true, perc: { bombo: 'x..o..', pandereta: 'x.ox.o' } },
  neu: { baix: [[0, 0, 1], [4, 2, 1]], coixi: [[2, 1], [6, 1]], perc: { picarols: 'xoxoxoxo', bombo: 'x...x...', fusta: 'x.o.x.oo' } },
  rumba: { baix: [[0, 0, 2], [3, 2, 2], [6, 0, 1]], coixi: [[0, 1], [1, 0.4], [2, 0.6], [3, 1], [4, 0.4], [5, 0.6], [6, 1], [7, 0.5]], perc: { mans: 'x..x..x.', bombo: 'x..o..o.', maraca: 'oooxooox' } },
  vals: { baix: [[0, 0, 2]], coixi: [[2, 1], [4, 0.8]], perc: { bombo: 'x.....', caixa: '..o.o.', picarols: 'x.....' } },
  motor: { baix: [[0, 0, 1], [1, 0, 1], [2, 0, 1], [3, 2, 1], [4, 0, 1], [5, 0, 1], [6, 2, 1], [7, 1, 1]], coixi: [[1, 0.8], [3, 1], [6, 1]], perc: { bombo: 'x..xx...', caixa: '..x...x.', maraca: 'xoxoxoxo', pandereta: '..x...x.' } },
  calma: { baix: [[0, 0, 4], [4, 2, 3]], coixi: [[0, 0.6], [2, 0.5], [4, 0.6], [6, 0.5]], arpegi: true, perc: { maraca: '..o...o.' } },
  nit: { baix: [[0, 0, 4]], coixi: [[0, 0.6], [2, 0.5], [3, 0.35], [4, 0.5]], arpegi: true, perc: { maraca: '..o.o.' } },
  polca: { baix: [[0, 0, 1], [4, 2, 1]], coixi: [[2, 1], [6, 1]], perc: { bombo: 'x...x...', caixa: '..o...o.', fusta: 'o.oxo.ox' } },
};
