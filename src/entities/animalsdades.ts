/** Animals that live on the map. Data only, so that it can be tested. */
export type Especie = 'vaca' | 'ovella' | 'conill' | 'erico' | 'colom' | 'ocell' | 'gavina' | 'cranc' | 'isard' | 'marmota' | 'tortuga' | 'dofi' | 'papallona';
/**
 * pasta: walks, stops and grazes · salta: goes in hops · costat: sideways · pica: on the ground, flies away when somebody comes
 * volta: flies in circles · neda: leaps in the sea · papallona: flutters
 */
export type Manera = 'pasta' | 'salta' | 'costat' | 'pica' | 'volta' | 'neda' | 'papallona';
/** x, z: middle · r: how far they go · y: height for the ones that fly */
export interface Ramat { que: Especie; com: Manera; x: number; z: number; r: number; n: number; s: number; y?: number; colors?: readonly string[] }
export const RAMATS: readonly Ramat[] = [
  // la Garrotxa
  { que: 'vaca', com: 'pasta', x: -242, z: -66, r: 6, n: 3, s: 1 },
  { que: 'vaca', com: 'pasta', x: -124, z: -53, r: 3.5, n: 2, s: 1 },
  { que: 'ovella', com: 'pasta', x: -190, z: -60, r: 5, n: 5, s: 1 },
  { que: 'erico', com: 'pasta', x: -174, z: -14, r: 9, n: 3, s: 0.8 },
  { que: 'conill', com: 'salta', x: -144, z: -7, r: 5, n: 4, s: 1 },
  { que: 'ocell', com: 'pica', x: -146, z: -53, r: 3.5, n: 8, s: 1.1, colors: ['#f0484e', '#8a6a4c', '#f2b134'] },
  // Barcelona
  { que: 'colom', com: 'pica', x: -134, z: 41, r: 3.4, n: 9, s: 0.75, colors: ['#ffffff', '#d3d8e2', '#b9c2d2'] },
  { que: 'colom', com: 'pica', x: -164, z: 24, r: 3.5, n: 8, s: 0.75, colors: ['#ffffff', '#c9d0dc', '#aab6c8'] },
  { que: 'gavina', com: 'pica', x: -168, z: 84, r: 4, n: 5, s: 0.8 },
  { que: 'papallona', com: 'papallona', x: -126, z: 61, r: 6, n: 7, s: 1, y: 1.1 },
  { que: 'conill', com: 'salta', x: -188, z: 8, r: 6, n: 4, s: 1 },
  { que: 'gavina', com: 'volta', x: -190, z: 92, r: 13, n: 4, s: 1, y: 13 },
  { que: 'dofi', com: 'neda', x: -150, z: 108, r: 9, n: 3, s: 1.3 },
  // Girona and the grandparents
  { que: 'colom', com: 'pica', x: -262, z: -4.5, r: 3, n: 8, s: 0.75, colors: ['#ffffff', '#c9d0dc', '#aab6c8'] },
  { que: 'ocell', com: 'volta', x: -286, z: -36, r: 15, n: 5, s: 1.4, y: 21, colors: ['#3b3f4c', '#5a5f70'] },
  { que: 'ovella', com: 'pasta', x: -316, z: 58, r: 4.5, n: 4, s: 1 },
  { que: 'conill', com: 'salta', x: -270, z: 78, r: 4, n: 4, s: 1 },
  { que: 'papallona', com: 'papallona', x: -280, z: 66, r: 5, n: 7, s: 1, y: 1.1 },
  // the square
  { que: 'ocell', com: 'pica', x: 12, z: -12, r: 3.2, n: 7, s: 1.1, colors: ['#3fa7e8', '#ffd83d', '#8a6a4c'] },
  { que: 'papallona', com: 'papallona', x: 20, z: 8, r: 6, n: 7, s: 1, y: 1 },
  { que: 'conill', com: 'salta', x: 28, z: -16, r: 4, n: 3, s: 1 },
  { que: 'colom', com: 'volta', x: 0, z: 0, r: 17, n: 5, s: 0.8, y: 17, colors: ['#ffffff'] },
  // Calonge
  { que: 'cranc', com: 'costat', x: 14, z: 38, r: 4, n: 4, s: 0.5 },
  { que: 'cranc', com: 'costat', x: -56, z: 42, r: 3.5, n: 4, s: 0.45 },
  { que: 'gavina', com: 'pica', x: 34, z: 40, r: 3.6, n: 5, s: 0.8 },
  { que: 'tortuga', com: 'pasta', x: -24, z: 36, r: 3.5, n: 2, s: 0.55 },
  { que: 'gavina', com: 'volta', x: 22, z: 74, r: 15, n: 4, s: 1, y: 14 },
  { que: 'dofi', com: 'neda', x: 4, z: 116, r: 9, n: 3, s: 1.3 },
  // the Pyrenees
  { que: 'vaca', com: 'pasta', x: -4, z: -50, r: 4.5, n: 3, s: 1 },
  { que: 'ovella', com: 'pasta', x: -32, z: -24, r: 4, n: 4, s: 1 },
  { que: 'isard', com: 'pasta', x: -5, z: -79, r: 4, n: 3, s: 0.72 },
  { que: 'marmota', com: 'pasta', x: 29, z: -71, r: 3.4, n: 3, s: 0.6 },
  { que: 'papallona', com: 'papallona', x: -36, z: -46, r: 7, n: 7, s: 1, y: 1 },
  // Andorra
  { que: 'conill', com: 'salta', x: 74, z: -56, r: 3.4, n: 3, s: 1.15 },
  { que: 'isard', com: 'pasta', x: 98, z: -60, r: 3.4, n: 2, s: 0.72 },
  // the islands
  { que: 'ocell', com: 'volta', x: 66, z: 22, r: 12, n: 6, s: 1.6, y: 12, colors: ['#f0484e', '#3fa7e8', '#52c46a', '#ffd83d'] },
];
/** Written on the button, and what they say. */
export const NOMS: Record<Especie, { boto: string; frase: string }> = {
  vaca: { boto: 'Acarona la vaca', frase: 'Muuu!' },
  ovella: { boto: 'Acarona l’ovella', frase: 'Beee! Quina llana més tova' },
  conill: { boto: 'Acarona el conill', frase: 'Quin pelatge més suau!' },
  erico: { boto: 'Saluda l’eriçó', frase: 'Compte amb les punxes!' },
  colom: { boto: 'Dona molles al colom', frase: 'Ruuu, ruuu!' },
  ocell: { boto: 'Dona molles a l’ocell', frase: 'Piu, piu!' },
  gavina: { boto: 'Saluda la gavina', frase: 'Ahiii, ahiii!' },
  cranc: { boto: 'Saluda el cranc', frase: 'Clac, clac!' },
  isard: { boto: 'Acarona l’isard', frase: 'És molt tranquil!' },
  marmota: { boto: 'Saluda la marmota', frase: 'Fiuuu!' },
  tortuga: { boto: 'Acarona la tortuga', frase: 'A poc a poc…' },
  dofi: { boto: '', frase: '' },
  papallona: { boto: '', frase: '' },
};
/** What each one sounds like. */
export const ANIMALS_SO = {
  vaca: 'muuu', ovella: 'bee', conill: 'pop', erico: 'casc', colom: 'parrupa', ocell: 'piu', gavina: 'gavina', cranc: 'casc', isard: 'casc', marmota: 'crida', tortuga: 'be', dofi: 'esquitx', papallona: 'pop',
} as const satisfies Record<Especie, string>;
