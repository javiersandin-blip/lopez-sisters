/** What moves the sisters when they do not walk: the snow, the sea, the minigolf. The game asks whichever is on. */
import type { Zone } from '../worlds/terrain.ts';
import type { Action } from './challenges.ts';

export interface Mode {
  readonly ocupada: boolean;
  /** sitting or floating: no shadow of her own on the ground */
  readonly asseguda: boolean;
  readonly zona: Zone;
  /** camera: distance, how fast it goes behind, feeling of speed */
  readonly dist: number;
  readonly segueix: number;
  readonly pressa: number;
  /** what the camera looks at instead of her */
  readonly mira?: { x: number; z: number };
  action(): Action | null;
  /** reads the controls; true while it is on */
  control(): boolean;
  step(dt: number): void;
  present(dt: number, t: number): void;
  hud(): void;
  /** off, because they are taken somewhere else */
  baixa(): void;
}
