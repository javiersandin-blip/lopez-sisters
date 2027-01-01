/** Five more secrets: the bell of the volcano, the salamander, the giants, the human tower and the little helpers of the tube. */
import * as THREE from 'three';
import { angleDelta, clamp, damp, hyp, smooth } from '../engine/math.ts';
import { VOLCA } from '../worlds/ponent.ts';
import type { Action } from './challenges.ts';
import type { Game } from './game.ts';
import { SECRETS, type SecretId } from './secretsdades.ts';
import { fet, molts } from './viatge.ts';

const at = (id: SecretId) => SECRETS.find((q) => q.id === id)!;
const O = new THREE.Object3D();
const COLORS = ['#f0484e', '#ffb62e', '#52c46a', '#3fa7e8', '#8d6be0', '#ff7fb2'];

/** Where everybody goes in the tower: radius, angle, how many stand below. */
const ALT = 1.12;
const TORRE: readonly [number, number, number][] = [
  ...Array.from({ length: 8 }, (_, i): [number, number, number] => [1.02, (i / 8) * 6.283, 0]),
  ...[0, 1, 2].map((i): [number, number, number] => [0.4, i * 2.094, 0]),
  ...[0, 1, 2].map((i): [number, number, number] => [0.38, i * 2.094, 1]),
  ...[0, 1].map((i): [number, number, number] => [0.27, i * 3.142, 2]),
  [0, 0, 3],
];
/** seconds: each one leaves when it is time, and the tower stands for a while */
const SURT = (i: number) => (i < 8 ? i * 0.1 : i < 11 ? 1 + (i - 8) * 0.2 : i < 14 ? 2 + (i - 11) * 0.3 : i < 16 ? 3.4 + (i - 14) * 0.35 : 4.8);
const DURA = 15;
const MINAIRONS = 14;

export class Sorpreses {
  private readonly game: Game;
  private readonly campana: THREE.Group;
  private tocs = 0;
  private penja = 0;
  private espera = 0;
  private readonly gegants: THREE.Group[];
  private dansa = 0;
  private readonly colla: THREE.InstancedMesh;
  private torre = -1;
  private feta = false;
  private readonly canut: THREE.Group;
  private readonly menuts: THREE.InstancedMesh;
  private feina = -1;
  private brolla = 0;

  constructor(game: Game) {
    this.game = game;
    const { view, scene } = game;
    this.campana = view.mesh('campana');
    this.campana.position.set(VOLCA.x, VOLCA.fons + 5.35, VOLCA.z - 2.72);
    this.gegants = ['gegant', 'geganta'].map((m) => view.mesh(m));
    this.colla = molts(game, 'casteller', TORRE.length);
    this.canut = view.mesh('canut');
    const c = at('minairons');
    this.canut.position.set(c.x, c.y, c.z);
    this.canut.rotation.y = c.yaw;
    this.menuts = molts(game, 'minairo', MINAIRONS);
    scene.add(this.campana, ...this.gegants, this.colla, this.canut, this.menuts);
  }
  private d(id: SecretId) {
    const { body: b } = this.game.me;
    const q = at(id);
    return Math.abs(q.y - b.y) < 2.5 ? hyp(q.x - b.x, q.z - b.z) : 99;
  }
  /** the giants are dancing: they bring their own waltz */
  get musica() { return this.dansa > 0.3; }

  action(): Action | null {
    if (this.d('campana') < 2.6) return { label: 'Toca la campana', icon: 'nota', run: () => this.toca() };
    if (this.brolla <= 0 && this.d('drac') < 2.6) return { label: 'Acarona el drac', icon: 'ma', run: () => this.drac() };
    if (this.torre < 0 && this.d('castellers') < 4) return { label: 'Fem un castell!', icon: 'ma', run: () => this.pinya() };
    if (this.feina < 0 && this.d('minairons') < 2.2) return { label: 'Obre el canut', icon: 'ma', run: () => this.obre() };
    return null;
  }
  private toca() {
    const g = this.game;
    g.audio.play('campana', this.tocs % 2);
    this.penja = 1;
    this.espera = 7;
    if (++this.tocs < 3) return g.ui.toast(['Ning!', 'Nang!'][this.tocs - 1]!, 900);
    this.tocs = 0;
    const { x, y, z } = this.campana.position;
    g.fx.burst(x, y, z, { n: 46, color: ['#ffd83d', '#ffffff'], kind: 1, size: 0.3, speed: 4.5, up: 4, life: 1.5 });
    g.regala(5);
    g.secret('campana');
    g.say('Ning, nang! Se sent per tot el volcà', 2800);
  }
  private drac() {
    const g = this.game;
    this.brolla = 6;
    g.audio.play('esquitx');
    g.soap.party(at('drac').x, at('drac').y + 1.6, at('drac').z);
    g.regala(3);
    g.secret('drac');
  }
  private pinya() {
    this.torre = 0;
    this.feta = false;
    this.game.audio.play('crida');
    this.game.say('Tothom a lloc! Amunt el castell!', 2400);
  }
  private obre() {
    const g = this.game;
    const q = at('minairons');
    this.feina = 0;
    g.audio.play('regal');
    g.fx.burst(q.x, q.y + 0.6, q.z, { n: 40, color: COLORS, kind: 1, size: 0.2, speed: 3, up: 5, life: 1.1 });
    g.say('Què farem, què direm? Què farem, què direm?', 3400);
  }

  update(dt: number, t: number) {
    const g = this.game;
    const b = g.me.body;
    const veu = (id: SecretId, m: number) => hyp(at(id).x - b.x, at(id).z - b.z) < m;
    // the bell swings
    this.espera -= dt;
    if (this.espera < 0) this.tocs = 0;
    this.penja = Math.max(0, this.penja - dt * 0.45);
    this.campana.visible = veu('campana', 110);
    this.campana.rotation.x = Math.sin(t * 7) * this.penja * 0.7;
    // coloured water out of the mouth of the salamander
    if (this.brolla > 0) {
      this.brolla -= dt;
      const q = at('drac');
      if (Math.random() < dt * 40) g.fx.burst(q.x, 5.45, 64.2, { n: 2, color: COLORS, size: 0.22, speed: 0.7, up: 2.2, life: 1, gravity: 7 });
    }
    this.giren(dt, t, veu('gegants', 75), b);
    this.castell(dt, t, veu('castellers', 75));
    this.minairons(dt, t, veu('minairons', 50));
  }
  private giren(dt: number, t: number, veu: boolean, b: { x: number; z: number }) {
    const q = at('gegants');
    const aprop = veu && hyp(q.x - b.x, q.z - b.z) < 8 && this.game.playing;
    this.dansa += ((aprop ? 1 : 0) - this.dansa) * damp(2, dt);
    if (aprop && this.dansa > 0.8) this.game.secret('gegants');
    const k = this.dansa;
    this.gegants.forEach((o, i) => {
      o.visible = veu;
      if (!veu) return;
      const a = t * 0.9 + i * Math.PI;
      // at rest side by side; then round each other, like in the square
      const [x, z] = [q.x + (i ? 1.3 : -1.3) * (1 - k) + Math.cos(a) * 1.5 * k, q.z + Math.sin(a) * 1.5 * k];
      o.position.set(x, this.game.terrain.heightAt(x, z) + Math.abs(Math.sin(t * 4.4)) * 0.14 * k, z);
      o.rotation.set(0, k > 0.05 ? o.rotation.y + dt * 2.2 * k : o.rotation.y + angleDelta(o.rotation.y, q.yaw) * damp(2, dt), Math.sin(t * 4.4) * 0.06 * k);
    });
  }
  private castell(dt: number, t: number, veu: boolean) {
    const g = this.game;
    const q = at('castellers');
    this.colla.visible = veu;
    if (this.torre >= 0) this.torre += dt;
    const T = this.torre;
    if (T > 6.2 && !this.feta) {
      this.feta = true;
      g.audio.play('festa');
      g.fx.burst(q.x, q.y + 5, q.z, { n: 80, color: COLORS, kind: 2, size: 0.2, speed: 5, up: 6, life: 2, gravity: 5 });
      g.regala(5);
      g.secret('castellers');
      g.say('Castell carregat! L’enxaneta ha fet l’aleta!', 3200);
    }
    if (T > DURA + 6) this.torre = -1;
    if (!veu) return;
    TORRE.forEach(([r, a, h], i) => {
      // up in order, down with the top one first
      const u = T < 0 ? 0 : clamp((T - SURT(i)) / 0.9) * (1 - clamp((T - DURA - (TORRE.length - i) * 0.2) / 0.9));
      const s = smooth(0, 1, u);
      const a0 = (i / TORRE.length) * 6.283;
      const r0 = 2.7 + (i % 2) * 0.5;
      const top = i === TORRE.length - 1;
      const x = q.x + Math.sin(a0) * r0 * (1 - s) + Math.sin(a) * r * s;
      const z = q.z + Math.cos(a0) * r0 * (1 - s) + Math.cos(a) * r * s;
      const terra = g.terrain.heightAt(x, z);
      const y = terra + h * ALT * s + Math.sin(u * Math.PI) * (h ? 0.7 : 0.15) + (T < 0 ? Math.abs(Math.sin(t * 2 + i)) * 0.03 : 0);
      const cap = Math.atan2(q.x - x, q.z - z);
      O.position.set(x, y, z);
      O.rotation.set(0, top && s > 0.9 ? t * 2 : r < 0.01 ? 0 : cap + (1 - s) * 0.4 * Math.sin(t + i), h * 0.018 * Math.sin(t * 2.2));
      O.scale.setScalar(h >= 2 ? (top ? 0.72 : 0.86) : 1);
      O.updateMatrix();
      this.colla.setMatrixAt(i, O.matrix);
    });
    O.scale.setScalar(1);
    fet(this.colla);
  }
  private minairons(dt: number, t: number, veu: boolean) {
    const g = this.game;
    const q = at('minairons');
    this.canut.visible = this.menuts.visible = veu;
    if (this.feina >= 0) {
      const abans = this.feina;
      this.feina += dt;
      if (abans < 4 && this.feina >= 4) {
        // work, at last: they sow flowers of light
        g.say('Plantem flors! Dit i fet!', 2200);
        g.audio.play('llum');
      }
      if (abans < 8 && this.feina >= 8) {
        g.regala(8);
        g.secret('minairons');
      }
      if (this.feina > 4 && this.feina < 8 && Math.random() < dt * 14) {
        const a = Math.random() * 6.283;
        const [x, z] = [q.x + Math.sin(a) * 2.4, q.z + Math.cos(a) * 2.4];
        g.fx.burst(x, g.terrain.heightAt(x, z) + 0.2, z, { n: 5, color: COLORS, kind: 1, size: 0.24, speed: 0.6, up: 2, life: 1.1 });
      }
      if (this.feina > 10) this.feina = -1;
    }
    if (!veu) return;
    const k = this.feina < 0 ? 0 : clamp(this.feina / 0.9) * (1 - clamp((this.feina - 9) / 0.9));
    for (let i = 0; i < MINAIRONS; i++) {
      const a = (i / MINAIRONS) * 6.283 + Math.max(0, this.feina) * 1.9;
      const r = 1.9 * k + Math.sin(t * 5 + i * 2) * 0.16 * k;
      const [x, z] = [q.x + Math.sin(a) * r, q.z + Math.cos(a) * r];
      O.position.set(x, g.terrain.heightAt(x, z) + (k < 1 ? Math.sin(k * Math.PI) * 1.2 : 0) + Math.abs(Math.sin(t * 9 + i * 1.3)) * 0.16, z);
      O.rotation.set(0, a + Math.PI / 2, 0);
      O.scale.setScalar(k < 0.02 ? 0.001 : k);
      O.updateMatrix();
      this.menuts.setMatrixAt(i, O.matrix);
    }
    O.scale.setScalar(1);
    fet(this.menuts);
  }
}
