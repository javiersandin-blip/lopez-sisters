/** The land in the west, across the river: la Garrotxa (north) and Barcelona (south). Only its ground; what stands on it is in layoutponent.ts. */
import { fbm, hyp, lerp, noise, smooth } from '../engine/math.ts';
import type { Pad, Path } from './terrain.ts';

/** Santa Margarida: an old volcano with a meadow and a chapel inside. */
export const VOLCA = { x: -188, z: -66, r: 33, cim: 21, fons: 14.2, rf: 9.5 } as const;
/** where Barcelona begins */
export const MIG = -3;
/** the medieval bridge: middle, half length, height of its ends and of the road over the middle */
export const PONT = { x: -101, z: -28, half: 17, y: 4.6, alt: 1.9, torre: -13.3 } as const;
export const PLACA_BCN = { x: -142, z: 34, r: 14, y: 3.4 } as const;
/** the amusement park, on a hill over the city */
export const FIRA = { x: -210, z: 42, y: 11 } as const;
/** the adventure park behind the cliff: middle of its clearing */
export const AVENTURA = { x: -138, z: -90, r: 12.5, y: 8 } as const;
/** path along the edge of the crater */
export const CARENA = 20;
const carena = (i: number): [number, number, number] => {
  const a = (i / 16) * Math.PI * 2;
  // it begins in the south, where the way up arrives
  return [VOLCA.x + Math.sin(a) * CARENA, VOLCA.z + Math.cos(a) * CARENA, i % 16 ? 20 : 18.7];
};
export const GLOBUS = { x: -216, z: -22, y: 6.4 } as const;

export const PATHS_P: Path[] = [
  // forest -> bridge
  { pts: [[-62, -22, 6.5], [-72, -26, 5.6], [-79, -28, 4.8], [-85.5, -28, 4.6]], w: 2.3, b: 5, kind: 'terra' },
  // bridge -> village below the cliff
  { pts: [[-116.5, -28, 4.6], [-126, -31, 5], [-136, -36, 5.2]], w: 2.6, b: 6, kind: 'pedra' },
  // village -> beech wood -> balloons
  { pts: [[-138, -34, 5.2], [-150, -22, 5.6], [-166, -15, 5.8], [-184, -14, 6], [-200, -18, 6.2], [-212, -22, 6.4]], w: 2.2, b: 6, kind: 'terra' },
  // beech wood -> up the volcano and down into the crater
  { pts: [[-160, -18, 5.8], [-163, -28, 7.4], [-166, -37, 11], [-173, -40, 14], [-181, -41, 17], [-188, -43.5, 19], [-188.5, -48, 17.8], [-188, -57, 14.2]], w: 2, b: 4, kind: 'terra' },
  // around the crater
  { pts: Array.from({ length: 17 }, (_, i) => carena(i)), w: 1.7, b: 3, kind: 'terra' },
  // way back from the balloons, between the wood and the city: a ring for bikes
  { pts: [[-206, -19.5, 6.3], [-205, -11, 6.2], [-196, -5.5, 6], [-180, -4.5, 5.8], [-164, -5, 5.5], [-153, -9, 5.4], [-147, -18, 5.4], [-146, -26, 5.4]], w: 1.9, b: 5, kind: 'terra' },
  // village -> adventure park
  { pts: [[-141, -37, 5.2], [-146, -48, 5.6], [-151.5, -57, 6], [-152.5, -68, 6.6], [-151.5, -77, 7.4], [-147, -84, 8]], w: 2, b: 4, kind: 'terra' },
  // village -> Barcelona
  { pts: [[-132, -32, 5.1], [-131, -18, 4.6], [-132, -4, 4], [-136, 10, 3.6], [-141, 22, 3.4]], w: 2.4, b: 6, kind: 'terra' },
  // the avenue, up to the fair
  { pts: [[-154, 35, 3.4], [-166, 36, 3.6], [-176, 37, 5.2], [-184, 38, 8], [-191, 39, 10.4], [-200, 40, 11]], w: 4.2, b: 6, kind: 'pedra' },
  // square -> park of the dragon
  { pts: [[-137, 46, 3.5], [-131, 55, 4.2], [-127, 62, 4.6]], w: 2.2, b: 5, kind: 'pedra' },
];
/** open ground that the arrows cross where no path is drawn */
export const DRECERES: [number, number][][] = [
  [[-141, 22], [-153, 25], [-154, 35]],
  [[-141, 22], [-138, 29], [-138, 39], [-137, 46]],
  [[-154, 35], [-144, 36.5], [-138, 39]],
  [[-176, 37], [-174.5, 43.5], [-171, 58], [-176, 66], [-182, 67]],
  [[-136, -36], [-131, -41], [-131, -50], [-130, -54]],
];
export const PADS_P: Pad[] = [
  // the hill of the park; what comes later carves it
  { x: FIRA.x, z: FIRA.z, r: 25, y: FIRA.y, b: 10 },
  { x: -191, z: 18, r: 13, y: FIRA.y, b: 8 },
  { x: -136, z: -38, r: 11, y: 5.2, b: 6 },
  { x: -134, z: -60, r: 17, y: 5.2, b: 7 },
  { ...GLOBUS, r: 10, b: 7 },
  { x: VOLCA.x, z: VOLCA.z, r: VOLCA.rf, y: VOLCA.fons, b: 2 },
  { ...PLACA_BCN, b: 7 },
  // the temple
  { x: -166, z: 13, r: 11, y: 3.6, b: 6 },
  // houses of the avenue
  { x: -163, z: 51, r: 9, y: 3.6, b: 6 },
  { x: -178, z: 53, r: 8, y: 4.2, b: 6 },
  // park and football field
  { x: -126, z: 66, r: 9, y: 4.6, b: 6 },
  { x: -182, z: 73, r: 9, y: 3.6, b: 6 },
  { x: AVENTURA.x, z: AVENTURA.z, r: AVENTURA.r, y: AVENTURA.y, b: 6 },
];

/** Height of the land in the west, with sea all around. */
export function ponent(x: number, z: number): number {
  const n = -z;
  let h = 4.6 + 2 * (fbm(x * 0.035 + 13, z * 0.035 + 4) - 0.5);
  // la Garrotxa: round green hills
  const g = smooth(-2, 26, n);
  const turons = fbm(x * 0.03 + 7, z * 0.03 + 21, 3);
  // beyond the balloons the land is flat: there is Girona
  const pla = smooth(-246, -228, x);
  h += (g * (1.2 + 9 * turons * turons) + smooth(78, 108, n) * 6 * turons) * (0.12 + 0.88 * pla);
  // the volcano, with a soft edge
  const d = hyp(x - VOLCA.x, z - VOLCA.z);
  const vora = 17.5;
  const con = d > vora ? lerp(VOLCA.cim, 4, smooth(vora + 1, VOLCA.r + 6, d)) : lerp(VOLCA.fons, VOLCA.cim, smooth(VOLCA.rf, vora, d));
  h = lerp(h, Math.max(con + 0.8 * (noise(x * 0.15, z * 0.15) - 0.5), d > vora ? h : 0), smooth(VOLCA.r + 8, VOLCA.r - 4, d));
  // the beach of the city
  h = lerp(h, 1.2, smooth(66, 86, z + 4 * (noise(x * 0.05, 3) - 0.5)));
  // coasts
  h = lerp(h, -7, smooth(108, 122, n + 5 * (noise(x * 0.06, 9) - 0.5)));
  h = lerp(h, -7, smooth(86, 104, z));
  h = lerp(h, -7, smooth(-121, -107, x + 7 * smooth(33, 41, z) * smooth(62, 54, z) + 4 * (noise(z * 0.06, 7) - 0.5)));
  h = lerp(h, -7, smooth(333, 347, -x + 5 * (noise(z * 0.05, 5) - 0.5)));
  return h;
}
