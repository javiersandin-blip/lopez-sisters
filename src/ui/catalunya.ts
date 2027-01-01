/**
 * Where every place of the game is in the real Catalonia, rounded to the town, and the outline of the land.
 * Only for the screen of the map: the ground where they walk keeps its own arrangement. All as [longitude, latitude].
 */
import { clamp, hyp } from '../engine/math.ts';

export type LL = readonly [number, number];
/** what the picture shows, in degrees */
export const MARC = { l0: 0.02, l1: 3.78, b0: 40.42, b1: 42.98 };
/** height / width, with a degree of longitude as short as it is at this latitude */
export const RAO = (MARC.b1 - MARC.b0) / ((MARC.l1 - MARC.l0) * Math.cos((41.7 * Math.PI) / 180));
/** hundredths of the picture */
export const aPunt = (l: LL) => ({ x: ((l[0] - MARC.l0) / (MARC.l1 - MARC.l0)) * 100, y: ((MARC.b1 - l[1]) / (MARC.b1 - MARC.b0)) * 100 });

/** geo: the town (or the middle of the sea, for the places that are invented); pin: where its button goes, in hundredths, with a line to the town */
export interface Lloc { geo: LL; pin: readonly [number, number]; inventat?: boolean }
export const LLOCS: Record<string, Lloc> = {
  andorra: { geo: [1.57, 42.54], pin: [38.5, 9] },
  pirineu: { geo: [1.98, 42.46], pin: [54, 12] },
  kartPirineu: { geo: [2.16, 42.4], pin: [67.5, 15], inventat: true },
  garrotxa: { geo: [2.53, 42.15], pin: [68, 27.5] },
  girona: { geo: [2.82, 41.98], pin: [83, 30] },
  platja: { geo: [3.08, 41.86], pin: [88.5, 45] },
  kartPlatja: { geo: [3.12, 41.84], pin: [84, 59], inventat: true },
  placa: { geo: [1.83, 41.73], pin: [32, 41], inventat: true },
  bigues: { geo: [2.22, 41.68], pin: [49, 41] },
  ametlla: { geo: [2.26, 41.67], pin: [69, 56] },
  parc: { geo: [2.12, 41.42], pin: [39, 62] },
  barcelona: { geo: [2.17, 41.39], pin: [57, 71] },
  illes: { geo: [3.05, 41.0], pin: [73, 78], inventat: true },
  kartIlles: { geo: [3.38, 40.86], pin: [86.5, 86], inventat: true },
};

export const ANDORRA: LL[] = [[1.44, 42.6], [1.47, 42.65], [1.6, 42.64], [1.72, 42.61], [1.78, 42.57], [1.73, 42.5], [1.6, 42.46], [1.52, 42.43], [1.44, 42.44], [1.41, 42.5], [1.42, 42.57]];
/** border with France and the coast, clockwise from the north-west; then the west border back up */
const NORD: LL[] = [
  [0.71, 42.86], [0.86, 42.8], [0.96, 42.8], [1.07, 42.78], [1.17, 42.71], [1.33, 42.72], [1.4, 42.67], [1.44, 42.6], [1.42, 42.57], [1.41, 42.5], [1.44, 42.44], [1.52, 42.43], [1.6, 42.46], [1.73, 42.5],
  [1.8, 42.48], [1.94, 42.44], [1.98, 42.37], [2.08, 42.37], [2.16, 42.42], [2.28, 42.43], [2.43, 42.34], [2.47, 42.37], [2.55, 42.34], [2.67, 42.35], [2.67, 42.4], [2.79, 42.42], [2.86, 42.46], [2.95, 42.48], [3.05, 42.47], [3.13, 42.43],
];
const COSTA: LL[] = [
  [3.17, 42.43], [3.2, 42.34], [3.32, 42.32], [3.26, 42.24], [3.18, 42.26], [3.12, 42.2], [3.12, 42.13], [3.2, 42.1], [3.2, 42.04], [3.23, 41.95], [3.17, 41.87], [3.1, 41.84], [3.03, 41.77], [2.93, 41.71], [2.79, 41.67], [2.66, 41.61], [2.45, 41.54], [2.26, 41.44],
  [2.19, 41.37], [2.13, 41.29], [1.97, 41.26], [1.81, 41.23], [1.73, 41.21], [1.57, 41.19], [1.4, 41.14], [1.25, 41.1], [1.17, 41.06], [1.05, 41.06], [0.92, 40.98], [0.8, 40.88], [0.72, 40.81], [0.78, 40.78], [0.87, 40.72], [0.76, 40.64], [0.66, 40.56], [0.64, 40.61], [0.6, 40.62], [0.52, 40.52],
];
const PONENT: LL[] = [
  [0.44, 40.55], [0.28, 40.63], [0.17, 40.73], [0.26, 40.82], [0.28, 40.94], [0.2, 41.09], [0.3, 41.16], [0.38, 41.24], [0.35, 41.36], [0.35, 41.48], [0.33, 41.68], [0.47, 41.77], [0.6, 41.85], [0.6, 41.95], [0.7, 42.05], [0.7, 42.15], [0.73, 42.3], [0.75, 42.41], [0.7, 42.5], [0.69, 42.62], [0.66, 42.69], [0.67, 42.79],
];
export const CATALUNYA: LL[] = [...NORD, ...COSTA, ...PONENT];
/** the land all around, up to the sea: its coast goes on towards France and towards València */
export const TERRA: LL[] = [[-1, 44], [3.0, 44], [3.02, 42.9], [3.04, 42.62], [3.1, 42.52], ...COSTA, [0.42, 40.36], [0.2, 40.1], [-1, 40]];
export const RIUS: LL[][] = [
  [[0.32, 41.3], [0.48, 41.25], [0.55, 41.23], [0.57, 41.17], [0.64, 41.09], [0.52, 40.97], [0.52, 40.81], [0.58, 40.71], [0.7, 40.72], [0.87, 40.72]],
  [[2.0, 42.44], [1.78, 42.37], [1.46, 42.36], [1.33, 42.21], [1.19, 41.91], [0.81, 41.79], [0.63, 41.61], [0.48, 41.47], [0.36, 41.36]],
  [[1.93, 42.25], [1.87, 42.1], [1.88, 41.9], [1.85, 41.73], [1.93, 41.47], [2.13, 41.29]],
  [[2.25, 42.41], [2.19, 42.2], [2.28, 42.0], [2.4, 41.97], [2.62, 42.01], [2.82, 41.98], [3.0, 42.04], [3.19, 42.03]],
];
/** mountains: longitude, latitude, size and how white */
export const SERRES: readonly (readonly [number, number, number, number])[] = [
  ...([[0.82, 42.68, 1.1], [0.97, 42.62, 1.25], [0.95, 42.45, 0.9], [1.12, 42.6, 1.2], [1.28, 42.58, 1.1], [1.27, 42.42, 0.9], [1.5, 42.53, 0.9], [1.64, 42.55, 1], [1.86, 42.3, 0.9], [2.1, 42.32, 1], [2.3, 42.35, 0.9]] as const).map(([a, b, s]) => [a, b, s, 1] as const),
  ...([[1.05, 42.22, 0.8], [1.2, 42.1, 0.7], [1.55, 42.2, 0.85], [1.72, 42.18, 0.85], [2.02, 42.2, 0.75], [2.4, 42.23, 0.6], [0.85, 42.1, 0.6]] as const).map(([a, b, s]) => [a, b, s, 0.25] as const),
  ...([[2.43, 41.79, 0.75], [1.82, 41.6, 0.6], [0.34, 40.79, 0.75], [0.9, 41.29, 0.55], [2.02, 41.64, 0.5], [2.75, 42.3, 0.5], [1.06, 41.22, 0.5]] as const).map(([a, b, s]) => [a, b, s, 0] as const),
];
export const VOLCANS: LL[] = [[2.53, 42.1], [2.6, 42.14], [2.47, 42.08]];

interface P { x: number; z: number }
/** Where something of the walkable world falls on the real map: among the towns of the places around it, closer to the nearest. */
export function situa(p: P, stops: readonly (P & { id: string })[]) {
  let [sx, sy, sw] = [0, 0, 0];
  for (const s of stops) {
    const g = LLOCS[s.id];
    if (!g) continue;
    const q = aPunt(g.geo);
    const w = 1 / (1 + hyp(p.x - s.x, p.z - s.z)) ** 5;
    sx += q.x * w;
    sy += q.y * w;
    sw += w;
  }
  return sw ? { x: clamp(sx / sw, 2, 98), y: clamp(sy / sw, 2, 98) } : aPunt([2, 41.8]);
}
/** The place that a game belongs to: the nearest one of its zone. */
export function llocDe<S extends P & { zone: string }>(at: P, zone: string, stops: readonly S[]): S {
  const l = stops.filter((s) => s.zone === zone);
  return (l.length ? l : stops).reduce((a, b) => (hyp(a.x - at.x, a.z - at.z) <= hyp(b.x - at.x, b.z - at.z) ? a : b));
}
