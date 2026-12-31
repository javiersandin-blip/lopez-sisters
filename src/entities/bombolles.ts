/** Soap bubbles that drift around the sisters. Touch them, or tap them on the screen, and they pop. */
import * as THREE from 'three';
import type { PhysicsWorld } from '../engine/physics.ts';
import { hyp } from '../engine/math.ts';

const MAX = 30;
interface B { x: number; y: number; z: number; r: number; k: number; vx: number; vz: number; vy: number; p: number; life: number; on: boolean }

export class Bombolles {
  readonly mesh: THREE.InstancedMesh;
  amount = 12;
  private readonly list: B[] = Array.from({ length: MAX }, () => ({ x: 0, y: -50, z: 0, r: 0.2, k: 0, vx: 0, vz: 0, vy: 0, p: 0, life: 0, on: false }));
  private readonly m = new THREE.Matrix4();
  private readonly v = new THREE.Vector3();
  private readonly uT = { value: 0 };
  private wait = 0;
  onPop: ((x: number, y: number, z: number, r: number) => void) | null = null;

  constructor() {
    this.mesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 18, 12),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uT: this.uT },
        vertexShader: `varying vec3 vN, vV; varying float vP; uniform float uT; void main(){
          vP = instanceMatrix[3].x + instanceMatrix[3].z;
          vec3 p = position * (1. + .05 * sin(position.y * 4. + uT * 5. + vP));
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec3 vN, vV; varying float vP; uniform float uT; void main(){
          vec3 n = normalize(vN); float f = pow(1. - max(dot(n, normalize(vV)), 0.), 1.8);
          vec3 c = .62 + .38 * cos(6.28 * (f * 1.1 + n.y * .35 + uT * .1 + vP + vec3(0., .33, .62)));
          float hl = smoothstep(.9, .96, dot(n, normalize(vec3(-.45, .6, .65))));
          gl_FragColor = vec4(mix(c, vec3(1.), hl), (f * .8 + .10 + hl * .85) * smoothstep(1.4, 3.4, length(vV)));
          #include <colorspace_fragment>
        }`,
      }),
      MAX,
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.count = 0;
  }

  clear() {
    for (const b of this.list) b.on = false;
  }

  update(dt: number, t: number, w: PhysicsWorld, me: { x: number; y: number; z: number; h: number }) {
    this.uT.value = t;
    this.wait -= dt;
    let n = 0;
    let alive = 0;
    const cy = me.y + me.h * 0.55;
    for (const b of this.list) {
      if (!b.on) {
        if (this.wait > 0 || alive >= this.amount) continue;
        this.wait = 0.35;
        const a = Math.random() * 6.283;
        const d = 3.5 + Math.random() * 9;
        b.x = me.x + Math.sin(a) * d;
        b.z = me.z + Math.cos(a) * d;
        const g = w.support(b.x, b.z, me.y + 4).y;
        if (Math.abs(g - me.y) > 5) continue;
        b.y = Math.max(g, 0) + 0.7 + Math.random() * 1.5;
        b.r = 0.14 + Math.random() * 0.2;
        b.vx = (Math.random() - 0.5) * 0.7;
        b.vz = (Math.random() - 0.5) * 0.7;
        b.vy = 0.04 + Math.random() * 0.1;
        b.p = Math.random() * 6;
        b.life = 14 + Math.random() * 12;
        b.k = 0;
        b.on = true;
      }
      alive++;
      b.k = Math.min(1, b.k + dt * 1.6);
      b.life -= dt;
      b.x += (b.vx + Math.sin(t * 0.8 + b.p) * 0.25) * dt;
      b.z += (b.vz + Math.cos(t * 0.7 + b.p) * 0.25) * dt;
      b.y += (b.vy + Math.sin(t * 1.3 + b.p) * 0.12) * dt;
      const dx = b.x - me.x;
      const dz = b.z - me.z;
      const far = dx * dx + dz * dz;
      if (far < (b.r + 0.42) ** 2 && Math.abs(b.y - cy) < me.h * 0.55 + b.r) {
        this.pop(b);
        continue;
      }
      if (b.life < 0 || far > 26 * 26) {
        b.on = false;
        continue;
      }
      const s = b.r * b.k * (b.life < 0.5 ? b.life * 2 : 1);
      this.m.makeScale(s, s, s).setPosition(b.x, b.y, b.z);
      this.mesh.setMatrixAt(n++, this.m);
    }
    this.mesh.count = n;
    if (n) this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** A bunch of bubbles from one point. */
  party(x: number, y: number, z: number, n = 14) {
    // free ones first; if there are not enough, some that were already flying
    for (const b of [...this.list.filter((q) => !q.on), ...this.list.filter((q) => q.on)]) {
      if (n <= 0) return;
      n--;
      Object.assign(b, { x: x + (Math.random() - 0.5) * 1.6, y: y + Math.random() * 0.8, z: z + (Math.random() - 0.5) * 1.6, r: 0.15 + Math.random() * 0.18, k: 0, vx: (Math.random() - 0.5) * 1.6, vz: (Math.random() - 0.5) * 1.6, vy: -0.05 + Math.random() * 0.1, p: Math.random() * 6, life: 9, on: true });
    }
  }
  private pop(b: B) {
    b.on = false;
    this.onPop?.(b.x, b.y, b.z, b.r);
  }

  /** The closest one that something small can reach from the ground, for the kitten. */
  hunt(x: number, y: number, z: number, reach: number): B | null {
    let best: B | null = null;
    let bd = reach;
    for (const b of this.list) {
      if (!b.on || b.y > y + 2.1 || b.y < y - 0.3) continue;
      const d = hyp(b.x - x, b.z - z);
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
    return best;
  }

  /** Pops everything inside a circle around a point. */
  burst(x: number, y: number, z: number, r: number) {
    for (const b of this.list) if (b.on && hyp(b.x - x, b.y - y, b.z - z) < r) this.pop(b);
  }
  /** Finger on the screen: generous, the closest one within a fingertip. */
  tap(px: number, py: number, w: number, h: number, cam: THREE.Camera): boolean {
    let best: B | null = null;
    let bd = 62;
    for (const b of this.list) {
      if (!b.on) continue;
      const v = this.v.set(b.x, b.y, b.z).project(cam);
      if (v.z > 1) continue;
      const d = hyp(((v.x + 1) / 2) * w - px, ((1 - v.y) / 2) * h - py);
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
    if (best) this.pop(best);
    return !!best;
  }
}
