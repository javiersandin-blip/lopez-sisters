/** What the world does when somebody goes by: grass that gives way, trees that shake, leaves that fly, and faces to look at. */
import { hyp } from '../engine/math.ts';
import { shared } from '../engine/materials.ts';
import type { Sis } from './control.ts';
import type { Game } from './game.ts';

/** Trees that drop something when shaken, and what. */
const CAUEN: Record<string, string[]> = {
  arbre: ['#e8893a', '#f2b04a', '#d8662c'],
  faig: ['#e8a13a', '#f2c65a', '#d98a3a'],
  pi: ['#4f9a58', '#3f7f4c'],
  pineu: ['#ffffff', '#e6f2ff'],
  palmera: ['#6fae4c'],
  arbust: ['#6fbf5a', '#8fd06a'],
  cirerer: ['#ffd1e3', '#ffffff'],
};
interface Arbre { a: string; x: number; y: number; z: number; s: number }

export class Entorn {
  private readonly g: Game;
  private readonly arbres = new Map<number, Arbre[]>();
  private i = 0;
  private cool = 0;
  /** times that a tree has given something */
  private readonly donat = new Set<Arbre>();
  constructor(g: Game) {
    this.g = g;
    for (const p of g.layout.props) {
      if (!CAUEN[p.a]) continue;
      const k = this.key(p.x, p.z);
      const l = this.arbres.get(k) ?? [];
      l.push(p);
      this.arbres.set(k, l);
    }
  }
  private key(x: number, z: number) {
    return Math.floor((x + 512) / 6) * 1024 + Math.floor((z + 512) / 6);
  }
  private prop(x: number, z: number, d: number): Arbre | null {
    let best: Arbre | null = null;
    for (const dx of [-6, 0, 6])
      for (const dz of [-6, 0, 6])
        for (const a of this.arbres.get(this.key(x + dx, z + dz)) ?? []) {
          const q = hyp(a.x - x, a.z - z);
          if (q < d * Math.max(1, a.s)) {
            d = q;
            best = a;
          }
        }
    return best;
  }

  /** Shakes the tree beside her, when there is one. */
  sacseja(x: number, y: number, z: number, d = 1.5): boolean {
    const a = this.prop(x, z, d);
    if (!a || Math.abs(a.y - y) > 2.5) return false;
    shared.uSacs.value[(this.i = 1 - this.i)]!.set(a.x, a.z, 0, 0);
    const { fx, audio } = this.g;
    const alt = (a.a === 'arbust' ? 0.7 : a.a === 'palmera' ? 3.4 : 2.7) * a.s;
    fx.burst(a.x, a.y + alt, a.z, { n: a.a === 'arbust' ? 8 : 20, color: CAUEN[a.a]!, kind: a.a === 'pineu' ? 0 : 2, size: a.a === 'pineu' ? 0.3 : 0.15, speed: 1.3, up: 0.9, life: 2, gravity: 2.1, spread: 0.9 * a.s });
    audio.play('fulles', 0, 0, a.a === 'pineu' ? 0.35 : 0.7);
    // the first time there is a little light hidden among the leaves, now and then
    if (!this.donat.has(a)) {
      this.donat.add(a);
      if (Math.abs(Math.sin(a.x * 12.9 + a.z * 78.2)) > 0.62) this.g.premia(a.x, a.y + alt, a.z);
    }
    return true;
  }

  /** A step: leaves, grass, sand or snow under the shoe. */
  pas(x: number, y: number, z: number, v: number, yaw: number) {
    const { fx, audio, view } = this.g;
    const q = view.terra(x, z, y);
    const back = { speed: 0.5 + v * 0.16, spread: 0.12 };
    const px = x - Math.sin(yaw) * 0.15;
    const pz = z - Math.cos(yaw) * 0.15;
    if (q === 'fulles') {
      fx.burst(px, y + 0.06, pz, { ...back, n: v > 4 ? 5 : 2, color: ['#e8a13a', '#f2c65a', '#c9702c', '#d98a3a'], kind: 2, up: 1.6 + v * 0.2, size: 0.13, life: 0.9, gravity: 4 });
      audio.play('fulles', 0, 0, 0.16);
    } else if (q === 'herba' && v > 4.4) fx.burst(px, y + 0.05, pz, { ...back, n: 2, color: ['#7ccb4e', '#a4cf5a'], kind: 2, up: 1.5, size: 0.07, life: 0.5, gravity: 7 });
    else if (q === 'sorra' && v > 4) fx.burst(px, y + 0.05, pz, { ...back, n: 4, color: ['#f0d49a', '#e2c084'], up: 1.4, size: 0.11, life: 0.45, gravity: 8 });
    else if (q === 'neu') fx.burst(px, y + 0.05, pz, { ...back, n: 4, color: '#ffffff', up: 1.3, size: 0.14, life: 0.5, gravity: 5 });
  }

  /** Somebody worth a look, near her: friends, family, animals or her sister. */
  private cara(s: Sis, x: number, y: number, z: number): [number, number, number] | null {
    const g = this.g;
    let best = 6.5;
    let r: [number, number, number] | null = null;
    const prova = (px: number, py: number, pz: number, pes = 1) => {
      const d = hyp(px - x, pz - z) * pes;
      if (d < best && d > 0.35 && Math.abs(py - y) < 4) {
        best = d;
        r = [px, py, pz];
      }
    };
    for (const p of g.pets) if (!p.saved || hyp(p.x - x, p.z - z) < 4) prova(p.x, p.y + 0.75, p.z);
    for (const v of g.visites) if (v.aqui) for (const q of [v.a, v.b]) if (q) prova(q.body.x, q.body.y + q.body.h * 0.9, q.body.z, 0.7);
    const a = g.animals.aprop(x, z);
    if (a) prova(a.x, a.y + 0.5, a.z, 1.1);
    const o = g.movers[s === 'mar' ? 'mir' : 'mar'].body;
    prova(o.x, o.y + o.h * 0.85, o.z, 1.7);
    return r;
  }

  update(dt: number) {
    const g = this.g;
    this.cool -= dt;
    for (const q of shared.uSacs.value) q.w += dt;
    const peus = shared.uPeus.value;
    const muntat = g.muntades;
    [g.movers[g.active], g.pal].forEach((m, i) => {
      const b = m.body;
      peus[i]!.set(b.x, b.y, b.z, b.grounded ? (muntat ? 1.6 : 1) : Math.max(0, 1 - (b.y - g.world.terrain.heightAt(b.x, b.z)) * 2));
      const v = g.views[m.sis];
      const lliure = g.playing && !g.ocupada && !muntat;
      v.mira = lliure ? this.cara(m.sis, b.x, b.y, b.z) : null;
      // the slope under her, seen from her own front and side
      if (lliure && b.grounded && !b.ground) {
        const h = (x: number, z: number) => g.world.terrain.heightAt(b.x + x, b.z + z);
        const gx = (h(0.3, 0) - h(-0.3, 0)) / 0.6;
        const gz = (h(0, 0.3) - h(0, -0.3)) / 0.6;
        const sy = Math.sin(m.yaw);
        const cy = Math.cos(m.yaw);
        v.pendent[0] = gx * sy + gz * cy;
        v.pendent[1] = gx * cy - gz * sy;
      } else v.pendent[0] = v.pendent[1] = 0;
    });
    const r = g.golden.aqui ? g.golden.body : null;
    if (r) peus[2]!.set(r.x, r.y, r.z, 0.9);
    else peus[2]!.w = 0;
    // running into a tree
    const b = g.me.body;
    if (g.playing && !g.ocupada && this.cool < 0 && b.wall && g.me.speed > 2.2 && this.sacseja(b.x, b.y, b.z)) this.cool = 0.9;
  }
}
