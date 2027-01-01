/** The golden that always comes with the uncle and the aunt: walks beside them, joins their games, and lets itself be stroked. No scene, so that it can be tested. */
import { hyp } from '../engine/math.ts';
import type { Body, PhysicsWorld } from '../engine/physics.ts';
import { Caminant } from './caminant.ts';
import type { Papis } from './papis.ts';

export type FetGolden = 'arriba' | 'borda' | 'caricia' | 'puf';

export class Golden extends Caminant {
  aqui = false;
  readonly model = 'golden' as const;
  readonly qui = 'gosset' as const;
  estat: 'segueix' | 'caricia' = 'segueix';
  seu = false;
  /** already a friend: it wags its tail faster */
  amic = false;
  readonly ball = { on: false, held: false, x: 0, y: 0, z: 0 };
  private quiet = 0;
  private t = 0;
  private borda = 3;
  onFet: (f: FetGolden) => void = () => {};
  constructor() {
    super(0.3, 0.85, 7.2);
  }
  /** Near enough to be stroked. */
  pot(me: Body) {
    return this.aqui && this.estat !== 'caricia' && hyp(me.x - this.body.x, me.z - this.body.z) < 1.7 && Math.abs(me.y - this.body.y) < 1;
  }
  acaricia() {
    this.estat = 'caricia';
    this.t = 2.6;
    this.amic = true;
    this.onFet('caricia');
  }
  update(dt: number, w: PhysicsWorld, p: Papis, me: Body) {
    const b = this.body;
    if (!p.aqui) {
      if (this.aqui) this.onFet('puf');
      this.aqui = this.amic = false;
      return;
    }
    const a = p.a;
    if (!this.aqui) {
      // it arrives with them, on their other side
      this.aqui = true;
      this.estat = 'segueix';
      this.quiet = 0;
      this.place(w, a.body.x - Math.cos(a.yaw) * 0.9, a.body.y + 0.6, a.body.z + Math.sin(a.yaw) * 0.9, a.yaw);
      if (Math.abs(b.y - a.body.y) > 1.2) this.place(w, a.body.x, a.body.y + 0.6, a.body.z, a.yaw);
      this.onFet('arriba');
    }
    if (this.estat === 'caricia') {
      this.stop(dt);
      this.seu = true;
      this.face(me.x, me.z, dt);
      if ((this.t -= dt) < 0) this.estat = 'segueix';
    } else {
      // at their side; while they play tag, it runs after everybody
      const joc = p.estat === 'empaita';
      const k = joc ? -1.5 : 0;
      const x = a.body.x - Math.cos(a.yaw) * 1.05 + Math.sin(a.yaw) * (k + 0.25);
      const z = a.body.z + Math.sin(a.yaw) * 1.05 + Math.cos(a.yaw) * (k + 0.25);
      const d = this.go(w, x, z, dt, this.quiet > 0.4 ? 1.3 : 0.45);
      this.quiet = d < 1.3 && a.speed < 0.4 ? this.quiet + dt : 0;
      this.seu = this.quiet > 0.8;
      if (this.seu) this.face(me.x, me.z, dt);
      if (p.estat === 'salta' && b.grounded && p.a.body.vy > 2) this.jump(0.5);
      if ((this.borda -= dt) < 0) {
        this.borda = 7 + (b.x * 7.3 % 1 + 1) * 4;
        if (joc || this.seu) this.onFet('borda');
      }
      if (hyp(b.x - a.body.x, b.z - a.body.z) > 9 || Math.abs(b.y - a.body.y) > 4) this.place(w, a.body.x, a.body.y + 0.6, a.body.z, a.yaw);
    }
    this.fall(w, dt);
  }
}
