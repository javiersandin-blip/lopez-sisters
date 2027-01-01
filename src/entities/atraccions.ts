/** Rides of the west: roller coaster, merry-go-round, balloon, and the penalties. The rules are in rusa.ts and fira.ts. */
import * as THREE from 'three';
import { merge } from '../engine/assets.ts';
import { clamp, damp, hyp } from '../engine/math.ts';
import { part } from '../worlds/roadview.ts';
import { Rails, Rusa, type RusaEvent } from '../worlds/rusa.ts';
import { type Action, WHO_COLOR } from './challenges.ts';
import { Anella, CERCOL, Penals, PILOTA, Vol, type PenalEvent, type VolEvent } from './fira.ts';
import type { Game } from './game.ts';
import { ferm } from '../worlds/arribada.ts';
import { aterra, fet, molts, SIS, Viatge, type Of } from './viatge.ts';

const O = new THREE.Object3D();
const V = new THREE.Vector3();
const COLORS = ['#f0484e', '#ffb62e', '#52c46a', '#3fa7e8', '#8d6be0', '#ff7fb2'];

// ------------------------------------------------------------------ roller coaster
const SEP = 2.25;
export class Russa extends Viatge<Of<'russa'>> {
  readonly rails = new Rails();
  sim: Rusa | null = null;
  private readonly carros: THREE.Group[] = [];
  private readonly espurnes: THREE.InstancedMesh;
  private readonly fetes = new Map<number, number>();
  private over = 0;
  private clac = 0;
  private cap = { yaw: 0, puja: 0 };
  private cmdX = 0;
  private cmdUp = false;
  constructor(game: Game, g: Of<'russa'>) {
    super(game, g);
    const via = this.via();
    game.scene.add(via);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Group();
      const m = new THREE.Mesh(tint(game.view.assets.get('vagoneta').toy, ['#f0484e', '#ffb62e', '#3fa7e8'][i]!), game.view.toy);
      m.castShadow = m.receiveShadow = true;
      c.add(m);
      game.scene.add(c);
      this.carros.push(c);
    }
    this.espurnes = molts(game, 'estrella', 24);
    this.espurnes.visible = false;
    game.scene.add(this.espurnes);
    this.posa(0);
  }
  /** Two rails, the tube that holds them, the sleepers and the legs: one mesh. */
  private via(): THREE.Mesh {
    const r = this.rails;
    const l: THREE.BufferGeometry[] = [];
    const tub = (dx: number, dy: number, rad: number, color: string, seg: number, pas: number) => {
      const n = Math.round(r.len / pas);
      const pos: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i < n; i++) {
        const q = r.at((i / n) * r.len);
        const bank = q.gir * -0.55;
        const [c, s] = [Math.cos(q.yaw), Math.sin(q.yaw)];
        for (let k = 0; k < seg; k++) {
          const a = (k / seg) * Math.PI * 2;
          const u = dx + Math.cos(a) * rad;
          const v = dy + Math.sin(a) * rad;
          const [x, y] = [u * Math.cos(bank) - v * Math.sin(bank), u * Math.sin(bank) + v * Math.cos(bank)];
          // across the track, and up
          pos.push(q.x + c * x - s * Math.sin(q.puja) * y * 0.6, q.y + y, q.z - s * x - c * Math.sin(q.puja) * y * 0.6);
          const [a0, a1, b0, b1] = [i * seg + k, i * seg + ((k + 1) % seg), ((i + 1) % n) * seg + k, ((i + 1) % n) * seg + ((k + 1) % seg)];
          idx.push(a0, a1, b0, b0, a1, b1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      l.push(part(g, color, 0.35));
    };
    tub(-0.5, 0, 0.07, '#ffffff', 5, 0.6);
    tub(0.5, 0, 0.07, '#ffffff', 5, 0.6);
    tub(0, -0.38, 0.15, '#f0484e', 6, 0.8);
    for (let s = 0; s < r.len; s += 1.6) {
      const q = r.at(s);
      O.position.set(q.x, q.y - 0.1, q.z);
      O.rotation.set(-q.puja, q.yaw, q.gir * -0.55, 'YXZ');
      O.updateMatrix();
      l.push(part(new THREE.BoxGeometry(1.12, 0.09, 0.14).applyMatrix4(O.matrix), '#ffc933', 0.45));
    }
    O.rotation.set(0, 0, 0, 'XYZ');
    const terra = (x: number, z: number) => this.game.terrain.heightAt(x, z);
    for (let s = 9; s < r.len - 10; s += 6) {
      const q = r.at(s);
      const y0 = terra(q.x, q.z);
      const h = q.y - 0.4 - y0;
      if (h <= 0.4) continue;
      l.push(part(new THREE.CylinderGeometry(0.13, 0.17, h, 9).translate(q.x, y0 + h / 2, q.z), '#fffaf2', 0.5));
      l.push(part(new THREE.CylinderGeometry(0.34, 0.4, 0.25, 10).translate(q.x, y0 + 0.1, q.z), '#3a5fa8', 0.5));
    }
    const m = new THREE.Mesh(merge(l), this.game.view.toy);
    m.castShadow = m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    return m;
  }
  /** The cars where the first one is at s. */
  private posa(s: number) {
    this.carros.forEach((c, i) => {
      const q = this.rails.at(s - i * SEP);
      c.position.set(q.x, q.y + 0.06, q.z);
      c.rotation.set(-q.puja, q.yaw, q.gir * -0.55, 'YXZ');
      if (!i) this.cap = { yaw: q.yaw, puja: q.puja };
    });
  }
  get dist() { return 6.6; }
  get rumb() { return this.cap.yaw + Math.PI; }
  /** downhill the other cars are higher than hers: it looks over them */
  get pitch() {
    // from under the roof of the station
    const s = this.sim ? this.sim.s % this.rails.len : 0;
    if (s < 13 || s > this.rails.len - 7) return 0.13;
    return 0.38 - Math.min(0, this.cap.puja) * 1.05 - Math.max(0, this.cap.puja) * 0.15;
  }
  override get pressa() { return this.sim ? clamp((this.sim.v - 8) / 9) : 0; }
  protected override get mira0() { return { x: -206, z: 26.5 }; }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 2.7)) return null;
    return { label: 'Puja a la muntanya russa', icon: 'russa', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    this.entra('russa', 'Inclina’t cap a les estrelles. Si són a dalt, mantén premut el botó gran i aixeca els braços!');
    g.ui.drive('golf', 'salta', 'Mantén premut per aixecar els braços');
    const sim = (this.sim = new Rusa(this.rails, g.active === 'mar' || g.ajuda.level(g.active) > 1));
    sim.onEvent = (e, i) => this.on(e, i);
    this.fetes.clear();
    this.over = 0;
    this.espurnes.count = sim.espurnes.length;
    g.views[g.active].sit(this.carros[0]!, 0.62, 0.05);
    g.views[g.pal.sis].sit(this.carros[1]!, 0.62, 0.05);
    this.step(0);
    g.cam.snap(this.carros[0]!.position.x, this.carros[0]!.position.y, this.carros[0]!.position.z, this.rumb);
  }
  control(): boolean {
    if (!this.running) return false;
    const i = this.game.input;
    this.cmdX = i.mx;
    this.cmdUp = i.jumpHeld || i.my > 0.7;
    i.jump();
    if (i.action() || i.swap()) this.game.ui.toast('Ara no es pot baixar!', 1200);
    return true;
  }
  step(dt: number) {
    const { game: g } = this;
    const s = this.sim!;
    s.step(dt, this.cmdX, this.cmdUp);
    this.compta(s.wait);
    this.posa(s.s);
    for (const k of SIS) {
      const mine = k === g.active;
      const c = this.carros[mine ? 0 : 1]!;
      g.situa(k, c.position.x, c.position.y + 0.25, c.position.z, this.cap.yaw, s.v);
      g.views[k].steer = s.lean;
      g.views[k].cheer = s.up > 0.5 || s.done || (!mine && this.cap.puja < -0.3);
    }
    if (dt && s.wait <= 0 && (this.clac -= dt * s.v) < 0) {
      this.clac = 1.6;
      g.audio.play('pasFusta', 0, 0, s.s < s.r.cim ? 0.7 : 0.45);
    }
    if (s.done && (this.over += dt) > 1.1) {
      const k = s.fetes / s.espurnes.length;
      const n = s.fetes;
      const de = s.espurnes.length;
      this.premi(k > 0.84 ? 'or' : k > 0.55 ? 'plata' : 'bronze');
      setTimeout(() => g.say(`${n} estrelles de ${de}!`, 2600), 2900);
    }
  }
  private on(e: RusaEvent, i: number) {
    const { game: g } = this;
    const p = this.carros[0]!.position;
    if (e === 'espurna') {
      this.fetes.set(i, 1);
      g.audio.play('anella', this.sim!.fetes);
      g.fx.burst(p.x, p.y + 1.5, p.z, { n: 14, color: ['#ffd83d', '#ffffff'], kind: 1, size: 0.24, speed: 3, up: 3, life: 0.6 });
    } else if (e === 'perd') this.fetes.set(i, 0);
    else if (e === 'cim') {
      g.audio.play('plana');
      g.ui.toast('Agafeu-vos fort!', 1300);
    } else {
      g.audio.play('festa');
      this.confeti(p.x, p.y + 2, p.z);
    }
  }
  protected override neteja() {
    this.sim = null;
    this.espurnes.visible = false;
    this.posa(0);
  }
  override present(_dt: number, t: number) {
    const s = this.sim;
    this.espurnes.visible = !!s;
    if (!s) return;
    s.espurnes.forEach((e, i) => {
      const q = this.rails.at(e.s);
      const v = e.lloc * 1.5;
      const hi = this.fetes.has(i);
      O.position.set(q.x - Math.cos(q.yaw) * v, q.y + (e.lloc ? 1.35 : 2.75) + Math.sin(t * 3 + i) * 0.08, q.z + Math.sin(q.yaw) * v);
      O.rotation.set(0, q.yaw + Math.PI + Math.sin(t * 2 + i) * 0.4, 0);
      O.scale.setScalar(hi ? 0.001 : 0.85);
      O.updateMatrix();
      this.espurnes.setMatrixAt(i, O.matrix);
    });
    O.scale.setScalar(1);
    fet(this.espurnes);
  }
  hud() {
    const { game: g, sim: s } = this;
    if (!s) return;
    g.ui.track(null);
    g.ui.action({ icon: 'estrella', label: '' });
    g.ui.retol(`${s.fetes} de ${s.espurnes.length}`, 'estrelles');
  }
}
/** The white paint of a model in another colour. */
function tint(g: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
  const out = g.clone();
  const c = out.getAttribute('color');
  const k = new THREE.Color(color);
  for (let i = 0; i < c.count; i++) if (c.getX(i) > 0.8 && c.getY(i) > 0.8 && c.getZ(i) > 0.8) c.setXYZ(i, k.r, k.g, k.b);
  return out;
}

// ------------------------------------------------------------------ merry-go-round
const FI0 = 1.1;
const RC = 3.1;
export class Cavallets extends Viatge<Of<'cavallets'>> {
  sim: Anella | null = null;
  private readonly roda: THREE.Group;
  private readonly cavalls: THREE.InstancedMesh;
  private readonly anella: THREE.Group;
  private readonly seients: THREE.Group[] = [];
  private gir = 0;
  private v = 0.25;
  private salt = 0;
  private over = 0;
  private musica = 0;
  constructor(game: Game, g: Of<'cavallets'>) {
    super(game, g);
    const { carrusel: p } = game.layout.fira;
    this.roda = game.view.mesh('carrusel');
    this.roda.position.set(p.x, p.y, p.z);
    this.cavalls = molts(game, 'cavallet', 8, true);
    COLORS.concat('#ffffff', '#ffe27a').forEach((c, i) => this.cavalls.setColorAt(i, new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.62)));
    this.roda.add(this.cavalls);
    for (let i = 0; i < 2; i++) {
      const s = new THREE.Group();
      this.roda.add(s);
      this.seients.push(s);
    }
    const r = 6;
    const [px, pz] = [p.x + Math.cos(FI0) * r, p.z - Math.sin(FI0) * r];
    const pal = new THREE.Mesh(merge([
      part(new THREE.CylinderGeometry(0.09, 0.14, 3.7, 10).translate(0, 1.85, 0), '#fffaf2'),
      part(new THREE.CylinderGeometry(0.3, 0.36, 0.2, 14).translate(0, 0.1, 0), '#3a5fa8'),
      part(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 8).rotateZ(Math.PI / 2).translate(-0.9, 3.55, 0), '#f0484e'),
      part(new THREE.SphereGeometry(0.16, 12, 8).translate(0, 3.75, 0), '#ffc933', 0.3),
    ]), game.view.toy);
    pal.position.set(px, p.y, pz);
    pal.rotation.y = FI0;
    pal.castShadow = true;
    this.anella = game.view.mesh('anella_or');
    this.anella.position.set(p.x + Math.cos(FI0) * 4.25, p.y + 2.92, p.z - Math.sin(FI0) * 4.25);
    this.anella.rotation.y = FI0 + Math.PI / 2;
    game.scene.add(this.roda, pal, this.anella);
  }
  private get meu() { return 0; }
  get dist() { return 5.6; }
  get rumb() { return this.a + Math.PI * 2 + 0.75; }
  get pitch() { return 0.22; }
  /** angle where her horse is */
  private get a() { return this.gir + (this.meu / 8) * Math.PI * 2; }
  protected override get mira0() { return this.game.layout.fira.carrusel; }
  override action(): Action | null {
    const { carrusel: p } = this.game.layout.fira;
    const b = this.game.me.body;
    const d = hyp(b.x - p.x, b.z - p.z);
    if (this.running || this.game.race || Math.abs(b.y - p.y) > 1.5 || !(this.near(this.g.at, 2.4) || d < 5.6)) return null;
    return { label: 'Puja als cavallets', icon: 'cavall', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    this.entra('cavallets', 'Quan passis per sota de l’anella d’or, prem el botó gran!');
    g.ui.drive('golf', 'ma', 'Agafa l’anella');
    const sim = (this.sim = new Anella(this.g.n, g.active, g.ajuda.level(g.active)));
    // her horse begins far from the ring
    this.gir = FI0 + sim.a;
    this.over = 0;
    g.views[g.active].sit(this.seients[0]!, 0.06, -0.02, true);
    g.views[g.pal.sis].sit(this.seients[1]!, 0.06, -0.02, true);
    this.step(0);
    const b = g.me.body;
    g.cam.snap(b.x, b.y, b.z, this.rumb);
    g.audio.play('regal');
  }
  control(): boolean {
    if (!this.running) return false;
    const i = this.game.input;
    const s = this.sim!;
    const press = i.jump() || i.action();
    if (press && !s.done && this.salt <= 0) {
      this.salt = 0.5;
      if (s.prova()) {
        const p = this.anella.position;
        this.game.audio.play('anella', s.n * 2);
        this.game.fx.burst(p.x, p.y, p.z, { n: 22, color: ['#ffd83d', '#ffffff'], kind: 1, size: 0.22, speed: 2.6, up: 3, life: 0.8 });
        this.game.ui.toast(s.done ? 'Les tens totes!' : 'L’has agafada!', 1100);
        if (s.done) this.game.audio.play('festa');
      } else this.game.audio.play('plana');
    }
    if (i.swap()) this.abort();
    return true;
  }
  step(dt: number) {
    const { game: g } = this;
    const s = this.sim!;
    if (s.step(dt)) {
      g.stumble();
      if (s.perdudes === 1) g.ui.toast('A la propera! Prem quan l’anella brilli', 1800);
    }
    this.salt = Math.max(0, this.salt - dt);
    this.gir = FI0 + s.a;
    this.munta(g.time);
    for (const k of SIS) {
      const mine = k === g.active;
      const q = this.seients[mine ? 0 : 1]!;
      q.updateWorldMatrix(true, false);
      V.setFromMatrixPosition(q.matrixWorld);
      const a = this.a + (mine ? 0 : -Math.PI / 4);
      g.situa(k, V.x, V.y - 0.4, V.z, a + Math.PI, 2.6);
      g.views[k].cheer = s.done || (mine && this.salt > 0);
    }
    if (s.done && (this.over += dt) > 1.6) {
      const mar = g.active === 'mar';
      if (mar) this.premi('si');
      else {
        this.abort();
        g.regala(3);
        g.say('Cinc anelles d’or! Tres llumetes de regal', 3000);
      }
    }
  }
  /** Horses up and down on their poles, and the sisters on two of them. */
  private munta(t: number) {
    this.roda.rotation.y = this.gir;
    for (let i = 0; i < 8; i++) {
      const b = (i / 8) * Math.PI * 2;
      const y = 1.5 + Math.sin(t * 2.4 + i * 1.9) * 0.2;
      O.position.set(Math.cos(b) * RC, y, -Math.sin(b) * RC);
      O.rotation.set(0, b + Math.PI, 0);
      O.updateMatrix();
      this.cavalls.setMatrixAt(i, O.matrix);
      const q = i === this.meu ? 0 : i === (this.meu + 7) % 8 ? 1 : -1;
      if (q >= 0) {
        this.seients[q]!.position.copy(O.position);
        this.seients[q]!.rotation.copy(O.rotation);
      }
    }
    fet(this.cavalls);
  }
  protected override neteja() {
    this.sim = null;
  }
  override present(dt: number, t: number) {
    const { carrusel: p } = this.game.layout.fira;
    this.roda.visible = this.anella.visible = !this.lluny(p.x, p.z, 120);
    if (!this.roda.visible) return;
    if (!this.running) {
      this.gir += dt * this.v;
      this.munta(t);
    }
    const aprop = !!this.sim && this.sim.aprop;
    const k = aprop ? 1.45 + Math.sin(t * 16) * 0.15 : this.sim ? 1 : 0.9;
    this.anella.scale.setScalar(this.anella.scale.x + (k - this.anella.scale.x) * damp(14, dt));
    this.anella.rotation.z = Math.sin(t * 2.3) * 0.16;
    // a little barrel organ that is heard from near
    const b = this.game.me.body;
    const d = hyp(b.x - p.x, b.z - p.z);
    if (this.game.playing && d < 22 && (this.musica -= dt) < 0) {
      this.musica = 0.28;
      const n = [0, 2, 4, 2, 5, 4, 2, 4, 1, 3, 5, 3, 7, 5, 4, 0][Math.floor(t / 0.28) % 16]!;
      this.game.audio.play('pedra', n, clamp((p.x - b.x) / 20, -0.6, 0.6), 0.22 * (1 - d / 22));
    }
  }
  hud() {
    const { game: g, sim: s } = this;
    if (!s) return;
    g.ui.track(null);
    g.ui.action({ icon: 'ma', label: s.aprop ? 'Ara!' : '' });
    g.ui.retol(`${s.n} de ${s.cal}`, 'anelles d’or');
  }
}
// ------------------------------------------------------------------ balloon
const GRAN = 2;
/** the floor of the basket, and how much lower it hangs than the sisters */
const CISTELL = 0.42 * GRAN;
export class Globus extends Viatge<Of<'vol'>> {
  sim: Vol | null = null;
  override readonly asseguda = true;
  override readonly segueix = 0.9;
  private readonly globus: THREE.Group;
  private readonly cercles: THREE.InstancedMesh;
  private readonly fletxa: THREE.Mesh;
  private dx = 0;
  private dz = 0;
  private foc = false;
  private bufa = 0;
  private over = 0;
  private readonly terra = (x: number, z: number) => this.game.terrain.heightAt(x, z);
  constructor(game: Game, g: Of<'vol'>) {
    super(game, g);
    this.globus = game.view.mesh('globus');
    this.globus.scale.setScalar(GRAN);
    this.cercles = molts(game, 'anella', g.portes.length, true);
    this.cercles.castShadow = false;
    this.fletxa = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2, 4).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#ffb62e', emissive: '#ff9a1e', emissiveIntensity: 0.45 }));
    this.fletxa.visible = false;
    game.scene.add(this.globus, this.cercles, this.fletxa);
    this.casa();
  }
  private casa() {
    const { globus: p } = this.game.layout.fira;
    this.globus.position.set(p.x, p.y, p.z);
    this.globus.rotation.set(0, 0.6, 0);
  }
  get dist() { return 15; }
  protected override get mira0() { return this.game.layout.fira.globus; }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.game.layout.fira.globus, 6)) return null;
    return { label: 'Vola amb globus', icon: 'globus', run: () => this.start(false) };
  }
  start(lliure: boolean) {
    const { game: g } = this;
    this.entra(lliure ? 'globusLliure' : 'globus', lliure ? 'Mantén premut el botó gran per pujar. Per baixar del globus, aterra a poc a poc' : 'Mantén premut el botó gran per pujar i deixa’l anar per baixar. Passa per les anelles!');
    g.ui.drive('golf', 'salta', 'Mantén premut per pujar');
    const sim = (this.sim = new Vol(g.layout.fira.globus, lliure ? [] : this.g.portes, this.terra));
    sim.onEvent = (e, i) => this.on(e, i);
    this.over = 0;
    this.step(0);
    const to = this.g.portes[0]!;
    g.cam.snap(sim.x, sim.y, sim.z, Math.atan2(sim.x - to.x, sim.z - to.z));
  }
  control(): boolean {
    if (!this.running) return false;
    const { game: g, sim } = this;
    const i = g.input;
    const q = g.toWorld(i.mx, i.my);
    this.dx = q.x;
    this.dz = q.z;
    this.foc = i.jumpHeld;
    i.jump();
    const out = i.action() || i.swap();
    if (out && sim!.lliure) this.surt();
    else if (out) g.ui.toast('Primer les anelles!', 1200);
    return true;
  }
  /** Off on a meadow, or not at all. */
  private surt() {
    const { game: g } = this;
    const s = this.sim!;
    if (s.alt > 1.2 || this.terra(s.x, s.z) < 0.6) return g.ui.toast('Busca un prat i baixa fins a terra', 1600);
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      for (const r of [3, 4.4, 6]) {
        const [x, z] = [s.x + Math.sin(a) * r, s.z + Math.cos(a) * r];
        const y = g.world.support(x, z, s.y + 1.5).y;
        if (y < 0.5 || !ferm(g.world, x, y, z)) continue;
        this.baixa();
        aterra(g, { x, y, z }, s);
        return;
      }
    }
    g.ui.toast('Aquí no: una mica més enllà', 1400);
  }
  step(dt: number) {
    const { game: g } = this;
    const s = this.sim!;
    s.step(dt, this.dx, this.dz, this.foc);
    this.compta(s.wait);
    const t = g.time;
    const o = this.globus;
    o.position.set(s.x, s.y + (s.alt > 0.2 ? Math.sin(t * 1.1) * 0.12 : 0), s.z);
    o.rotation.set(s.vz * 0.014, 0.6, -s.vx * 0.014);
    SIS.forEach((k, i) => {
      const a = s.yaw + (i ? 1.9 : -1.9);
      g.situa(k, s.x + Math.sin(a) * 0.34, o.position.y + CISTELL + 0.2, s.z + Math.cos(a) * 0.34, s.yaw + (i ? 0.3 : -0.3), 0);
      g.views[k].mood = s.done ? 'festa' : 'normal';
    });
    if (s.foc > 0.3 && dt && (this.bufa -= dt) < 0) {
      this.bufa = 0.09;
      g.fx.burst(s.x, o.position.y + 2.25 * GRAN, s.z, { n: 3, color: ['#ffd83d', '#ff8a1f', '#fff3c0'], size: 0.5, speed: 0.4, up: 4, life: 0.35, gravity: -2 });
      if (Math.random() < 0.3) g.audio.play('plana', 0, 0, 0.35);
    }
    if (s.done && (this.over += dt) > 1.3) {
      const { t: seg } = s;
      const { or, plata } = this.g;
      this.premi(seg <= or ? 'or' : seg <= plata ? 'plata' : 'bronze', seg);
    }
  }
  private on(e: VolEvent, i: number) {
    const { game: g } = this;
    const s = this.sim!;
    if (e === 'toca') g.audio.play('terra', Math.min(1, i / 4));
    else if (e === 'porta') {
      g.audio.play('anella', i);
      g.fx.burst(s.x, s.y + 2, s.z, { n: 26, color: ['#ffd83d', '#ffffff'], kind: 1, size: 0.4, speed: 5, up: 4, life: 0.9 });
    } else {
      g.audio.play('festa');
      this.confeti(s.x, s.y + 4, s.z, 60);
    }
  }
  protected override neteja() {
    this.sim = null;
    this.fletxa.visible = this.cercles.visible = false;
    for (const s of SIS) this.game.views[s].mood = 'normal';
    this.casa();
  }
  override get target() { return this.sim?.propera ?? this.g.at; }
  override present(_dt: number, t: number) {
    const s = this.sim;
    const jugant = !!s && !s.lliure;
    this.cercles.visible = jugant;
    this.globus.visible = this.running || !this.lluny(this.globus.position.x, this.globus.position.z, 160);
    const p = s?.propera;
    this.fletxa.visible = !!p;
    if (!jugant) return;
    const l = this.g.portes;
    l.forEach((q, i) => {
      const a = l[i - 1] ?? this.game.layout.fira.globus;
      O.position.set(q.x, q.y + 2, q.z);
      O.rotation.set(0, Math.atan2(q.x - a.x, q.z - a.z), 0);
      O.scale.setScalar(i < s.i ? 0.001 : (i === s.i ? 2.9 + Math.sin(t * 5) * 0.1 : 2.3));
      O.updateMatrix();
      this.cercles.setMatrixAt(i, O.matrix);
      this.cercles.setColorAt(i, i === s.i ? GROC : GRIS);
    });
    O.scale.setScalar(1);
    fet(this.cercles);
    this.cercles.instanceColor!.needsUpdate = true;
    if (p) {
      this.fletxa.position.set(p.x, p.y + 2 + CERCOL + 2.6 + Math.sin(t * 4) * 0.4, p.z);
      this.fletxa.rotation.y = t * 1.6;
    }
  }
  hud() {
    const { game: g, sim: s } = this;
    if (!s) return;
    g.ui.track(null);
    g.ui.action(s.lliure ? { icon: 'baixa', label: s.alt < 1.2 ? 'Baixa del globus' : '' } : { icon: 'mapa', label: '' });
    if (s.lliure) g.ui.retol(`${Math.round(s.alt)} m`, 'd’alçada');
    else g.ui.timer(s.t, s.i, s.portes.length, 'anelles');
  }
}
const GROC = new THREE.Color('#ffe08a');
const GRIS = new THREE.Color('#ffffff');

// ------------------------------------------------------------------ penalties
export class Gols extends Viatge<Of<'gols'>> {
  sim: Penals | null = null;
  override readonly asseguda = false;
  readonly rumb = Math.PI;
  readonly pitch = 0.3;
  readonly mira: { x: number; y: number; z: number };
  private readonly pilota: THREE.Group;
  private readonly fletxa: THREE.Mesh;
  private girar = 0;
  private carrega = -1;
  private cursa = -1;
  private power = 0;
  constructor(game: Game, g: Of<'gols'>) {
    super(game, g);
    this.pilota = new THREE.Group();
    const m = game.view.mesh('pilota');
    m.position.y = -0.3;
    this.pilota.add(m);
    this.pilota.scale.setScalar(PILOTA / 0.3);
    const p = new THREE.Shape([[-0.1, 0.5], [0.1, 0.5], [0.1, 1.7], [0.3, 1.7], [0, 2.3], [-0.3, 1.7], [-0.1, 1.7]].map(([x, y]) => new THREE.Vector2(x, y)));
    this.fletxa = new THREE.Mesh(new THREE.ShapeGeometry(p).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false }));
    this.fletxa.visible = false;
    this.fletxa.renderOrder = 4;
    this.group.add(this.pilota, this.fletxa);
    this.mira = { x: g.pilota.x, y: g.pilota.y + 1, z: g.pilota.z + 1.5 };
    this.posa();
  }
  get dist() { return 6.4; }
  protected override get mira0() { return this.g.porta; }
  /** local to the world: seen from behind the ball, the right is towards -x */
  private posa() {
    const { pilota: p } = this.g;
    const s = this.sim;
    this.pilota.position.set(p.x - (s?.x ?? 0), p.y + (s?.y ?? PILOTA), p.z + (s?.z ?? 0));
  }
  override action(): Action | null {
    if (this.running || this.game.race || !(this.near(this.g.at, 2.6) || this.near(this.g.pilota, 2.6))) return null;
    return { label: 'Xuta penals', icon: 'pilota', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    this.entra('gols', 'Apunta amb el dit, mantén premut el botó gran i deixa’l anar per xutar!');
    g.ui.drive('golf', 'pilota', 'Mantén premut per donar força');
    const sim = (this.sim = new Penals(g.active, this.g.porta.z - this.g.pilota.z, this.g.n, g.ajuda.level(g.active)));
    sim.onEvent = (e, k) => this.on(e, k);
    this.carrega = this.cursa = -1;
    (this.fletxa.material as THREE.MeshBasicMaterial).color.set(WHO_COLOR[g.active]);
    this.lloc(0);
    g.cam.snap(this.mira.x, this.mira.y, this.mira.z, Math.PI);
  }
  control(): boolean {
    const s = this.sim;
    if (!this.running || !s) return false;
    const i = this.game.input;
    this.girar = i.mx;
    const press = i.jump();
    if (s.estat === 'quieta' && this.cursa < 0) {
      if (press) this.carrega = 0;
      else if (this.carrega >= 0 && !i.jumpHeld) this.pica(this.forca());
    }
    if (i.action() || i.swap()) this.game.ui.toast('Per deixar-ho, toca la creu de dalt', 1400);
    return true;
  }
  private forca() {
    const u = (this.carrega * (this.sim!.sis === 'mar' ? 0.5 : 0.75)) % 1;
    return 0.1 + 0.9 * (u < 0.5 ? u * 2 : 2 - u * 2);
  }
  pica(power: number) {
    this.carrega = -1;
    this.power = power;
    this.cursa = 0;
  }
  step(dt: number) {
    const s = this.sim!;
    if (s.estat === 'quieta' && this.cursa < 0) s.aim = clamp(s.aim + this.girar * dt * (s.sis === 'mar' ? 1.5 : 2), -1, 1);
    if (this.carrega >= 0) this.carrega += dt;
    if (this.cursa >= 0) {
      this.cursa += dt;
      if (this.cursa > 0.32) {
        this.cursa = -1;
        s.xuta(this.power);
      }
    }
    s.step(dt);
    this.lloc(dt);
    if (s.estat === 'fi') {
      const n = s.xuts;
      this.premi(s.medalla);
      setTimeout(() => this.game.say(`Cinc gols amb ${n} xuts!`, 2800), 2900);
    }
  }
  private lloc(dt: number) {
    const { game: g, g: { pilota: p, porta: q } } = this;
    const s = this.sim!;
    const k = this.cursa >= 0 ? this.cursa / 0.32 : s.estat === 'quieta' ? 0 : 1;
    const a = Math.atan2(-s.aim * 2.67, s.d);
    const enrere = 1.35 - k * 0.95;
    const terra = (x: number, z: number) => g.terrain.heightAt(x, z);
    const [x, z] = [p.x - Math.sin(a) * enrere, p.z - Math.cos(a) * enrere];
    g.situa(g.active, x, terra(x, z), z, a, this.cursa >= 0 ? 4 : 0);
    const kx = q.x - s.porter;
    const salta = s.estat === 'vola' || (s.estat === 'fet' && s.k < 0.5) ? s.salt : 0;
    g.situa(g.pal.sis, kx, terra(kx, q.z - 0.35) + salta * 0.55, q.z - 0.35, Math.PI, s.estat === 'quieta' ? 1.2 : 0);
    g.pal.body.grounded = salta < 0.1;
    this.posa();
    if (dt) {
      this.pilota.rotateX((s.vz * dt) / PILOTA);
      this.pilota.rotateZ((s.vx * dt) / PILOTA);
    }
  }
  private on(e: PenalEvent, k: number) {
    const { game: g } = this;
    const p = this.pilota.position;
    if (e === 'xut') {
      g.audio.play('xoc', 0.9);
      g.fx.burst(p.x, p.y, p.z, { n: 8, color: '#f0d49a', speed: 1.6, up: 1.4, size: 0.2, life: 0.4 });
    } else if (e === 'gol') {
      g.audio.play(k >= this.g.n ? 'festa' : 'be');
      g.ui.toast(k >= this.g.n ? 'Gooool! Cinc gols!' : 'Gooool!', 1200);
      this.confeti(p.x, p.y + 1, p.z, 34);
      g.views[g.active].mood = 'festa';
    } else if (e === 'para') {
      g.audio.play('bota');
      g.ui.toast(`Quina aturada, ${g.pal.sis === 'mar' ? 'Martina' : 'Mireia'}!`, 1200);
      g.views[g.pal.sis].mood = 'festa';
      g.stumble();
    } else if (e === 'pal') {
      g.audio.play('pasFusta');
      g.audio.play('campana', 0, 0, 0.3);
      g.ui.toast('Al pal! Per poc!', 1200);
    } else {
      g.audio.play('gairebe');
      g.ui.toast('Uix! Torna-hi', 1100);
    }
  }
  override present(_dt: number, t: number) {
    const s = this.sim;
    const quieta = s?.estat === 'quieta' && this.cursa < 0;
    this.fletxa.visible = !!quieta;
    if (!s) return;
    if (quieta) for (const k of SIS) this.game.views[k].mood = 'normal';
    const { pilota: p } = this.g;
    const f = this.carrega >= 0 ? this.forca() : 0.25;
    this.fletxa.position.set(p.x, p.y + 0.08, p.z);
    this.fletxa.rotation.y = Math.atan2(-s.aim * 2.67, s.d);
    this.fletxa.scale.set(1, 1, 0.6 + f * 1.3 + (this.carrega < 0 ? Math.sin(t * 5) * 0.05 : 0));
  }
  protected override neteja() {
    this.sim = null;
    this.fletxa.visible = false;
    for (const s of SIS) this.game.views[s].mood = 'normal';
    this.posa();
  }
  hud() {
    const { game: g, sim: s } = this;
    if (!s) return;
    g.ui.track(null);
    g.ui.action({ icon: 'pilota', label: '' });
    g.ui.retol(`${s.gols} de ${s.n} gols`, s.xuts === 1 ? '1 xut' : `${s.xuts} xuts`);
  }
}
