/** Rules of the garden of the grandparents, without a scene: hens that have to be herded and vegetables that have to be watered. */
import { angleDelta, clamp, hyp } from '../engine/math.ts';

interface Lloc { x: number; z: number }
export interface Gallina extends Lloc { yaw: number; v: number; estat: 'pica' | 'camina' | 'fuig' | 'entra' | 'dins'; t: number; tx: number; tz: number }
/** metres at which they run away */
export const POR = 3.3;
const PORTA = 0.75;

export class Corral {
  readonly l: Gallina[];
  readonly casa: Lloc;
  private readonly inici: readonly Lloc[];
  private readonly mig: Lloc;
  private readonly r: number;
  private readonly evita: readonly (Lloc & { r: number })[];
  private readonly rnd: () => number;
  constructor(inici: readonly Lloc[], casa: Lloc, mig: Lloc, r: number, evita: readonly (Lloc & { r: number })[] = [], rnd = Math.random) {
    this.inici = inici;
    this.casa = casa;
    this.mig = mig;
    this.r = r;
    this.evita = evita;
    this.rnd = rnd;
    this.l = inici.map((p) => ({ x: p.x, z: p.z, yaw: rnd() * 6.28, v: 0, estat: 'pica', t: rnd() * 2, tx: p.x, tz: p.z }));
  }
  get dins() { return this.l.filter((g) => g.estat === 'dins').length; }
  get done() { return this.dins === this.l.length; }
  /** Out again, for another go. */
  surten() {
    this.l.forEach((g, i) => {
      const p = this.inici[i]!;
      Object.assign(g, { x: this.casa.x, z: this.casa.z, estat: 'camina', t: 6, tx: p.x, tz: p.z });
    });
  }
  /** `facil`: 0 to 1, how much they help by themselves. Returns what happened now, or null. */
  step(dt: number, px: number, pz: number, facil: number): { que: 'coc' | 'dins'; g: Gallina } | null {
    let fet: { que: 'coc' | 'dins'; g: Gallina } | null = null;
    for (const g of this.l) {
      if (g.estat === 'dins') continue;
      const [cx, cz] = [this.casa.x - g.x, this.casa.z - g.z];
      const dc = hyp(cx, cz);
      const [ax, az] = [g.x - px, g.z - pz];
      const dp = hyp(ax, az);
      g.t -= dt;
      if (dp < POR && g.estat !== 'entra') {
        if (g.estat !== 'fuig') {
          g.estat = 'fuig';
          fet = { que: 'coc', g };
        }
        g.t = 0.9;
      } else if (g.estat === 'fuig' && g.t < 0) g.estat = 'pica', g.t = 0.6 + this.rnd() * 2;
      // close to the door and a little scared: home
      if (g.estat === 'fuig' && dc < 2.8 + facil * 1.6) g.estat = 'entra';
      let [wx, wz, vel] = [0, 0, 0];
      if (g.estat === 'entra') {
        [wx, wz, vel] = [cx / (dc || 1), cz / (dc || 1), 2.4];
        if (dc < PORTA) {
          g.estat = 'dins';
          g.v = 0;
          fet = { que: 'dins', g };
          continue;
        }
      } else if (g.estat === 'fuig') {
        const k = 0.5 + facil * 0.45;
        wx = ax / (dp || 1) + (cx / (dc || 1)) * k;
        wz = az / (dp || 1) + (cz / (dc || 1)) * k;
        vel = 1.7 + clamp(POR - dp) * 1.5;
      } else if (g.estat === 'camina') {
        [wx, wz] = [g.tx - g.x, g.tz - g.z];
        vel = 0.75;
        if (hyp(wx, wz) < 0.3 || g.t < 0) g.estat = 'pica', g.t = 1 + this.rnd() * 2.5;
      } else if (g.t < 0) {
        const a = this.rnd() * 6.28;
        const q = 1 + this.rnd() * 2.5;
        Object.assign(g, { estat: 'camina', t: 5, tx: g.x + Math.sin(a) * q, tz: g.z + Math.cos(a) * q });
      }
      // the edge of the garden turns them inwards
      const [mx, mz] = [g.x - this.mig.x, g.z - this.mig.z];
      const dm = hyp(mx, mz);
      if (dm > this.r - 1.5 && g.estat !== 'entra') {
        const k = (dm - this.r + 1.5) * 1.4;
        wx -= (mx / dm) * k;
        wz -= (mz / dm) * k;
      }
      const m = hyp(wx, wz);
      if (m > 0.01) g.yaw += clamp(angleDelta(g.yaw, Math.atan2(wx, wz)), -9 * dt, 9 * dt);
      g.v += ((m > 0.01 ? vel : 0) - g.v) * Math.min(1, dt * 7);
      g.x += Math.sin(g.yaw) * g.v * dt;
      g.z += Math.cos(g.yaw) * g.v * dt;
      for (const q of this.evita) {
        const [ex, ez] = [g.x - q.x, g.z - q.z];
        const d = hyp(ex, ez);
        if (d < q.r && d > 0.001) {
          g.x = q.x + (ex / d) * q.r;
          g.z = q.z + (ez / d) * q.r;
        }
      }
      const [nx, nz] = [g.x - this.mig.x, g.z - this.mig.z];
      const d = hyp(nx, nz);
      if (d > this.r) {
        g.x = this.mig.x + (nx / d) * this.r;
        g.z = this.mig.z + (nz / d) * this.r;
      }
    }
    return fet;
  }
}

export const GALLEDA = 6;
/** Six plants. Each one wants water once or twice, and then it can be picked. */
export class Hortet {
  aigua = 0;
  /** how grown each one is, 0 to 1; -1 once picked */
  readonly plantes: number[];
  constructor(n: number) {
    this.plantes = Array<number>(n).fill(0);
  }
  get collides() { return this.plantes.filter((p) => p < 0).length; }
  get done() { return this.collides === this.plantes.length; }
  omple() { this.aigua = GALLEDA; }
  madura(i: number) { return this.plantes[i]! >= 1; }
  rega(i: number, cops: number): boolean {
    const p = this.plantes[i]!;
    if (!this.aigua || p < 0 || p >= 1) return false;
    this.aigua--;
    this.plantes[i] = Math.min(1, p + 1 / cops);
    return true;
  }
  cull(i: number): boolean {
    if (!this.madura(i)) return false;
    this.plantes[i] = -1;
    return true;
  }
  sembra() { this.plantes.fill(0); }
}
