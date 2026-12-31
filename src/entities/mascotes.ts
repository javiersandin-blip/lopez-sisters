/**
 * The kitten and the puppy that drop by from time to time. Rules and movement only, without a scene, so that
 * they can be tested. The picture is in mascotaview.ts.
 *
 * A visit: it comes running, waits to be stroked, plays three times (ball or bubbles), digs up a treasure, leaves.
 */
import { damp, hyp } from '../engine/math.ts';
import { makeBody, type Body, type PhysicsWorld } from '../engine/physics.ts';

export type Peluda = 'gatet' | 'gosset';
/** The puppy that comes can be one breed or the other. */
export type Model = Peluda | 'salsitxa';
type Estat = 'fora' | 'arriba' | 'espera' | 'caricia' | 'segueix' | 'pilota' | 'porta' | 'bombolles' | 'busca' | 'cava' | 'content' | 'adeu';
export type Fet = 'arriba' | 'crida' | 'caricia' | 'amic' | 'llança' | 'bot' | 'torna' | 'salta' | 'peta' | 'ronda' | 'cava' | 'tresor' | 'adeu' | 'puf';
export interface Sabo {
  hunt(x: number, y: number, z: number, reach: number): { x: number; y: number; z: number } | null;
  burst(x: number, y: number, z: number, r: number): void;
  party(x: number, y: number, z: number, n?: number): void;
}
/** si: free to come and play. pausa: a scene is on, it waits. no: races and puzzles, it goes home. */
export type Permis = 'si' | 'pausa' | 'no';

const G = 24;
const FAST = 7.6;
export const RONDES = 3;
/** seconds between visits */
const PRIMERA = 35;
const espera = () => 70 + Math.random() * 60;
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const FAN = [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 2.7, -2.7];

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

export class Mascota {
  qui: Peluda = 'gosset';
  model: Model = 'gosset';
  estat: Estat = 'fora';
  readonly body: Body = makeBody(0.18, 0.5);
  yaw = 0;
  /** seconds in this state */
  t = 0;
  /** seconds until the next visit */
  wait = PRIMERA;
  rondes = 0;
  amic = false;
  caught = 0;
  readonly ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, on: false, held: false, left: 0 };
  onFet: ((f: Fet, x: number, y: number, z: number) => void) | null = null;
  private readonly spot = { x: 0, z: 0 };
  private still = 0;
  private lost = 0;
  private stuck = 0;
  private beat = 0;
  private idle = 0;

  get aqui() { return this.estat !== 'fora'; }
  get seu() { return (this.estat === 'espera' || this.estat === 'segueix' || this.estat === 'caricia') && this.idle > 0.5 && this.body.grounded; }
  get speed() { return hyp(this.body.vx, this.body.vz); }

  private set(e: Estat) {
    this.estat = e;
    this.t = 0;
    this.beat = 0;
  }
  private fet(f: Fet) {
    this.onFet?.(f, this.body.x, this.body.y, this.body.z);
  }
  /** Gone at once: a trip, a race... */
  treu(puf = true) {
    if (!this.aqui) return;
    if (puf) this.fet('puf');
    this.set('fora');
    this.ball.on = false;
    this.wait = espera();
  }

  /** What the action button can do now. */
  pot(me: Body): 'acaricia' | 'juga' | null {
    const b = this.body;
    if ((this.estat !== 'espera' && this.estat !== 'segueix') || this.still < 0.2) return null;
    if (hyp(b.x - me.x, b.z - me.z) > 2.1 || Math.abs(b.y - me.y) > 1) return null;
    return this.amic ? 'juga' : 'acaricia';
  }
  acaricia() {
    this.set('caricia');
    this.fet('caricia');
  }
  juga(w: PhysicsWorld, me: Body, yaw: number, soap: Sabo) {
    if (this.qui === 'gatet') {
      this.caught = 0;
      soap.party(me.x + Math.sin(yaw) * 1.5, me.y + 0.65, me.z + Math.cos(yaw) * 1.5, 9);
      this.set('bombolles');
    } else {
      // straight ahead if the ground is easy, otherwise the best way around
      let best = 0;
      let dir = yaw;
      for (const k of FAN) {
        const l = pla(w, me.x, me.y, me.z, yaw + k, 7.5);
        if (l > best + 0.01) {
          best = l;
          dir = yaw + k;
        }
        if (best >= 5) break;
      }
      const o = this.ball;
      const v = Math.max(0.4, best - 0.8) / 1.3;
      Object.assign(o, { x: me.x + Math.sin(dir) * 0.35, y: me.y + 0.8, z: me.z + Math.cos(dir) * 0.35, vx: Math.sin(dir) * v, vy: 5.2, vz: Math.cos(dir) * v, on: true, held: false, left: Math.max(0.1, best - 0.7) });
      this.set('pilota');
    }
    this.fet('llança');
  }

  update(dt: number, w: PhysicsWorld, me: Body, yaw: number, permis: Permis, soap: Sabo) {
    if (permis === 'no') {
      this.treu();
      return;
    }
    if (this.estat === 'fora') {
      if (permis === 'si' && (this.wait -= dt) < 0 && me.grounded && !me.swimming) this.arriba(w, me);
      return;
    }
    const b = this.body;
    this.still = hyp(me.vx, me.vz) < 0.5 && me.grounded ? this.still + dt : 0;
    if (permis === 'pausa') {
      this.stop(dt);
      this.fall(w, dt);
      return;
    }
    this.t += dt;
    const d = hyp(me.x - b.x, me.z - b.z);
    let calm = false;
    switch (this.estat) {
      case 'arriba':
        if (this.go(w, me.x, me.z, dt, 1.5) < 1.6) {
          this.set('espera');
          this.fet('crida');
        }
        break;
      case 'espera':
        if (d > 3.6 || this.idle === 0) this.go(w, me.x, me.z, dt, 1.4);
        else this.stop(dt);
        calm = d < 3.6 && this.speed < 0.6;
        if (calm) this.face(me.x, me.z, dt);
        if ((this.beat += dt) > 5) {
          this.beat = 0;
          this.fet('crida');
        }
        if (this.t > 40) this.marxa(w, me);
        break;
      case 'caricia':
        this.stop(dt);
        this.face(me.x, me.z, dt);
        calm = true;
        if (this.t > 1.7) {
          this.amic = true;
          this.set('segueix');
          this.fet('amic');
        }
        break;
      case 'segueix': {
        // a bit behind, on one side
        const x = me.x - Math.sin(yaw) * 1.1 + Math.cos(yaw) * 0.9;
        const z = me.z - Math.cos(yaw) * 1.1 - Math.sin(yaw) * 0.9;
        const near = this.still > 0.3 && d < 2;
        if (near) this.stop(dt);
        else this.go(w, x, z, dt, 0.35);
        calm = near;
        if (near) this.face(me.x, me.z, dt);
        if (this.t > 45) this.marxa(w, me);
        break;
      }
      case 'pilota': {
        const o = this.ball;
        if (this.t < 0.3) this.face(o.x, o.z, dt);
        else if (this.go(w, o.x, o.z, dt, 0.1) < 0.45 && Math.abs(o.y - b.y) < 0.8 && this.t > 0.7) {
          o.held = true;
          this.set('porta');
        }
        if (this.t > 7) {
          o.held = true;
          this.set('porta');
        }
        break;
      }
      case 'porta':
        if (this.go(w, me.x, me.z, dt, 1) < 1.15 || this.t > 9) {
          this.ball.on = false;
          this.rondes++;
          this.fet('torna');
          this.despres(w, yaw);
        }
        break;
      case 'bombolles': {
        const q = soap.hunt(b.x, b.y, b.z, 6);
        if (q) {
          this.lost = 0;
          const r = this.go(w, q.x, q.z, dt, 0.05);
          if (hyp(q.x - b.x, q.y - b.y - 0.35, q.z - b.z) < 0.6) {
            soap.burst(b.x, b.y + 0.35, b.z, 0.65);
            this.caught++;
            this.fet('peta');
          } else if (r < 0.8 && b.grounded && q.y - b.y > 0.5) this.jump(Math.min(1.6, q.y - b.y - 0.2));
        } else {
          this.stop(dt);
          this.lost += dt;
        }
        if (this.t > 9 || this.lost > 0.9) {
          this.lost = 0;
          this.rondes++;
          this.fet('ronda');
          this.despres(w, yaw);
        }
        break;
      }
      case 'busca':
        if (this.go(w, this.spot.x, this.spot.z, dt, 0.15) < 0.3 || this.t > 4) this.set('cava');
        break;
      case 'cava':
        this.stop(dt);
        if ((this.beat += dt) > 0.22) {
          this.beat = 0;
          this.fet('cava');
        }
        if (this.t > 1.9) {
          this.set('content');
          this.fet('tresor');
        }
        break;
      case 'content':
        this.stop(dt);
        this.face(me.x, me.z, dt);
        if (b.grounded && this.t < 2) this.jump(0.3);
        if (this.t > 3.2) this.marxa(w, me);
        break;
      case 'adeu':
        this.go(w, this.spot.x, this.spot.z, dt, 0.1);
        if (this.t > 1.5) {
          this.treu();
          return;
        }
        break;
    }
    this.idle = calm ? this.idle + dt : 0;
    this.fall(w, dt);
    if (this.ball.on) this.roll(w, dt);
    this.together(w, me, dt);
  }

  /** Next round, or the treasure: somewhere in front of the player, where it can be seen. */
  private despres(w: PhysicsWorld, yaw: number) {
    if (this.rondes < RONDES) return this.set('segueix');
    const b = this.body;
    this.spot.x = b.x;
    this.spot.z = b.z;
    let best = 0;
    for (const k of FAN) {
      const a = yaw + k;
      const l = pla(w, b.x, b.y, b.z, a, 3.5);
      if (l <= best) continue;
      best = l;
      this.spot.x = b.x + Math.sin(a) * l * 0.9;
      this.spot.z = b.z + Math.cos(a) * l * 0.9;
      if (l > 2.4) break;
    }
    this.set('busca');
  }
  private marxa(w: PhysicsWorld, me: Body) {
    const b = this.body;
    const out = Math.atan2(b.x - me.x, b.z - me.z);
    let best = 0;
    let dir = out;
    for (const k of FAN) {
      const l = pla(w, b.x, b.y, b.z, out + k, 9);
      if (l > best + 0.01) {
        best = l;
        dir = out + k;
      }
      if (best > 6) break;
    }
    this.spot.x = b.x + Math.sin(dir) * best;
    this.spot.z = b.z + Math.cos(dir) * best;
    this.set('adeu');
    this.fet('adeu');
  }
  /** Comes along the longest clear way to the player, from any side; on a small island it is a short one. */
  private arriba(w: PhysicsWorld, me: Body) {
    this.wait = 0.4;
    const from = Math.random() * 6.283;
    let best = 0;
    let a = 0;
    for (let i = 0; i < 16 && best < 8; i++) {
      const l = pla(w, me.x, me.y, me.z, from + i * 0.3927, 8);
      if (l > best) {
        best = l;
        a = from + i * 0.3927;
      }
    }
    if (best < 4) return;
    this.amic = false;
    this.rondes = 0;
    this.still = this.lost = this.idle = this.stuck = 0;
    this.place(w, me.x + Math.sin(a) * best, me.y + 3, me.z + Math.cos(a) * best, a + Math.PI);
    this.set('arriba');
    this.fet('arriba');
  }
  private place(w: PhysicsWorld, x: number, y: number, z: number, yaw: number) {
    const b = this.body;
    b.x = x;
    b.z = z;
    b.y = w.support(x, z, y).y;
    b.vx = b.vy = b.vz = 0;
    b.grounded = true;
    this.yaw = yaw;
  }
  /** Left behind by a jump, a lift or a trip through the air: it appears beside her. */
  private together(w: PhysicsWorld, me: Body, dt: number) {
    if (this.estat === 'adeu' || this.estat === 'cava' || this.estat === 'busca' || this.estat === 'content') return;
    const b = this.body;
    const far = hyp(me.x - b.x, me.z - b.z) > 12 || Math.abs(me.y - b.y) > 2.2 || b.swimming;
    this.stuck = far ? this.stuck + dt : 0;
    if (this.stuck < 1.6) return;
    if (me.grounded && !me.swimming)
      for (const k of FAN) {
        const a = this.yaw + k;
        if (pla(w, me.x, me.y, me.z, a, 1.5) < 1.5) continue;
        this.fet('puf');
        this.place(w, me.x + Math.sin(a) * 1.5, me.y + 0.7, me.z + Math.cos(a) * 1.5, a + Math.PI);
        this.fet('puf');
        this.stuck = 0;
        return;
      }
    if (this.stuck > 15) this.treu();
  }

  private face(x: number, z: number, dt: number) {
    this.yaw += turn(this.yaw, Math.atan2(x - this.body.x, z - this.body.z)) * damp(9, dt);
  }
  private stop(dt: number) {
    const k = 1 - damp(14, dt);
    this.body.vx *= k;
    this.body.vz *= k;
  }
  private jump(h: number) {
    this.body.vy = Math.sqrt(2 * G * h);
    this.body.grounded = false;
    this.fet('salta');
  }
  /** Runs towards a point. Returns the distance. */
  private go(w: PhysicsWorld, x: number, z: number, dt: number, stop: number): number {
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
    const v = Math.min(FAST, 1.2 + d * 2.6);
    // it never runs off a cliff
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
  private fall(w: PhysicsWorld, dt: number) {
    const b = this.body;
    if (!b.grounded) b.vy = Math.max(-20, b.vy - G * dt);
    w.step(b, dt);
  }
  private roll(w: PhysicsWorld, dt: number) {
    const o = this.ball;
    if (o.held) return;
    o.vy -= 14 * dt;
    const sp = hyp(o.vx, o.vz);
    if ((o.left -= sp * dt) < 0) o.vx = o.vz = 0;
    o.x += o.vx * dt;
    o.z += o.vz * dt;
    o.y += o.vy * dt;
    const g = w.support(o.x, o.z, o.y + 0.5, 0.05).y;
    if (o.y > g || o.vy > 0) return;
    o.y = g;
    if (o.vy < -1.2) {
      this.onFet?.('bot', o.x, o.y, o.z);
      o.vy *= -0.52;
      o.vx *= 0.7;
      o.vz *= 0.7;
    } else {
      const k = 1 - damp(2.2, dt);
      o.vy = 0;
      o.vx *= k;
      o.vz *= k;
    }
  }
}
