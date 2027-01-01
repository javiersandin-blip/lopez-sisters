/** Picture of the two bicycles: frame, two wheels that turn, and the lean in the bends. Measures as in tools/blender/parc.py. */
import * as THREE from 'three';
import { angleDelta, clamp, damp } from '../engine/math.ts';
import type { WorldView } from '../worlds/build.ts';
import type { Cavall } from './cavalls.ts';
import type { Sis } from './control.ts';

const MIDES = { mir: { n: 'bici', k: 1, c: '#3fa7e8' }, mar: { n: 'bici_petita', k: 0.74, c: '#ff7fb2' } } as const;

export class BiciView {
  readonly root = new THREE.Group();
  readonly sella = new THREE.Group();
  readonly seient: number;
  readonly enrere: number;
  /** turn of the pedals, for her legs */
  pedal = 0;
  private readonly tors = new THREE.Group();
  private readonly rodes: THREE.Object3D[];
  private readonly r: number;
  private yaw = 0;
  private gir = 0;
  private peu = 1;

  constructor(view: WorldView, sis: Sis) {
    const { n, k, c } = MIDES[sis];
    this.r = 0.36 * k;
    this.seient = 0.9 * k + 0.09;
    this.enrere = -0.25 * k;
    const quadre = view.mesh(n);
    // the white paint of the frame takes the colour of its owner
    const m = quadre.children[0] as THREE.Mesh;
    const g = m.geometry.clone();
    const col = g.getAttribute('color');
    const q = new THREE.Color(c);
    for (let i = 0; i < col.count; i++) if (col.getX(i) > 0.55 && Math.abs(col.getX(i) - col.getZ(i)) < 0.05) col.setXYZ(i, q.r * col.getX(i), q.g * col.getX(i), q.b * col.getX(i));
    m.geometry = g;
    this.tors.add(quadre, this.sella);
    this.rodes = [0.56, -0.52].map((z) => {
      const w = view.mesh('bici_roda', { shadow: z > 0 });
      w.scale.setScalar(k);
      w.position.set(0, this.r, z * k);
      this.tors.add(w);
      return w;
    });
    this.root.add(this.tors);
  }
  update(c: Cavall, muntat: boolean, lluny: number, dt: number, _t: number) {
    this.root.visible = lluny < 50;
    if (!this.root.visible) return;
    this.root.position.set(c.x, c.y, c.z);
    this.root.rotation.y = c.yaw;
    const w = dt > 0 ? angleDelta(this.yaw, c.yaw) / dt : 0;
    this.yaw = c.yaw;
    this.gir += (clamp(-w * c.speed * 0.022, -0.34, 0.34) - this.gir) * damp(7, dt);
    // parked, it leans on its foot
    this.peu += ((muntat ? 0 : 1) - this.peu) * damp(8, dt);
    this.tors.rotation.z = this.gir + this.peu * 0.13;
    this.tors.rotation.x = c.grounded ? 0 : clamp(-c.vy * 0.04, -0.28, 0.25);
    const a = (c.speed * dt) / this.r;
    for (const r of this.rodes) r.rotation.x += a;
    this.pedal += a * 0.42;
  }
}
