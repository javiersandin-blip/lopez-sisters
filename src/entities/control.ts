/** Movement of both sisters. Player, companion and test robot all use this same code. */
import { damp, hyp } from '../engine/math.ts';
import { makeBody, SEA, type Body, type PhysicsWorld, type Solid } from '../engine/physics.ts';

export type Sis = 'mar' | 'mir';
export const other = (s: Sis): Sis => (s === 'mar' ? 'mir' : 'mar');

export interface Tuning {
  speed: number;
  jump: number;
  /** second jump speed, 0 = none */
  double: number;
  /** fall speed while floating or gliding */
  fall: number;
  /** seconds of float, Infinity = glide */
  float: number;
  height: number;
}
export const TUNING: Record<Sis, Tuning> = {
  // Martina: forgiving, slow falls inside her bubble
  mar: { speed: 5.3, jump: 9.7, double: 0, fall: 1.35, float: 2.4, height: 1.05 },
  // Mireia: faster, double jump, glides with her hat
  mir: { speed: 6.5, jump: 9.9, double: 9.2, fall: 2.1, float: Infinity, height: 1.4 },
};
const GRAVITY = 24;
const COYOTE = 0.16;
const BUFFER = 0.17;
/** Metres that a short jump is forgiven, by level of help. */
const LEDGE = [0.22, 0.4, 0.58];

export interface Command {
  /** wanted direction in world space, length 0..1 */
  mx: number;
  mz: number;
  jump: boolean;
  hold: boolean;
  /** dive straight down */
  pound?: boolean;
}

export type MoveEvent = 'cop' | 'gira' | 'picat' | 'ledge' | 'jump' | 'double' | 'land' | 'bounce' | 'float' | 'splash' | 'hook' | 'step' | 'frena';

export class Mover {
  readonly body: Body;
  readonly sis: Sis;
  t: Tuning;
  /** on a horse: no bubble, no hat, no diving */
  munta = false;
  yaw = 0;
  floating = false;
  floatLeft = 0;
  jumps = 0;
  coyote = 0;
  buffer = 0;
  /** seconds in the air */
  air = 0;
  speed = 0;
  landSpeed = 0;
  /** grapple target */
  hook: { x: number; y: number; z: number } | null = null;
  safe = { x: 0, y: 0, z: 0 };
  private safeT = 0;
  private stepD = 0;
  private skid = 0;
  private bounced = false;
  private lifted = false;
  /** 0 = no, above = seconds of dive */
  pounding = 0;
  /** metres of floor below, enough to dive */
  high(w: PhysicsWorld) {
    const b = this.body;
    return !this.munta && !b.grounded && !this.hook && !this.pounding && b.y - w.support(b.x, b.z, b.y).y > 0.7;
  }
  /** 0..2: longer float, later jumps and a push over the edges. See ajuda.ts. */
  help = 0;
  frozen = false;
  /** the companion runs a little faster when left behind */
  boost = 1;
  /** sweets: how much higher she jumps, and top speed of the fall when she is light (0 = as always) */
  salt = 1;
  ploma = 0;
  onEvent: ((e: MoveEvent, power: number, solid: Solid | null) => void) | null = null;

  constructor(sis: Sis) {
    this.sis = sis;
    this.t = TUNING[sis];
    this.body = makeBody(0.3, this.t.height);
  }

  /** Gets on (numbers of the animal) or off (null). */
  ride(t: Tuning | null) {
    this.munta = !!t;
    this.t = t ?? TUNING[this.sis];
    this.body.h = this.t.height;
    this.body.r = t ? 0.4 : 0.3;
    this.floating = false;
    this.pounding = 0;
    this.hook = null;
    this.boost = 1;
  }
  place(x: number, y: number, z: number, yaw = this.yaw) {
    const b = this.body;
    b.x = x;
    b.y = y;
    b.z = z;
    b.vx = b.vy = b.vz = 0;
    b.grounded = false;
    b.ground = null;
    this.yaw = yaw;
    this.hook = null;
    this.floating = false;
    this.pounding = 0;
    this.safe.x = x;
    this.safe.y = y;
    this.safe.z = z;
  }

  update(w: PhysicsWorld, c: Command, dt: number) {
    const b = this.body;
    const t = this.t;
    if (this.frozen) return;

    if (this.hook) {
      const dx = this.hook.x - b.x;
      const dy = this.hook.y - b.y - b.h * 0.8;
      const dz = this.hook.z - b.z;
      const d = hyp(dx, dy, dz);
      if (d < 0.9) {
        // released upwards, ready to double jump or glide
        this.hook = null;
        b.vy = 10.2;
        const k = hyp(dx, dz) || 1;
        b.vx = (dx / k) * t.speed;
        b.vz = (dz / k) * t.speed;
        this.jumps = 1;
        this.bounced = true;
      } else {
        const v = 17;
        b.vx = (dx / d) * v;
        b.vy = (dy / d) * v;
        b.vz = (dz / d) * v;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.grounded = false;
        b.ground = null;
        this.yaw = Math.atan2(dx, dz);
        this.air += dt;
        return;
      }
    }

    const swim = b.swimming;
    const max = t.speed * this.boost * (swim ? 0.62 : 1);
    if (c.pound && this.high(w)) {
      this.pounding = 1e-3;
      this.onEvent?.('gira', 1, null);
    }
    const dive = this.pounding > 0;
    if (dive) this.pounding += dt;
    const wx = dive ? 0 : c.mx * max;
    const wz = dive ? 0 : c.mz * max;
    const accel = b.grounded ? (c.mx || c.mz ? 11 : 15) : 5.5;
    const k = damp(accel, dt);
    b.vx += (wx - b.vx) * k;
    b.vz += (wz - b.vz) * k;

    const coyote = COYOTE + this.help * 0.05;
    const float = t.float * (1 + this.help * 0.3);
    this.coyote = b.grounded ? coyote : this.coyote - dt;
    this.buffer = c.jump ? BUFFER : this.buffer - dt;
    if (b.grounded) {
      this.lifted = false;
      this.jumps = 0;
      this.floatLeft = float;
      this.bounced = false;
    }

    if (this.buffer > 0 && !dive) {
      if (this.coyote > 0) {
        b.vy = t.jump * this.salt;
        b.grounded = false;
        this.jumps = 1;
        this.coyote = 0;
        this.buffer = 0;
        this.onEvent?.('jump', 1, null);
      } else if (t.double && this.jumps < 2 && c.jump) {
        b.vy = Math.max(b.vy * 0.4, 0) + t.double * this.salt;
        this.jumps = 2;
        this.buffer = 0;
        this.onEvent?.('double', 1, null);
      }
    }

    // gravity: short hop when the button is released early
    const rising = b.vy > 0;
    let g = GRAVITY * (rising ? (c.hold || this.bounced ? 1 : 1.9) : 1.25);
    const canFloat = !dive && !b.grounded && !rising && c.hold && this.floatLeft > 0 && this.air > 0.18;
    if (canFloat && !this.floating) this.onEvent?.('float', 1, null);
    this.floating = canFloat;
    if (canFloat) {
      this.floatLeft -= dt;
      g = GRAVITY * 0.5;
      if (b.vy < -t.fall) b.vy += (-t.fall - b.vy) * damp(12, dt);
    }
    if (!b.grounded) {
      b.vy -= g * dt;
      if (canFloat && b.vy < -t.fall) b.vy = Math.max(b.vy, -t.fall - 0.4);
      b.vy = Math.max(b.vy, this.ploma && !dive ? -this.ploma : -26);
    }

    // a short pause turning in the air, then straight down. Martina drops softer, inside her bubble
    if (dive) b.vy = this.pounding < 0.2 ? 0.6 : this.sis === 'mar' ? -14 : -21;

    const wasGround = b.grounded;
    const wasSwim = swim;
    const vy = b.vy;
    w.step(b, dt);
    if (b.head) this.onEvent?.('cop', 1, b.head);

    if (b.grounded) {
      const hard = dive && !b.swimming;
      this.pounding = 0;
      if (hard) this.onEvent?.('picat', 1, b.ground);
      else if (this.air > 0.12) {
        this.landSpeed = -vy;
        if (b.swimming && !wasSwim) this.onEvent?.('splash', Math.min(1, -vy / 14), null);
        else this.onEvent?.('land', Math.min(1, -vy / 14), b.ground);
      }
      const s = b.ground;
      if (s && s.bounce > 0) {
        // diving onto a mushroom throws her a bit higher
        b.vy = Math.sqrt(2 * GRAVITY * s.bounce * (hard ? 1.35 : 1));
        b.grounded = false;
        b.ground = null;
        this.jumps = 1;
        this.bounced = true;
        this.floatLeft = float;
        s.hit = 0;
        this.onEvent?.('bounce', 1, s);
      }
      this.air = 0;
      this.safeT += dt;
      if (this.safeT > 0.25 && !b.swimming && (!s || !s.dynamic) && this.solidAround(w)) {
        this.safeT = 0;
        this.safe.x = b.x;
        this.safe.y = b.y;
        this.safe.z = b.z;
      }
    } else {
      this.air += dt;
      if (wasGround && b.vy <= 0) this.coyote = coyote;
      // almost there: a small hop over the edge instead of a fall
      const push = hyp(c.mx, c.mz);
      if (!this.lifted && push > 0.35 && b.vy < 1.5 && this.air > 0.2) {
        const top = w.ledge(b, c.mx / push, c.mz / push, LEDGE[this.help]!);
        if (top !== null) {
          this.lifted = true;
          b.vy = Math.sqrt(2 * GRAVITY * (c.hold ? 1 : 1.9) * (top - b.y + 0.14));
          this.onEvent?.('ledge', 1, null);
        }
      }
    }

    this.speed = hyp(b.vx, b.vz);
    // letting go, or turning back, at full speed: her shoes slide
    this.skid -= dt;
    if (b.grounded && !b.swimming && !this.munta && this.skid < 0 && this.speed > t.speed * 0.72 && (c.mx * b.vx + c.mz * b.vz) / this.speed < 0.05) {
      this.skid = 0.5;
      this.onEvent?.('frena', 1, b.ground);
    }
    if (b.grounded && this.speed > 0.8) {
      this.stepD += this.speed * dt;
      if (this.stepD > (this.munta ? 1.15 : this.sis === 'mar' ? 0.75 : 1.0)) {
        this.stepD = 0;
        this.onEvent?.('step', 1, b.ground);
      }
    }
    if (hyp(c.mx, c.mz) > 0.1) {
      const want = Math.atan2(c.mx, c.mz);
      let d = (want - this.yaw) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      this.yaw += d * damp(b.grounded ? 14 : 8, dt);
    }
  }

  private solidAround(w: PhysicsWorld) {
    const b = this.body;
    for (let i = 0; i < 4; i++) {
      const s = w.support(b.x + (i === 0 ? 0.6 : i === 1 ? -0.6 : 0), b.z + (i === 2 ? 0.6 : i === 3 ? -0.6 : 0), b.y + 0.5, 0.05);
      if (s.y < b.y - 0.8 || s.water) return false;
    }
    return true;
  }

  /** Fell into the void between the islands. */
  get lost() {
    const b = this.body;
    return b.x > 42 && b.z > -46 && b.y < SEA + 0.6;
  }
}
