/** Two games of la Garrotxa: the basalt stones that sing and the hedgehogs under the leaves. */
import * as THREE from 'three';
import { hyp, shuffle } from '../engine/math.ts';
import type { Solid } from '../engine/physics.ts';
import { Challenge } from './challenges.ts';
import { MITJA, TONADA } from './fira.ts';
import type { Game } from './game.ts';
import { fet, molts, type Of } from './viatge.ts';

const O = new THREE.Object3D();
const COLORS = ['#f0484e', '#ff9a2e', '#ffd83d', '#52c46a', '#2fc1c9', '#3fa7e8', '#8d6be0', '#ff7fb2'];

/** Any stone sounds whenever it is stepped on; the one that shines is the next note of the tune. */
export class Melodia extends Challenge<Of<'melodia'>> {
  private readonly tapes: THREE.InstancedMesh;
  private readonly anell: THREE.Mesh;
  private readonly k: number[];
  private readonly c = new THREE.Color();
  private sobre: Solid | null = null;
  pas = 0;
  private quiet = 0;
  /** the whole tune, played back at the end */
  private tocant = -1;
  private tocaT = 0;
  constructor(game: Game, g: Of<'melodia'>) {
    super(game, g);
    const col = molts(game, 'columna', g.tiles.length);
    this.tapes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 6).rotateY(Math.PI / 6), new THREE.MeshStandardMaterial({ roughness: 0.35 }), g.tiles.length);
    this.k = g.tiles.map(() => 0);
    g.tiles.forEach((s, i) => {
      O.position.set(s.x, s.y1 - 3, s.z);
      O.rotation.set(0, i * 0.5, 0);
      O.scale.setScalar(1);
      O.updateMatrix();
      col.setMatrixAt(i, O.matrix);
      this.tapes.setColorAt(i, this.c.set(COLORS[i]!));
    });
    this.anell = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.07, 8, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff2a8' }));
    this.group.add(col, this.tapes, this.anell);
  }
  /** Martina plays the first half. */
  get cal() { return this.game.active === 'mar' ? MITJA : TONADA.length; }
  get seguent(): Solid | null {
    return this.done || this.tocant >= 0 || this.star ? null : this.g.tiles[TONADA[this.pas]![0]]!;
  }
  override abort() {
    this.pas = 0;
  }
  private sona(i: number, n = 1) {
    const s = this.g.tiles[i]!;
    for (let q = 0; q < n; q++) setTimeout(() => this.game.playing && this.game.audio.play('pedra', i), q * 260);
    this.k[i] = 1;
    this.game.fx.burst(s.x, s.y1 + 0.3, s.z, { n: 9, color: [COLORS[i]!, '#ffffff'], kind: 1, size: 0.2, speed: 1.6, up: 3, life: 0.7 });
  }
  override tick(dt: number) {
    const { game, g } = this;
    if (!this.group.visible) return;
    const b = game.me.body;
    const t = game.time;
    const s = b.grounded && b.ground && g.tiles.includes(b.ground) ? b.ground : null;
    if (s && s !== this.sobre && this.tocant < 0 && !game.ocupada) {
      const i = g.tiles.indexOf(s);
      const nota = this.seguent === s ? TONADA[this.pas]! : null;
      this.sona(i, nota?.[1] ?? 1);
      if (nota) {
        this.quiet = 0;
        if (++this.pas >= this.cal) {
          this.tocant = 0;
          this.tocaT = 0.9;
        } else if (this.pas === 1) game.say('Molt bé! Segueix la pedra que brilla', 2600);
      }
    }
    if (b.grounded || b.vy > 2) this.sobre = s;
    // far away for a while: from the beginning
    if (this.pas && this.tocant < 0 && hyp(b.x - g.at.x, b.z - g.at.z) > 16 && (this.quiet += dt) > 6) this.pas = 0;
    if (this.tocant >= 0 && (this.tocaT -= dt) < 0) {
      const q = TONADA[this.tocant];
      if (q && this.tocant < this.cal) {
        this.sona(q[0], q[1]);
        this.tocaT = 0.26 * q[1] + (q[1] > 1 ? 0.1 : 0);
        this.tocant++;
      } else {
        this.tocant = -1;
        this.pas = 0;
        game.audio.play('be');
        if (!this.done) this.drop({ x: g.at.x, y: g.at.y + 1.1, z: g.at.z + 0.5 });
        game.say('Quina cançó més bonica!', 2600);
      }
    }
    const seg = this.seguent;
    g.tiles.forEach((q, i) => {
      this.k[i] = Math.max(0, this.k[i]! - dt * 1.8);
      const u = this.k[i]!;
      const viu = q === seg;
      O.position.set(q.x, q.y1 + 0.04, q.z);
      O.rotation.set(0, i * 0.5, 0);
      O.scale.set(1, 1 + u * 1.2, 1);
      O.updateMatrix();
      this.tapes.setMatrixAt(i, O.matrix);
      this.tapes.setColorAt(i, this.c.set(COLORS[i]!).lerp(BLANC, Math.max(u * 0.8, viu ? 0.35 + Math.sin(t * 7) * 0.25 : 0)));
    });
    fet(this.tapes);
    this.tapes.instanceColor!.needsUpdate = true;
    this.anell.visible = !!seg;
    if (seg) {
      this.anell.position.set(seg.x, seg.y1 + 0.22 + Math.sin(t * 5) * 0.1, seg.z);
      this.anell.scale.setScalar(1 + Math.sin(t * 5) * 0.05);
    }
  }
}
const BLANC = new THREE.Color('#ffffff');

/** Five hedgehogs sleep under nine piles: run through the leaves to wake them up. */
export class Fulles extends Challenge<Of<'fulles'>> {
  /** pile of each hedgehog */
  amaga: number[] = [];
  private trobats: { pila: number; t: number }[] = [];
  private readonly ericons: THREE.InstancedMesh;
  constructor(game: Game, g: Of<'fulles'>) {
    super(game, g);
    this.ericons = molts(game, 'erico', g.n);
    this.group.add(this.ericons);
    this.reparteix();
  }
  private reparteix() {
    this.amaga = shuffle(this.g.piles.map((_, i) => i)).slice(0, this.g.n);
    this.trobats = [];
  }
  protected override undone() {
    super.undone();
    this.reparteix();
  }
  override get qui() { return 'mar' as const; }
  /** Somebody has run through this pile. */
  remena(i: number) {
    const { game: g } = this;
    const p = this.g.piles[i];
    if (!p || g.active !== 'mar' || !this.amaga.includes(i) || this.trobats.some((q) => q.pila === i)) return;
    this.trobats.push({ pila: i, t: 0 });
    g.audio.play('amic');
    g.fx.burst(p.x, p.y + 1, p.z, { n: 12, color: ['#ff7fb2', '#ffffff'], kind: 3, size: 0.26, speed: 1.4, up: 2.6, life: 1 });
    const n = this.trobats.length;
    if (n < this.g.n) g.ui.toast(`Un eriçó! ${n} de ${this.g.n}`, 1700);
    else if (!this.done) setTimeout(() => !this.done && g.award(this, 'si'), 900);
  }
  override tick(dt: number) {
    const { piles } = this.g;
    // they are many metres away from the sign: the group is seen from all the wood
    const c = this.game.cam.cam.position;
    this.group.visible = hyp(c.x + 176, c.z + 14) < 85;
    if (!this.group.visible) return;
    const t = this.game.time;
    for (let i = 0; i < this.g.n; i++) {
      const q = this.trobats[i];
      O.scale.setScalar(0.001);
      if (q) {
        q.t += dt;
        const p = piles[q.pila]!;
        const a = q.pila * 2.1 + Math.max(0, q.t - 1) * 0.5;
        const r = Math.min(1.9, q.t * 2.4);
        const [x, z] = [p.x + Math.sin(a) * r, p.z + Math.cos(a) * r];
        const hop = q.t < 0.8 ? Math.sin((q.t / 0.8) * Math.PI) * 1.1 : 0;
        O.position.set(x, this.game.terrain.heightAt(x, z) + hop + Math.abs(Math.sin(t * 9 + i)) * 0.03, z);
        O.rotation.set(0, a + Math.PI / 2, Math.sin(t * 9 + i) * 0.07);
        O.scale.setScalar(0.3 + 0.7 * Math.min(1, q.t * 2));
      }
      O.updateMatrix();
      this.ericons.setMatrixAt(i, O.matrix);
    }
    O.scale.setScalar(1);
    fet(this.ericons);
  }
  /** pile nearest to her that still hides somebody: for the arrows */
  get falta() { return this.amaga.filter((i) => !this.trobats.some((q) => q.pila === i)).map((i) => this.g.piles[i]!); }
}
