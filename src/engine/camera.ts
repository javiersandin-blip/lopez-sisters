import * as THREE from 'three';
import { angleDelta, clamp, damp } from './math.ts';
import type { PhysicsWorld } from './physics.ts';

/** metres that feel comfortable behind the runner, and the extra angles tried to get them */
const ROOMY = 3.4;
const LIFTS = [0.25, 0.5, 0.75, 0.95];
/** metres that the camera also climbs for each of those radians, to clear what touches the back */
const RISE = 1.5;

/** Third-person camera: free orbit, gentle auto-follow and collision with the world. */
export class FollowCamera {
  readonly cam: THREE.PerspectiveCamera;
  yaw = Math.PI;
  pitch = 0.3;
  dist = 6;
  private cur = 6;
  private readonly look = new THREE.Vector3();
  private idle = 9;
  private shakeK = 0;
  /** pending turn, spread over a few frames so that a jumpy finger does not shake the picture */
  private inX = 0;
  private inY = 0;
  /** looks a little ahead of the runner */
  private leadX = 0;
  private leadZ = 0;
  /** seconds to wait before moving back after something was in the way */
  private wait = 0;
  /** extra height to look over what is right behind the runner */
  private lift = 0;
  /** reduce automatic motion */
  calm = false;
  /** seen from above over an open area: no collision */
  over = false;
  /** inside a house without its front: always seen from there (+z), never through a wall */
  casa: { x: number; hw: number } | null = null;

  /** lowest and highest place for the camera: over the sea, or between the bottom and the surface */
  minim = 0.35;
  maxim = Infinity;
  /** 0..1 widens the lens a little with the speed of a kart */
  rush = 0;
  fov = 52;
  private rushK = 0;

  constructor(aspect: number) {
    this.cam = new THREE.PerspectiveCamera(52, aspect, 0.12, 620);
  }

  snap(x: number, y: number, z: number, yaw: number) {
    this.look.set(x, y + 1.1, z);
    this.yaw = yaw;
    this.pitch = 0.3;
    this.cur = this.dist;
    this.inX = this.inY = this.leadX = this.leadZ = this.wait = this.lift = 0;
  }

  shake(k: number) {
    if (!this.calm) this.shakeK = Math.max(this.shakeK, k);
  }

  /** How far back the camera can go at this height before something is in the way. */
  private room(w: PhysicsWorld, pitch: number, rise: number): number {
    const cp = Math.cos(pitch);
    const dx = Math.sin(this.yaw) * cp;
    const dy = Math.sin(pitch);
    const dz = Math.cos(this.yaw) * cp;
    const L = this.look;
    for (let h = 0.4; h < rise + 0.3; h += 0.3) if (w.blocked(L.x, L.y + Math.min(h, rise), L.z, 0.2)) return 0;
    return Math.max(1.1, w.clear(L.x, L.y + rise, L.z, dx, dy, dz, this.dist, 0.24));
  }

  update(dt: number, w: PhysicsWorld, p: { x: number; y: number; z: number; h: number; grounded: boolean; speed: number; yaw: number; vx: number; vz: number; follow: number }, lookX: number, lookY: number, t: number) {
    if (Math.abs(lookX) + Math.abs(lookY) > 0.0005) this.idle = 0;
    else this.idle += dt;
    this.inX += lookX;
    this.inY += lookY;
    const ki = damp(34, dt);
    this.yaw -= this.inX * ki;
    this.pitch = clamp(this.pitch + this.inY * ki, -0.18, 1.15);
    this.inX -= this.inX * ki;
    this.inY -= this.inY * ki;
    const casa = this.casa;
    if (casa) {
      const a = angleDelta(0, this.yaw);
      this.yaw += (clamp(a, -0.5, 0.5) - a) * damp(7, dt);
      this.pitch += (clamp(this.pitch, 0.08, 0.5) - this.pitch) * damp(7, dt);
    } else if (this.idle > 1.1 && p.speed > 1.2) {
      // drift behind the runner; never fight somebody running towards the camera
      const d = angleDelta(this.yaw, p.yaw + Math.PI);
      const side = Math.sin(d);
      const k = Math.min(1, (this.idle - 1.1) / 1.5) * (Math.abs(d) > 2.5 ? 0.15 : 1);
      this.yaw += side * p.follow * k * dt * Math.min(1, p.speed / 5);
      this.pitch += (0.32 - this.pitch) * damp(0.5, dt);
    }
    const lead = this.calm || this.over || casa ? 0 : 0.15;
    const kl = damp(2.4, dt);
    this.leadX += (p.vx * lead - this.leadX) * kl;
    this.leadZ += (p.vz * lead - this.leadZ) * kl;
    const kx = damp(13, dt);
    // vertical follow is lazy while jumping so that the horizon stays steady
    // and strict when the camera is close, or the head would leave the picture
    const near = clamp((3.6 - this.cur) / 2, 0, 1) * 12;
    const ky = damp(Math.max(near, p.grounded ? 8 : Math.abs(p.y + 1 - this.look.y) > 1.6 ? 7 : 2.6), dt);
    // indoors the picture stays centred between the side walls
    const cx = casa ? casa.x + clamp(p.x - casa.x, -casa.hw, casa.hw) * 0.55 : p.x;
    this.look.x += (cx + this.leadX - this.look.x) * (casa ? damp(6, dt) : kx);
    this.look.z += (p.z + this.leadZ - this.look.z) * kx;
    this.look.y += (p.y + p.h * 0.86 - this.look.y) * ky;

    // something right behind (the van, a wall): looks over it instead of ending against the back of the head
    let up = 0;
    if (!this.over && !casa) {
      let best = this.room(w, this.pitch, 0);
      for (const e of LIFTS) {
        if (best >= ROOMY) break;
        const f = this.room(w, Math.min(1.35, this.pitch + e), e * RISE);
        if (f > best + 0.4) {
          best = f;
          up = e;
        }
      }
    }
    if (up > this.lift) this.lift += (up - this.lift) * damp(10, dt);
    else if (this.wait <= 0) this.lift += (up - this.lift) * damp(1.8, dt);
    const pitch = Math.min(1.35, this.pitch + this.lift);
    const cp = Math.cos(pitch);
    const dx = Math.sin(this.yaw) * cp;
    const dy = Math.sin(pitch);
    const dz = Math.cos(this.yaw) * cp;
    const L = this.look;
    const rise = this.lift * RISE;
    const free = this.over || casa ? this.dist : Math.max(1.1, this.room(w, pitch, rise));
    // comes closer at once, but waits a moment before going back: no pumping between trees
    if (free < this.cur - 0.05 || up > this.lift - 0.05 && up > 0) this.wait = 0.45;
    else this.wait -= dt;
    if (free < this.cur) this.cur += (free - this.cur) * damp(18, dt);
    else if (this.wait <= 0) this.cur += (free - this.cur) * damp(2.6, dt);
    this.shakeK *= Math.exp(-7 * dt);
    const sh = this.shakeK * 0.12;
    const c = this.cam;
    this.rushK += ((this.calm ? 0 : this.rush) - this.rushK) * damp(4, dt);
    const fov = this.fov + this.rushK * 11;
    if (Math.abs(c.fov - fov) > 0.02) {
      c.fov = fov;
      c.updateProjectionMatrix();
    }
    c.position.set(L.x + dx * this.cur + Math.sin(t * 61) * sh, Math.max(this.minim, Math.min(this.maxim, L.y + rise + dy * this.cur + Math.sin(t * 73) * sh)), L.z + dz * this.cur);
    c.lookAt(L);
  }
}
