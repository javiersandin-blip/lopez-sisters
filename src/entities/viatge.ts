/** Rides and table toys that are also a challenge: getting on, getting off and the prize, the same for all. */
import * as THREE from 'three';
import { hyp } from '../engine/math.ts';
import { ferm } from '../worlds/arribada.ts';
import type { Goal } from '../worlds/layout.ts';
import type { Zone } from '../worlds/terrain.ts';
import { Challenge } from './challenges.ts';
import type { Game } from './game.ts';
import type { Mode } from './modes.ts';
import type { Point } from './pilot.ts';

export type Of<K extends Goal['kind']> = Extract<Goal, { kind: K }>;
export const SIS = ['mar', 'mir'] as const;
export const FESTA = ['#ff7fb2', '#ffd83d', '#49c3dc', '#ffffff'];

/** Both sisters on firm ground around a point, looking at `mira`. */
export function aterra(g: Game, p: Point, mira: { x: number; z: number }) {
  const yaw = Math.atan2(mira.x - p.x, mira.z - p.z);
  const y = g.world.support(p.x, p.z, p.y + 0.6).y;
  g.me.place(p.x, y + 0.05, p.z, yaw);
  g.pal.place(p.x, y + 0.05, p.z, yaw);
  for (const k of [1.1, -1.1]) {
    const [x, z] = [p.x + Math.cos(yaw) * k, p.z - Math.sin(yaw) * k];
    const s = g.world.support(x, z, y + 0.5).y;
    if (!ferm(g.world, x, s, z)) continue;
    g.pal.place(x, s + 0.05, z, yaw);
    break;
  }
  g.enfoca();
  g.cam.snap(p.x, y, p.z, yaw + Math.PI);
}

export abstract class Viatge<G extends Goal> extends Challenge<G> implements Mode {
  readonly zona: Zone;
  readonly asseguda: boolean = true;
  readonly segueix: number = 0;
  readonly volant: boolean = true;
  protected compte = 0;
  constructor(game: Game, g: G) {
    super(game, g);
    this.zona = g.zone;
  }
  get ocupada() { return this.running; }
  get pressa() { return 0; }
  abstract get dist(): number;
  abstract control(): boolean;
  abstract step(dt: number): void;
  abstract hud(): void;
  present(_dt: number, _t: number) {}
  get target(): Point { return this.g.at; }
  /** things that only exist while it is on */
  protected neteja() {}

  /** false when it is already on */
  protected entra(que: string, ajuda: string) {
    const { game: g } = this;
    g.baixa(true);
    g.settleFlights();
    g.race = this;
    this.running = true;
    this.compte = 3;
    g.audio.play('click');
    if (!g.save.data.seen.includes(que)) {
      g.save.data.seen.push(que);
      g.say(ajuda, 5200);
    }
  }
  /** Three, two, one: shows the numbers of a clock that goes down to zero. */
  protected compta(wait: number) {
    const n = Math.max(0, Math.ceil(wait));
    if (n >= this.compte) return;
    this.compte = n;
    this.game.ui.count(n > 0 ? String(n) : 'Som-hi!');
    this.game.audio.play('compte', n > 0 ? 0 : 1);
  }
  baixa() {
    if (!this.running) return;
    const g = this.game;
    this.running = false;
    if (g.race === this) g.race = null;
    for (const s of SIS) {
      g.views[s].cheer = false;
      g.views[s].steer = 0;
      g.views[s].stand(g.scene);
    }
    g.ui.timer(null);
    g.ui.drive('');
    this.neteja();
  }
  override abort() {
    if (!this.running) return;
    this.baixa();
    aterra(this.game, this.g.at, this.mira0);
  }
  /** what they look at when they get off */
  protected get mira0(): { x: number; z: number } { return { x: this.g.at.x, z: this.g.at.z + 1 }; }
  protected premi(m: 'or' | 'plata' | 'bronze' | 'si', t?: number) {
    const g = this.game;
    this.abort();
    if (t === undefined) return g.award(this, m);
    const best = g.save.data.best[this.g.id];
    const rec = best === undefined || t < best;
    if (rec) g.save.data.best[this.g.id] = t;
    g.award(this, m, { t, rec: rec && best !== undefined });
  }
  protected confeti(x: number, y: number, z: number, n = 40) {
    this.game.fx.burst(x, y, z, { n, color: FESTA, kind: 2, size: 0.18, speed: 4, up: 6, life: 1.4, gravity: 6 });
  }
  /** Is her distance to a point shorter than this? */
  protected lluny(x: number, z: number, m: number) {
    const c = this.game.cam.cam.position;
    return hyp(c.x - x, c.z - z) > m;
  }
}

/** The copies have moved: also the sphere that says whether any of them is in view. */
export function fet(m: THREE.InstancedMesh) {
  m.instanceMatrix.needsUpdate = true;
  m.computeBoundingSphere();
}

/** Many copies of one model in one draw call. */
export function molts(g: Game, nom: string, n: number, tint = false): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(g.view.assets.get(nom).toy, tint ? g.view.toyTint : g.view.toyMany, n);
  m.customDepthMaterial = g.view.depthMany;
  m.castShadow = m.receiveShadow = true;
  if (tint) for (let i = 0; i < n; i++) m.setColorAt(i, BLANC);
  return m;
}
const BLANC = new THREE.Color('#ffffff');
