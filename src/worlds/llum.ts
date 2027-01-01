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
const DIA = 420;
const POSTA = 75;
const NIT = 210;
const ALBA = 55;
/** seconds of a whole day */
export const VOLTA = DIA + POSTA + NIT + ALBA;
const s = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const H: Hora = { nit: 0, or: 0, alt: 1, lluna: false, forca: 1 };
/** The result is reused by the next call. */
export function hora(t: number, mode: Llum = 'auto'): Hora {
  const q = mode === 'dia' ? 0 : mode === 'nit' ? DIA + POSTA + 1 : ((t % VOLTA) + VOLTA) % VOLTA;
  // u: from day (0) to night (1), the same way back at dawn
  const u = q < DIA ? 0 : q < DIA + POSTA ? (q - DIA) / POSTA : q < DIA + POSTA + NIT ? 1 : 1 - (q - DIA - POSTA - NIT) / ALBA;
  H.nit = s(0.48, 0.95, u);
  H.or = s(0.02, 0.4, u) * (1 - s(0.62, 0.95, u));
  H.lluna = u > 0.72;
  H.alt = H.lluna ? 1 : 1 - u / 0.72;
  H.forca = H.lluna ? s(0.72, 1, u) : 1 - s(0.5, 0.72, u);
  return H;
}
/** Seconds to add so that it is night, or day, from now on. */
export const salta = (t: number, nit: boolean) => {
  const q = ((t % VOLTA) + VOLTA) % VOLTA;
  const want = nit ? DIA + POSTA * 0.8 : 0;
  return (want - q + VOLTA) % VOLTA;
};
