/** Badges and the presents of the cabin. Data and rules only, so that they can be tested. */
import type { SaveData } from '../engine/save.ts';
import { SECRETS } from './secretsdades.ts';
import type { Sis } from './control.ts';
import type { Goal } from '../worlds/layout.ts';

export interface Insignia { id: string; nom: string; com: string; color: string; ok: (d: SaveData, g: readonly Goal[]) => boolean }
/** Stars that this sister can win: hers and the ones of both. */
export const seves = (g: readonly Goal[], s: Sis) => g.filter((q) => q.who === 'tots' || q.who === s);
const zona = (z: string) => (d: SaveData, g: readonly Goal[]) => seves(g, d.sis).every((q) => q.zone !== z || !!d.stars[q.id]);
/** All of these, leaving out the ones that are only for her sister. */
const totes = (...ids: string[]) => (d: SaveData, g: readonly Goal[]) => seves(g, d.sis).every((q) => !ids.includes(q.id) || !!d.stars[q.id]) && ids.some((k) => d.stars[k]);
const ors = (d: SaveData) => Object.values(d.stars).filter((m) => m === 'or').length;

export const INSIGNIES: Insignia[] = [
  { id: 'primera', nom: 'Primera estrella', com: 'Aconsegueix una estrella', color: '#ffc933', ok: (d) => Object.keys(d.stars).length >= 1 },
  { id: 'equip', nom: 'Bon equip', com: 'Obre la porta de les germanes', color: '#ff7fb2', ok: (d) => !!d.stars.germanes },
  { id: 'bombolles', nom: 'Caçabombolles', com: 'Peta 30 bombolles de sabó', color: '#49c3dc', ok: (d) => d.pops >= 30 },
  { id: 'amics', nom: 'Amiga dels animals', com: 'Troba tres amics', color: '#52c46a', ok: (d) => d.friends.length >= 3 },
  { id: 'or', nom: 'Llampec', com: 'Guanya una medalla d’or', color: '#ff9a2e', ok: (d) => ors(d) >= 1 },
  { id: 'savia', nom: 'Gran sàvia', com: 'Respon tots els tòtems', color: '#8d6be0', ok: totes('quizPlatja', 'quizPirineu', 'quizIlles', 'quizGarrotxa', 'quizBarcelona', 'quizGirona') },
  { id: 'platja', nom: 'Reina de la platja', com: 'Totes les teves estrelles de la platja', color: '#ffb02e', ok: zona('platja') },
  { id: 'pirineu', nom: 'Muntanyenca', com: 'Totes les teves estrelles del Pirineu', color: '#3fa7e8', ok: zona('pirineu') },
  { id: 'andorra', nom: 'Reina de la neu', com: 'Totes les teves estrelles d’Andorra', color: '#6fc3ee', ok: zona('andorra') },
  { id: 'illes', nom: 'Viatgera', com: 'Totes les teves estrelles de les illes', color: '#a78be8', ok: zona('illes') },
  { id: 'garrotxa', nom: 'Caminant de volcans', com: 'Totes les teves estrelles de la Garrotxa', color: '#e07f22', ok: zona('garrotxa') },
  { id: 'barcelona', nom: 'De ciutat', com: 'Totes les teves estrelles de Barcelona', color: '#ff8fb8', ok: zona('barcelona') },
  { id: 'girona', nom: 'Gironina', com: 'Totes les teves estrelles de Girona', color: '#d9534f', ok: zona('girona') },
  { id: 'bigues', nom: 'Neta exemplar', com: 'Totes les teves estrelles de Bigues i Riells', color: '#7fb34a', ok: zona('bigues') },
  { id: 'musica', nom: 'Gran música', com: 'El piano, els ritmes i les pedres i l’escala que canten', color: '#6b7bea', ok: totes('piano', 'ritmes', 'escala', 'melodia') },
  { id: 'karts', nom: 'Pilot de karts', com: 'Acaba els tres circuits de karts', color: '#ff6fa8', ok: totes('kartPlatja', 'kartPirineu', 'kartIlles') },
  { id: 'copa', nom: 'Campiona', com: 'Guanya una copa de karts', color: '#e0a100', ok: (d) => d.copes > 0 },
  { id: 'peluts', nom: 'Amiga peluda', com: 'Troba un tresor amb el gatet i un amb el gosset', color: '#e9a95a', ok: (d) => d.mascotes.gatet > 0 && d.mascotes.gosset > 0 },
  { id: 'familia', nom: 'En família', com: 'Juga amb el papa i amb la mama', color: '#ff8f6b', ok: (d) => d.papis.pap > 0 && d.papis.mam > 0 },
  { id: 'tiets', nom: 'Amb els tiets', com: 'Juga amb el tiet i amb la tieta', color: '#c9573a', ok: (d) => d.papis.tio > 0 && d.papis.tia > 0 },
  { id: 'avis', nom: 'Amb els avis', com: 'Juga amb l’avi i amb la iaia', color: '#b98a55', ok: (d) => d.papis.avi > 0 && d.papis.iai > 0 },
  { id: 'genet', nom: 'Bona genet', com: 'Acaba el concurs de salts', color: '#a8683a', ok: (d) => !!d.stars.salts },
  { id: 'marinera', nom: 'Marinera', com: 'Tots els teus jocs al mar de Calonge', color: '#2bb3c9', ok: totes('aneguets', 'rem', 'dofins') },
  { id: 'golf', nom: 'Bon cop', com: 'Acaba el minigolf del mar', color: '#52c46a', ok: (d) => !!d.stars.minigolf },
  { id: 'taula', nom: 'Reina dels jocs', com: 'Fitxes, memory, acudits i llibre de buscar', color: '#ff7a4a', ok: totes('fitxes', 'memory', 'acudits', 'busca') },
  { id: 'firaire', nom: 'Reina de la fira', com: 'Muntanya russa, cavallets i bola a la fira', color: '#ffd83d', ok: totes('russa', 'cavallets', 'equilibri') },
  { id: 'ramadera', nom: 'Mans suaus', com: 'Acarona sis menes d’animals', color: '#7ccb55', ok: (d) => d.tocats.length >= 6 },
  { id: 'curiosa', nom: 'Curiosa', com: 'Descobreix tres secrets', color: '#b06be0', ok: (d) => d.secrets.length >= 3 },
  { id: 'exploradora', nom: 'Gran exploradora', com: 'Descobreix tots els secrets', color: '#ff4fa0', ok: (d) => d.secrets.length >= SECRETS.length },
  { id: 'tots', nom: 'Cor gran', com: 'Troba els onze amics', color: '#f0484e', ok: (d) => d.friends.length >= 11 },
];

/** Badges just won. Adds them to the saved data. */
export function noves(d: SaveData, g: readonly Goal[]): Insignia[] {
  const l = INSIGNIES.filter((b) => !d.insignies.includes(b.id) && b.ok(d, g));
  for (const b of l) d.insignies.push(b.id);
  return l;
}

export interface Regal { id: 'estrelles' | 'bombolles' | 'colors' | 'focs'; nom: string; diu: string; need: number; color: string; x: number; z: number; rastre: boolean }
/** Presents in front of the cabin. All the sparks ever picked up count, also the ones already spent. */
export const REGALS: Regal[] = [
  { id: 'estrelles', nom: 'Rastre d’estrelles', diu: 'Ara deixes un rastre d’estrelles quan corres!', need: 30, color: '#ffc933', x: -42.4, z: -54.4, rastre: true },
  { id: 'bombolles', nom: 'Màquina de bombolles', diu: 'Ara hi ha moltes més bombolles de sabó!', need: 80, color: '#49c3dc', x: -40.4, z: -54.1, rastre: false },
  { id: 'colors', nom: 'Rastre de Sant Martí', diu: 'Ara deixes un rastre de tots els colors!', need: 140, color: '#ff7fb2', x: -33.4, z: -54.1, rastre: true },
  { id: 'focs', nom: 'Focs artificials', diu: 'Vine a tocar el regal quan vulguis focs artificials!', need: 220, color: '#8d6be0', x: -31.4, z: -54.4, rastre: false },
];
