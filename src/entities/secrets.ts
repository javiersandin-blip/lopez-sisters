/** Surprises that nobody announces: they are found by exploring, and the album keeps their silhouettes. */
import * as THREE from 'three';
import { merge } from '../engine/assets.ts';
import { angleDelta, damp, hyp } from '../engine/math.ts';
import { CavallView } from './cavallview.ts';
import type { Action } from './challenges.ts';
import type { Sis } from './control.ts';
import type { Game } from './game.ts';
import { SECRETS, type SecretId } from './secretsdades.ts';

const at = (id: SecretId) => SECRETS.find((q) => q.id === id)!;
/** Hits that the log needs, and seconds until it is full again. */
const COPS = 3;
const PLE = 60;

export class Secrets {
  private readonly game: Game;
  private readonly o = {} as Record<'tio' | 'balena' | 'ampolla' | 'ieti' | 'aneguet', THREE.Group>;
  private readonly bolets: THREE.Group[] = [];
  private readonly uni: CavallView;
  private readonly arc: THREE.Mesh;
  private readonly lliure = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, grounded: true, vy: 0, sis: 'mar' as Sis };
  /** who rides the unicorn, and her own horse or pony waiting to come back */
  sobre: { s: Sis; abans: CavallView } | null = null;
  private peu = { x: 0, z: 0 };
  private cops = 0;
  private ple = 0;
  private sacseig = 0;
  private ball = 0;
  private bufa = 0;
  private salut = 0;

  constructor(game: Game) {
    this.game = game;
    const { view, scene } = game;
    for (const id of ['tio', 'balena', 'ampolla', 'ieti', 'aneguet'] as const) {
      const q = at(id);
      const g = view.mesh(id);
      g.position.set(q.x, q.y, q.z);
      g.scale.setScalar(q.s);
      g.rotation.y = q.yaw;
      scene.add(g);
      this.o[id] = g;
    }
    this.o.ampolla.rotation.z = 0.9;
    const b = at('bolets');
    for (let i = 0; i < 8; i++) {
      const g = view.mesh('bolet');
      const a = (i / 8) * Math.PI * 2;
      g.position.set(b.x + Math.sin(a) * 2.3, b.y, b.z + Math.cos(a) * 2.3);
      g.rotation.y = a + Math.PI;
      g.scale.setScalar(b.s);
      scene.add(g);
      this.bolets.push(g);
    }
    this.uni = new CavallView(view, 'uni');
    scene.add(this.uni.root);
    const u = at('unicorn');
    Object.assign(this.lliure, { x: u.x, y: u.y, z: u.z, yaw: u.yaw });
    // a small rainbow over its meadow, the only sign from far away
    const l = ['#ff5f7a', '#ff9a2e', '#ffd83d', '#52c46a', '#3fa7e8', '#8d6be0'].map((c, i) => {
      const g = new THREE.TorusGeometry(6.2 - i * 0.36, 0.18, 6, 40, Math.PI).toNonIndexed();
      const { r, g: gg, b: bb } = new THREE.Color(c);
      g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: g.getAttribute('position').count * 3 }, (_, k) => [r, gg, bb][k % 3]!), 3));
      g.deleteAttribute('uv');
      return g;
    });
    this.arc = new THREE.Mesh(merge(l), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false }));
    this.arc.position.set(u.x, u.y - 0.4, u.z - 3.5);
    this.arc.renderOrder = 2;
    scene.add(this.arc);
  }
  private d(id: SecretId) {
    const { body: b } = this.game.me;
    const q = at(id);
    return Math.abs(q.y - b.y) < 3.5 ? hyp(q.x - b.x, q.z - b.z) : 99;
  }

  action(): Action | null {
    const g = this.game;
    if (g.cavalls.muntat) return null;
    if (this.d('tio') < 2.3) return this.ple > 0 ? null : { label: this.cops ? 'Un altre cop!' : 'Fes cagar el tió', icon: 'regal', run: () => this.caga() };
    if (this.d('ampolla') < 1.8) return { label: 'Obre l’ampolla', icon: 'ma', run: () => this.carta() };
    if (this.d('ieti') < 4) return { label: 'Saluda el ieti', icon: 'ma', run: () => this.saluda() };
    if (!this.sobre && this.d('unicorn') < 2.6) return { label: 'Puja a l’unicorn', icon: 'cavall', run: () => this.puja() };
    return null;
  }
  private caga() {
    const g = this.game;
    const q = at('tio');
    this.sacseig = 1;
    this.cops++;
    g.audio.play('bloc', this.cops);
    if (this.cops < COPS) {
      g.fx.burst(q.x, q.y + 0.9, q.z, { n: 8, color: ['#c98f5e', '#ffffff'], size: 0.16, speed: 1.8, up: 2, life: 0.5 });
      g.say(['Caga tió!', 'Tió de Nadal, no caguis arengades!'][this.cops - 1]!, 1700);
      return;
    }
    this.cops = 0;
    this.ple = PLE;
    g.fx.burst(q.x, q.y + 0.7, q.z, { n: 60, color: ['#ffd83d', '#ff7fb2', '#49c3dc', '#52c46a', '#ffffff'], kind: 1, size: 0.24, speed: 3.6, up: 6, life: 1.5 });
    g.regala(10);
    g.secret('tio');
    g.say('Torrons, neules… i deu llumetes!', 3200);
  }
  private carta() {
    const g = this.game;
    g.audio.play('regal');
    g.setPaused(true);
    const tanca = () => {
      g.ui.close();
      g.setPaused(false);
      g.secret('ampolla');
    };
    g.ui.open('taula missatge', `<div class="full"><p>Estimades Martina i Mireia:</p><p>Dalt de tot de la muntanya que hi ha darrere la casa de Llívia, on neix un petit arc de Sant Martí, hi viu algú de color blanc que només es deixa muntar per les nenes valentes.</p><p>Petons molt grans dels tiets</p>
      <div class="ordres"><button class="pr" data-back data-focus>Quina il·lusió!</button></div></div>`, tanca);
  }
  private saluda() {
    const g = this.game;
    const q = at('ieti');
    this.salut = 2.5;
    g.audio.play('riu');
    g.fx.burst(q.x, q.y + 1.6, q.z, { n: 40, color: ['#ffffff', '#cfe9ff'], size: 0.24, speed: 3, up: 4, life: 1.2 });
    g.secret('ieti');
  }
  private puja() {
    const g = this.game;
    const s = g.active;
    const { x, y, z, yaw } = this.lliure;
    this.sobre = { s, abans: g.cavallViews[s] };
    g.cavallViews[s].root.visible = false;
    g.cavallViews[s] = this.uni;
    Object.assign(g.cavalls[s], { x, y, z, yaw });
    const p = g.pal.body;
    Object.assign(g.cavalls[g.pal.sis], { x: p.x, y: p.y, z: p.z, yaw });
    g.munta();
    g.audio.play('festa');
    g.secret('unicorn');
  }
  /** The unicorn goes home, and the horse or the pony is itself again. */
  private torna() {
    const { game: g, sobre } = this;
    if (!sobre) return;
    const { root } = this.uni;
    g.fx.burst(root.position.x, root.position.y + 0.8, root.position.z, { n: 30, color: ['#ffffff', '#ffc4e1', '#c3a2ff'], kind: 1, size: 0.26, speed: 2, up: 2, life: 0.9, gravity: 0 });
    g.cavallViews[sobre.s] = sobre.abans;
    this.sobre = null;
    g.cavalls.torna();
  }

  update(dt: number, t: number) {
    const g = this.game;
    const b = g.me.body;
    const lluny = (q: { x: number; z: number }, m: number) => hyp(q.x - b.x, q.z - b.z) < m;
    for (const id of ['tio', 'balena', 'ampolla', 'ieti', 'aneguet'] as const) this.o[id].visible = lluny(at(id), id === 'balena' || id === 'aneguet' ? 95 : 60);
    // the log shakes and slowly gets fat again
    this.ple -= dt;
    this.sacseig = Math.max(0, this.sacseig - dt * 1.8);
    const k = Math.sin(this.sacseig * 26) * this.sacseig;
    const st = at('tio').s * (this.ple > 0 ? 0.9 : 1);
    this.o.tio.rotation.z = k * 0.13;
    this.o.tio.scale.set(st * (1 + k * 0.08), st * (1 - k * 0.1), st);
    // the whale breathes slowly, and comes up to blow when someone sails close
    const w = at('balena');
    const prop = lluny(w, 17);
    this.bufa = Math.min(this.bufa - dt, prop ? 3 : 8);
    const o = this.o.balena;
    o.position.y += (w.y + (prop ? 0.55 : 0) + Math.sin(t * 0.8) * 0.18 - o.position.y) * damp(1.5, dt);
    o.rotation.x = Math.sin(t * 0.8 + 1) * 0.04;
    if (o.visible && this.bufa < 0) {
      this.bufa = prop ? 3 : 8;
      const c = Math.sin(w.yaw);
      g.fx.burst(w.x + c * 1.2 * w.s, o.position.y + 1.5 * w.s, w.z + Math.cos(w.yaw) * 1.2 * w.s, { n: 46, color: ['#ffffff', '#cdeffc'], size: 0.4, speed: 1.5, up: 8.5, life: 1.5 });
      if (prop) {
        g.audio.play('esquitx');
        g.secret('balena');
      }
    }
    const d = at('aneguet');
    const vora = lluny(d, 14);
    const an = this.o.aneguet;
    an.rotation.set(Math.sin(t * 0.9) * 0.05, d.yaw + Math.sin(t * 0.25) * 0.5, Math.cos(t * 0.8) * 0.06);
    an.position.y = d.y + Math.sin(t * (vora ? 5 : 1)) * (vora ? 0.25 : 0.08);
    if (vora && g.playing) g.secret('aneguet');
    // the snow giant looks at her, sways, and greets
    const y = this.o.ieti;
    const iy = at('ieti');
    this.salut = Math.max(0, this.salut - dt);
    if (y.visible) {
      const vol = lluny(iy, 14) ? Math.atan2(b.x - iy.x, b.z - iy.z) : iy.yaw;
      y.rotation.y += angleDelta(y.rotation.y, vol) * damp(4, dt);
      y.rotation.z = Math.sin(t * (this.salut ? 9 : 1.4)) * (this.salut ? 0.16 : 0.05);
      y.position.y = iy.y + (this.salut ? Math.abs(Math.sin(t * 9)) * 0.35 : 0);
    }
    // the ring of mushrooms dances with whoever steps in
    const r = this.d('bolets');
    if (r < 1.7 && b.grounded && g.playing) {
      if (this.ball <= 0) {
        g.soap.party(b.x, b.y + 1, b.z);
        g.audio.play('festa');
        g.secret('bolets');
      }
      this.ball = 6;
    }
    this.ball = Math.max(0, this.ball - dt);
    const e = Math.min(1, this.ball);
    this.bolets.forEach((m, i) => {
      m.visible = lluny(at('bolets'), 50);
      const q = Math.abs(Math.sin(t * 6 + i * 0.8)) * e;
      m.position.y = at('bolets').y + q * 0.5;
      m.scale.setScalar(at('bolets').s * (1 + q * 0.12));
    });
    // the unicorn, grazing or with somebody on its back
    const u = at('unicorn');
    this.arc.visible = lluny(u, 120);
    if (!this.sobre) {
      this.uni.update(this.lliure, false, hyp(u.x - b.x, u.z - b.z), dt, t);
      return;
    }
    const c = g.cavalls[this.sobre.s];
    if (g.cavalls.muntat) this.peu = { x: c.x, z: c.z };
    // left behind, or called back to the rail
    if (!g.cavalls.muntat && (hyp(c.x - b.x, c.z - b.z) > 22 || hyp(c.x - this.peu.x, c.z - this.peu.z) > 3)) this.torna();
    else if (g.cavalls.muntat && c.speed > 2) for (let i = 0; i < 2; i++) g.fx.burst(c.x - Math.sin(c.yaw) * 0.6, c.y + 0.3 + i * 0.35, c.z - Math.cos(c.yaw) * 0.6, { n: 1, color: ['#ff5f7a', '#ff9a2e', '#ffd83d', '#52c46a', '#3fa7e8', '#8d6be0'][Math.floor(t * 14 + i * 3) % 6]!, size: 0.3, speed: 0.3, up: 0.4, life: 1, gravity: 0.3, spread: 0.15 });
  }
}
