/** Songs for the piano, note by note: old tunes that belong to everybody. White keys only, from do 60 to sol 79. */
export interface Tonada { id: string; nom: string; /** milliseconds of an eighth */ ms: number; /** MIDI note and how many eighths it lasts */ notes: readonly (readonly [number, number])[]; /** notes that Martina plays */ curta: number }
const t = (s: string) => s.trim().split(/\s+/).map((q) => q.split('/').map(Number) as unknown as readonly [number, number]);

const ODA = '64/2 64/2 65/2 67/2 67/2 65/2 64/2 62/2 60/2 60/2 62/2 64/2';
const ESTEL = '60/2 60/2 67/2 67/2 69/2 69/2 67/4 65/2 65/2 64/2 64/2 62/2 62/2 60/4';
const MIG = '67/2 67/2 65/2 65/2 64/2 64/2 62/4';
const DRING = '64/2 64/2 64/4 64/2 64/2 64/4 64/2 67/2 60/3 62/1 64/8';
const LLUNA = '60/2 60/2 60/2 62/2 64/4 62/4 60/2 64/2 62/2 62/2 60/8';
const GRANJA = '67/2 67/2 67/2 62/2 64/2 64/2 62/4 71/2 71/2 69/2 69/2 67/6';
export const TONADES: readonly Tonada[] = [
  { id: 'estel', nom: 'L’estrelleta', ms: 250, notes: t(`${ESTEL} ${MIG} ${MIG} ${ESTEL}`), curta: 14 },
  { id: 'jaume', nom: 'Frère Jacques', ms: 230, notes: t('67/2 69/2 71/2 67/2 67/2 69/2 71/2 67/2 71/2 72/2 74/4 71/2 72/2 74/4 74/1 76/1 74/1 72/1 71/2 67/2 74/1 76/1 74/1 72/1 71/2 67/2 67/2 62/2 67/4 67/2 62/2 67/4'), curta: 14 },
  { id: 'oda', nom: 'Oda a l’alegria', ms: 230, notes: t(`${ODA} 64/3 62/1 62/4 ${ODA} 62/3 60/1 60/4`), curta: 15 },
  { id: 'dring', nom: 'Jingle Bells', ms: 190, notes: t(`${DRING} 65/2 65/2 65/3 65/1 65/2 64/2 64/2 64/1 64/1 64/2 62/2 62/2 64/2 62/4 67/4 ${DRING} 65/2 65/2 65/3 65/1 65/2 64/2 64/2 64/1 64/1 67/2 67/2 65/2 62/2 60/8`), curta: 11 },
  { id: 'anys', nom: 'Per molts anys', ms: 240, notes: t('67/1 67/1 69/2 67/2 72/2 71/4 67/1 67/1 69/2 67/2 74/2 72/4 67/1 67/1 79/2 76/2 72/2 71/2 69/4 77/1 77/1 76/2 72/2 74/2 72/6'), curta: 12 },
  { id: 'lluna', nom: 'Au clair de la lune', ms: 230, notes: t(`${LLUNA} ${LLUNA}`), curta: 11 },
  { id: 'granja', nom: 'El vell de la granja', ms: 210, notes: t(`${GRANJA} 62/2 ${GRANJA}`), curta: 12 },
];
export const SOLFA = ['do', 'do♯', 're', 're♯', 'mi', 'fa', 'fa♯', 'sol', 'sol♯', 'la', 'la♯', 'si'] as const;
/** one colour for each white note */
export const TINT: Record<number, string> = { 0: '#f0484e', 2: '#ff9a2e', 4: '#f2c400', 5: '#52c46a', 7: '#1fb5bd', 9: '#3fa7e8', 11: '#8d6be0' };
export const negra = (midi: number) => [1, 3, 6, 8, 10].includes(midi % 12);

/** Follows her through a song: it waits for her, whatever it takes. */
export class Seguidor {
  i = 0;
  errors = 0;
  readonly notes: Tonada['notes'];
  constructor(s: Tonada, curt: boolean) {
    this.notes = curt ? s.notes.slice(0, s.curta) : s.notes;
  }
  get ara() { return this.notes[this.i]?.[0] ?? -1; }
  toca(midi: number): 'be' | 'no' | 'fi' {
    if (midi !== this.ara) {
      this.errors++;
      return 'no';
    }
    return ++this.i >= this.notes.length ? 'fi' : 'be';
  }
}

/** The table of rhythms: what sounds in each row. */
export const FILES = [
  { nom: 'Bombo', perc: 'bombo', c: '#f0484e' }, { nom: 'Mans', perc: 'mans', c: '#ff9a2e' }, { nom: 'Maraca', perc: 'maraca', c: '#f2c400' }, { nom: 'Fusta', perc: 'fusta', c: '#52c46a' },
  { nom: 'Do', nota: 72, c: '#1fb5bd' }, { nom: 'Mi', nota: 76, c: '#3fa7e8' }, { nom: 'Sol', nota: 79, c: '#8d6be0' }, { nom: 'La', nota: 81, c: '#ff7fb2' },
] as const;
/** Ready-made tables, 8 steps for each row. */
export const MOSTRES: readonly (readonly string[])[] = [
  ['x...x...', '..x...x.', 'x.x.x.x.', '...x....', 'x.......', '..x...x.', '....x...', '........'],
  ['x..x..x.', '....x...', 'xxxxxxxx', '..x..x..', 'x...x...', '........', '..x...x.', '.......x'],
  ['x.x...x.', '..x...x.', '....x.x.', 'x.......', '...x....', 'x.....x.', '....x...', '..x.....'],
  ['x...x.x.', '..x....x', 'x..x..x.', '........', '..x.....', 'x...x...', '......x.', '...x....'],
];

/** The Ode on the stairs: each note has two steps, and a repeated note is the other step of the pair. */
export const ODA_GRAONS = [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1, 2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 1, 0, 0] as const;
export const ODA_CURTA = 15;
export function graons(l: readonly number[]): number[] {
  let on = -1;
  return l.map((n) => (on = on >> 1 === n && on >= 0 ? on ^ 1 : on < n * 2 ? n * 2 : n * 2 + 1));
}
