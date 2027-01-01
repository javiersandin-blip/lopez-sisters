/** Sweets all over the map: each one gives a power for a few seconds. Rules without a scene; seen in caramelsview.ts. */
import { hyp } from '../engine/math.ts';
import type { Point } from './pilot.ts';

export type Poder = 'supersalt' | 'velocitat' | 'geganta' | 'diminuta' | 'imant';
export interface Dolc extends Point { que: Poder }
export const PODERS: Record<Poder, { nom: string; diu: string; dura: number; color: string; clar: string; /** jump, speed, size of the body, reach of the magnet */ salt: number; v: number; mida: number; imant: number }> = {
  supersalt: { nom: 'Supersalt', diu: 'Supersalt! Ara saltes altíssim', dura: 14, color: '#2fb457', clar: '#d9ffdf', salt: 1.5, v: 1, mida: 1, imant: 0 },
  velocitat: { nom: 'Supervelocitat', diu: 'Supervelocitat! Corre, corre!', dura: 12, color: '#f0484e', clar: '#fff0d8', salt: 1, v: 1.6, mida: 1, imant: 0 },
  geganta: { nom: 'Geganta', diu: 'T’has fet geganta! El terra tremola', dura: 15, color: '#ff9a1f', clar: '#fff3c4', salt: 1.15, v: 1.15, mida: 2.3, imant: 2.6 },
  diminuta: { nom: 'Diminuta', diu: 'T’has fet menuda! Caus com una ploma', dura: 15, color: '#8d5be0', clar: '#f0e2ff', salt: 1.1, v: 1, mida: 0.48, imant: 0 },
  imant: { nom: 'Imant de llumetes', diu: 'Ets un imant! Les llumetes venen soles', dura: 18, color: '#25a6dc', clar: '#ffffff', salt: 1, v: 1, mida: 1, imant: 9.5 },
};
export const ORDRE = Object.keys(PODERS) as Poder[];
/** seconds until an eaten one is there again */
export const TORNA = 26;
const PASSA = 1.05;

export class Caramels {
  readonly punts: readonly Dolc[];
  /** seconds that each one is still missing, 0 = there */
  readonly falta: number[];
  que: Poder | null = null;
  left = 0;
  onEvent: (e: 'agafa' | 'acaba' | 'fi', que: Poder, i: number) => void = () => {};
  private avisat = false;
  constructor(punts: readonly Dolc[]) {
    this.punts = punts;
    this.falta = punts.map(() => 0);
  }
  /** 1..0 of what is left */
  get k() { return this.que ? Math.max(0, this.left / PODERS[this.que].dura) : 0; }
  get fa() { return this.que ? PODERS[this.que] : null; }
  /** lliure: she walks by herself, so she can take one; if not, the power is over */
  step(dt: number, b: { x: number; y: number; z: number; h: number }, lliure: boolean) {
    for (let i = 0; i < this.falta.length; i++) if (this.falta[i]! > 0) this.falta[i] = Math.max(0, this.falta[i]! - dt);
    if (this.que) {
      this.left -= dt;
      if (!this.avisat && this.left < 3) {
        this.avisat = true;
        this.onEvent('acaba', this.que, -1);
      }
      if (this.left <= 0 || !lliure) this.treu();
    }
    if (!lliure) return;
    for (let i = 0; i < this.punts.length; i++) {
      const p = this.punts[i]!;
      if (this.falta[i]! > 0 || Math.abs(p.x - b.x) > 2 || hyp(p.x - b.x, p.z - b.z) > PASSA || Math.abs(p.y - (b.y + b.h * 0.5)) > 1.3) continue;
      this.falta[i] = TORNA;
      this.que = p.que;
      this.left = PODERS[p.que].dura;
      this.avisat = false;
      this.onEvent('agafa', p.que, i);
      return;
    }
  }
  treu() {
    const q = this.que;
    this.que = null;
    this.left = 0;
    if (q) this.onEvent('fi', q, -1);
  }
}
