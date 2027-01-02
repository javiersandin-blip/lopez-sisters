/** What moves the sisters when they do not walk: the snow, the sea, the minigolf. The game asks whichever is on. */
import type { FollowCamera } from '../engine/camera.ts';
import type { Zone } from '../worlds/terrain.ts';
import type { Action } from './challenges.ts';
import type { Mood, Outfit } from './sister.ts';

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
  readonly mira?: { x: number; y?: number; z: number };
  /** angles that the camera keeps by itself; without them it is moved with the finger */
  readonly pitch?: number;
  readonly rumb?: number;
  /** up in the air or over a table: nothing stands in the way of the camera */
  readonly volant?: boolean;
  /** what they wear while it is on */
  readonly roba?: Outfit;
  /** the mood of both meanwhile */
  readonly gest?: Mood;
  /** places the camera itself, after the usual one */
  camera?(c: FollowCamera, dt: number): void;
  /** puts its own light after the one of the sky */
  cel?(): void;
  action(): Action | null;
  /** reads the controls; true while it is on */
  control(): boolean;
  step(dt: number): void;
  present(dt: number, t: number): void;
  hud(): void;
  /** off, because they are taken somewhere else */
  baixa(): void;
}
