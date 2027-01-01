/** The games corner of the house of Llívia: things in the world that open a panel. */
import * as THREE from 'three';
import { merge } from '../engine/assets.ts';
import type { Goal } from '../worlds/layout.ts';
import { Challenge, type Action } from './challenges.ts';
import type { Game } from './game.ts';

type Of<K extends Goal['kind']> = Extract<Goal, { kind: K }>;
export type QueTaula = Of<'taula'>['que'];
export const TAULA: Record<QueTaula, { label: string; icon: Action['icon'] }> = {
  memory: { label: 'Juga al memory', icon: 'cartes' },
  fitxes: { label: 'Juga a les fitxes', icon: 'fitxes' },
  acudits: { label: 'Llegeix els acudits', icon: 'riu' },
  busca: { label: 'Mira el llibre de buscar', icon: 'lupa' },
  piano: { label: 'Toca el piano', icon: 'nota' },
  ritmes: { label: 'Fes un ritme', icon: 'joc' },
  estrelles: { label: 'Mira pel telescopi', icon: 'telescopi' },
  pintura: { label: 'Pinta un quadre', icon: 'pinzell' },
};

export class Taula extends Challenge<Of<'taula'>> {
  constructor(game: Game, g: Of<'taula'>) {
    super(game, g);
    for (const [m, x, y, z, yaw, s] of g.coses) {
      const o = game.view.mesh(m);
      o.position.set(x, y, z);
      o.rotation.y = yaw;
      o.scale.setScalar(s);
      this.group.add(o);
    }
    if (g.que === 'memory') this.cartes();
  }
  /** Cards on the floor, some face up. */
  private cartes() {
    const { at } = this.g;
    const l: THREE.BufferGeometry[] = [];
    const color = (q: THREE.BufferGeometry, c: string) => {
      const k = new THREE.Color(c);
      const n = q.getAttribute('position').count;
      q.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [k.r, k.g, k.b][i % 3]!), 3));
      q.deleteAttribute('uv');
      return q.toNonIndexed();
    };
    for (let i = 0; i < 8; i++) {
      const [x, z, r] = [((i % 4) - 1.5) * 0.31, (i < 4 ? -0.17 : 0.17) - 0.42, Math.sin(i * 7) * 0.12];
      const put = (q: THREE.BufferGeometry) => q.rotateY(r).translate(x, 0, z);
      const dalt = i === 1 || i === 6;
      l.push(color(put(new THREE.BoxGeometry(0.25, 0.02, 0.25).translate(0, 0.012, 0)), '#ffffff'));
      l.push(color(put((dalt ? new THREE.CylinderGeometry(0.075, 0.075, 0.006, 5) : new THREE.BoxGeometry(0.2, 0.006, 0.2)).translate(0, 0.024, 0)), dalt ? '#ffb52b' : i % 2 ? '#ff7fb2' : '#29a9e8'));
    }
    const m = new THREE.Mesh(merge(l), this.game.view.toy);
    m.position.set(at.x, at.y, at.z);
    m.receiveShadow = true;
    this.group.add(m);
  }
  override action(): Action | null {
    if (this.game.race || !this.near(this.g.at, this.g.r)) return null;
    return { ...TAULA[this.g.que], run: () => this.game.jugaTaula(this) };
  }
}
