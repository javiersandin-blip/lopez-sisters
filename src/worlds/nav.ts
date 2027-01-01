/** Way to a goal along the paths and platforms of the map, for the arrows on the ground. */
import type { PhysicsWorld } from '../engine/physics.ts';
import type { Point } from '../entities/pilot.ts';
import type { Layout } from './layout.ts';
import { DRECERES, PONT } from './ponent.ts';
import { PONT_FERRO } from './riu.ts';
import { PATHS, type Terrain } from './terrain.ts';
import { hyp } from '../engine/math.ts';

interface Node extends Point { to: { n: Node; w: number }[]; d: number; from: Node | null; done: boolean }

export class Nav {
  readonly nodes: Node[] = [];
  private readonly w: PhysicsWorld;

  constructor(L: Layout, t: Terrain, w: PhysicsWorld) {
    this.w = w;
    const add = (p: Point): Node => {
      const same = this.nodes.find((n) => hyp(n.x - p.x, n.z - p.z) < 1 && Math.abs(n.y - p.y) < 1);
      if (same) return same;
      const n: Node = { x: p.x, y: p.y, z: p.z, to: [], d: 0, from: null, done: false };
      this.nodes.push(n);
      return n;
    };
    const chain = (pts: Point[]) => {
      const l: Node[] = [];
      pts.forEach((p, i) => {
        const a = pts[i - 1];
        // long straight stretches (the pier) also get points on the way
        const n = a ? Math.ceil(hyp(p.x - a.x, p.z - a.z) / 8) : 1;
        for (let k = 1; k < n; k++) l.push(add({ x: a!.x + ((p.x - a!.x) * k) / n, y: a!.y + ((p.y - a!.y) * k) / n, z: a!.z + ((p.z - a!.z) * k) / n }));
        l.push(add(p));
      });
      for (let i = 1; i < l.length; i++) this.link(l[i - 1]!, l[i]!, 1);
    };
    // the paths, with a point every few metres
    for (const p of [...PATHS, ...DRECERES.map((pts) => ({ pts }))]) {
      const l: Point[] = [];
      for (let i = 1; i < p.pts.length; i++) {
        const a = p.pts[i - 1]!;
        const b = p.pts[i]!;
        const n = Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 7);
        for (let k = i === 1 ? 0 : 1; k <= n; k++) {
          const x = a[0] + ((b[0] - a[0]) * k) / n;
          const z = a[1] + ((b[1] - a[1]) * k) / n;
          l.push({ x, y: t.heightAt(x, z), z });
        }
      }
      chain(l);
    }
    // around the fountain
    const ring = Array.from({ length: 12 }, (_, i) => ({ x: Math.sin((i / 12) * 6.283) * 9, y: 4, z: Math.cos((i / 12) * 6.283) * 9 }));
    chain([...ring, ring[0]!]);
    // the bridge to the islands, then every climb of the map
    chain([{ x: 35, y: 4, z: 0 }, { x: 44, y: 4.9, z: 0 }, { x: 53, y: 6, z: 0 }, { x: 57, y: 6, z: 0 }]);
    // the old bridge to the west
    chain(Array.from({ length: 9 }, (_, i) => {
      const x = PONT.half * (1 - i / 4);
      return { x: PONT.x + x, y: PONT.y + PONT.alt * (Math.cos((Math.PI * x) / PONT.half) * 0.5 + 0.5), z: PONT.z };
    }));
    chain([-1, -0.5, 0, 0.5, 1].map((k) => ({ x: PONT_FERRO.x + k * (PONT_FERRO.half + 0.4), y: PONT_FERRO.y, z: PONT_FERRO.z })));
    for (const g of L.goals) if ((g.kind !== 'cursa' || g.id === 'muntanya' || g.id === 'muralla') && g.route.length) chain(g.route);
    // up with the chairlift, much shorter than on foot
    const { a: down, b: up } = L.telecadira;
    this.link(add({ x: down.x, y: down.y, z: down.z - 2.4 }), add({ x: up.x, y: up.y, z: up.z + 3 }), 0.4);
    for (const g of L.goals) add({ x: g.at.x, y: this.floor(g.at), z: g.at.z });
    // neighbours with firm ground between them
    const n = this.nodes;
    for (let i = 0; i < n.length; i++)
      for (let j = i + 1; j < n.length; j++) {
        const a = n[i]!;
        const b = n[j]!;
        const d = hyp(a.x - b.x, a.z - b.z);
        if (d < 15 && Math.abs(a.y - b.y) < 3.2 && !a.to.some((e) => e.n === b) && this.firm(a, b, d)) this.link(a, b, 1.35);
      }
  }
  private link(a: Node, b: Node, k: number) {
    if (a === b) return;
    const w = hyp(a.x - b.x, a.y - b.y, a.z - b.z) * k;
    a.to.push({ n: b, w });
    b.to.push({ n: a, w });
  }
  private floor(p: Point) {
    return this.w.support(p.x, p.z, p.y + 0.3).y;
  }
  private firm(a: Point, b: Point, d: number) {
    const n = Math.ceil(d / 0.7);
    let y = a.y;
    for (let i = 1; i <= n; i++) {
      const s = this.w.support(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, y + 0.6);
      if (s.water || Math.abs(s.y - y) > 0.75) return false;
      y = s.y;
    }
    return Math.abs(y - b.y) < 1;
  }
  private nearest(p: Point): Node {
    let best = this.nodes[0]!;
    let bd = Infinity;
    for (const n of this.nodes) {
      const d = hyp(n.x - p.x, n.z - p.z) + Math.abs(n.y - p.y) * 2.5;
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    return best;
  }

  /** Points from here to the goal, both included. A straight line when there is no known way. */
  way(from: Point, to: Point): Point[] {
    const a = this.nearest(from);
    const b = this.nearest({ x: to.x, y: this.floor(to), z: to.z });
    for (const n of this.nodes) {
      n.d = Infinity;
      n.from = null;
      n.done = false;
    }
    a.d = 0;
    for (;;) {
      let c: Node | null = null;
      for (const n of this.nodes) if (!n.done && n.d < (c?.d ?? Infinity)) c = n;
      if (!c || c === b) break;
      c.done = true;
      for (const e of c.to)
        if (c.d + e.w < e.n.d) {
          e.n.d = c.d + e.w;
          e.n.from = c;
        }
    }
    if (b.d === Infinity) return [from, to];
    const l: Point[] = [];
    for (let n: Node | null = b; n; n = n.from) l.unshift(n);
    // do not walk back to a point that is already behind
    while (l.length > 1 && hyp(l[1]!.x - from.x, l[1]!.z - from.z) < hyp(l[1]!.x - l[0]!.x, l[1]!.z - l[0]!.z) + 0.5 && Math.abs(l[0]!.y - from.y) < 2) l.shift();
    return [from, ...l, to];
  }
}
