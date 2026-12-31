/** Look of a kart. One mesh for the body, and the wheels of all karts in one more. */
import * as THREE from 'three';
import { merge, type Assets } from '../engine/assets.ts';
import { angleDelta, clamp, damp } from '../engine/math.ts';
import type { Tema } from '../worlds/roads.ts';
import type { Kart } from './kart.ts';

const WHEELS: [number, number, number, number][] = [[0.55, 0.27, 0.62, 0.92], [-0.55, 0.27, 0.62, 0.92], [0.6, 0.31, -0.6, 1.08], [-0.6, 0.31, -0.6, 1.08]];
/** Height of the seat over the ground, and how far back it is. */
export const SEAT = { y: 0.5, z: -0.2 };
/** Second seat of the karts for driving around. */
export const REAR = { y: 0.62, z: -0.82 };

/** The pieces come from tools/blender/karts.py; the white ones take the colours of the driver. */
function body(assets: Assets, tema: Tema, main: string, accent: string, two: boolean): THREE.BufferGeometry {
  const theme = tema === 'nuvol' ? 'illes' : tema;
  const tint = (name: string, hex: string) => {
    const g = assets.get(name).toy.clone();
    const c = new THREE.Color(hex);
    const a = g.getAttribute('color');
    for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b);
    return g;
  };
  const l = [tint('kart_main', main), tint(two ? 'kart_accent_dos' : 'kart_accent_u', accent), assets.get('kart_nucli').toy, assets.get(`kart_${theme}`).toy];
  if (two) l.push(assets.get('kart_dos').toy);
  else if (theme !== 'neu') l.push(assets.get(`kart_${theme}_u`).toy);
  return merge(l);
}

export class KartView {
  readonly root = new THREE.Group();
  /** leans with the bends; drivers sit on it */
  readonly tilt = new THREE.Group();
  readonly body: THREE.Mesh;
  readonly shield: THREE.Mesh;
  private roll = 0;
  private bounce = 0;
  private bounceV = 0;
  private wasAir = 0;
  private turn = 0;
  private t = 0;

  constructor(geometry: THREE.BufferGeometry, toy: THREE.Material, shield: { g: THREE.BufferGeometry; m: THREE.Material }) {
    this.root.rotation.order = 'YXZ';
    this.body = new THREE.Mesh(geometry, toy);
    this.body.castShadow = this.body.receiveShadow = true;
    this.shield = new THREE.Mesh(shield.g, shield.m);
    this.shield.position.y = 0.75;
    this.shield.renderOrder = 6;
    this.shield.visible = false;
    this.tilt.add(this.body, this.shield);
    this.root.add(this.tilt);
  }
  /** Turns once in the air after pressing jump on a ramp. */
  update(k: Kart, dt: number) {
    this.t += dt;
    const b = k.body;
    const slip = angleDelta(k.dir, k.yaw);
    this.root.position.set(b.x, b.y + (b.swimming ? Math.sin(this.t * 2.4) * 0.05 - 0.12 : 0), b.z);
    const want = k.drift ? k.drift * 0.32 : 0;
    this.turn += (want - this.turn) * damp(9, dt);
    this.root.rotation.set(k.pitch, k.yaw - this.turn - clamp(slip, -0.3, 0.3) * 0.3 + (k.trick ? Math.min(1, (k.trick - 1) * 2.4) * Math.PI * 2 : 0), 0);
    this.roll += (clamp(k.steer * Math.abs(k.v) * 0.011, -0.16, 0.16) - this.roll) * damp(9, dt);
    this.tilt.rotation.z = this.roll;
    // springs
    if (this.wasAir > 0.2 && b.grounded) this.bounceV -= 2.6;
    this.wasAir = k.air;
    this.bounceV += (-this.bounce * 210 - this.bounceV * 13) * dt;
    this.bounce += this.bounceV * dt;
    this.tilt.position.y = clamp(this.bounce, -0.14, 0.14) + (Math.abs(k.v) > 1 ? Math.sin(this.t * 47) * 0.006 : 0);
    this.shield.visible = k.shield > 0 && (k.shield > 1.5 || Math.sin(k.shield * 22) > 0);
    if (this.shield.visible) this.shield.scale.setScalar(1 + Math.sin(this.t * 6) * 0.03);
  }
}

/** Builds karts and draws all their wheels at once. */
export class Garatge {
  readonly wheels: THREE.InstancedMesh;
  private readonly cache = new Map<string, THREE.BufferGeometry>();
  private readonly shield = {
    g: new THREE.SphereGeometry(1.35, 24, 16),
    m: new THREE.MeshPhysicalMaterial({ color: '#bfefff', transparent: true, opacity: 0.26, roughness: 0.05, depthWrite: false }),
  };
  private readonly toy: THREE.Material;
  private readonly m = new THREE.Matrix4();
  private readonly l = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private n = 0;

  private readonly assets: Assets;

  constructor(assets: Assets, toy: THREE.Material, many: THREE.Material, depth: THREE.Material, max = 32) {
    this.assets = assets;
    this.toy = toy;
    this.wheels = new THREE.InstancedMesh(assets.get('kart_roda').toy, many, max);
    this.wheels.frustumCulled = false;
    this.wheels.castShadow = true;
    this.wheels.customDepthMaterial = depth;
    this.wheels.count = 0;
  }
  private geometry(tema: Tema, main: string, accent: string, two: boolean) {
    const k = tema + main + accent + two;
    let g = this.cache.get(k);
    if (!g) this.cache.set(k, (g = body(this.assets, tema, main, accent, two)));
    return g;
  }
  private readonly mist = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.36, roughness: 0.5, depthWrite: false });
  make(tema: Tema, main: string, accent: string, two = false, ghost = false) {
    const v = new KartView(this.geometry(tema, main, accent, two), ghost ? this.mist : this.toy, this.shield);
    if (ghost) v.body.castShadow = v.body.receiveShadow = false;
    return v;
  }
  begin() {
    this.n = 0;
  }
  draw(v: KartView, k: Kart) {
    v.root.updateMatrix();
    v.root.matrixWorld.copy(v.root.matrix);
    for (let i = 0; i < WHEELS.length; i++) {
      const w = WHEELS[i];
      const s = w[3];
      this.e.set(k.spin / s, i < 2 ? -k.steer * 0.42 : 0, 0);
      this.l.compose(this.p.set(w[0], w[1], w[2]), this.q.setFromEuler(this.e), this.s.setScalar(s));
      this.wheels.setMatrixAt(this.n++, this.m.multiplyMatrices(v.root.matrixWorld, this.l));
    }
  }
  end() {
    this.wheels.count = this.n;
    this.wheels.visible = this.n > 0;
    if (this.n) this.wheels.instanceMatrix.needsUpdate = true;
  }
}
