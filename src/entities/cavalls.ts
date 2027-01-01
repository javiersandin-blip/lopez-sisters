/** Mireia's horse and Martina's pony, and also their two bicycles, which wait and are ridden in the same way. While riding, the sister keeps moving with her own Mover and other numbers; here is where the animals wait. */
import { hyp } from '../engine/math.ts';
import type { Body, PhysicsWorld } from '../engine/physics.ts';
import type { Mover, Sis, Tuning } from './control.ts';

export const MUNTURA: Record<Sis, Tuning> = {
  mar: { speed: 8.4, jump: 10.4, double: 0, fall: 3, float: 0, height: 1.75 },
  mir: { speed: 10.6, jump: 11, double: 0, fall: 3, float: 0, height: 2.2 },
};
/** by bike: faster on the flat, lower jumps */
export const RODES: Record<Sis, Tuning> = {
  mar: { speed: 8.8, jump: 8.2, double: 0, fall: 3, float: 0, height: 1.6 },
  mir: { speed: 11.2, jump: 8.8, double: 0, fall: 3, float: 0, height: 2 },
};
export interface Quadra { x: number; y: number; z: number; yaw: number }
export interface Cavall { sis: Sis; x: number; y: number; z: number; yaw: number; speed: number; vy: number; grounded: boolean }

export class Cavalls {
  readonly mar: Cavall = { sis: 'mar', x: 0, y: 0, z: 0, yaw: 0, speed: 0, vy: 0, grounded: true };
  readonly mir: Cavall = { ...this.mar, sis: 'mir' };
  readonly quadres: readonly Quadra[];
  muntat = false;
  /** rail they are tied to, -1 = to be decided */
  private on = -1;

  private readonly mides: Record<Sis, Tuning>;
  /** how far apart they wait, and in front of the rail */
  private readonly lloc: readonly [number, number];

  constructor(quadres: readonly Quadra[], mides = MUNTURA, lloc: readonly [number, number] = [0.95, 1.9]) {
    this.quadres = quadres;
    this.mides = mides;
    this.lloc = lloc;
  }
  /** Tied to one of the rails, side by side. */
  private guarda(w: PhysicsWorld, i: number) {
    const q = this.quadres[i]!;
    this.on = i;
    const [ample, davant] = this.lloc;
    for (const [c, k] of [[this.mar, -ample], [this.mir, ample]] as const) {
      c.x = q.x + Math.cos(q.yaw) * k + Math.sin(q.yaw) * davant;
      c.z = q.z - Math.sin(q.yaw) * k + Math.cos(q.yaw) * davant;
      c.y = w.support(c.x, c.z, q.y + 0.8).y;
      c.yaw = q.yaw + Math.PI + k * 0.2;
      c.speed = 0;
      c.vy = 0;
      c.grounded = true;
    }
  }
  /** Not ridden: they wait at the rail that is closest to the player. They only move when she cannot see it. */
  update(w: PhysicsWorld, me: Body, movers: Record<Sis, Mover>) {
    if (this.muntat) {
      for (const s of ['mar', 'mir'] as const) {
        const b = movers[s].body;
        Object.assign(this[s], { x: b.x, y: b.y, z: b.z, yaw: movers[s].yaw, speed: movers[s].speed, vy: b.vy, grounded: b.grounded });
      }
      return;
    }
    let best = 0;
    this.quadres.forEach((q, i) => {
      const a = this.quadres[best]!;
      if (hyp(q.x - me.x, q.z - me.z) < hyp(a.x - me.x, a.z - me.z)) best = i;
    });
    const q = this.quadres[best];
    if (!q || (best === this.on && hyp(this.mir.x - q.x, this.mir.z - q.z) < 4)) return;
    if (this.on < 0 || (hyp(this.mir.x - me.x, this.mir.z - me.z) > 45 && (hyp(q.x - me.x, q.z - me.z) > 30 || hyp(this.mir.x - me.x, this.mir.z - me.z) > 60))) this.guarda(w, best);
  }
  /** Back to the closest rail, wherever they are. */
  torna() {
    this.on = -1;
  }
  /** Close enough to get on. */
  prop(s: Sis, me: Body) {
    const c = this[s];
    return !this.muntat && hyp(c.x - me.x, c.z - me.z) < 1.9 && Math.abs(c.y - me.y) < 1;
  }
  munta(movers: Record<Sis, Mover>) {
    this.muntat = true;
    for (const s of ['mar', 'mir'] as const) movers[s].ride(this.mides[s]);
  }
  /** Down on the left side, or wherever there is floor. The animals stay there. */
  baixa(w: PhysicsWorld, movers: Record<Sis, Mover>) {
    this.muntat = false;
    for (const s of ['mar', 'mir'] as const) {
      const m = movers[s];
      const b = m.body;
      const yaw = m.yaw;
      m.ride(null);
      if (b.swimming) continue;
      for (const k of [1.57, -1.57, 2.4, -2.4, 0.7, -0.7, 3.14]) {
        const x = b.x + Math.sin(yaw + k) * 1.05;
        const z = b.z + Math.cos(yaw + k) * 1.05;
        const q = w.support(x, z, b.y + 0.7, 0.1);
        if (q.water || Math.abs(q.y - b.y) > 0.8 || w.blocked(x, q.y + 0.6, z, 0.3)) continue;
        m.place(x, q.y, z, yaw);
        break;
      }
    }
  }
}
