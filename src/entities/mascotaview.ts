/** Picture of the kitten and the puppy: seven pieces that this file moves. Joints as in tools/blender/mascotes.py. */
import * as THREE from 'three';
import { damp } from '../engine/math.ts';
import type { WorldView } from '../worlds/build.ts';
import type { Mascota, Model } from './mascotes.ts';

interface Mides { k: number; cap: [number, number]; davant: [number, number, number]; darrere: [number, number, number]; cua: [number, number]; boca: [number, number] }
export const MIDES: Record<Model, Mides> = {
  gatet: { k: 0.82, cap: [0.345, 0.17], davant: [0.07, 0.2, 0.125], darrere: [0.078, 0.2, -0.15], cua: [0.29, -0.225], boca: [0.07, 0.24] },
  gosset: { k: 0.88, cap: [0.43, 0.205], davant: [0.082, 0.245, 0.15], darrere: [0.09, 0.245, -0.165], cua: [0.37, -0.245], boca: [0.02, 0.33] },
  salsitxa: { k: 1.02, cap: [0.275, 0.34], davant: [0.078, 0.115, 0.25], darrere: [0.082, 0.115, -0.27], cua: [0.235, -0.37], boca: [0.03, 0.37] },
  golden: { k: 0.92, cap: [0.7, 0.36], davant: [0.105, 0.4, 0.245], darrere: [0.112, 0.4, -0.27], cua: [0.58, -0.4], boca: [0.05, 0.4] },
};
/** what the picture needs to know of somebody with four legs */
export type Quatre = Pick<Mascota, 'aqui' | 'model' | 'qui' | 'body' | 'speed' | 'yaw' | 'seu' | 'amic'> & { estat: string; ball: { on: boolean; held: unknown; x: number; y: number; z: number } };
interface Cos { root: THREE.Group; tors: THREE.Group; cap: THREE.Group; cua: THREE.Group; potes: THREE.Group[]; boca: THREE.Object3D }

export class MascotaView {
  readonly group = new THREE.Group();
  private readonly cossos: Partial<Record<Model, Cos>>;
  private readonly all: [Model, Cos][];
  private readonly ball: THREE.Group;
  private readonly v = new THREE.Vector3();
  private phase = 0;
  private sit = 0;
  private air = 0;
  private dig = 0;

  constructor(view: WorldView, models: readonly Model[] = ['gatet', 'gosset', 'salsitxa']) {
    const make = (n: Model): Cos => {
      const q = MIDES[n];
      const root = new THREE.Group();
      const tors = new THREE.Group();
      const part = (p: string, x: number, y: number, z: number, shadow = false) => {
        const g = view.mesh(`${n}_${p}`, { shadow });
        g.position.set(x, y, z);
        tors.add(g);
        return g;
      };
      part('cos', 0, 0, 0, true);
      const cap = part('cap', 0, q.cap[0], q.cap[1], true);
      const cua = part('cua', 0, q.cua[0], q.cua[1]);
      const [fx, fy, fz] = q.davant;
      const [rx, ry, rz] = q.darrere;
      const potes = [part('pota', fx, fy, fz), part('pota', -fx, fy, fz), part('pota', rx, ry, rz), part('pota', -rx, ry, rz)];
      const boca = new THREE.Object3D();
      boca.position.set(0, q.boca[0], q.boca[1]);
      cap.add(boca);
      root.add(tors);
      root.scale.setScalar(q.k);
      root.visible = false;
      this.group.add(root);
      return { root, tors, cap, cua, potes, boca };
    };
    this.cossos = Object.fromEntries(models.map((n) => [n, make(n)]));
    this.all = Object.entries(this.cossos) as [Model, Cos][];
    this.ball = view.mesh('pilota');
    const r = new THREE.Box3().setFromObject(this.ball).getSize(this.v).y / 2;
    this.ball.scale.setScalar(BALL / r);
    this.ball.visible = false;
    this.group.add(this.ball);
  }

  update(m: Quatre, dt: number, t: number) {
    const cat = m.qui === 'gatet';
    for (const [n, c] of this.all) c.root.visible = m.aqui && n === m.model;
    this.ball.visible = m.aqui && m.ball.on;
    if (!m.aqui) return;
    const c = this.cossos[m.model]!;
    // a long back sits lower, or the front would rise too much
    const seat = m.model === 'salsitxa' ? 0.24 : 0.4;
    const b = m.body;
    const v = m.speed;
    const loved = m.estat === 'caricia';
    this.sit += ((m.seu ? 1 : 0) - this.sit) * damp(9, dt);
    this.air += ((b.grounded ? 0 : 1) - this.air) * damp(16, dt);
    this.dig += ((m.estat === 'cava' ? 1 : 0) - this.dig) * damp(10, dt);
    const { sit, air, dig } = this;
    const run = Math.min(1, v / 3.5);
    this.phase += dt * (4 + v * 3.1) * (v > 0.25 ? 1 : 0);
    const p = this.phase;

    c.root.position.set(b.x, b.y, b.z);
    c.root.rotation.y = m.yaw;
    const breath = Math.sin(t * 3.2) * 0.006;
    c.tors.position.y = -0.03 * sit + breath + Math.abs(Math.sin(p)) * 0.045 * run * (1 - air) - 0.03 * dig;
    const lean = -seat * sit + (b.grounded ? Math.sin(p * 2) * 0.05 * run : Math.max(-0.5, Math.min(0.5, -b.vy * 0.09)) * air) + 0.3 * dig;
    c.tors.rotation.x = lean;
    c.tors.rotation.z = loved ? Math.sin(t * 7) * 0.05 : 0;

    // trot: diagonal pairs. In the air the legs open; sitting, the back ones fold forward
    for (let i = 0; i < 4; i++) {
      const front = i < 2;
      const s = Math.sin(p + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.75 * run * (1 - air);
      const paw = front ? Math.sin(t * 24 + i * Math.PI) * 0.7 - 0.4 : 0;
      c.potes[i]!.rotation.x = s + air * (front ? -0.9 : 0.9) + sit * (front ? seat : seat - 1.3) + dig * (front ? paw : -0.3);
    }
    c.cap.rotation.x = -lean * 0.8 + Math.sin(t * 3.2 + 1) * 0.02 + 0.25 * dig - (loved ? 0.18 : 0);
    // it tilts its head while it waits
    c.cap.rotation.z = sit * Math.sin(t * 0.9) ** 3 * 0.32 + (loved ? Math.sin(t * 5) * 0.12 : 0);
    c.cap.rotation.y = sit * Math.sin(t * 0.6 + 2) ** 5 * 0.3;
    if (cat) {
      c.cua.rotation.y = Math.sin(t * 2.1) * 0.5;
      c.cua.rotation.x = Math.sin(t * 1.6) * 0.12 - run * 0.3 + 0.3 * sit;
    } else {
      c.cua.rotation.y = Math.sin(t * (loved || m.amic ? 21 : 13)) * 0.62;
      c.cua.rotation.x = 0.3 * sit;
    }

    const o = m.ball;
    if (!o.on) return;
    if (o.held) {
      c.root.updateMatrixWorld(true);
      this.ball.position.copy(c.boca.getWorldPosition(this.v));
      this.ball.position.y -= BALL;
    } else {
      this.ball.position.set(o.x, o.y, o.z);
      this.ball.rotation.y += dt * 4;
    }
  }
}
const BALL = 0.13;
