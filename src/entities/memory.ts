/** Pairs of cards: rules only. */
import type { Sis } from './control.ts';

/** Pairs of each level. */
export const PARELLES: Record<Sis, readonly number[]> = { mar: [3, 6, 8], mir: [8, 12, 15] };
export const DIBUIXOS: readonly string[] = ['gatet_cap', 'gosset_cap', 'cranc', 'tortuga', 'gavina', 'gat', 'marmota', 'isard', 'mussol', 'lloro', 'granota', 'palmera', 'barca', 'castell', 'far', 'furgoneta', 'globus', 'bolet', 'flor', 'estrella', 'parasol', 'cabana'];

export class Memory {
  readonly cartes: string[];
  readonly fetes = new Set<number>();
  girades: number[] = [];
  intents = 0;

  constructor(n: number, rnd: () => number = Math.random, noms: readonly string[] = DIBUIXOS) {
    const barreja = <T>(l: T[]) => {
      for (let i = l.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [l[i], l[j]] = [l[j]!, l[i]!];
      }
      return l;
    };
    const t = barreja([...noms]).slice(0, n);
    this.cartes = barreja([...t, ...t]);
  }
  get n() { return this.cartes.length / 2; }
  get done() { return this.fetes.size === this.cartes.length; }
  /** 'una': first of the pair. After a 'no' the two stay up until tapa(). */
  gira(i: number): 'una' | 'parella' | 'no' | null {
    if (this.girades.length > 1 || this.girades.includes(i) || this.fetes.has(i) || !this.cartes[i]) return null;
    this.girades.push(i);
    if (this.girades.length < 2) return 'una';
    this.intents++;
    if (this.cartes[this.girades[0]!] !== this.cartes[i]) return 'no';
    for (const k of this.girades) this.fetes.add(k);
    this.girades = [];
    return 'parella';
  }
  tapa() { this.girades = []; }
  /** Few tries for the number of pairs. */
  medalla(): 'or' | 'plata' | 'bronze' {
    const k = this.intents / this.n;
    return k <= 2 ? 'or' : k <= 3 ? 'plata' : 'bronze';
  }
}
