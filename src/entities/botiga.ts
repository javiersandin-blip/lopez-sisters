/** The dressing room: what can be bought with sparks and who wears it. Rules only, tested in Node. */
import type { SaveData } from '../engine/save.ts';
import type { SecretId } from './secretsdades.ts';

export type Lloc = 'cap' | 'cara' | 'esquena' | 'rastre';
export interface Peca {
  id: string; lloc: Lloc; nom: string; preu: number; color: string;
  /** only for who has found this surprise */
  secret?: SecretId;
  /** opened as a present in the cabin, not bought */
  regal?: true;
}
export const LLOCS: Record<Lloc, string> = { cap: 'Al cap', cara: 'Ulleres', esquena: 'A l’esquena', rastre: 'Rastres' };
/** Every piece of clothing has a model with the same name: v_<id>. */
export const PECES: readonly Peca[] = [
  { id: 'llac', lloc: 'cap', nom: 'Llaç', preu: 20, color: '#ff6fa8' },
  { id: 'gata', lloc: 'cap', nom: 'Orelles de gata', preu: 30, color: '#f2a65a' },
  { id: 'conill', lloc: 'cap', nom: 'Orelles de conill', preu: 45, color: '#f6eef2' },
  { id: 'flors', lloc: 'cap', nom: 'Corona de flors', preu: 45, color: '#52c46a' },
  { id: 'pirata', lloc: 'cap', nom: 'Barret de pirata', preu: 60, color: '#2b2f42' },
  { id: 'maga', lloc: 'cap', nom: 'Barret de maga', preu: 80, color: '#8d6be0' },
  { id: 'corona', lloc: 'cap', nom: 'Corona de reina', preu: 100, color: '#f7b92e' },
  { id: 'banya', lloc: 'cap', nom: 'Banya d’unicorn', preu: 70, color: '#c3a2ff', secret: 'unicorn' },
  { id: 'cors', lloc: 'cara', nom: 'Ulleres de cor', preu: 35, color: '#f0484e' },
  { id: 'estrelles', lloc: 'cara', nom: 'Ulleres d’estrella', preu: 50, color: '#ffc933' },
  { id: 'capa', lloc: 'esquena', nom: 'Capa d’heroïna', preu: 90, color: '#e8434a' },
  { id: 'papallona', lloc: 'esquena', nom: 'Ales de papallona', preu: 120, color: '#ff9a2e' },
  { id: 'fada', lloc: 'esquena', nom: 'Ales de fada', preu: 150, color: '#8fd8ff' },
  { id: 'rcors', lloc: 'rastre', nom: 'Rastre de cors', preu: 60, color: '#ff7fb2' },
  { id: 'rneu', lloc: 'rastre', nom: 'Rastre de neu', preu: 60, color: '#bfe6ff' },
  { id: 'estrelles', lloc: 'rastre', nom: 'Rastre d’estrelles', preu: 0, color: '#ffc933', regal: true },
  { id: 'colors', lloc: 'rastre', nom: 'Rastre de Sant Martí', preu: 0, color: '#8d6be0', regal: true },
];
/** glasses and trail share a word: in the saved game each one has its own */
export const clau = (p: Peca) => (p.lloc === 'cara' ? `u_${p.id}` : p.id);
export const model = (p: Peca) => `v_${clau(p)}`;
export const peca = (k: string) => PECES.find((p) => clau(p) === k);

export type Estat = 'posat' | 'teva' | 'pots' | 'falten' | 'secret' | 'regal';
export const teva = (d: SaveData, p: Peca) => (p.regal ? d.regals : d.compres).includes(clau(p));
export const posada = (d: SaveData, p: Peca) => (p.lloc === 'rastre' ? d.rastre : d.posat[p.lloc]) === clau(p);
export function estat(d: SaveData, p: Peca): Estat {
  if (teva(d, p)) return posada(d, p) ? 'posat' : 'teva';
  if (p.regal) return 'regal';
  if (p.secret && !d.secrets.includes(p.secret)) return 'secret';
  return d.coins >= p.preu ? 'pots' : 'falten';
}
/** Buys it and puts it on. False, and nothing changes, when it cannot be. */
export function compra(d: SaveData, p: Peca): boolean {
  if (estat(d, p) !== 'pots') return false;
  d.coins -= p.preu;
  d.compres.push(clau(p));
  posa(d, p, true);
  return true;
}
/** Puts on or takes off something of hers. One thing in each place. */
export function posa(d: SaveData, p: Peca, on = !posada(d, p)) {
  if (!teva(d, p)) return;
  const k = on ? clau(p) : '';
  if (p.lloc === 'rastre') d.rastre = k;
  else d.posat[p.lloc] = k;
}
