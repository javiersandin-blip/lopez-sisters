/** The clearing for camping, in the woods under the volcanoes, and the school, next to the square. Numbers that the ground needs. */
import type { Pad, Path } from './terrain.ts';

/** middle of the clearing: the fire is a little to the south of it */
export const CAMP = { x: -224, z: -88, y: 8.7 } as const;
/** middle of the building; its front looks south, to the yard */
export const ESCOLA = { x: 26, z: -21.5, y: 3.9 } as const;

export const PADS_C: Pad[] = [
  { x: CAMP.x, z: CAMP.z, r: 10, y: CAMP.y, b: 5 },
  { x: ESCOLA.x - 1, z: ESCOLA.z + 5.5, r: 13.5, y: ESCOLA.y, b: 4 },
];
export const PATHS_C: Path[] = [
  // from the balloons, between the wall of Girona and the volcano, to the clearing
  { pts: [[-212, -22, 6.4], [-214, -31, 6.6], [-217, -42, 8.9], [-221, -53, 10.8], [-225.5, -63, 11.1], [-226, -72, 9.9], [-224, -79.5, 8.7]], w: 1.9, b: 5, kind: 'terra' },
  // from the way to the bridge to the door of the school
  { pts: [[26, 0, 4], [26, -8, 3.9], [26, -16, 3.9]], w: 1.5, b: 3, kind: 'pedra' },
];
