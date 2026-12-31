/**
 * Adaptive help. Nobody chooses "easy": the game notices when something does not work out and helps
 * a little more, and stops helping, without a word, when it is no longer needed.
 */
import type { Sis } from './control.ts';

const WINDOW = 75;
const FLOOR: Record<Sis, number> = { mar: 1, mir: 0 };

export class Ajuda {
  private readonly lvl: Record<Sis, number> = { mar: FLOOR.mar, mir: FLOOR.mir };
  private readonly fails: Record<Sis, number[]> = { mar: [], mir: [] };
  private readonly wins: Record<Sis, number> = { mar: 0, mir: 0 };

  level(s: Sis): number {
    return this.lvl[s];
  }
  /** A fall or a wrong answer at second `t`. Two in a short time raise the help. True if it went up. */
  fail(s: Sis, t: number): boolean {
    const l = this.fails[s];
    while (l.length && t - l[0]! > WINDOW) l.shift();
    l.push(t);
    this.wins[s] = 0;
    if (l.length < 2 || this.lvl[s] >= 2) return false;
    l.length = 0;
    this.lvl[s]++;
    return true;
  }
  /** Two stars in a row without trouble lower it, never under the floor of each age. */
  win(s: Sis) {
    this.fails[s].length = 0;
    if (++this.wins[s] < 2) return;
    this.wins[s] = 0;
    this.lvl[s] = Math.max(FLOOR[s], this.lvl[s] - 1);
  }
}
