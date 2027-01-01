/** The amusement park and the adventure park, to be seen: bumper cars, the red plane, zip lines, the tightrope, the signs of the explorers, mirrors and dolls. Rules in parcs.ts. */
import * as THREE from 'three';
import { merge } from '../engine/assets.ts';
import { clamp, damp, hyp } from '../engine/math.ts';
import { Cable } from '../worlds/cable.ts';
import { AVENTURA } from '../worlds/ponent.ts';
import { part } from '../worlds/roadview.ts';
import type { Zone } from '../worlds/terrain.ts';
import { type Action, Challenge, WHO_COLOR } from './challenges.ts';
import type { Sis } from './control.ts';
import type { Game } from './game.ts';
import type { Mode } from './modes.ts';
import { AVIO, Corda, Tiro, Vola, Xocs, type AvioEvent, type CordaEvent, type TiroEvent, type XocEvent } from './parcs.ts';
import { aterra, fet, molts, SIS, Viatge, type Of } from './viatge.ts';

const O = new THREE.Object3D();
const C = new THREE.Color();
const COLORS = ['#f0484e', '#ffb62e', '#52c46a', '#3fa7e8', '#8d6be0', '#ff7fb2'];

// ------------------------------------------------------------------ bumper cars
export class AutosXoc extends Viatge<Of<'xoc'>> {
  sim: Xocs | null = null;
  readonly pitch = 0.82;
  readonly rumb = 0;
  readonly mira: { x: number; y: number; z: number };
  private readonly cotxes: THREE.InstancedMesh;
  private readonly globus: THREE.InstancedMesh;
  private readonly seients: THREE.Group[] = [];
  private readonly passatgers: THREE.Group[] = [];
  private readonly repos = new Xocs('mar', 0, () => 0.5);
  private readonly inflat = [0, 1, 1, 1, 1];
  private readonly fletxa: THREE.Mesh;
  cmdX = 0;
  cmdZ = 0;
  private over = 0;
  private guspira = 0;
  constructor(game: Game, g: Of<'xoc'>) {
    super(game, g);
    this.mira = { x: g.terra.x, y: g.terra.y + 0.2, z: g.terra.z };
    this.cotxes = molts(game, 'cotxe_xoc', 5, true);
    ['#f0484e', '#3fa7e8', '#ffb62e', '#52c46a', '#8d6be0'].forEach((c, i) => this.cotxes.setColorAt(i, C.set(c)));
    this.globus = new THREE.InstancedMesh(merge([
      part(new THREE.SphereGeometry(0.42, 20, 14).scale(1, 1.15, 1).translate(0, 0.95, 0), '#ffffff', 0.15),
      part(new THREE.ConeGeometry(0.09, 0.14, 8).translate(0, 0.44, 0), '#ffffff', 0.3),
      part(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5).translate(0, 0.2, 0), '#ffffff', 0.6),
    ]), game.view.toyTint, 5);
    this.globus.castShadow = true;
    ['#ffffff', '#ff7fb2', '#ffd83d', '#f0484e', '#49c3dc'].forEach((c, i) => this.globus.setColorAt(i, C.set(c)));
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Group();
      this.seients.push(s);
      game.scene.add(s);
    }
    // the other drivers
    for (const [i, nom] of ['granota', 'marmota', 'mussol'].entries()) {
      const m = game.view.mesh(nom);
      m.scale.setScalar(0.62);
      m.position.set(0, 0.52, -0.12);
      this.seients[i + 2]!.add(m);
      this.passatgers.push(m);
    }
    this.fletxa = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.75, 4).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#ffb62e', emissive: '#ff9a1e', emissiveIntensity: 0.5 }));
    this.fletxa.visible = false;
    game.scene.add(this.cotxes, this.globus, this.fletxa);
    this.posa(this.repos);
  }
  get dist() { return 14; }
  protected override get mira0() { return this.g.terra; }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 3.2)) return null;
    return { label: 'Puja als autos de xoc', icon: 'auto', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    this.entra('xoc', 'Condueix amb el dit i topa de cara amb els altres cotxes per petar-los el globus!');
    const sim = (this.sim = new Xocs(g.active, g.ajuda.level(g.active)));
    sim.onEvent = (e, i, k) => this.on(e, i, k);
    this.over = 0;
    this.inflat.fill(1);
    SIS.forEach((s) => g.views[s].sit(this.seients[s === g.active ? 0 : 1]!, 0.5, -0.12));
    this.step(0);
    g.cam.snap(this.mira.x, this.mira.y, this.mira.z, 0);
  }
  private posa(s: Xocs) {
    const { terra: t } = this.g;
    s.cotxes.forEach((c, i) => {
      const q = this.seients[i]!;
      q.position.set(t.x + c.x, t.y, t.z + c.z);
      q.rotation.set(-c.k * 0.1, c.yaw, Math.sin(c.k * 18) * c.k * 0.08, 'YXZ');
      q.updateMatrix();
      this.cotxes.setMatrixAt(i, q.matrix);
    });
    fet(this.cotxes);
  }
  control(): boolean {
    if (!this.running) return false;
    const i = this.game.input;
    const q = this.game.toWorld(i.mx, i.my);
    this.cmdX = q.x;
    this.cmdZ = q.z;
    i.jump();
    if (i.action()) this.game.audio.play('claxon', this.game.active === 'mar' ? 1 : 0);
    if (i.swap()) this.game.ui.toast('Per deixar-ho, toca la creu de dalt', 1400);
    return true;
  }
  step(dt: number) {
    const { game: g, g: { terra: t } } = this;
    const s = this.sim!;
    s.step(dt, this.cmdX, this.cmdZ);
    this.compta(s.wait);
    this.posa(s);
    SIS.forEach((k) => {
      const c = s.cotxes[k === g.active ? 0 : 1]!;
      g.situa(k, t.x + c.x, t.y, t.z + c.z, c.yaw, hyp(c.vx, c.vz));
      g.views[k].steer = 0;
      g.views[k].cheer = s.done;
    });
    // sparks from the poles
    if (dt && (this.guspira -= dt) < 0) {
      this.guspira = 0.5;
      const q = this.seients[Math.floor(Math.random() * 5)]!;
      g.fx.burst(q.position.x - Math.sin(q.rotation.y) * 0.74, t.y + 2.6, q.position.z - Math.cos(q.rotation.y) * 0.74, { n: 4, color: ['#ffffff', '#bfe9ff'], kind: 1, size: 0.13, speed: 1.5, up: 0.5, life: 0.3 });
    }
    if (s.done && (this.over += dt) > 1.3) this.premi(s.medalla, s.t);
  }
  private on(e: XocEvent, i: number, k: number) {
    const { game: g } = this;
    const p = this.seients[i]!.position;
    if (e === 'xoc') {
      g.audio.play('xoc', 0.35 + k * 0.5);
      g.fx.burst(p.x, p.y + 0.5, p.z, { n: 6, color: ['#ffffff', '#ffd83d'], kind: 1, size: 0.2, speed: 2.4, up: 1.5, life: 0.4 });
    } else if (e === 'globus') {
      g.audio.play('pop');
      g.audio.play('nota', (k - 1) % 8);
      g.fx.burst(p.x, p.y + 3.4, p.z, { n: 22, color: COLORS, kind: 2, size: 0.17, speed: 4, up: 3, life: 0.9, gravity: 6 });
      if (this.sim!.petats < this.sim!.n) g.ui.toast(`${this.sim!.petats} de ${this.sim!.n} globus!`, 800);
    } else {
      g.audio.play('festa');
      this.confeti(p.x, p.y + 2, p.z);
    }
  }
  override present(dt: number, t: number) {
    const s = this.sim ?? this.repos;
    const { terra: q } = this.g;
    const prop = !this.lluny(q.x, q.z, 90);
    this.globus.visible = this.cotxes.visible = prop;
    for (const m of this.passatgers) m.visible = prop;
    this.seients[1]!.visible = true;
    const presa = this.sim && !this.sim.done ? this.sim.presa : null;
    this.fletxa.visible = !!presa && this.sim!.wait <= 0;
    if (presa) this.fletxa.position.set(q.x + presa.x, q.y + 4.6 + Math.sin(t * 6) * 0.15, q.z + presa.z);
    if (!prop) return;
    s.cotxes.forEach((c, i) => {
      const k = (this.inflat[i]! += ((c.globus && c.globus > 1 ? 0 : 1) - this.inflat[i]!) * (c.globus > 1 ? 1 : damp(3, dt)));
      O.position.set(q.x + c.x - Math.sin(c.yaw) * 0.74, q.y + 2.5, q.z + c.z - Math.cos(c.yaw) * 0.74);
      O.rotation.set(-c.vz * 0.05, 0, c.vx * 0.05 + Math.sin(t * 2 + i) * 0.06);
      O.scale.setScalar(i ? Math.max(0.001, k) : 0.001);
      O.updateMatrix();
      this.globus.setMatrixAt(i, O.matrix);
    });
    O.scale.setScalar(1);
    O.rotation.set(0, 0, 0);
    fet(this.globus);
  }
  protected override neteja() {
    this.sim = null;
    this.posa(this.repos);
  }
  hud() {
    const { game: g, sim: s } = this;
    if (!s) return;
    g.ui.track(null);
    g.ui.action({ icon: 'auto', label: '' });
    g.ui.timer(s.t);
    g.ui.retol(`${s.petats} de ${s.n}`, 'globus petats');
  }
}

// ------------------------------------------------------------------ the red plane
export class Avio extends Viatge<Of<'avio'>> {
  sim: Vola | null = null;
  readonly pitch = 0.2;
  private readonly avions: THREE.Group[] = [];
  private readonly helixs: THREE.Object3D[] = [];
  private readonly bracos: THREE.Mesh[] = [];
  private readonly estrelles: THREE.InstancedMesh;
  private readonly fetes = new Set<number>();
  cmdUp = false;
  private over = 0;
  private motor = 0;
  constructor(game: Game, g: Of<'avio'>) {
    super(game, g);
    const { torre: t } = g;
    const braç = merge([
      part(new THREE.CylinderGeometry(0.09, 0.09, 1, 10).rotateX(Math.PI / 2).translate(0, 0, 0.5), '#ffc933', 0.3),
    ]);
    const cub = new THREE.Mesh(merge([part(new THREE.CylinderGeometry(0.62, 0.62, 0.46, 20), '#3a5fa8', 0.4), part(new THREE.TorusGeometry(0.64, 0.05, 8, 24).rotateX(Math.PI / 2), '#ffc933', 0.3)]), game.view.toy);
    cub.position.set(t.x, t.y + AVIO.eix + 0.03, t.z);
    cub.castShadow = true;
    game.scene.add(cub);
    for (let i = 0; i < 2; i++) {
      const a = game.view.mesh('avio');
      const h = game.view.mesh('helix', { shadow: false });
      h.position.set(0, -0.1, 1.28);
      a.add(h);
      const b = new THREE.Mesh(braç, game.view.toy);
      b.position.copy(cub.position);
      b.castShadow = true;
      game.scene.add(a, b);
      this.avions.push(a);
      this.helixs.push(h);
      this.bracos.push(b);
    }
    this.estrelles = molts(game, 'estrella', 24);
    this.estrelles.visible = false;
    game.scene.add(this.estrelles);
    this.posa(-0.6, AVIO.y0, 0);
  }
  /** Both planes: hers at angle a and the one of her sister on the other side. */
  private posa(a: number, h: number, puja: number) {
    const { torre: t } = this.g;
    this.avions.forEach((m, i) => {
      const f = a + i * Math.PI;
      const y = i ? (h + AVIO.y0) / 2 : h;
      m.position.set(t.x + Math.sin(f) * AVIO.r, t.y + y, t.z + Math.cos(f) * AVIO.r);
      // it flies along the circle, leaning to the inside
      m.rotation.set(-puja * (i ? 0.5 : 1), f + Math.PI / 2, -0.16, 'YXZ');
      const b = this.bracos[i]!;
      b.lookAt(m.position);
      b.scale.z = b.position.distanceTo(m.position) - 0.3;
    });
  }
  get dist() { return 8.6; }
  /** from behind, turned towards the bend, so that the next star is seen */
  get rumb() { return (this.sim?.a ?? 0) + Math.PI / 2 + Math.PI + 0.3; }
  protected override get mira0() { return this.g.torre; }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 2.8)) return null;
    return { label: 'Puja a l’avió', icon: 'avio', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    this.entra('avio', 'Mantén premut el botó gran per pujar i deixa’l anar per baixar. Agafa les estrelles!');
    g.ui.drive('golf', 'salta', 'Mantén premut per pujar');
    const sim = (this.sim = new Vola(g.active === 'mar' || g.ajuda.level(g.active) > 1));
    sim.onEvent = (e, i) => this.on(e, i);
    this.fetes.clear();
    this.over = 0;
    this.estrelles.count = sim.estrelles.length;
    SIS.forEach((s) => g.views[s].sit(this.avions[s === g.active ? 0 : 1]!, 0.06, -0.15));
    this.step(0);
    const b = g.me.body;
    g.cam.snap(b.x, b.y, b.z, this.rumb);
  }
  control(): boolean {
    if (!this.running) return false;
    const i = this.game.input;
    this.cmdUp = i.jumpHeld || i.my > 0.5;
    i.jump();
    if (i.action() || i.swap()) this.game.ui.toast('Per deixar-ho, toca la creu de dalt', 1400);
    return true;
  }
  step(dt: number) {
    const { game: g } = this;
    const s = this.sim!;
    s.step(dt, this.cmdUp);
    this.compta(s.wait);
    this.posa(s.a, s.h, s.vh * 0.09);
    SIS.forEach((k) => {
      const p = this.avions[k === g.active ? 0 : 1]!;
      g.situa(k, p.position.x, p.position.y, p.position.z, p.rotation.y, s.wait > 0 || s.done ? 0 : AVIO.w * AVIO.r);
      g.views[k].cheer = s.done;
    });
    if (dt && (this.motor -= dt) < 0) {
      this.motor = 0.85;
      g.audio.play('ganxo', 0, 0, 0.25);
    }
    if (s.done && (this.over += dt) > 1.6) {
      const [n, de] = [s.n, s.estrelles.length];
      this.premi(s.medalla);
      setTimeout(() => g.say(`${n} estrelles de ${de}!`, 2600), 2900);
    }
  }
  private on(e: AvioEvent, i: number) {
    const { game: g } = this;
    const p = this.avions[0]!.position;
    if (e === 'estrella') {
      this.fetes.add(i);
      g.audio.play('anella', this.sim!.n);
      g.fx.burst(p.x, p.y + 0.8, p.z, { n: 14, color: ['#ffd83d', '#ffffff'], kind: 1, size: 0.24, speed: 3, up: 3, life: 0.6 });
    } else if (e === 'volta') g.ui.toast(i === AVIO.voltes - 1 ? 'Última volta!' : `Volta ${i + 1}`, 1000);
    else if (e === 'fi') {
      g.audio.play('festa');
      this.confeti(p.x, p.y + 2, p.z);
    }
  }
  protected override neteja() {
    this.sim = null;
    this.estrelles.visible = false;
    this.posa(-0.6, AVIO.y0, 0);
  }
  override present(dt: number, t: number) {
    const s = this.sim;
    const { torre: q } = this.g;
    const prop = !this.lluny(q.x, q.z, 110);
    for (const o of [...this.avions, ...this.bracos]) o.visible = prop;
    for (const h of this.helixs) h.rotation.z += dt * (s ? 22 : 1.2);
    this.estrelles.visible = !!s;
    if (!s) return;
    s.estrelles.forEach((e, i) => {
      // only those of the next lap, so that it is clear which one comes now
      const falta = e.a - s.a;
      const si = !this.fetes.has(i) && falta > -0.4 && falta < 5.2;
      O.position.set(q.x + Math.sin(e.a) * AVIO.r, q.y + e.h + 0.75, q.z + Math.cos(e.a) * AVIO.r);
      O.rotation.set(0, e.a - Math.PI / 2 + Math.sin(t * 2 + i) * 0.4, 0);
      O.scale.setScalar(si ? (i === s.i ? 1.15 : 0.8) : 0.001);
      O.updateMatrix();
      this.estrelles.setMatrixAt(i, O.matrix);
    });
    O.scale.setScalar(1);
    fet(this.estrelles);
  }
  hud() {
    const { game: g, sim: s } = this;
    if (!s) return;
    g.ui.track(null);
    g.ui.action({ icon: 'estrella', label: '' });
    g.ui.retol(`${s.n} de ${s.estrelles.length}`, 'estrelles');
  }
}

// ------------------------------------------------------------------ zip lines
/** from the cable to the feet of each one, hanging from the bar */
const PENJA = { mar: 1.615, mir: 2.005 } as const;
/** how far in front of her the hands are, and how long the straps are made */
const MANS = { mar: 0.19, mir: 0.28 } as const;
const TIRES = 1.5;
/** the camera looks from a side, or the cable would be in the way */
const AL_COSTAT = 0.42;
/** the one behind */
const COA = 2.1;
/** The two sisters, each one under her trolley. */
class Penjades {
  private readonly g: Game;
  private readonly corrioles: THREE.Object3D[] = [];
  private soroll = 0;
  constructor(g: Game) {
    this.g = g;
    for (let i = 0; i < 2; i++) {
      const m = g.view.mesh('corriola');
      m.visible = false;
      m.scale.y = TIRES;
      g.scene.add(m);
      this.corrioles.push(m);
    }
  }
  posa(s: Tiro, dt: number) {
    const { g } = this;
    SIS.forEach((k, j) => {
      const d = Math.max(0.35, s.s - (k === g.active ? 0 : COA));
      const q = s.c.at(Math.min(d, s.c.fi));
      const gir = s.gir * (k === g.active ? 0.75 : 0.5);
      const h = PENJA[k];
      // swinging, she goes to the side and a bit up
      const [x, y] = [Math.sin(gir) * h, h * (1 - Math.cos(gir))];
      // the right of somebody who looks along yaw
      const [rx, rz] = [-Math.cos(s.c.yaw), Math.sin(s.c.yaw)];
      const e = MANS[k];
      g.situa(k, q.x + rx * x - Math.sin(s.c.yaw) * e, q.y - h + y, q.z + rz * x - Math.cos(s.c.yaw) * e, s.c.yaw, s.v);
      g.movers[k].body.grounded = false;
      g.views[k].penja = true;
      g.views[k].inclina = -gir;
      const m = this.corrioles[j]!;
      m.visible = true;
      m.position.set(q.x, q.y, q.z);
      m.rotation.set(0, s.c.yaw, -gir, 'YXZ');
    });
    if (dt && (this.soroll -= dt * s.v) < 0) {
      this.soroll = 1.5;
      g.audio.play('ganxo', 0, 0, 0.3);
    }
  }
  treu() {
    for (const m of this.corrioles) m.visible = false;
    for (const k of SIS) {
      this.g.views[k].penja = false;
      this.g.views[k].inclina = 0;
    }
  }
}
/** The rope itself: one thin tube. */
function corda(g: Game, c: Cable) {
  const pts = Array.from({ length: 15 }, (_, i) => { const q = c.at((i / 14) * c.len); return new THREE.Vector3(q.x, q.y, q.z); });
  const m = new THREE.Mesh(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.035, 5), '#3b3f4c', 0.5), g.view.toy);
  m.castShadow = true;
  m.matrixAutoUpdate = false;
  g.scene.add(m);
}

/** The long one, with stars. */
export class GranTirolina extends Viatge<Of<'tirolina'>> {
  sim: Tiro | null = null;
  override readonly asseguda = false;
  readonly pitch = 0.3;
  readonly cable: Cable;
  private readonly penjades: Penjades;
  private readonly estrelles: THREE.InstancedMesh;
  private readonly fetes = new Set<number>();
  cmdX = 0;
  private over = 0;
  constructor(game: Game, g: Of<'tirolina'>) {
    super(game, g);
    this.cable = new Cable(g);
    corda(game, this.cable);
    this.penjades = new Penjades(game);
    this.estrelles = molts(game, 'estrella', 12);
    this.estrelles.visible = false;
    game.scene.add(this.estrelles);
  }
  get dist() { return 6.4; }
  get rumb() { return this.cable.yaw + Math.PI + AL_COSTAT; }
  override get pressa() { return this.sim ? clamp(this.sim.v / 10) : 0; }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 2.2)) return null;
    return { label: 'Tira’t per la tirolina', icon: 'tirolina', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    this.entra('tirolina', 'Gronxa’t cap als costats per tocar les estrelles!');
    const sim = (this.sim = new Tiro(this.cable, true, g.active === 'mar' || g.ajuda.level(g.active) > 1));
    sim.onEvent = (e, i) => this.on(e, i);
    this.compte = 1;
    this.fetes.clear();
    this.over = 0;
    this.estrelles.count = sim.espurnes.length;
    this.step(0);
    const b = g.me.body;
    g.cam.snap(b.x, b.y, b.z, this.rumb);
  }
  control(): boolean {
    if (!this.running) return false;
    const i = this.game.input;
    this.cmdX = i.mx;
    i.jump();
    if (i.action() || i.swap()) this.game.ui.toast('Ara no es pot baixar!', 1200);
    return true;
  }
  step(dt: number) {
    const s = this.sim!;
    const abans = s.wait > 0;
    s.step(dt, this.cmdX);
    if (abans && s.wait <= 0) {
      this.game.ui.count('Som-hi!');
      this.game.audio.play('plana');
    }
    this.penjades.posa(s, dt);
    if (s.done && (this.over += dt) > 0.35) {
      const [n, de] = [s.n, s.espurnes.length];
      const m = s.medalla;
      this.baixa();
      aterra(this.game, this.g.b, { x: AVENTURA.x, z: AVENTURA.z });
      this.premi(m);
      setTimeout(() => this.game.say(`${n} estrelles de ${de}!`, 2600), 2900);
    }
  }
  private on(e: TiroEvent, i: number) {
    const { game: g } = this;
    const b = g.me.body;
    if (e === 'espurna') {
      this.fetes.add(i);
      g.audio.play('anella', this.sim!.n * 2);
      g.fx.burst(b.x, b.y + 1, b.z, { n: 14, color: ['#ffd83d', '#ffffff'], kind: 1, size: 0.24, speed: 3, up: 3, life: 0.6 });
    } else if (e === 'fi') {
      g.audio.play('festa');
      this.confeti(b.x, b.y + 1.6, b.z);
    }
  }
  protected override neteja() {
    this.sim = null;
    this.estrelles.visible = false;
    this.penjades.treu();
  }
  override present(_dt: number, t: number) {
    const s = this.sim;
    this.estrelles.visible = !!s;
    if (!s) return;
    const h = PENJA[this.game.active] - 0.55 * TIRES;
    const [rx, rz] = [-Math.cos(s.c.yaw), Math.sin(s.c.yaw)];
    s.espurnes.forEach((e, i) => {
      const q = s.c.at(e.s);
      const a = e.lloc * 0.75;
      O.position.set(q.x + rx * Math.sin(a) * h, q.y - Math.cos(a) * h, q.z + rz * Math.sin(a) * h);
      O.rotation.set(0, s.c.yaw + Math.PI + Math.sin(t * 2 + i) * 0.4, 0);
      O.scale.setScalar(this.fetes.has(i) ? 0.001 : 0.75);
      O.updateMatrix();
      this.estrelles.setMatrixAt(i, O.matrix);
    });
    O.scale.setScalar(1);
    fet(this.estrelles);
  }
  hud() {
    const { game: g, sim: s } = this;
    if (!s) return;
    g.ui.track(null);
    g.ui.action({ icon: 'tirolina', label: '' });
    g.ui.retol(`${s.n} de ${s.espurnes.length}`, 'estrelles');
  }
}

/** The short ones: always open, also in the middle of the circuit. */
export class Tirolines implements Mode {
  private readonly g: Game;
  readonly cables: readonly Cable[];
  private readonly penjades: Penjades;
  que: Tiro | null = null;
  readonly asseguda = false;
  readonly segueix = 0;
  readonly volant = true;
  readonly pitch = 0.3;
  readonly zona: Zone = 'garrotxa';
  /** not again just after landing where another one begins */
  private espera = 0;
  constructor(g: Game) {
    this.g = g;
    this.cables = g.layout.cables.map((c) => new Cable(c));
    for (const c of this.cables) corda(g, c);
    this.penjades = new Penjades(g);
  }
  get ocupada() { return !!this.que; }
  get dist() { return 6; }
  get rumb() { return this.que!.c.yaw + Math.PI + AL_COSTAT; }
  get pressa() { return this.que ? clamp(this.que.v / 11) : 0; }
  private aqui(r: number) {
    const b = this.g.me.body;
    return this.cables.find((c) => hyp(b.x - c.a.x, b.z - c.a.z) < r && Math.abs(b.y - c.a.y) < 0.8);
  }
  action(): Action | null {
    const c = this.aqui(1.7);
    return c ? { label: 'Tira’t per la tirolina', icon: 'tirolina', run: () => this.tira(c) } : null;
  }
  tira(c: Cable) {
    const { g } = this;
    if (!g.race) {
      g.baixa(true);
    }
    g.settleFlights();
    this.que = new Tiro(c);
    this.penjades.posa(this.que, 0);
    g.audio.play('plana');
  }
  control(): boolean {
    if (!this.que) return false;
    const i = this.g.input;
    this.x = i.mx;
    i.jump();
    i.action();
    i.swap();
    return true;
  }
  private x = 0;
  step(dt: number) {
    const s = this.que!;
    s.step(dt, this.x);
    this.penjades.posa(s, dt);
    if (!s.done) return;
    const { b, yaw } = s.c;
    this.baixa();
    this.espera = 1.2;
    const { g } = this;
    g.me.place(b.x, b.y + 0.05, b.z, yaw);
    g.pal.place(b.x - Math.sin(yaw) * 0.8, b.y + 0.05, b.z - Math.cos(yaw) * 0.8, yaw);
    g.enfoca();
    g.audio.play('bota');
    g.fx.burst(b.x, b.y + 0.2, b.z, { n: 12, color: '#ffffff', size: 0.3, speed: 1.6, up: 1, life: 0.5, gravity: 0, alpha: 0.7 });
  }
  present(dt: number) {
    this.espera -= dt;
    // in the race there is no button to press: reaching the mast is enough
    const { g } = this;
    if (this.que || this.espera > 0 || !g.playing || !g.race || g.ocupada || g.me.frozen || !g.me.body.grounded) return;
    const c = this.aqui(1.1);
    if (c && c.a === this.cables[0]!.a) this.tira(c);
  }
  hud() {
    this.g.ui.track(null);
    this.g.ui.action({ icon: 'tirolina', label: '' });
  }
  baixa() {
    if (!this.que) return;
    this.que = null;
    this.penjades.treu();
  }
}

// ------------------------------------------------------------------ tightrope
export class CordaFluixa extends Viatge<Of<'corda'>> {
  sim: Corda | null = null;
  override readonly asseguda = false;
  override readonly volant = false;
  readonly pitch = 0.22;
  private readonly cable: THREE.Mesh;
  private readonly perxa: THREE.Mesh;
  private readonly yaw: number;
  private readonly len: number;
  cmdX = 0;
  camina = false;
  private cau = 0;
  private over = 0;
  constructor(game: Game, g: Of<'corda'>) {
    super(game, g);
    const { a, b } = g;
    this.yaw = Math.atan2(b.x - a.x, b.z - a.z);
    this.len = hyp(b.x - a.x, b.z - a.z);
    this.cable = new THREE.Mesh(part(new THREE.CylinderGeometry(0.055, 0.055, this.len + 1, 8, 24).rotateX(Math.PI / 2), '#e3c58c', 0.7), game.view.toy);
    this.cable.position.set((a.x + b.x) / 2, a.y - 0.05, (a.z + b.z) / 2);
    this.cable.rotation.y = this.yaw;
    this.cable.castShadow = true;
    this.perxa = new THREE.Mesh(merge([
      part(new THREE.CylinderGeometry(0.028, 0.028, 2.5, 8).rotateZ(Math.PI / 2), '#fffaf2', 0.4),
      part(new THREE.SphereGeometry(0.075, 10, 8).translate(1.25, 0, 0), '#f0484e', 0.3),
      part(new THREE.SphereGeometry(0.075, 10, 8).translate(-1.25, 0, 0), '#3fa7e8', 0.3),
    ]), game.view.toy);
    this.perxa.castShadow = true;
    this.perxa.visible = false;
    game.scene.add(this.cable, this.perxa);
  }
  get dist() { return 5.2; }
  get rumb() { return this.yaw + Math.PI; }
  protected override get mira0() { return this.g.b; }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 1.7)) return null;
    return { label: 'Travessa la corda', icon: 'corda', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    this.entra('corda', 'Mantén premut el botó gran per caminar. Si t’inclines cap a un costat, mou el dit cap a l’altre!');
    g.ui.drive('golf', 'salta', 'Mantén premut per caminar');
    const sim = (this.sim = new Corda(this.len, g.active, g.ajuda.level(g.active)));
    sim.onEvent = (e) => this.on(e);
    this.cau = this.over = 0;
    this.step(0);
    const b = g.me.body;
    g.cam.snap(b.x, b.y, b.z, this.rumb);
  }
  control(): boolean {
    if (!this.running) return false;
    const i = this.game.input;
    this.cmdX = i.mx;
    this.camina = i.jumpHeld || i.my > 0.6;
    i.jump();
    if (i.action() || i.swap()) this.game.ui.toast('Per deixar-ho, toca la creu de dalt', 1400);
    return true;
  }
  step(dt: number) {
    const { game: g, g: { a, b } } = this;
    const s = this.sim!;
    s.step(dt, this.cmdX, this.camina);
    this.cau = Math.max(0, this.cau - dt);
    const u = s.s / s.len;
    const mig = Math.sin(u * Math.PI);
    const [x, y, z] = [a.x + (b.x - a.x) * u, a.y - 0.12 * mig, a.z + (b.z - a.z) * u];
    const v = g.views[g.active];
    if (this.cau > 0) {
      // she bounces on the mattress and comes back up
      const k = 1 - this.cau / 1.5;
      const h = k < 0.35 ? a.y - (a.y - AVENTURA.y - 0.4) * (k / 0.35) ** 2 : AVENTURA.y + 0.4 + (a.y - AVENTURA.y - 0.4) * Math.sin(((k - 0.35) / 0.65) * 1.57) + Math.sin(((k - 0.35) / 0.65) * Math.PI) * 0.8;
      g.situa(g.active, x, h, z + 0.9 * Math.sin(k * Math.PI), this.yaw, 0);
      g.me.body.grounded = false;
      v.inclina = 0;
    } else {
      g.situa(g.active, x, y, z, this.yaw, s.v);
      v.inclina = -s.q * 0.42;
    }
    v.equilibri = this.cau <= 0;
    // her sister waits on the other side, cheering
    g.situa(g.pal.sis, b.x + 0.9, b.y, b.z, this.yaw + Math.PI, 0);
    this.perxa.visible = this.cau <= 0;
    this.perxa.position.set(x + Math.sin(this.yaw) * 0.3, y + (g.active === 'mar' ? 0.62 : 0.86), z + Math.cos(this.yaw) * 0.3);
    this.perxa.rotation.set(0, this.yaw, -s.q * 0.6, 'YXZ');
    if (s.done && (this.over += dt) > 0.5) {
      const m = s.medalla;
      const n = s.caigudes;
      this.baixa();
      aterra(g, { x: b.x + 0.8, y: b.y, z: b.z }, { x: b.x + 4, z: b.z });
      this.premi(m);
      if (!n) setTimeout(() => g.say('Sense caure ni una vegada!', 2600), 2900);
    }
  }
  private on(e: CordaEvent) {
    const { game: g } = this;
    const b = g.me.body;
    if (e === 'cau') {
      this.cau = 1.5;
      g.audio.play('bota');
      g.stumble();
      g.ui.toast('Ui! Torna-hi, el matalàs és tou', 1500);
      g.fx.burst(b.x, AVENTURA.y + 0.5, b.z + 0.8, { n: 14, color: '#ffffff', size: 0.35, speed: 1.6, up: 1.6, life: 0.6, gravity: 2, alpha: 0.8 });
    } else if (e === 'meitat') {
      g.audio.play('riu', g.pal.sis === 'mar' ? 1 : 0);
      g.ui.toast('Ja ets a la meitat!', 1200);
    } else {
      g.audio.play('festa');
      this.confeti(b.x, b.y + 1.5, b.z);
    }
  }
  protected override neteja() {
    this.sim = null;
    this.perxa.visible = false;
    for (const s of SIS) {
      this.game.views[s].inclina = 0;
      this.game.views[s].equilibri = false;
      this.game.views[s].mood = 'normal';
    }
  }
  override present() {
    const s = this.sim;
    if (!s) return;
    this.game.views[this.game.pal.sis].mood = 'festa';
  }
  hud() {
    const { game: g, sim: s } = this;
    if (!s) return;
    g.ui.track(null);
    g.ui.action({ icon: 'corda', label: '' });
    g.ui.retol(`${Math.round((s.s / s.len) * 100)} %`, s.caigudes === 1 ? '1 caiguda' : `${s.caigudes} caigudes`);
  }
}

// ------------------------------------------------------------------ explorers of volcanoes
export class Explora extends Challenge<Of<'explora'>> {
  readonly vistos = new Set<number>();
  private readonly marques: THREE.InstancedMesh;
  constructor(game: Game, g: Of<'explora'>) {
    super(game, g);
    this.marques = new THREE.InstancedMesh(part(new THREE.OctahedronGeometry(0.2), WHO_COLOR.tots, 0.3), game.view.toyMany, g.llocs.length);
    this.marques.frustumCulled = false;
    game.scene.add(this.marques);
  }
  protected override undone() {
    super.undone();
    this.vistos.clear();
  }
  get falten() { return this.g.llocs.filter((_, i) => !this.vistos.has(i)); }
  override action(): Action | null {
    const i = this.g.llocs.findIndex((p) => this.near(p, 2));
    if (i < 0) return null;
    return { label: 'Mira-ho amb la lupa', icon: 'lupa', run: () => this.mira(i) };
  }
  mira(i: number) {
    const { game: g } = this;
    const p = this.g.llocs[i]!;
    const nou = !this.vistos.has(i);
    this.vistos.add(i);
    const n = this.vistos.size;
    const de = this.g.llocs.length;
    g.say(`${p.nom}${nou && !this.done ? ` (${n} de ${de})` : ''}. ${p.text}`, 6500);
    if (!nou || this.done) return;
    g.audio.play('be');
    g.fx.burst(p.x, p.y + 1.6, p.z, { n: 16, color: ['#ffd83d', '#ffffff'], kind: 1, size: 0.22, speed: 2.4, up: 3, life: 0.8 });
    // time to read it before the star
    if (n === de) setTimeout(() => !this.done && g.award(this, 'si'), 3600);
  }
  override tick() {
    const t = this.game.time;
    const c = this.game.cam.cam.position;
    this.marques.visible = this.game.playing && hyp(c.x + 180, c.z + 55) < 95;
    if (!this.marques.visible) return;
    this.g.llocs.forEach((p, i) => {
      O.position.set(p.x, p.y + 2.1 + Math.sin(t * 2.4 + i) * 0.12, p.z);
      O.rotation.set(0, t * 1.6, 0);
      O.scale.setScalar(this.done || this.vistos.has(i) ? 0.001 : 1);
      O.updateMatrix();
      this.marques.setMatrixAt(i, O.matrix);
    });
    O.scale.setScalar(1);
    O.rotation.set(0, 0, 0);
    this.marques.instanceMatrix.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ mirrors and dolls
const FORMES = [[1.75, 0.66, 1.75, 'Que amples!'], [0.62, 1.55, 0.62, 'Que altes!'], [0.5, 0.5, 0.5, 'Que petites!']] as const;
export class Classic {
  private readonly g: Game;
  private readonly miralls: { x: number; y: number; z: number; yaw: number }[];
  private readonly ninots: { x: number; y: number; z: number; yaw: number; o: THREE.Object3D; t: number }[] = [];
  private readonly k: Record<Sis, number[]> = { mar: [1, 1, 1], mir: [1, 1, 1] };
  private ara = -1;
  private nota = 0;
  constructor(g: Game) {
    this.g = g;
    this.miralls = g.layout.coses.filter((c) => c.que === 'mirall');
    for (const c of this.miralls) this.planta('mirall', c);
    for (const [i, c] of g.layout.coses.filter((q) => q.que === 'automat').entries()) {
      const caixa = this.planta('automat', c);
      const o = g.view.mesh(['lloro', 'gat', 'granota'][i % 3]!);
      o.scale.setScalar(0.62);
      o.position.set(0, 1.08, -0.02);
      caixa.add(o);
      this.ninots.push({ ...c, o, t: 0 });
    }
  }
  private planta(nom: string, c: { x: number; y: number; z: number; yaw: number }) {
    const m = this.g.view.mesh(nom);
    m.position.set(c.x, c.y, c.z);
    m.rotation.y = c.yaw;
    this.g.scene.add(m);
    return m;
  }
  /** music while a doll dances */
  get musica() { return this.ninots.some((n) => n.t > 0); }
  action(): Action | null {
    const b = this.g.me.body;
    for (const n of this.ninots) if (n.t <= 0 && hyp(n.x - b.x, n.z - b.z) < 2 && Math.abs(n.y - b.y) < 1.5) return { label: 'Posa-hi una moneda', icon: 'ma', run: () => this.balla(n) };
    return null;
  }
  private balla(n: (typeof this.ninots)[number]) {
    n.t = 7;
    this.g.audio.play('click');
    this.g.audio.play('regal');
    this.g.fx.burst(n.x, n.y + 2.7, n.z - 0.6, { n: 18, color: COLORS, kind: 2, size: 0.13, speed: 2, up: 3, life: 1.2, gravity: 5 });
  }
  update(dt: number, t: number) {
    const { g } = this;
    for (const [i, n] of this.ninots.entries()) {
      if (n.t <= 0) continue;
      n.t -= dt;
      const on = Math.min(1, n.t * 2);
      // it moves by jerks, as the old machines do
      const s = Math.floor(t * 7) / 7;
      n.o.rotation.y = Math.sin(s * 3 + i) * 0.9 * on;
      n.o.rotation.z = Math.sin(s * 7) * 0.16 * on;
      n.o.position.y = 1.08 + Math.abs(Math.sin(s * 5)) * 0.13 * on;
      if ((this.nota -= dt) < 0) {
        this.nota = 0.29;
        g.audio.play('nota', [0, 2, 4, 5, 4, 2, 0, 4][Math.floor(n.t / 0.29) % 8]!, 0, 0.4);
      }
    }
    // in front of a mirror they become what they see in it
    let qui = -1;
    for (const s of SIS) {
      const b = g.movers[s].body;
      const i = g.race || g.ocupada ? -1 : this.miralls.findIndex((m) => {
        const [dx, dz] = [b.x - m.x, b.z - m.z];
        const front = dx * Math.sin(m.yaw) + dz * Math.cos(m.yaw);
        return front > 0.2 && front < 2.7 && Math.abs(dx * Math.cos(m.yaw) - dz * Math.sin(m.yaw)) < 1.2 && Math.abs(b.y - m.y) < 2;
      });
      if (s === g.active) qui = i;
      const to = i < 0 ? null : FORMES[i % 3]!;
      const k = this.k[s];
      for (const a of [0, 1, 2] as const) k[a]! += ((to ? to[a] : 1) - k[a]!) * damp(6, dt);
      g.views[s].root.scale.set(k[0]!, k[1]!, k[2]!);
    }
    if (qui !== this.ara) {
      this.ara = qui;
      if (qui >= 0) {
        g.ui.toast(FORMES[qui % 3]![3], 1500);
        g.audio.play('riu', g.active === 'mar' ? 1 : 0);
      }
    }
  }
}
