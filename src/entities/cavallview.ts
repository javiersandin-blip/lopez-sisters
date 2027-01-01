/** Picture of the horse and the pony: body, neck with head, tail and four legs with their knee. Joints as in tools/blender/cavalls.py. */
import * as THREE from 'three';
import { damp } from '../engine/math.ts';
import type { WorldView } from '../worlds/build.ts';
import type { Cavall } from './cavalls.ts';
import type { Sis } from './control.ts';

const MIDES = { mir: { n: 'cavall', h: 0.8, l: 0.52, r: 0.245, g: 0.135, pas: 2.5 }, uni: { n: 'uni', h: 0.62, l: 0.43, r: 0.225, g: 0.125, pas: 2.1 }, mar: { n: 'poni', h: 0.46, l: 0.37, r: 0.215, g: 0.12, pas: 1.75 } } as const;

export class CavallView {
  readonly root = new THREE.Group();
  /** the rider sits here */
  readonly sella = new THREE.Group();
  readonly seient: number;
  readonly enrere = 0;
  readonly pedal = null;
  private readonly tors = new THREE.Group();
  private readonly cap: THREE.Object3D;
  private readonly cua: THREE.Object3D;
  private readonly potes: { a: THREE.Object3D; b: THREE.Object3D }[] = [];
  private readonly pas: number;
  private phase = 0;
  private air = 0;
  private menja = 0;
  private readonly p0: number;

  constructor(view: WorldView, sis: Sis | 'uni') {
    const m = MIDES[sis];
    this.pas = m.pas;
    this.p0 = sis === 'mar' ? 2 : 0;
    const zc = m.h + m.r * 0.55;
    this.seient = zc + m.r + 0.075;
    const part = (p: string, on: THREE.Object3D, x: number, y: number, z: number, shadow = true) => {
      const g = view.mesh(`${m.n}_${p}`, { shadow });
      g.position.set(x, y, z);
      on.add(g);
      return g;
    };
    part('cos', this.tors, 0, 0, 0);
    this.cap = part('cap', this.tors, 0, zc + m.r * 0.5, m.l * 0.84);
    this.cua = part('cua', this.tors, 0, zc + m.r * 0.6, -m.l * 0.62 - m.r * 0.92, false);
    for (const [x, z] of [[1, 0.7], [-1, 0.7], [1, -0.72], [-1, -0.72]] as const) {
      const a = part('pota', this.root, x * m.g, m.h, z * m.l);
      this.potes.push({ a, b: part('canya', a, 0, -m.h * 0.5, 0, false) });
    }
    this.tors.add(this.sella);
    this.root.add(this.tors);
  }

  update(c: Cavall, muntat: boolean, lluny: number, dt: number, t: number) {
    this.root.visible = lluny < 55;
    if (!this.root.visible) return;
    const v = c.speed;
    const run = Math.min(1, v / 7);
    this.air += ((c.grounded ? 0 : 1) - this.air) * damp(14, dt);
    // left alone it grazes, and from time to time it looks up
    const eat = !muntat && Math.sin(t * 0.35 + this.p0) > -0.2 ? 1 : 0;
    this.menja += (eat - this.menja) * damp(2.4, dt);
    const { air, menja } = this;
    if (v > 0.2) this.phase += (v * dt * Math.PI * 2) / (this.pas * (0.75 + 0.45 * run));
    const p = this.phase;
    this.root.position.set(c.x, c.y, c.z);
    this.root.rotation.y = c.yaw;
    const gallop = Math.max(0, run - 0.55) / 0.45;
    const move = Math.min(1, v / 1.5) * (1 - air);
    this.tors.position.y = Math.abs(Math.sin(p)) * (0.03 + 0.05 * gallop) * move + Math.sin(t * 1.7 + this.p0) * 0.004;
    this.tors.rotation.x = Math.sin(p + 0.6) * 0.09 * gallop * move + Math.max(-0.32, Math.min(0.3, -c.vy * 0.045)) * air;
    // walk and trot in diagonal pairs; galloping, front and back almost together
    for (let i = 0; i < 4; i++) {
      const front = i < 2;
      const trot = i === 0 || i === 3 ? 0 : Math.PI;
      const gal = front ? (i ? 0.5 : 0) : Math.PI * 0.9 + (i === 3 ? 0.5 : 0);
      const f = p + trot + (gal - trot) * gallop;
      const a = 0.3 + 0.42 * run;
      const q = this.potes[i]!;
      q.a.rotation.x = Math.sin(f) * a * move + air * (front ? -1.0 : 0.75);
      const k = Math.max(0, Math.cos(f)) * (0.5 + 0.9 * run) * move;
      q.b.rotation.x = (front ? 1 : 0.85) * k + air * (front ? 1.35 : 0.35);
    }
    const nod = Math.sin(p * (gallop > 0.5 ? 1 : 2) + 1) * (0.05 + 0.06 * gallop) * move;
    this.cap.rotation.x = nod + run * 0.22 + menja * 1.45 + Math.sin(t * 1.3 + this.p0) * 0.02 + (menja > 0.5 ? Math.sin(t * 5) * 0.03 : 0);
    this.cap.rotation.y = (1 - run) * (1 - menja) * Math.sin(t * 0.5 + this.p0) ** 3 * 0.4;
    this.cua.rotation.x = 0.1 + run * 0.65 + air * 0.3;
    this.cua.rotation.z = Math.sin(t * 1.9 + this.p0) ** 3 * 0.35 * (1 - run * 0.6);
  }
}
