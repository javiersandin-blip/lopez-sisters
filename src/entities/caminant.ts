/** Somebody who walks around on their own: kitten, puppies and parents. Movement only, without a scene. */
import { damp, hyp } from '../engine/math.ts';
import { makeBody, type Body, type PhysicsWorld } from '../engine/physics.ts';

export const G = 24;
export const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** directions to try around the wanted one */
export const FAN = [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 2.7, -2.7];

/** Metres of easy ground from a point in one direction: no water, holes, steps or walls. */
export function pla(w: PhysicsWorld, x: number, y: number, z: number, a: number, max: number): number {
  const sx = Math.sin(a);
  const sz = Math.cos(a);
  let h = y;
  for (let d = 0.5; d <= max; d += 0.5) {
    const s = w.support(x + sx * d, z + sz * d, h + 0.8, 0.1);
    if (s.water || Math.abs(s.y - h) > 0.36 || (s.solid && (s.solid.dynamic || s.solid.bounce > 0))) return d - 0.5;
    h = s.y;
    if (w.blocked(x + sx * d, h + 0.5, z + sz * d, 0.22)) return d - 0.5;
  }
  return max;
}
/** The longest clear way to a point, looking all around from a random side. */
export function cami(w: PhysicsWorld, x: number, y: number, z: number, max: number, from = Math.random() * 6.283): { a: number; l: number } {
  let l = 0;
  let a = 0;
  for (let i = 0; i < 16 && l < max; i++) {
    const q = pla(w, x, y, z, from + i * 0.3927, max);
    if (q > l) {
      l = q;
      a = from + i * 0.3927;
    }
  }
  return { a, l };
}

export class Caminant {
  readonly body: Body;
  yaw = 0;
  /** top speed */
  fast: number;
  constructor(r: number, h: number, fast: number) {
    this.body = makeBody(r, h);
    this.fast = fast;
  }
  get speed() { return hyp(this.body.vx, this.body.vz); }
  protected onJump() {}

  place(w: PhysicsWorld, x: number, y: number, z: number, yaw: number) {
    const b = this.body;
    b.x = x;
    b.z = z;
    b.y = w.support(x, z, y).y;
    b.vx = b.vy = b.vz = 0;
    b.grounded = true;
    this.yaw = yaw;
  }
  face(x: number, z: number, dt: number) {
    this.yaw += turn(this.yaw, Math.atan2(x - this.body.x, z - this.body.z)) * damp(9, dt);
  }
  stop(dt: number) {
    const k = 1 - damp(14, dt);
    this.body.vx *= k;
    this.body.vz *= k;
  }
  jump(h: number) {
    this.body.vy = Math.sqrt(2 * G * h);
    this.body.grounded = false;
    this.onJump();
  }
  /** Runs towards a point. Returns the distance. */
  go(w: PhysicsWorld, x: number, z: number, dt: number, stop: number): number {
    const b = this.body;
    const dx = x - b.x;
    const dz = z - b.z;
    const d = hyp(dx, dz);
    if (d < stop) {
      this.stop(dt);
      return d;
    }
    const nx = dx / d;
    const nz = dz / d;
    const v = Math.min(this.fast, 1.2 + d * 2.6);
    // never runs off a cliff
    const s = b.grounded && w.support(b.x + nx * 0.5, b.z + nz * 0.5, b.y + 0.5, 0.05);
    if (s && (s.y < b.y - 1.3 || s.water)) {
      this.stop(dt);
      return d;
    }
    const k = damp(b.grounded ? 12 : 5, dt);
    b.vx += (nx * v - b.vx) * k;
    b.vz += (nz * v - b.vz) * k;
    this.face(x, z, dt);
    if (b.grounded && b.touching && b.touchNx * nx + b.touchNz * nz < -0.35) this.jump(0.9);
    return d;
  }
  fall(w: PhysicsWorld, dt: number) {
    const b = this.body;
    if (!b.grounded) b.vy = Math.max(-20, b.vy - G * dt);
    w.step(b, dt);
  }
}
