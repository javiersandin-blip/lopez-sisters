import { hyp } from './math.ts';
/**
 * Kinematic physics for a platformer.
 *
 * The world is a height field plus "prisms": boxes (rotated about Y) and cylinders with a flat or
 * sloped top. A body is an upright cylinder whose origin is at its feet. This is far cheaper than a
 * general engine, never jitters, and runs unchanged in Node, so routes can be tested without a GPU.
 */
export interface Solid {
  shape: 'box' | 'cyl';
  x: number;
  z: number;
  /** half extents (box) or radius in hw (cylinder) */
  hw: number;
  hd: number;
  cos: number;
  sin: number;
  y0: number;
  /** top at the centre */
  y1: number;
  /** slope of the top, in metres per metre along local x / z */
  sx: number;
  sz: number;
  /** can be entered from below and from the sides; only its top collides */
  oneWay: boolean;
  bounce: number;
  active: boolean;
  /** surface used for footsteps and prints */
  surf: Surface;
  tag: string;
  /** ignored by the camera */
  thin: boolean;
  /** displacement during the current step, set by whoever moves it */
  dx: number;
  dy: number;
  dz: number;
  dyaw: number;
  dynamic: boolean;
  /** time since something bounced / stood on it, for visuals */
  hit: number;
}
export type Surface = 'sorra' | 'herba' | 'fusta' | 'pedra' | 'neu' | 'nuvol' | 'metall';

export interface Body {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  h: number;
  grounded: boolean;
  ground: Solid | null;
  swimming: boolean;
  /** solid pushed horizontally this step, if any */
  touching: Solid | null;
  touchNx: number;
  touchNz: number;
  /** solid that stopped her in this step */
  wall: Solid | null;
  /** solid hit with the head in this step */
  head: Solid | null;
}
/** Pavement with its own height: see worlds/roads.ts. */
export interface Pavement {
  readonly solid: Solid;
  /** height of the pavement; y tells which floor when one road crosses over another */
  top(x: number, z: number, y?: number): number;
}

export const SEA = 0;
export const SWIM_DEPTH = 0.62;
const STEP = 0.38;
const CELL = 8;

export function makeSolid(p: Partial<Solid> & { x: number; z: number; y1: number }, yaw = 0): Solid {
  return {
    shape: 'box', hw: 1, hd: 1, cos: Math.cos(yaw), sin: Math.sin(yaw), y0: p.y1 - 1, sx: 0, sz: 0,
    oneWay: false, bounce: 0, active: true, surf: 'pedra', tag: '', thin: false,
    dx: 0, dy: 0, dz: 0, dyaw: 0, dynamic: false, hit: 99, ...p,
  };
}

export function makeBody(r: number, h: number): Body {
  return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r, h, grounded: false, ground: null, swimming: false, touching: null, touchNx: 0, touchNz: 0, wall: null, head: null };
}

export interface Ground {
  heightAt(x: number, z: number): number;
}

export class PhysicsWorld {
  readonly solids: Solid[] = [];
  readonly roads: Pavement[] = [];
  private readonly dyn: Solid[] = [];
  private readonly cells = new Map<number, Solid[]>();
  private readonly near: Solid[] = [];
  private readonly sup: { y: number; solid: Solid | null; water: boolean } = { y: 0, solid: null, water: false };
  readonly terrain: Ground;
  /** the playable part of the world */
  readonly bound = { x0: -345, x1: 122, z0: -122, z1: 122 };

  constructor(terrain: Ground) {
    this.terrain = terrain;
  }

  add(s: Solid): Solid {
    this.solids.push(s);
    if (s.dynamic) {
      this.dyn.push(s);
      return s;
    }
    const e = s.shape === 'cyl' ? s.hw : hyp(s.hw, s.hd);
    for (let i = Math.floor((s.x - e) / CELL); i <= Math.floor((s.x + e) / CELL); i++)
      for (let j = Math.floor((s.z - e) / CELL); j <= Math.floor((s.z + e) / CELL); j++) {
        const k = (i + 512) * 1024 + j + 512;
        const c = this.cells.get(k);
        if (c) c.push(s);
        else this.cells.set(k, [s]);
      }
    return s;
  }

  /** Solids that may touch a circle. The returned array is reused by the next call. */
  query(x: number, z: number, r: number): Solid[] {
    const out = this.near;
    out.length = 0;
    const i0 = Math.floor((x - r) / CELL);
    const i1 = Math.floor((x + r) / CELL);
    const j0 = Math.floor((z - r) / CELL);
    const j1 = Math.floor((z + r) / CELL);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const c = this.cells.get((i + 512) * 1024 + j + 512);
        if (!c) continue;
        for (const s of c) if (s.active && !out.includes(s)) out.push(s);
      }
    for (const s of this.dyn) {
      if (!s.active) continue;
      const e = (s.shape === 'cyl' ? s.hw : hyp(s.hw, s.hd)) + r;
      if (Math.abs(s.x - x) < e && Math.abs(s.z - z) < e) out.push(s);
    }
    return out;
  }

  /** Height of the highest walkable surface at or below `y`. The result is reused by the next call. */
  support(x: number, z: number, y: number, r = 0.12, ignore: Solid | null = null): { y: number; solid: Solid | null; water: boolean } {
    const t = this.terrain.heightAt(x, z);
    let best = t;
    let solid: Solid | null = null;
    let water = false;
    if (t < SEA - SWIM_DEPTH) {
      best = SEA - SWIM_DEPTH;
      water = true;
    }
    for (const s of this.query(x, z, r)) {
      if (s === ignore || !overlaps(s, x, z, r)) continue;
      const top = topAt(s, x, z);
      if (top <= y && top > best) {
        best = top;
        solid = s;
        water = false;
      }
    }
    for (const p of this.roads) {
      const top = p.top(x, z, y);
      if (top <= y && top > best) {
        best = top;
        solid = p.solid;
        water = false;
      }
    }
    const o = this.sup;
    o.y = best;
    o.solid = solid;
    o.water = water;
    return o;
  }

  /**
   * Edge that a jump has missed by little: the lowest top between the feet and `reach`, in front of
   * the body, with room to stand on it. Returns its height, or null.
   */
  ledge(b: Body, dx: number, dz: number, reach: number): number | null {
    const x = b.x + dx * (b.r + 0.12);
    const z = b.z + dz * (b.r + 0.12);
    let best: number | null = null;
    const list = this.query(x, z, 0.1);
    for (const s of list) {
      if (s.bounce > 0 || !overlaps(s, x, z, 0.1)) continue;
      const top = topAt(s, x, z);
      if (top > b.y + 0.02 && top <= b.y + reach && (best === null || top < best)) best = top;
    }
    if (best === null || this.terrain.heightAt(x, z) > best) return null;
    for (const s of list) if (!s.oneWay && overlaps(s, x, z, 0.1) && s.y0 < best + b.h && topAt(s, x, z) > best + 0.02) return null;
    return best;
  }

  /** Is a point inside something solid? Used by the camera. */
  blocked(x: number, y: number, z: number, r: number): boolean {
    if (this.terrain.heightAt(x, z) > y - r) return true;
    for (const s of this.query(x, z, r)) {
      if (s.thin || y + r < s.y0 || y - r > topAt(s, x, z)) continue;
      if (overlaps(s, x, z, r)) return true;
    }
    return false;
  }

  /**
   * Metres free from a point along a direction (unit vector), up to `max`; for the camera.
   * Looks up the solids around the whole segment only once.
   */
  clear(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number, r: number): number {
    const half = (max * hyp(dx, dz)) / 2 + r;
    const list = this.query(x + (dx * max) / 2, z + (dz * max) / 2, half);
    for (let s = 0.5; s <= max; s += 0.22) {
      const px = x + dx * s;
      const py = y + dy * s;
      const pz = z + dz * s;
      if (this.terrain.heightAt(px, pz) > py - r) return s - 0.3;
      for (let i = 0; i < list.length; i++) {
        const q = list[i]!;
        if (q.thin || py + r < q.y0 || !overlaps(q, px, pz, r) || py - r > topAt(q, px, pz)) continue;
        return s - 0.3;
      }
    }
    return max;
  }

  step(b: Body, dt: number): void {
    b.touching = null;
    b.wall = null;
    b.head = null;
    // carried by a moving platform
    const g = b.ground;
    if (b.grounded && g && g.dynamic && g.active) {
      if (g.dyaw) {
        const ox = b.x - g.x;
        const oz = b.z - g.z;
        const c = Math.cos(g.dyaw);
        const s = Math.sin(g.dyaw);
        b.x = g.x + ox * c + oz * s;
        b.z = g.z - ox * s + oz * c;
      }
      b.x += g.dx;
      b.z += g.dz;
      b.y += g.dy;
    }

    const dist = hyp(b.vx, b.vz) * dt;
    const n = Math.max(1, Math.ceil(dist / (b.r * 0.6)));
    for (let i = 0; i < n; i++) this.slide(b, (b.vx * dt) / n, (b.vz * dt) / n);
    b.x = Math.max(this.bound.x0, Math.min(this.bound.x1, b.x));
    b.z = Math.max(this.bound.z0, Math.min(this.bound.z1, b.z));

    // vertical
    const was = b.grounded;
    const from = b.y;
    let y = b.y + b.vy * dt;
    if (b.vy > 0) {
      for (const s of this.query(b.x, b.z, b.r)) {
        if (s.oneWay || !overlaps(s, b.x, b.z, b.r * 0.7)) continue;
        if (from + b.h <= s.y0 + 0.02 && y + b.h > s.y0) {
          y = s.y0 - b.h;
          b.vy = 0;
          b.head = s;
        }
      }
    }
    // feet may be a little below a rising platform or a slope: look from a step above
    const sup = this.support(b.x, b.z, Math.max(from, y) + (was ? STEP : 0.12), b.r * 0.55);
    b.grounded = false;
    b.ground = null;
    b.swimming = false;
    if (b.vy <= 0 && (y <= sup.y || (was && y - sup.y < STEP))) {
      y = sup.y;
      b.vy = 0;
      b.grounded = true;
      b.ground = sup.solid;
      b.swimming = sup.water;
      if (sup.solid) sup.solid.hit = Math.min(sup.solid.hit, was ? sup.solid.hit : 0);
    } else if (y < sup.y && b.vy > 0) {
      // walking up a steep slope while jumping
      y = Math.max(y, Math.min(sup.y, y + 0.25));
    }
    b.y = y;
  }

  private slide(b: Body, dx: number, dz: number) {
    const x0 = b.x;
    const z0 = b.z;
    const h0 = this.terrain.heightAt(x0, z0);
    b.x += dx;
    b.z += dz;
    // cliffs behave as walls
    const h1 = this.terrain.heightAt(b.x, b.z);
    const d = hyp(dx, dz);
    if (d > 1e-6 && h1 > b.y + 0.02 && h1 - h0 > d * 1.35) {
      const e = 0.3;
      const gx = this.terrain.heightAt(x0 + e, z0) - this.terrain.heightAt(x0 - e, z0);
      const gz = this.terrain.heightAt(x0, z0 + e) - this.terrain.heightAt(x0, z0 - e);
      const gl = hyp(gx, gz) || 1;
      const nx = gx / gl;
      const nz = gz / gl;
      const into = Math.max(0, dx * nx + dz * nz);
      b.x = x0 + dx - nx * into;
      b.z = z0 + dz - nz * into;
      if (this.terrain.heightAt(b.x, b.z) > b.y + STEP) {
        b.x = x0;
        b.z = z0;
      }
    }
    for (let pass = 0; pass < 2; pass++) {
      let moved = false;
      for (const s of this.query(b.x, b.z, b.r)) {
        if (s.oneWay) continue;
        if (b.y >= topAt(s, b.x, b.z) - (b.grounded ? STEP : 0.16) || b.y + b.h <= s.y0) continue;
        if (pushOut(s, b)) {
          moved = true;
          b.wall = s;
        }
      }
      if (!moved) break;
    }
  }
}

export function topAt(s: Solid, x: number, z: number): number {
  if (!s.sx && !s.sz) return s.y1;
  const dx = x - s.x;
  const dz = z - s.z;
  const lx = Math.max(-s.hw, Math.min(s.hw, dx * s.cos - dz * s.sin));
  const lz = Math.max(-s.hd, Math.min(s.hd, dx * s.sin + dz * s.cos));
  return s.y1 + lx * s.sx + lz * s.sz;
}

export function overlaps(s: Solid, x: number, z: number, r: number): boolean {
  const dx = x - s.x;
  const dz = z - s.z;
  if (s.shape === 'cyl') return dx * dx + dz * dz < (s.hw + r) * (s.hw + r);
  const lx = Math.abs(dx * s.cos - dz * s.sin) - s.hw;
  const lz = Math.abs(dx * s.sin + dz * s.cos) - s.hd;
  if (lx > r || lz > r) return false;
  if (lx <= 0 || lz <= 0) return true;
  return lx * lx + lz * lz < r * r;
}

function pushOut(s: Solid, b: Body): boolean {
  const dx = b.x - s.x;
  const dz = b.z - s.z;
  let nx: number;
  let nz: number;
  let pen: number;
  if (s.shape === 'cyl') {
    const d = hyp(dx, dz);
    pen = s.hw + b.r - d;
    if (pen <= 0) return false;
    nx = d > 1e-5 ? dx / d : 1;
    nz = d > 1e-5 ? dz / d : 0;
  } else {
    const lx = dx * s.cos - dz * s.sin;
    const lz = dx * s.sin + dz * s.cos;
    const ex = Math.abs(lx) - s.hw;
    const ez = Math.abs(lz) - s.hd;
    if (ex >= b.r || ez >= b.r) return false;
    let ax = 0;
    let az = 0;
    if (ex > 0 && ez > 0) {
      const d = hyp(ex, ez);
      if (d >= b.r) return false;
      pen = b.r - d;
      ax = (Math.sign(lx) * ex) / d;
      az = (Math.sign(lz) * ez) / d;
    } else if (ex > ez) {
      pen = b.r - ex;
      ax = Math.sign(lx) || 1;
    } else {
      pen = b.r - ez;
      az = Math.sign(lz) || 1;
    }
    nx = ax * s.cos + az * s.sin;
    nz = -ax * s.sin + az * s.cos;
  }
  b.x += nx * pen;
  b.z += nz * pen;
  b.touching = s;
  b.touchNx = nx;
  b.touchNz = nz;
  return true;
}
