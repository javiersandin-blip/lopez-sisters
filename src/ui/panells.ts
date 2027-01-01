/** What the panels with a game share: title, end card and waiting. */
import type { Sis } from '../entities/control.ts';
import { ICONES, type Icona } from './icones.ts';
import type { UI } from './ui.ts';

export type Medalla = 'or' | 'plata' | 'bronze' | 'si';
/** done(null): she left before the end */
export interface TaulaCfg { sis: Sis; done: (m: Medalla | null) => void }

export const ic = (n: Icona) => `<i class="ic">${ICONES[n]}</i>`;
export const cap = (h: string, extra = '') => `<header><h2>${h}</h2>${extra}<button class="rodo" data-back aria-label="Surt del joc">${ic('tanca')}</button></header>`;

export class Panells {
  protected readonly ui: UI;
  constructor(ui: UI) {
    this.ui = ui;
  }
  protected els(s: string) {
    return [...this.ui.panel.querySelectorAll<HTMLElement>(s)];
  }
  protected viu(el: Element) {
    return !this.ui.panel.hidden && this.ui.panel.contains(el);
  }
  /** Later, only if the same panel is still open. */
  protected despres(ms: number, el: Element, f: () => void) {
    setTimeout(() => {
      if (this.viu(el)) f();
    }, ms);
  }
  protected tanca(c: TaulaCfg, m: Medalla | null) {
    this.ui.close();
    c.done(m);
  }
  /** Big end card: play again or finish with the star. */
  protected final(c: TaulaCfg, titol: string, text: string, m: Medalla, again: () => void, img = this.ui.pics[`${c.sis}Cos`] ?? '') {
    this.ui.audio.play('festa');
    this.ui.open(`taula fi ${c.sis}`, `<div class="full"><img class="qui-guanya" src="${img}" alt=""><h2>${titol}</h2><p class="nota">${text}</p>
      <div class="menu"><button class="pr" id="ja" data-focus>${ic('estrella')}Molt bé!</button><button class="sec" id="mes">${ic('refer')}Una altra</button></div></div>`, () => this.tanca(c, m));
    this.ui.confetti(this.els('h2')[0]!, c.sis);
    this.ui.on('#ja', () => this.tanca(c, m));
    this.ui.on('#mes', again);
  }
}
