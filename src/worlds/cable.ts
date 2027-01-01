/** A zip line: the cable between two masts, with its curve. No scene, so that it can be tested. */
import type { Point } from '../entities/pilot.ts';

/** how high the cable is tied over the deck, and how far behind her the mast stands */
export const LLIGAT = 3.05;
export const PAL = 1.25;
export interface Tram { a: Point; b: Point }

export class Cable {
  /** decks where it begins and ends */
  readonly a: Point;
  readonly b: Point;
  readonly yaw: number;
  readonly len: number;
  private readonly x0: number;
  private readonly z0: number;
  private readonly baixa: number;
  private readonly panxa: number;
  constructor({ a, b }: Tram) {
    this.a = a;
    this.b = b;
    this.yaw = Math.atan2(b.x - a.x, b.z - a.z);
    this.len = Math.hypot(b.x - a.x, b.z - a.z) + 2 * PAL;
    this.x0 = a.x - Math.sin(this.yaw) * PAL;
    this.z0 = a.z - Math.cos(this.yaw) * PAL;
    this.baixa = a.y - b.y;
    this.panxa = this.len * 0.022;
  }
  /** Point of the cable, s metres from the first mast. */
  at(s: number): Point {
    const u = s / this.len;
    return { x: this.x0 + Math.sin(this.yaw) * s, y: this.a.y + LLIGAT - this.baixa * u - this.panxa * 4 * u * (1 - u), z: this.z0 + Math.cos(this.yaw) * s };
  }
  /** how steep it goes down there */
  pendent(s: number) {
    return (this.at(s - 0.5).y - this.at(s + 0.5).y);
  }
  /** where she lets go */
  get fi() { return this.len - PAL; }
}
