/** Toys that are not a challenge: swings, big balls, floor pianos, piles of leaves, trees to shake, the magic fountain and the big wheel. */
import * as THREE from 'three';
import { merge } from '../engine/assets.ts';
import { clamp, hyp } from '../engine/math.ts';
import { part, rbox } from '../worlds/roadview.ts';
import type { Cosa } from '../worlds/layout.ts';
import type { Zone } from '../worlds/terrain.ts';
import type { Action } from './challenges.ts';
import type { Game } from './game.ts';
import type { Mode } from './modes.ts';
import { aterra, fet, molts, SIS } from './viatge.ts';

const O = new THREE.Object3D();
const V = new THREE.Vector3();
const C = new THREE.Color();
const ARC = ['#f0484e', '#ff9a2e', '#ffd83d', '#52c46a', '#3fa7e8', '#8d6be0', '#ff7fb2'];
const FULLES = ['#b4531c', '#e07f22', '#f2b134', '#d9532c'];

interface Gronx { c: Cosa; a: number; v: number; seients: THREE.Group[] }
interface Bola { c: Cosa; o: THREE.Group; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number }
interface Arbre { c: Cosa; o: THREE.Group; k: number; ple: number }

/** The wheel: ten cabins, one lap and off. */
const RODA = { r: 8.4, y: 11.2, w: 0.14 } as const;
const BOLA_R = 1.05;

export class Parc implements Mode {
  private readonly game: Game;
  private readonly gronxs: Gronx[] = [];
  private readonly boles: Bola[] = [];
  private readonly arbres: Arbre[] = [];
  private readonly pianos: { c: Cosa; tecles: THREE.InstancedMesh; k: number[]; on: number }[] = [];
  readonly munts: { c: Cosa; k: number }[] = [];
  private readonly muntsMesh: THREE.InstancedMesh;
  /** run through a pile of leaves */
  onMunt: (i: number) => void = () => {};
  // the wheel
  private readonly roda: THREE.Group;
  private readonly cabines: THREE.InstancedMesh;
  private readonly cabina = new THREE.Group();
  private gir = 0;
  // what moves them now
  private que: { tipus: 'roda'; i: number; t: number } | { tipus: 'gronx'; g: Gronx } | null = null;
  // the fountain
  private readonly font: Cosa;
  private ball = 0;
  private raig = 0;
  private nota = 0;
  private empeny = false;

  constructor(game: Game) {
    this.game = game;
    const { view, scene, layout: L } = game;
    const de = (q: Cosa['que']) => L.coses.filter((c) => c.que === q);
    for (const c of de('gronxador')) {
      const o = view.mesh('gronxador');
      o.position.set(c.x, c.y, c.z);
      o.rotation.y = c.yaw;
      const seients = [-0.68, 0.68].map((x) => {
        const s = view.mesh('seient');
        s.position.set(x, 2.9, 0);
        o.add(s);
        return s;
      });
      scene.add(o);
      this.gronxs.push({ c, a: 0, v: 0, seients });
    }
    for (const c of de('pilota')) {
      const o = new THREE.Group();
      const m = view.mesh('pilota');
      m.position.y = -0.3;
      o.add(m);
      o.scale.setScalar(BOLA_R / 0.3);
      scene.add(o);
      this.boles.push({ c, o, x: c.x, y: c.y + BOLA_R, z: c.z, vx: 0, vy: 0, vz: 0, t: 0 });
    }
    const fruita = new THREE.SphereGeometry(0.15, 10, 8);
    for (const c of [...de('taronger'), ...de('ametller')]) {
      const o = new THREE.Group();
      o.add(view.mesh(c.que === 'ametller' ? 'ametller' : 'arbre'));
      if (c.que === 'taronger') {
        const l = Array.from({ length: 16 }, (_, i) => {
          const a = i * 2.4;
          const h = 2.5 + ((i * 7) % 16) / 16 * 1.5;
          const r = 1.55 - Math.abs(h - 3.1) * 0.55;
          return part(fruita.clone().translate(Math.sin(a) * r, h, Math.cos(a) * r), '#ff9a2e', 0.4);
        });
        const m = new THREE.Mesh(merge(l), view.toy);
        m.castShadow = true;
        o.add(m);
      }
      o.position.set(c.x, c.y, c.z);
      o.rotation.y = c.yaw;
      o.scale.setScalar(0.82);
      scene.add(o);
      this.arbres.push({ c, o, k: 0, ple: 0 });
    }
    this.munts = de('munt').map((c) => ({ c, k: 1 }));
    this.muntsMesh = molts(game, 'munt_fulles', Math.max(1, this.munts.length));
    scene.add(this.muntsMesh);
    for (const c of de('piano')) this.pianos.push(this.piano(c));
    this.font = de('font')[0]!;
    this.fontana();

    const { roda: r } = L.fira;
    this.roda = view.mesh('roda_gira');
    this.roda.position.set(r.x, r.y + RODA.y, r.z);
    this.cabines = molts(game, 'cabina', 10, true);
    for (let i = 0; i < 10; i++) this.cabines.setColorAt(i, C.set(ARC[i % 7]!));
    this.cabina.add(new THREE.Group(), new THREE.Group());
    this.cabina.children[0]!.position.set(0, -1.72, -0.34);
    this.cabina.children[1]!.position.set(0, -1.72, 0.34);
    this.cabina.children[1]!.rotation.y = Math.PI;
    scene.add(this.roda, this.cabines, this.cabina);
  }
  private piano(c: Cosa) {
    const { view, scene } = this.game;
    const base = new THREE.Mesh(merge([rbox(8.2, 0.12, 2.9, 0.05, '#2c3550').translate(0, 0, 0)]), view.toy);
    base.position.set(c.x, c.y + 0.02, c.z);
    base.rotation.y = c.yaw;
    base.receiveShadow = true;
    const tecles = new THREE.InstancedMesh(rbox(0.9, 0.12, 2.5, 0.05, '#ffffff', 0.3), view.toyTint, 8);
    tecles.castShadow = tecles.receiveShadow = true;
    tecles.frustumCulled = true;
    for (let i = 0; i < 8; i++) tecles.setColorAt(i, C.set('#ffffff'));
    scene.add(base, tecles);
    return { c, tecles, k: Array<number>(8).fill(0), on: -1 };
  }
  /** Basin of the magic fountain: its jets are sparks of water. */
  private fontana() {
    const c = this.font;
    const anell = (r0: number, r1: number, h: number, color: string) => part(new THREE.LatheGeometry([[r0, 0], [r1, 0], [r1, h], [r1 - 0.12, h + 0.08], [r0 + 0.1, h + 0.08], [r0, h], [r0, 0]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), 56), color, 0.5);
    const l = [anell(3.85, 4.4, 0.42, '#f3e6d2'), anell(1.55, 1.95, 0.95, '#f3e6d2'), anell(0.5, 0.75, 1.5, '#ffc933')];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      l.push(part(new THREE.SphereGeometry(0.16, 12, 8).translate(Math.sin(a) * 4.12, 0.56, Math.cos(a) * 4.12), ARC[i % 7]!, 0.3));
    }
    const m = new THREE.Mesh(merge(l), this.game.view.toy);
    m.position.set(c.x, c.y, c.z);
    m.castShadow = m.receiveShadow = true;
    const aigua = (r: number, y: number) => {
      const w = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4fc6e0', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88 }));
      w.position.set(c.x, c.y + y, c.z);
      this.game.scene.add(w);
    };
    aigua(3.95, 0.34);
    aigua(1.62, 0.9);
    this.game.scene.add(m);
  }

  // ------------------------------------------------------------------ mode: wheel and swings
  get ocupada() { return !!this.que; }
  get asseguda() { return true; }
  get zona(): Zone { return this.que?.tipus === 'gronx' && this.que.g.c.x < -246 ? 'bigues' : this.que?.tipus === 'gronx' && this.que.g.c.x > -101 ? (this.que.g.c.z < -22 ? 'pirineu' : 'placa') : this.que?.tipus === 'gronx' && this.que.g.c.z < -3 ? 'garrotxa' : 'barcelona'; }
  get dist() { return this.que?.tipus === 'roda' ? 8.5 : 5.8; }
  readonly segueix = 0;
  get pressa() { return 0; }
  get volant() { return this.que?.tipus === 'roda'; }

  action(): Action | null {
    const b = this.game.me.body;
    const { roda: r } = this.game.layout.fira;
    const prop = (c: { x: number; y: number; z: number }, m: number) => hyp(c.x - b.x, c.z - b.z) < m && Math.abs(c.y - b.y) < 1.6;
    if (prop({ ...r, z: r.z + 1.2 }, 3)) return { label: 'Puja a la sínia', icon: 'sinia', run: () => this.pujaRoda() };
    for (const g of this.gronxs) if (prop(g.c, 2.3)) return { label: 'Gronxa’t', icon: 'joc', run: () => this.pujaGronx(g) };
    for (const a of this.arbres) if (a.ple <= 0 && prop(a.c, 2)) return { label: a.c.que === 'ametller' ? 'Sacseja l’ametller' : 'Sacseja el taronger', icon: 'ma', run: () => this.sacseja(a) };
    for (const c of this.game.layout.coses) if (c.que === 'lleona' && this.peto <= 0 && prop(c, 1.9)) return { label: 'Fes-li un petó', icon: 'cor', run: () => this.besa(c) };
    if (this.ball <= 0 && prop(this.font, 6.2)) return { label: 'Fes ballar la font', icon: 'ruixat', run: () => this.balla() };
    return null;
  }
  /** seconds until the lioness of Girona wants another kiss */
  private peto = 0;
  private besa(c: Cosa) {
    const { game: g } = this;
    this.peto = 6;
    g.me.yaw = Math.atan2(c.x - g.me.body.x, c.z - g.me.body.z);
    g.audio.play('abraca');
    g.fx.burst(c.x, c.y + 2, c.z, { n: 20, color: ['#ff6fa8', '#ff9ac4', '#f0484e'], kind: 3, size: 0.34, speed: 1.4, up: 3, life: 1.4, gravity: -0.4 });
    g.say('Muac! Qui fa un petó a la lleona torna sempre a Girona', 3600);
  }
  private entra() {
    const { game: g } = this;
    g.baixa(true);
    g.settleFlights();
    g.audio.play('click');
  }
  pujaRoda() {
    const { game: g } = this;
    this.entra();
    // the cabin that is nearest to the ground
    const pas = (Math.PI * 2) / 10;
    const i = ((Math.round((Math.PI + this.gir) / pas) % 10) + 10) % 10;
    this.que = { tipus: 'roda', i, t: 0 };
    SIS.forEach((s) => g.views[s].sit(this.cabina.children[s === g.active ? 0 : 1]!, 0, 0));
    this.posaRoda();
    this.segueixRoda();
    const b = g.me.body;
    g.cam.snap(b.x, b.y, b.z, 0.5);
    g.say('Mireu quina vista! Es veu el volcà i el mar', 3600);
  }
  pujaGronx(q: Gronx) {
    const { game: g } = this;
    this.entra();
    this.que = { tipus: 'gronx', g: q };
    q.a = 0.15;
    q.v = 0;
    SIS.forEach((s) => g.views[s].sit(q.seients[s === g.active ? 0 : 1]!, -2.18, 0));
    this.segueixGronx(q);
    const b = g.me.body;
    g.cam.snap(b.x, b.y, b.z, q.c.yaw + Math.PI + 0.9);
    g.ui.drive('golf', 'salta', 'Mantén premut per gronxar-te més fort');
    g.ui.toast('Prem el botó gran cada cop que vagis endavant', 2200);
  }
  baixa() {
    const { game: g, que } = this;
    if (!que) return;
    this.que = null;
    for (const s of SIS) {
      g.views[s].cheer = false;
      g.views[s].stand(g.scene);
    }
    g.ui.drive('');
  }
  private surt() {
    const { game: g, que } = this;
    if (!que) return;
    const { roda: r } = g.layout.fira;
    this.baixa();
    if (que.tipus === 'roda') aterra(g, { x: r.x, y: r.y + 0.3, z: r.z + 4 }, { x: r.x, z: r.z + 9 });
    else {
      // a jump from the swing, as far as it was going
      const { c, a, v } = que.g;
      const k = clamp(Math.abs(v) * 2.3, 1, 6.5) * (v < -0.2 ? -1 : 1);
      const [s, q] = [Math.sin(c.yaw), Math.cos(c.yaw)];
      for (const [m, d] of [[g.me, -0.68], [g.pal, 0.68]] as const) {
        const f = 1.2 * Math.sign(k) + Math.sin(a) * 1.4;
        const [x, z] = [c.x + s * f + q * d, c.z + q * f - s * d];
        const y = g.world.support(x, z, c.y + 2).y;
        m.place(x, y + 0.5 + Math.abs(a) * 0.6, z, c.yaw);
        m.body.vx = s * k;
        m.body.vz = q * k;
        m.body.vy = 2.5 + Math.abs(k) * 0.75;
        m.body.grounded = false;
      }
      g.audio.play('salt');
    }
  }
  control(): boolean {
    if (!this.que) return false;
    const i = this.game.input;
    const press = i.jump();
    this.empeny = press || i.jumpHeld;
    const out = i.action() || i.swap();
    if (out) this.surt();
    return true;
  }
  step(dt: number) {
    const { game: g, que } = this;
    if (!que) return;
    if (que.tipus === 'roda') {
      que.t += dt;
      this.segueixRoda();
      for (const s of SIS) g.views[s].cheer = que.t % 14 > 11.5;
      // a whole lap and she is back at the bottom
      if (que.t > (Math.PI * 2) / RODA.w) this.surt();
      return;
    }
    const q = que.g;
    const abans = q.a;
    q.v += (-Math.sin(q.a) * 4.1 - q.v * 0.1) * dt;
    if (this.empeny && Math.abs(q.a) < 1.05) q.v += Math.sign(q.v || 1) * 0.85 * dt;
    q.a = clamp(q.a + q.v * dt, -1.15, 1.15);
    if (Math.abs(q.a) >= 1.15) q.v *= 0.5;
    if (Math.sign(abans) !== Math.sign(q.a) && Math.abs(q.v) > 0.8) g.audio.play('plana', 0, 0, Math.min(0.7, Math.abs(q.v) * 0.25));
    for (const s of SIS) g.views[s].cheer = Math.abs(q.a) > 0.8;
    this.segueixGronx(q);
  }
  private segueixGronx(q: Gronx) {
    const { game: g } = this;
    SIS.forEach((s) => {
      const d = s === g.active ? -0.68 : 0.68;
      const [sn, cs] = [Math.sin(q.c.yaw), Math.cos(q.c.yaw)];
      const f = Math.sin(q.a) * 2.3;
      g.situa(s, q.c.x + sn * f + cs * d, q.c.y + 2.9 - Math.cos(q.a) * 2.3, q.c.z + cs * f - sn * d, q.c.yaw, 0);
    });
  }
  private cab(i: number) {
    const { roda: r } = this.game.layout.fira;
    const a = (i / 10) * Math.PI * 2 - this.gir;
    return V.set(r.x + Math.sin(a) * RODA.r, r.y + RODA.y + Math.cos(a) * RODA.r, r.z);
  }
  private segueixRoda() {
    const { game: g, que } = this;
    if (que?.tipus !== 'roda') return;
    const p = this.cab(que.i);
    this.cabina.position.copy(p);
    this.cabina.rotation.z = Math.sin(g.time * 1.4) * 0.035;
    for (const s of SIS) g.situa(s, p.x, p.y - 2.1, p.z + (s === g.active ? -0.3 : 0.3), s === g.active ? 0 : Math.PI, 0);
  }
  private posaRoda() {
    this.roda.rotation.z = this.gir;
    for (let i = 0; i < 10; i++) {
      O.position.copy(this.cab(i));
      O.rotation.set(0, 0, Math.sin(this.game.time * 1.4 + (this.que?.tipus === 'roda' && this.que.i === i ? 0 : i)) * 0.035);
      O.scale.setScalar(1);
      O.updateMatrix();
      this.cabines.setMatrixAt(i, O.matrix);
    }
    O.rotation.z = 0;
    fet(this.cabines);
  }

  // ------------------------------------------------------------------ trees and fountain
  private sacseja(a: Arbre) {
    const { game: g } = this;
    a.k = 1;
    a.ple = 25;
    const { x, y, z } = a.c;
    const t = a.c.que === 'taronger';
    g.audio.play('fulles');
    g.audio.play('be');
    g.fx.burst(x, y + 2.8, z, { n: 34, color: t ? ['#5fb04a', '#7ccb55', '#ff9a2e'] : ['#ffd3e1', '#ffffff', '#ffb3cc'], kind: 2, size: t ? 0.2 : 0.22, speed: 2, up: 1, life: 2, gravity: 2.2, spread: 1.2 });
    g.regala(2);
    g.ui.toast(t ? 'Taronges i dues llumetes!' : 'Pluja de flors i dues llumetes!', 1600);
  }
  balla() {
    this.ball = 14;
    this.nota = 0;
    this.game.audio.play('regal');
  }
  get ballant() { return this.ball > 0; }
  /** Jets in rings that open and close, each one of its colour. */
  private aigua(dt: number) {
    const { game: g, font: c } = this;
    const p = g.cam.cam.position;
    const d = hyp(p.x - c.x, p.z - c.z);
    if (d > 60) return;
    const festa = this.ball > 0;
    this.ball -= dt;
    this.peto -= dt;
    if ((this.raig -= dt) < 0) {
      this.raig = festa ? 0.07 : 0.16;
      const u = 14 - this.ball;
      const alt = festa ? 5 + Math.sin(u * 2.1) * 3 : 4;
      g.fx.burst(c.x, c.y + 1.6, c.z, { n: festa ? 5 : 2, color: festa ? [ARC[Math.floor(u * 1.5) % 7]!, '#ffffff'] : ['#dff6ff', '#ffffff'], size: 0.3, speed: 0.5, up: alt * 1.25, life: 1.3, gravity: 9 });
      if (festa) {
        const n = 8;
        const r = 2.1 + Math.sin(u * 1.3) * 0.9;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + u * 0.5;
          g.fx.burst(c.x + Math.sin(a) * r, c.y + 0.5, c.z + Math.cos(a) * r, { n: 1, color: ARC[(i + Math.floor(u * 2)) % 7]!, size: 0.28, speed: 0.15, up: 5 + Math.sin(u * 3 + i * (Math.floor(u / 4) % 2)) * 2.6, life: 1.1, gravity: 9 });
        }
      }
    }
    if (festa && (this.nota -= dt) < 0) {
      this.nota = 0.25;
      const i = Math.floor((14 - this.ball) / 0.25);
      const n = [0, 2, 4, 7, 5, 4, 2, 4, 1, 3, 5, 6, 5, 3, 4, 2][i % 16]!;
      g.audio.play('pedra', n, 0, 0.4 * clamp(1.3 - d / 45));
      if (i % 4 === 0) g.audio.play('bombolla', 0, 0, 0.3);
    }
  }

  // ------------------------------------------------------------------ frame
  present(dt: number) {
    const { game: g } = this;
    const b = g.me.body;
    const p = g.cam.cam.position;
    const { roda: r } = g.layout.fira;
    const veu = hyp(p.x - r.x, p.z - r.z) < 170;
    this.roda.visible = this.cabines.visible = veu;
    if (veu) {
      this.gir += RODA.w * dt;
      this.posaRoda();
      this.segueixRoda();
    }
    for (const q of this.gronxs) {
      const meu = this.que?.tipus === 'gronx' && this.que.g === q;
      if (!meu) {
        q.v += (-Math.sin(q.a) * 4.1 - q.v * 0.7) * dt;
        q.a += q.v * dt;
      }
      q.seients.forEach((s, i) => (s.rotation.x = -q.a * (meu ? 1 : 0.9 + i * 0.1)));
    }
    if (!g.playing) return;
    this.aigua(dt);
    for (const a of this.arbres) {
      a.ple -= dt;
      a.k = Math.max(0, a.k - dt * 1.1);
      if (a.k > 0 || a.o.rotation.z) a.o.rotation.z = Math.sin(a.k * 30) * a.k * 0.09;
    }
    this.fulles(dt, b);
    for (const q of this.pianos) this.toca(q, dt, b);
    for (const q of this.boles) this.rodola(q, dt, b);
  }
  private fulles(dt: number, b: { x: number; y: number; z: number; vx: number; vz: number }) {
    const { game: g } = this;
    const c = g.cam.cam.position;
    const veu = hyp(c.x + 176, c.z + 14) < 95;
    this.muntsMesh.visible = veu;
    if (!veu) return;
    this.munts.forEach((m, i) => {
      const d = hyp(m.c.x - b.x, m.c.z - b.z);
      if (m.k > 0.55 && d < 1.25 && Math.abs(b.y - m.c.y) < 1.4 && hyp(b.vx, b.vz) > 1.5) {
        m.k = 0.12;
        g.audio.play('fulles');
        g.fx.burst(m.c.x, m.c.y + 0.5, m.c.z, { n: 46, color: FULLES, kind: 2, size: 0.24, speed: 3.2, up: 5, life: 1.9, gravity: 3.4, spread: 0.7 });
        this.onMunt(i);
      }
      if (d > 3) m.k = Math.min(1, m.k + dt * 0.12);
      O.position.set(m.c.x, m.c.y - 0.05, m.c.z);
      O.rotation.set(0, m.c.yaw, 0);
      O.scale.set(1.25 - m.k * 0.2, m.k * 0.95, 1.25 - m.k * 0.2);
      O.updateMatrix();
      this.muntsMesh.setMatrixAt(i, O.matrix);
    });
    O.scale.setScalar(1);
    fet(this.muntsMesh);
  }
  private toca(q: Parc['pianos'][number], dt: number, b: { x: number; y: number; z: number; grounded: boolean }) {
    const { game: g } = this;
    const { c } = q;
    const d = hyp(c.x - b.x, c.z - b.z);
    q.tecles.visible = d < 90;
    if (!q.tecles.visible) return;
    const [s, k] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    const u = (b.x - c.x) * k - (b.z - c.z) * s;
    const v = (b.x - c.x) * s + (b.z - c.z) * k;
    const i = b.grounded && Math.abs(v) < 1.3 && Math.abs(u) < 3.9 && Math.abs(b.y - c.y) < 0.6 ? Math.floor(u / 0.98 + 4) : -1;
    if (i !== q.on && i >= 0 && i < 8) {
      q.k[i] = 1;
      g.audio.play('pedra', i, 0, 0.9);
      g.fx.burst(b.x, c.y + 0.3, b.z, { n: 6, color: [ARC[i % 7]!, '#ffffff'], kind: 1, size: 0.18, speed: 1.4, up: 2.4, life: 0.6 });
    }
    q.on = i;
    for (let j = 0; j < 8; j++) {
      q.k[j] = j === i ? Math.max(0.7, q.k[j]! - dt * 2) : Math.max(0, q.k[j]! - dt * 2);
      const w = (j - 3.5) * 0.98;
      O.position.set(c.x + k * w, c.y + 0.1 - q.k[j]! * 0.05, c.z - s * w);
      O.rotation.set(0, c.yaw, 0);
      O.updateMatrix();
      q.tecles.setMatrixAt(j, O.matrix);
      q.tecles.setColorAt(j, C.set('#ffffff').lerp(V2.set(ARC[j % 7]!), q.k[j]!));
    }
    fet(q.tecles);
    q.tecles.instanceColor!.needsUpdate = true;
  }
  /** A beach ball taller than Martina: it is pushed by running against it. */
  private rodola(q: Bola, dt: number, b: { x: number; y: number; z: number; vx: number; vz: number; r: number; h: number }) {
    const { game: g } = this;
    const d = hyp(q.x - b.x, q.z - b.z);
    q.o.visible = d < 90;
    if (d > 60) return;
    if (!g.ocupada && d < BOLA_R + b.r && b.y < q.y + BOLA_R * 0.8 && b.y + b.h > q.y - BOLA_R && d > 0.01) {
      const [nx, nz] = [(q.x - b.x) / d, (q.z - b.z) / d];
      const v = (b.vx - q.vx) * nx + (b.vz - q.vz) * nz;
      q.x = b.x + nx * (BOLA_R + b.r);
      q.z = b.z + nz * (BOLA_R + b.r);
      if (v > 0) {
        q.vx += nx * v * 1.5;
        q.vz += nz * v * 1.5;
        if (v > 2.5) {
          q.vy += Math.min(5, v * 0.55);
          g.audio.play('bota', 0, 0, 0.9);
        }
      }
    }
    const H = (x: number, z: number) => g.terrain.heightAt(x, z);
    const terra = Math.max(-0.5, H(q.x, q.z)) + BOLA_R;
    q.vy -= 12 * dt;
    if (q.y <= terra + 0.02) {
      q.vx -= ((H(q.x + 0.5, q.z) - H(q.x - 0.5, q.z)) * 5) * dt;
      q.vz -= ((H(q.x, q.z + 0.5) - H(q.x, q.z - 0.5)) * 5) * dt;
      const f = Math.exp(-0.75 * dt);
      q.vx *= f;
      q.vz *= f;
    }
    const [x, z] = [q.x + q.vx * dt, q.z + q.vz * dt];
    if (g.world.blocked(x, q.y, z, BOLA_R * 0.8)) {
      q.vx *= -0.6;
      q.vz *= -0.6;
      if (hyp(q.vx, q.vz) > 1) g.audio.play('bota', 0, 0, 0.5);
    } else {
      q.x = x;
      q.z = z;
    }
    q.y += q.vy * dt;
    const t2 = Math.max(-0.5, H(q.x, q.z)) + BOLA_R;
    if (q.y < t2) {
      if (q.vy < -2) g.audio.play('bota', 0, 0, Math.min(0.8, -q.vy * 0.1));
      q.y = t2;
      q.vy = Math.abs(q.vy) > 1 ? -q.vy * 0.55 : 0;
    }
    q.o.position.set(q.x, q.y, q.z);
    const v = hyp(q.vx, q.vz);
    if (v > 0.02) q.o.quaternion.premultiply(QT.setFromAxisAngle(V.set(q.vz / v, 0, -q.vx / v), (v * dt) / BOLA_R));
    // lost in the sea or too far: a new one waits at its place
    q.t = hyp(q.x - q.c.x, q.z - q.c.z) > 22 || H(q.x, q.z) < -0.2 ? q.t + dt : 0;
    if (q.t > 5) {
      g.fx.burst(q.x, q.y, q.z, { n: 20, color: ARC, size: 0.3, speed: 3, up: 3 });
      Object.assign(q, { x: q.c.x, y: q.c.y + 5, z: q.c.z, vx: 0, vy: 0, vz: 0, t: 0 });
    }
  }
  hud() {
    const { game: g, que } = this;
    if (!que) return;
    g.ui.track(null);
    g.ui.action({ icon: 'baixa', label: que.tipus === 'roda' ? 'Baixa de la sínia' : 'Salta del gronxador' });
  }
}
const V2 = new THREE.Color();
const QT = new THREE.Quaternion();
