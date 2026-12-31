/** Simple platforming pilot: drives the companion in the game and the robot in the tests. */
import type { PhysicsWorld } from '../engine/physics.ts';
import type { Command, Mover } from './control.ts';
import { hyp } from '../engine/math.ts';

export interface Point { x: number; y: number; z: number }

export class Pilot {
  readonly cmd: Command = { mx: 0, mz: 0, jump: false, hold: false };
  private cool = 0;
  private still = 0;
  private px = 0;
  private pz = 0;

  /** Returns the horizontal distance to the target. */
  drive(m: Mover, w: PhysicsWorld, to: Point, dt: number, stop = 0.3, speed = 1): number {
    const b = m.body;
    const c = this.cmd;
    const dx = to.x - b.x;
    const dz = to.z - b.z;
    const d = hyp(dx, dz);
    const dy = to.y - b.y;
    c.jump = false;
    this.cool -= dt;
    const nx = d > 1e-4 ? dx / d : 0;
    const nz = d > 1e-4 ? dz / d : 0;

    if (b.grounded) {
      const go = d > stop ? Math.min(speed, 0.35 + d * 0.7) : 0;
      c.mx = nx * go;
      c.mz = nz * go;
      c.hold = false;
      if (d > stop && this.cool <= 0) {
        // edge ahead?
        const look = 0.42;
        const s = w.support(b.x + nx * look, b.z + nz * look, b.y + 0.45, 0.05);
        const gap = s.y < b.y - 0.7 && s.y < to.y - 0.5;
        const wall = b.touching !== null && b.touchNx * nx + b.touchNz * nz < -0.35 && !b.touching.oneWay;
        const above = dy > 0.42 && d < 2.6;
        const moved = hyp(b.x - this.px, b.z - this.pz);
        this.still = moved < 0.35 * dt * m.t.speed * go ? this.still + dt : 0;
        if (gap || above || (wall && dy > -0.5) || this.still > 0.35) {
          c.jump = true;
          c.hold = true;
          this.cool = 0.25;
          this.still = 0;
        }
      }
    } else {
      // in the air: aim for the target and brake above it
      const vd = b.vx * nx + b.vz * nz;
      const tFall = b.vy > 0 ? 0.5 : 0.25;
      const near = d < 0.25 + Math.max(0, vd) * tFall * 0.45;
      const go = near ? Math.min(1, d * 0.8) : speed;
      c.mx = nx * go;
      c.mz = nz * go;
      const over = d < 0.5;
      c.hold = b.vy > 0 || (!over && b.y > to.y - 0.6);
      if (m.t.double && m.jumps < 2 && b.vy < 1.2 && (!over || dy > 0.1)) {
        const reach = m.t.speed * Math.max(0, (b.y - to.y) / m.t.fall);
        if (dy > -0.25 || reach < d - 0.6) {
          c.jump = true;
          c.hold = true;
        }
      }
    }
    this.px = b.x;
    this.pz = b.z;
    return d;
  }
}
