/** The hour of the day: a long day, a golden sunset, a clear night with moon, and dawn. Numbers only, tested in Node. */
export type Llum = 'auto' | 'dia' | 'nit';
export interface Hora {
  /** night, 0..1 */
  nit: number;
  /** golden light of sunset and dawn, 0..1 */
  or: number;
  /** height of the sun, or of the moon when `lluna` */
  alt: number;
  lluna: boolean;
  /** strength of whatever lights, 0..1: nothing at the moment when one gives way to the other */
  forca: number;
}
export const DIA = 420;
export const POSTA = 75;
export const NIT = 210;
export const ALBA = 55;
/** seconds of a whole day */
export const VOLTA = DIA + POSTA + NIT + ALBA;
const s = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const H: Hora = { nit: 0, or: 0, alt: 1, lluna: false, forca: 1 };
/** The result is reused by the next call. */
export function hora(t: number, mode: Llum = 'auto'): Hora {
  const q = moment(t, mode);
  // u: from day (0) to night (1), the same way back at dawn
  const u = q < DIA ? 0 : q < DIA + POSTA ? (q - DIA) / POSTA : q < DIA + POSTA + NIT ? 1 : 1 - (q - DIA - POSTA - NIT) / ALBA;
  H.nit = s(0.48, 0.95, u);
  H.or = s(0.02, 0.4, u) * (1 - s(0.62, 0.95, u));
  H.lluna = u > 0.72;
  H.alt = H.lluna ? 1 : 1 - u / 0.72;
  H.forca = H.lluna ? s(0.72, 1, u) : 1 - s(0.5, 0.72, u);
  return H;
}
/** The moment of the day, in seconds since the morning. */
export const moment = (t: number, mode: Llum = 'auto') => (mode === 'dia' ? 0 : mode === 'nit' ? DIA + POSTA + 1 : ((t % VOLTA) + VOLTA) % VOLTA);
/**
 * The night of the camp: it falls in a few seconds, stays for as long as they camp, and the sun rises when they have slept.
 * While it is on, its clock is the one of the sky.
 */
export class NitCamp {
  /** moment of the day, or -1 when nobody camps */
  q = -1;
  private fi = 0;
  private pas = 0;
  get on() { return this.q >= 0; }
  /** it is night and stays so */
  get quieta() { return this.on && !this.pas && this.q < DIA + POSTA + NIT; }
  /** the sun is on its way up */
  get matina() { return this.on && this.q >= DIA + POSTA + NIT; }
  /** ara: what the clock of the game says now */
  comenca(ara: number) {
    if (this.on) return;
    const [a, b] = [DIA + POSTA, DIA + POSTA + NIT];
    this.q = ara >= a && ara < b ? a + 1 : ara >= DIA && ara < a ? ara : DIA + POSTA * 0.05;
    this.fi = a + 1;
    this.pas = this.q < this.fi ? POSTA / 6 : 0;
  }
  alba(segons = 6) {
    if (!this.on) return;
    this.q = DIA + POSTA + NIT;
    this.fi = VOLTA;
    this.pas = ALBA / segons;
  }
  para() {
    this.q = -1;
    this.pas = 0;
  }
  /** true once, when the day has come back */
  step(dt: number): boolean {
    if (!this.on || !this.pas) return false;
    this.q += this.pas * dt;
    if (this.q < this.fi) return false;
    this.pas = 0;
    if (this.fi < VOLTA) {
      this.q = this.fi;
      return false;
    }
    this.para();
    return true;
  }
}
/** Seconds to add so that it is night, or day, from now on. */
export const salta = (t: number, nit: boolean) => {
  const q = ((t % VOLTA) + VOLTA) % VOLTA;
  const want = nit ? DIA + POSTA * 0.8 : 0;
  return (want - q + VOLTA) % VOLTA;
};
