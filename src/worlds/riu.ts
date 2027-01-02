/** Girona with its river, and Bigues i Riells in the south of it: only the ground. What stands on it is in layoutgirona.ts. */
import { clamp, hyp, lerp, smooth } from '../engine/math.ts';
import type { Pad, Path } from './terrain.ts';

/** from here to the west, and where one ends and the other begins */
export const LLEVANT = -246;
export const TALL = 19;
/** middle of the river, from the north sea to the west coast */
export const RIU: readonly (readonly [number, number])[] = [[-287, -130], [-289, -96], [-290, -70], [-290, 4], [-291, 14], [-296, 22], [-306, 26], [-322, 28], [-362, 30]];
export const CARRER = 3.6;
export const PONT_FERRO = { x: -290, z: -8, half: 9, y: 3.66 } as const;
export const PLACA_GIRONA = { x: -314, z: -9, r: 13, y: CARRER } as const;
export const CATEDRAL = { x: -256, z: -57, y: 9 } as const;
/** the stairs of the cathedral: z of the lowest step, how many, how deep and how high */
export const ESCALA = { z: -28.4, n: 16, pas: 0.95, puja: 0.336, hw: 4.6 } as const;
/** top of the old wall and its corners */
export const MURALLA = { y: 9, a: [-240, -26], b: [-240, -70], c: [-276, -70] } as const;
/** middle of the runway, which goes from north to south */
export const AERODROM = { x: -318, z: -88, y: 5.25 } as const;
export const MASIA = { x: -290, z: 54, y: 4.2 } as const;
/** where the bank is gentle and one can walk out of the water */
const RAMPES: readonly (readonly [number, number])[] = [[-283, -68], [-283, 6], [-298, 8], [-300, 20], [-318, 32]];

export function distRiu(x: number, z: number): number {
  let d = 1e9;
  for (let i = 1; i < RIU.length; i++) {
    const [ax, az] = RIU[i - 1]!;
    const [bx, bz] = RIU[i]!;
    const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
    d = Math.min(d, hyp(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return d;
}
/** The river cuts whatever was there. */
export function riuAt(x: number, z: number, h: number): number {
  const d = distRiu(x, z);
  if (d > 17) return h;
  let b = 2.8;
  for (const [rx, rz] of RAMPES) b += 7.5 * smooth(6.5, 1.5, hyp(x - rx, z - rz));
  return lerp(Math.min(h, -2.9), h, smooth(4.6, 4.6 + b, d));
}

export const PATHS_G: Path[] = [
  // balloons -> old town -> iron bridge
  { pts: [[-212, -22, 6.4], [-224, -20, 6.1], [-237, -16, 5], [-250, -11, 4], [-262, -8, 3.6], [-272, -8, 3.6], [-280, -8, 3.6]], w: 2.4, b: 6, kind: 'terra' },
  // along the houses of the river
  { pts: [[-274.5, 8, 3.6], [-274.5, -8, 3.6], [-274.5, -24, 3.6], [-274.5, -42, 3.7], [-274.5, -60, 4]], w: 2.6, b: 4, kind: 'pedra' },
  // foot of the stairs
  { pts: [[-262, -8, 3.6], [-257, -17, 3.6], [-256, -26, 3.6]], w: 3.4, b: 5, kind: 'pedra' },
  // foot of the walls
  { pts: [[-256, -24, 3.6], [-249, -21, 3.8], [-245.5, -19, 4]], w: 1.8, b: 4, kind: 'pedra' },
  // west bank
  { pts: [[-299.5, -8, 3.6], [-306, -8, 3.6]], w: 2.6, b: 4, kind: 'pedra' },
  { pts: [[-305, -19, 3.6], [-305.5, -32, 3.6], [-305.5, -48, 3.8], [-305, -60, 4]], w: 2.2, b: 4, kind: 'pedra' },
  // west bank -> airfield
  { pts: [[-305, -58, 4], [-308, -66, 5], [-312, -75, 5.25]], w: 2, b: 4, kind: 'terra' },
  // old town -> Bigues i Riells
  { pts: [[-262, -8, 3.6], [-261, 6, 3.7], [-262, 20, 4], [-266, 34, 4.2], [-274, 46, 4.2], [-282, 58, 4.2]], w: 2.2, b: 6, kind: 'terra' },
];
export const PADS_G: Pad[] = [
  { ...PLACA_GIRONA, b: 7 },
  { x: -266, z: -6, r: 12, y: CARRER, b: 7 },
  { x: -268, z: -34, r: 12, y: CARRER, b: 6 },
  { x: -256, z: -24, r: 8, y: CARRER, b: 5 },
  // the stairs climb over this slope, and the platform of the cathedral
  ...Array.from({ length: 6 }, (_, i) => ({ x: -256, z: -31.5 - i * 2.5, r: 4.6, y: 2.6 + i * 0.9, b: 2.4 })),
  { x: CATEDRAL.x, z: -54, r: 10.5, y: CATEDRAL.y, b: 2.4 },
  ...[-13, 0, 13].map((d) => ({ x: AERODROM.x, z: AERODROM.z + d, r: 8, y: AERODROM.y, b: 4 })),
  { x: AERODROM.x - 11.4, z: AERODROM.z + 7, r: 5.5, y: AERODROM.y, b: 3 },
  { x: AERODROM.x + 11, z: AERODROM.z - 5, r: 5.5, y: AERODROM.y, b: 4 },
  { x: MASIA.x + 6, z: 60, r: 18, y: MASIA.y, b: 8 },
  { x: MASIA.x - 9, z: MASIA.z - 4, r: 7, y: MASIA.y, b: 5 },
];
