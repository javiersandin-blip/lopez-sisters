/** The sweets, turning in the air, and what is seen of each power. Rules in caramels.ts. */
import * as THREE from 'three';
import { merge } from '../engine/assets.ts';
import { paint } from '../engine/materials.ts';
import { damp, hyp } from '../engine/math.ts';
import { part } from '../worlds/roadview.ts';
import { Caramels, ORDRE, PODERS } from './caramels.ts';
import type { Game } from './game.ts';
import { SIS } from './viatge.ts';

const O = new THREE.Object3D();
/** A round sweet with its swirl and the two ends of the paper. */
function model(color: string, clar: string): THREE.BufferGeometry {
  const [a, b] = [new THREE.Color(color), new THREE.Color(clar)];
  const bola = new THREE.SphereGeometry(0.27, 40, 24);
  bola.setIndex(bola.getIndex());
  paint(bola, (x, y, z) => (Math.sin(Math.atan2(y, z) * 3 + x * 9) > 0 ? a : b), 0.12);
  const paper = (s: number) => {
    const g = new THREE.CylinderGeometry(0.19, 0.045, 0.22, 20, 2, true).rotateZ(-Math.PI / 2).translate(0.38, 0, 0);
    const p = g.getAttribute('position');
    // folds
    for (let i = 0; i < p.count; i++) {
      const k = 1 + 0.22 * Math.sin(Math.atan2(p.getY(i), p.getZ(i)) * 7) * Math.max(0, (p.getX(i) - 0.27) / 0.22);
      p.setXYZ(i, p.getX(i) * s, p.getY(i) * k, p.getZ(i) * k);
    }
    if (s < 0) g.getIndex()!.array.reverse();
    const d = g.clone();
    d.getIndex()!.array.reverse();
    g.computeVertexNormals();
    d.computeVertexNormals();
    return [part(g, color, 0.25), part(d, clar, 0.25)];
  };
  return merge([bola, ...paper(1), ...paper(-1)]);
}

export class VistaCaramels {
  readonly r: Caramels;
  private readonly game: Game;
  private readonly m: THREE.InstancedMesh[];
  private readonly de: number[][];
  private readonly mida = { mar: 1, mir: 1 };
  constructor(game: Game, r: Caramels) {
    this.game = game;
    this.r = r;
    this.de = ORDRE.map((q) => r.punts.flatMap((p, i) => (p.que === q ? [i] : [])));
    this.m = ORDRE.map((q, j) => {
      const m = new THREE.InstancedMesh(model(PODERS[q].color, PODERS[q].clar), game.view.toyMany, Math.max(1, this.de[j]!.length));
      m.castShadow = true;
      m.customDepthMaterial = game.view.depthMany;
      m.frustumCulled = false;
      m.visible = false;
      game.scene.add(m);
      return m;
    });
    r.onEvent = (e, q, i) => {
      const p = PODERS[q];
      const b = game.me.body;
      const { fx, audio, ui } = game;
      if (e === 'agafa') {
        const c = r.punts[i]!;
        audio.play('caramel');
        fx.burst(c.x, c.y, c.z, { n: 30, color: [p.color, p.clar, '#ffffff'], kind: 1, size: 0.24, speed: 3.4, up: 3.5, life: 0.9, gravity: 6 });
        ui.toast(p.diu, 2200);
        if (q === 'geganta' || q === 'diminuta') audio.play('bota');
      } else if (e === 'acaba') audio.play('compte', 0);
      else {
        audio.play('plana');
        fx.burst(b.x, b.y + b.h * 0.6, b.z, { n: 14, color: [p.color, '#ffffff'], kind: 1, size: 0.18, speed: 2.2, up: 2, life: 0.6 });
        ui.poder(null);
      }
    };
  }
  /** what the power does to her: every step, because she can change with her sister */
  step(dt: number, lliure: boolean) {
    const { game: g, r } = this;
    r.step(dt, g.me.body, lliure);
    const p = r.fa;
    for (const s of SIS) {
      const m = g.movers[s];
      const meu = s === g.active && !!p;
      m.salt = meu ? p.salt : 1;
      m.ploma = meu && r.que === 'diminuta' ? 3.2 : 0;
    }
  }
  get v() { return this.r.fa?.v ?? 1; }
  get imant() { return this.r.fa?.imant ?? 0; }
  /** size of the one who is played, already smoothed */
  get talla() { return this.mida[this.game.active]; }

  present(dt: number, t: number) {
    const { game: g, r } = this;
    const c = g.cam.cam.position;
    for (const s of SIS) {
      const vol = s === g.active ? (r.fa?.mida ?? 1) : 1;
      // near the end it trembles, so that the change is no surprise
      const avis = r.que && s === g.active && vol !== 1 && r.left < 2.5 ? Math.sin(t * 18) * 0.07 : 0;
      this.mida[s] += (vol * (1 + avis) - this.mida[s]) * damp(8, dt);
      if (Math.abs(this.mida[s] - 1) < 0.003 && vol === 1) this.mida[s] = 1;
      g.views[s].mida = this.mida[s];
    }
    this.m.forEach((m, j) => {
      let n = 0;
      for (const i of this.de[j]!) {
        const p = r.punts[i]!;
        const f = r.falta[i]!;
        if (f > 0.6 || hyp(p.x - c.x, p.z - c.z) > 62) continue;
        O.position.set(p.x, p.y + Math.sin(t * 2 + i) * 0.1, p.z);
        O.rotation.set(0.25, t * 1.5 + i, Math.sin(t * 1.3 + i) * 0.25);
        O.scale.setScalar(1.3 * (1 - f / 0.6));
        O.updateMatrix();
        m.setMatrixAt(n++, O.matrix);
      }
      m.count = n;
      m.visible = n > 0;
      if (n) m.instanceMatrix.needsUpdate = true;
    });
    const q = r.que;
    if (!q) return;
    g.ui.poder(PODERS[q].nom, PODERS[q].color, r.k);
    const b = g.me.body;
    if (Math.random() < dt * (q === 'velocitat' ? 34 : 9) && (q !== 'velocitat' || g.me.speed > 2)) g.fx.burst(b.x, b.y + 0.2 + Math.random() * b.h * this.talla, b.z, { n: 1, color: [PODERS[q].color, '#ffffff'], kind: 1, size: 0.19, speed: 0.6, up: 0.9, life: 0.6, spread: 0.35 * this.talla });
  }
}
