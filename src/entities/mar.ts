/** The sea of Calonge inside the game: paddle boards, the motor boat, their games and the sand castle. The rules are in aigua.ts. */
import * as THREE from 'three';
import { clamp, damp, hyp } from '../engine/math.ts';
import { makeSolid, overlaps, topAt, type Solid } from '../engine/physics.ts';
import { ferm } from '../worlds/arribada.ts';
import type { Goal } from '../worlds/layout.ts';
import { ANELL, Castell, Nau, ona, PAS_BOIA, Prova, segueix, type Aigua, type NauEvent, type Vaixell } from './aigua.ts';
import { Challenge, WHO_COLOR, type Action } from './challenges.ts';
import type { Sis } from './control.ts';
import type { Game } from './game.ts';
import type { Mode } from './modes.ts';
import type { Point } from './pilot.ts';

type Of<K extends Goal['kind']> = Extract<Goal, { kind: K }>;
const AIGUA = ['#ffffff', '#c9f2ff', '#8edcf2'];
const O = new THREE.Object3D();
const SIS = ['mar', 'mir'] as const;

/** Somewhere to get on: where they stand and where the craft waits in the water. */
export interface Amarra { que: Vaixell; at: Point; nau: { x: number; z: number; yaw: number } }

export class Mar implements Mode {
  private readonly game: Game;
  readonly zona = 'platja';
  prova: AlMar | null = null;
  nau: Nau | null = null;
  private pal: Nau | null = null;
  readonly aigua: Aigua;
  private readonly taules: Record<Sis, THREE.Group>;
  private readonly rems: Record<Sis, THREE.Group>;
  private readonly llanxa: THREE.Group;
  /** crafts waiting at their place */
  private readonly quietes: { a: Amarra; o: THREE.Group }[] = [];
  private des: Amarra | null = null;
  private readonly cmd = { x: 0, z: 0 };
  private terraT = 0;
  private terra: Point | null = null;
  private motor = 0;

  constructor(game: Game) {
    this.game = game;
    const w = game.world;
    this.aigua = {
      heightAt: (x, z) => game.terrain.heightAt(x, z),
      xoca: (x, z, r) => w.query(x, z, r).some((s: Solid) => s.y0 < 1.6 && topAt(s, x, z) > -0.3 && overlaps(s, x, z, r)),
    };
    const g = (n: string) => {
      const o = new THREE.Group();
      o.add(game.view.mesh(n));
      o.visible = false;
      game.scene.add(o);
      return o;
    };
    this.taules = { mar: g('taula_mar'), mir: g('taula_mir') };
    this.taules.mar.scale.setScalar(0.88);
    this.llanxa = g('llanxa');
    const rem = (s: Sis) => {
      const o = game.view.mesh(`rem_${s}`);
      o.scale.setScalar(s === 'mar' ? 0.76 : 1.02);
      o.visible = false;
      game.views[s].root.add(o);
      return o;
    };
    this.rems = { mar: rem('mar'), mir: rem('mir') };
    const { layout } = game;
    for (const a of [...layout.amarres, ...layout.goals.flatMap((q) => (q.kind === 'aigua' ? [q.amarra] : []))]) this.amarra(a);
  }
  /** Boards lie on the sand, side by side; the boat floats beside the pier. */
  private amarra(a: Amarra) {
    const o = new THREE.Group();
    const { view, terrain } = this.game;
    if (a.que === 'barca') {
      o.add(view.mesh('llanxa'));
      o.position.set(a.nau.x, 0, a.nau.z);
      o.rotation.y = a.nau.yaw;
    } else {
      for (const [n, k, s] of [['taula_mar', -0.6, 0.88], ['taula_mir', 0.6, 1]] as const) {
        const b = view.mesh(n);
        const [x, z] = [a.at.x + k + 1.9, a.at.z + 0.5];
        b.position.set(x, terrain.heightAt(x, z) + 0.05, z);
        b.rotation.set(Math.atan2(terrain.heightAt(x, z - 1) - terrain.heightAt(x, z + 1), 2), k * 0.2, 0, 'YXZ');
        b.scale.setScalar(s);
        o.add(b);
      }
    }
    this.game.scene.add(o);
    this.quietes.push({ a, o });
  }

  get ocupada() { return !!this.nau; }
  get asseguda() { return true; }
  get dist() { return this.nau?.que === 'barca' ? 9.2 : 6.6; }
  get segueix() { return 1.7; }
  get pressa() { return this.nau ? clamp(this.nau.v / 14 - 0.35) + (this.nau.boost > 0 ? 0.35 : 0) : 0; }

  // ------------------------------------------------------------------ on and off
  action(): Action | null {
    const b = this.game.me.body;
    for (const a of this.game.layout.amarres)
      if (hyp(a.at.x - b.x, a.at.z - b.z) < 2.3 && Math.abs(a.at.y - b.y) < 1.5) return { label: a.que === 'barca' ? 'Passeig en barca' : 'Passeig amb la taula', icon: a.que === 'barca' ? 'barca' : 'rem', run: () => this.puja(a, null) };
    return null;
  }
  /** On board: for a game, or just to go around. */
  puja(a: Amarra, prova: AlMar | null) {
    const g = this.game;
    g.baixa(true);
    g.settleFlights();
    this.des = a;
    this.prova = prova;
    this.terra = null;
    const nau = (this.nau = new Nau(a.que, this.aigua));
    nau.posa(a.nau.x, a.nau.z, a.nau.yaw);
    nau.onEvent = (e) => this.on(e, nau, true);
    this.pal = null;
    if (a.que === 'barca') {
      this.llanxa.visible = true;
      g.views[g.active].sit(this.llanxa, 0.47, 0.5);
      g.views[g.pal.sis].sit(this.llanxa, 0.47, -0.66);
    } else {
      const p = (this.pal = new Nau('taula', this.aigua));
      p.posa(a.nau.x - 2, a.nau.z - 1.2, a.nau.yaw);
      p.onEvent = (e) => this.on(e, p, false);
      for (const s of SIS) {
        this.taules[s].visible = this.rems[s].visible = true;
        g.views[s].rem = { fase: 0, costat: 1 };
      }
    }
    for (const q of this.quietes) if (q.a === a) q.o.visible = false;
    this.mirall(0);
    g.audio.play('esquitx');
    if (a.que === 'barca') g.audio.play('motor');
    g.cam.snap(nau.x, 0.1, nau.z, nau.yaw + Math.PI);
    const clau = `mar:${prova?.g.id ?? a.que}`;
    if (!g.save.data.seen.includes(clau)) {
      g.save.data.seen.push(clau);
      g.say(prova ? { anecs: 'Troba els aneguets: et seguiran en fila!', portes: 'Rema entre les dues boies de cada porta', dofi: 'Segueix el dofí! Et vol ensenyar el mar' }[prova.g.que] : 'Ves on vulguis! Quan siguis a prop de terra, podràs baixar', 4200);
    }
  }
  /** Off, without deciding where they go. */
  baixa() {
    if (!this.nau) return;
    const g = this.game;
    this.nau = this.pal = this.prova = null;
    this.llanxa.visible = false;
    for (const s of SIS) {
      this.taules[s].visible = this.rems[s].visible = false;
      g.views[s].rem = null;
      g.views[s].cheer = false;
      g.views[s].stand(g.scene);
    }
    for (const q of this.quietes) q.o.visible = true;
    g.ui.timer(null);
  }
  /** Back on dry land beside a point. */
  aterra(p: Point, yaw: number) {
    const g = this.game;
    this.baixa();
    const y = g.world.support(p.x, p.z, p.y + 0.6).y;
    g.me.place(p.x, y + 0.05, p.z, yaw);
    for (const k of [1.1, -1.1, 0]) {
      const [x, z] = [p.x + Math.cos(yaw) * k, p.z - Math.sin(yaw) * k];
      if (k && !ferm(g.world, x, g.world.support(x, z, y + 0.5).y, z)) continue;
      g.pal.place(x, g.world.support(x, z, y + 0.5).y + 0.05, z, yaw);
      break;
    }
    g.cam.snap(p.x, y, p.z, yaw + Math.PI);
    g.audio.play('terra', 0.5);
  }
  /** Firm ground within reach of the craft. */
  private costa(): Point | null {
    const n = this.nau!;
    const w = this.game.world;
    for (let r = 1.6; r < 6; r += 0.7)
      for (let k = 0; k < 14; k++) {
        const a = n.yaw + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (Math.PI / 7);
        const [x, z] = [n.x + Math.sin(a) * r, n.z + Math.cos(a) * r];
        const s = w.support(x, z, 1.7);
        if (!s.water && s.y > 0.05 && ferm(w, x, s.y, z)) return { x, y: s.y, z };
      }
    return null;
  }

  // ------------------------------------------------------------------ frame
  control(): boolean {
    if (!this.nau) return false;
    const g = this.game;
    const i = g.input;
    const w = g.toWorld(i.mx, i.my);
    this.cmd.x = w.x;
    this.cmd.z = w.z;
    if (i.jump()) this.nau.salta();
    const [act, out] = [i.action(), i.swap()];
    if (!this.prova && (out || (act && this.terra))) {
      if (this.terra) this.aterra(this.terra, this.nau.yaw);
      else g.ui.toast('Acosta’t a terra per baixar', 1500);
    } else if (out) g.ui.toast('Primer acabem aquest joc', 1400);
    else if (act && (!this.prova || this.prova.sim!.wait <= 0)) this.nau.impuls();
    return true;
  }
  step(dt: number) {
    const n = this.nau;
    if (!n) return;
    const { x, z } = this.cmd;
    if (this.prova) this.prova.step(dt, x, z);
    else {
      n.step(dt, x, z);
      if ((this.terraT -= dt) < 0) {
        this.terraT = 0.25;
        this.terra = n.v < 7 ? this.costa() : null;
      }
    }
    if (!this.nau) return;
    if (this.pal && (!this.prova || this.prova.sim!.wait <= 0)) segueix(this.pal, n, dt);
    this.mirall(dt);
  }
  /** Boards, boat and sisters where the rules say. */
  private mirall(dt: number) {
    const g = this.game;
    const n = this.nau!;
    const t = g.time;
    const festa = !!this.prova?.sim?.done;
    if (n.que === 'barca') {
      const o = this.llanxa;
      const y = ona(n.x, n.z, t) + n.y;
      o.position.set(n.x, y, n.z);
      o.rotation.set(-0.02 - clamp(n.v / 9) * 0.09 - clamp(n.vy * 0.05, -0.2, 0.25) + Math.sin(t * 1.6) * 0.015, n.yaw, n.lean * 0.17 + Math.sin(t * 1.25) * 0.02, 'YXZ');
      for (const s of SIS) {
        g.situa(s, n.x, y + 0.2, n.z, n.yaw, n.v);
        g.views[s].steer = -n.lean;
        g.views[s].cheer = festa || n.y > 0.1;
      }
      if (dt) this.estela(n, dt, 0.8);
      if ((this.motor -= dt) < 0 && n.v > 1) {
        this.motor = 0.34;
        g.audio.play('ronc', 0, 0, 0.12 + n.v * 0.02);
      }
      return;
    }
    for (const [s, q] of [[g.active, n], [g.pal.sis, this.pal!]] as const) {
      const o = this.taules[s];
      const y = ona(q.x, q.z, t) + q.y;
      o.position.set(q.x, y, q.z);
      o.rotation.set(-clamp(q.v / 5) * 0.05 - clamp(q.vy * 0.06, -0.25, 0.3) + Math.sin(t * 1.9 + (s === 'mar' ? 0 : 2)) * 0.025, q.yaw, q.lean * 0.16, 'YXZ');
      g.situa(s, q.x, y + 0.1, q.z, q.yaw, q.v);
      const v = g.views[s];
      const p = v.rem!;
      const abans = p.fase;
      p.fase = q.rem;
      // a few strokes on each side; turning, on the outer one
      const vol = Math.abs(q.lean) > 0.25 ? Math.sign(q.lean) : Math.sin(q.rem / 7) > 0 ? 1 : -1;
      p.costat += (vol - p.costat) * (dt ? damp(7, dt) : 1);
      v.cheer = festa;
      const r = this.rems[s];
      const h = s === 'mar' ? 0.74 : 1.0;
      r.position.set(p.costat * 0.31 * h, h * (festa ? 1.5 : 0.98), 0.3 * h);
      r.rotation.set(festa ? 0 : Math.sin(q.rem) * 0.5 - 0.1, 0, festa ? 1.57 : p.costat * 0.3);
      if (dt) {
        this.estela(q, dt, 0.35);
        if (Math.floor(abans / (Math.PI * 2)) !== Math.floor(q.rem / (Math.PI * 2)) && q.v > 0.8) {
          if (q === n) g.audio.play('esquitx', 0, 0, 0.18);
          const c = Math.cos(q.yaw);
          const z = Math.sin(q.yaw);
          g.fx.burst(q.x - c * p.costat * 0.6 + z * 0.4, 0.08, q.z + z * p.costat * 0.6 + c * 0.4, { n: 4, color: AIGUA, speed: 1, up: 1.4, size: 0.16, life: 0.45, gravity: 6 });
        }
      }
    }
  }
  private estela(n: Nau, dt: number, w: number) {
    if (n.y > 0 || Math.random() > dt * n.v * 9) return;
    const s = Math.sin(n.yaw);
    const c = Math.cos(n.yaw);
    const back = n.que === 'barca' ? 2.2 : 1.2;
    const k = (Math.random() - 0.5) * 2 * w;
    this.game.fx.burst(n.x - s * back + c * k, 0.06, n.z - c * back - s * k, { n: 1, color: AIGUA, speed: 0.35, up: 0.3, size: 0.32 + w * 0.35, life: 0.9, gravity: 0.4, alpha: 0.75, flat: true });
  }
  private on(e: NauEvent, n: Nau, mine: boolean) {
    const g = this.game;
    const s = mine ? g.active : g.pal.sis;
    if (e === 'xap') {
      g.fx.burst(n.x, 0.1, n.z, { n: 22, color: AIGUA, speed: 3, up: 3, size: 0.26, life: 0.6, gravity: 8 });
      g.views[s].bump(0.5);
      if (mine) g.audio.play('esquitx');
    }
    if (!mine) return;
    if (e === 'salt') g.audio.play('salt', s === 'mir' ? 1 : 0);
    else if (e === 'impuls') g.audio.play('turbo', 0, 0, 0.6);
    else if (e === 'xoc') {
      g.audio.play('xoc', 0.6);
      g.cam.shake(0.14);
      g.fx.burst(n.x, 0.2, n.z, { n: 12, color: AIGUA, speed: 2.4, up: 2.4, size: 0.22, life: 0.5, gravity: 7 });
    }
  }
  present(_dt: number, t: number) {
    const c = this.game.cam.cam.position;
    for (const { a, o } of this.quietes) {
      if (a === this.des && this.nau) continue;
      o.visible = hyp(c.x - a.at.x, c.z - a.at.z) < 85;
      if (a.que !== 'barca') continue;
      o.position.y = ona(a.nau.x, a.nau.z, t);
      o.rotation.z = Math.sin(t * 1.2 + a.nau.x) * 0.035;
    }
  }
  hud() {
    const { game: g, nau: n } = this;
    if (!n) return;
    g.ui.track(null);
    if (!this.prova) g.ui.action(this.terra ? { icon: 'baixa', label: 'Baixa a terra' } : { icon: 'turbo', label: n.cool <= 0 ? 'Impuls' : '' });
    else {
      g.ui.action({ icon: 'turbo', label: n.cool <= 0 && this.prova.sim!.wait <= 0 ? 'Impuls' : '' });
      this.prova.marcador();
    }
  }
}

// ------------------------------------------------------------------ ducklings, gates and the dolphin
export class AlMar extends Challenge<Of<'aigua'>> {
  sim: Prova | null = null;
  private over = 0;
  private readonly things = new THREE.Group();
  private readonly anecs: THREE.InstancedMesh | null = null;
  private readonly boies: THREE.InstancedMesh[] = [];
  private readonly dofi: THREE.Group | null = null;
  private readonly fletxa: THREE.Mesh;
  private readonly portes: Prova;
  private dalt = false;
  private readonly hop: number[];

  constructor(game: Game, g: Of<'aigua'>) {
    super(game, g);
    // the same gates that the game will use
    const n = new Nau(g.amarra.que, game.mar.aigua);
    n.posa(g.amarra.nau.x, g.amarra.nau.z, g.amarra.nau.yaw);
    this.portes = new Prova(g.que, g.punts, g.amarra.nau, n);
    this.hop = g.punts.map(() => 0);
    const many = (name: string, k: number) => {
      const m = new THREE.InstancedMesh(game.view.assets.get(name).toy, game.view.toyMany, k);
      m.castShadow = true;
      m.customDepthMaterial = game.view.depthMany;
      m.frustumCulled = false;
      this.things.add(m);
      return m;
    };
    if (g.que === 'anecs') this.anecs = many('aneguet', g.punts.length);
    if (g.que === 'portes') this.boies = [many('boia_v', Math.ceil(g.punts.length / 2) * 2), many('boia_b', Math.floor(g.punts.length / 2) * 2)];
    if (g.que === 'dofi') {
      this.dofi = game.view.mesh('dofi');
      this.dofi.scale.setScalar(1.35);
      this.things.add(this.dofi);
    }
    this.fletxa = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.72, 4).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#ffb62e', emissive: '#ff9a1e', emissiveIntensity: 0.45 }));
    this.things.add(this.fletxa);
    this.things.visible = false;
    this.group.add(this.things);
  }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 2.3)) return null;
    return this.g.que === 'dofi' ? { label: 'Segueix el dofí', icon: 'barca', run: () => this.start() } : { label: this.g.que === 'anecs' ? 'Busca els aneguets' : 'Comença l’eslàlom', icon: 'rem', run: () => this.start() };
  }
  start() {
    this.right();
    const { game, g } = this;
    game.race = this;
    game.mar.puja(g.amarra, this);
    const sim = (this.sim = new Prova(g.que, g.punts, g.amarra.nau, game.mar.nau!, game.ajuda.level(game.active)));
    sim.onEvent = (e, i) => this.on(e, i);
    this.hop.fill(0);
    this.running = true;
    this.over = 0;
    game.ui.count('3');
    game.audio.play('compte');
  }
  override abort() {
    if (!this.running) return;
    this.leave();
  }
  private leave() {
    const { game, g } = this;
    this.running = false;
    this.sim = null;
    game.race = null;
    game.mar.aterra(g.at, Math.atan2(g.amarra.nau.x - g.at.x, g.amarra.nau.z - g.at.z));
  }
  private finish() {
    const { game, g } = this;
    const { t } = this.sim!;
    this.leave();
    if (g.que === 'anecs') {
      game.award(this, 'si');
      return;
    }
    const best = game.save.data.best[g.id];
    const rec = best === undefined || t < best;
    if (rec) game.save.data.best[g.id] = t;
    game.award(this, t <= g.or ? 'or' : t <= g.plata ? 'plata' : 'bronze', { t, rec: rec && best !== undefined });
  }
  step(dt: number, dx: number, dz: number) {
    const { game } = this;
    const sim = this.sim!;
    const a = Math.ceil(sim.wait);
    sim.step(dt, dx, dz);
    const b = Math.ceil(sim.wait);
    if (b < a) {
      game.ui.count(b > 0 ? String(b) : 'Som-hi!');
      game.audio.play('compte', b > 0 ? 0 : 1);
    }
    if (sim.done && (this.over += dt) > 1.4) this.finish();
  }
  private on(e: 'punt' | 'tots' | 'meta', i: number) {
    const { game: g, sim } = this;
    const p = this.g.punts[i]!;
    if (e === 'meta') {
      const b = g.me.body;
      g.audio.play('festa');
      g.fx.burst(b.x, b.y + 1.6, b.z, { n: 40, color: ['#ff7fb2', '#ffd83d', '#49c3dc', '#ffffff'], kind: 2, size: 0.17, speed: 4, up: 6, life: 1.5, gravity: 6 });
      return;
    }
    this.hop[i] = 1;
    g.audio.play(this.g.que === 'anecs' ? 'amic' : 'anella', sim!.fetes);
    g.fx.burst(p.x, 0.7, p.z, { n: 14, color: ['#ffd83d', '#ffffff'], kind: 1, size: 0.24, speed: 2.8, up: 3, life: 0.7 });
    if (e === 'tots') g.say('Ja hi són tots! Torna cap a la platja', 3400);
  }
  marcador() {
    const s = this.sim;
    if (s) this.game.ui.timer(s.t, s.fetes, s.n, this.g.que === 'anecs' ? 'aneguets' : this.g.que === 'portes' ? 'portes' : 'salts');
  }
  override tick(dt: number) {
    const { game, g, sim } = this;
    const b = game.me.body;
    this.things.visible = this.running || (!game.race && (g.who === 'tots' || g.who === game.active) && hyp(b.x - g.at.x, b.z - g.at.z) < 30);
    if (!this.things.visible) return;
    const t = game.time;
    for (let i = 0; i < this.hop.length; i++) this.hop[i] = Math.max(0, this.hop[i]! - dt * 1.2);
    if (this.anecs) {
      g.punts.forEach((p, i) => {
        const k = sim ? sim.fila.indexOf(i) : -1;
        const q = k >= 0 ? sim!.lloc(k) : p;
        const s = k >= 0 ? sim!.lloc(k - 0.6) : null;
        O.position.set(q.x, ona(q.x, q.z, t) - 0.03 + Math.sin(this.hop[i]! * Math.PI) * 0.9, q.z);
        O.rotation.set(Math.sin(t * 2.6 + i) * 0.07, s ? Math.atan2(s.x - q.x, s.z - q.z) : t * 0.5 + i * 2, Math.sin(t * 2 + i) * 0.08);
        O.scale.setScalar(1.25);
        O.updateMatrix();
        this.anecs!.setMatrixAt(i, O.matrix);
      });
      this.anecs.instanceMatrix.needsUpdate = true;
    }
    this.boies.forEach((m, c) => {
      this.portes.portes.forEach((p, i) => {
        if (i % 2 !== c) return;
        for (const k of [0, 1]) {
          const s = (k ? 1 : -1) * PAS_BOIA;
          const [x, z] = [p.x + Math.cos(p.yaw) * s, p.z - Math.sin(p.yaw) * s];
          O.position.set(x, ona(x, z, t) + 0.05 + Math.sin(this.hop[i]! * Math.PI) * 0.4, z);
          O.rotation.set(Math.sin(t * 1.7 + i + k) * 0.08, p.yaw + (k ? 0 : Math.PI), Math.sin(t * 1.4 + i) * 0.08);
          O.scale.setScalar(sim?.fets[i] ? 0.8 : 1.15);
          O.updateMatrix();
          m.setMatrixAt((i >> 1) * 2 + k, O.matrix);
        }
      });
      m.instanceMatrix.needsUpdate = true;
    });
    O.rotation.set(0, 0, 0);
    O.scale.setScalar(1);
    if (this.dofi) this.neda(dt, t);
    const to = sim && !sim.done ? sim.target : null;
    this.fletxa.visible = !!to && this.g.que !== 'dofi';
    if (to) {
      this.fletxa.position.set(to.x, 2.4 + Math.sin(t * 5) * 0.15, to.z);
      this.fletxa.rotation.y = t * 1.6;
    }
  }
  /** Leap after leap, in front of the boat. */
  private neda(_dt: number, t: number) {
    const { sim, game } = this;
    const d = this.dofi!;
    const s = sim ? sim.s : 0;
    const q = sim ? sim.al(s) : { x: this.g.amarra.nau.x - 6 + Math.cos(t * 0.6) * 3, z: this.g.amarra.nau.z + 5 + Math.sin(t * 0.6) * 3, yaw: -t * 0.6 };
    // while they wait for the boat they swim on the spot
    const f = sim ? s * 0.42 + t * 0.9 : t * 1.6;
    const y = Math.sin(f) * 1.25 - 0.35;
    d.position.set(q.x, y, q.z);
    d.rotation.set(-Math.cos(f) * 0.75, q.yaw, 0, 'YXZ');
    const out = y > 0;
    if (out !== this.dalt) {
      this.dalt = out;
      game.fx.burst(q.x, 0.1, q.z, { n: 16, color: AIGUA, speed: 2.6, up: 3.4, size: 0.26, life: 0.7, gravity: 8 });
      if (hyp(game.me.body.x - q.x, game.me.body.z - q.z) < 26) game.audio.play('esquitx', 0, 0, 0.45);
    }
  }
  get target(): Point {
    const p = this.sim?.target ?? this.g.at;
    return { x: p.x, y: 0, z: p.z };
  }
}

// ------------------------------------------------------------------ sand castle
const TORRE = 1.75;
export class CastellSorra extends Challenge<Of<'torres'>> {
  sim: Castell;
  private readonly peces: THREE.Group[] = [];
  private readonly banderes: THREE.Group[] = [];
  private readonly solids: Solid[] = [];
  private readonly k: number[] = [];
  private readonly galleda: THREE.Group;
  private readonly anell: THREE.Mesh;
  private readonly guia: THREE.Mesh;
  private readonly fletxa: THREE.Mesh;

  constructor(game: Game, g: Of<'torres'>) {
    super(game, g);
    this.sim = new Castell(g.n, 'mar');
    for (let i = 0; i < g.n; i++) {
      const p = this.lloc(i);
      const big = i === g.n - 1;
      const o = game.view.mesh(big ? 'sorra2' : i % 2 ? 'sorra1' : 'sorra0');
      o.position.set(p.x, p.y - 0.03, p.z);
      o.rotation.y = Math.atan2(p.x - g.at.x, p.z - g.at.z);
      const f = game.view.mesh('banderola');
      f.position.set(p.x, p.y + (big ? 1.12 : i % 2 ? 1.12 : 0.72), p.z);
      this.group.add(o, f);
      this.peces.push(o);
      this.banderes.push(f);
      this.solids.push(game.world.add(makeSolid({ shape: 'cyl', x: p.x, z: p.z, y0: p.y - 0.5, y1: p.y + 0.7, hw: 0.42, hd: 0.42, surf: 'sorra', thin: true, active: false })));
      this.k.push(0);
    }
    this.galleda = game.view.mesh('galleda');
    const flat = (c: string, a: number, b: number) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.renderOrder = 3;
      this.group.add(m);
      return m;
    };
    this.anell = flat('#ffffff', 0.9, 1);
    this.guia = flat(WHO_COLOR.tots, 0.86, 1);
    this.fletxa = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 4).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#ffb62e', emissive: '#ff9a1e', emissiveIntensity: 0.4 }));
    this.group.add(this.galleda, this.fletxa);
  }
  private lloc(i: number): Point {
    const { at, n } = this.g;
    const a = (i / (n - 1)) * Math.PI * 2 + Math.PI;
    const r = i === n - 1 ? 0 : TORRE;
    const [x, z] = [at.x + Math.sin(a) * r, at.z + Math.cos(a) * r];
    return { x, y: this.game.terrain.heightAt(x, z), z };
  }
  override markDone() {
    super.markDone();
    if (!this.running && !this.sim.done) while (!this.sim.done) this.sim.torres.push(2);
  }
  override action(): Action | null {
    const { sim, g } = this;
    if (!this.running) return this.near(g.at, 3.4) ? { label: this.done ? 'Fem un altre castell' : 'Fem un castell de sorra', icon: 'galleda', run: () => this.start() } : null;
    if (!sim.plena) return this.near(g.aigua, 2.4) ? { label: 'Omple la galleda', icon: 'galleda', run: () => this.omple() } : null;
    const p = this.lloc(sim.torres.length);
    return this.near(p, 1.9) ? { label: 'Ara!', icon: 'galleda', run: () => this.gira() } : null;
  }
  private start() {
    this.sim = new Castell(this.g.n, this.game.active);
    this.running = true;
    this.game.audio.play('click');
    this.game.say('Omple la galleda a la vora de l’aigua', 3600);
  }
  override abort() {
    if (!this.running) return;
    this.running = false;
    for (const s of SIS) this.game.views[s].porta = false;
    this.sim = new Castell(this.g.n, 'mar');
    if (this.done) while (!this.sim.done) this.sim.torres.push(2);
  }
  private omple() {
    this.sim.omple();
    const { aigua } = this.g;
    this.game.audio.play('pasSorra');
    this.game.audio.play('esquitx', 0, 0, 0.4);
    this.game.fx.burst(aigua.x, aigua.y + 0.2, aigua.z, { n: 16, color: ['#e2bd7c', '#f3d8a0', '#c9f2ff'], speed: 2, up: 2.6, size: 0.2, life: 0.6 });
    if (!this.sim.torres.length) this.game.say('Porta-la al cercle i gira-la quan l’anell encaixi', 4000);
  }
  private gira() {
    const { game, sim, g } = this;
    const i = sim.torres.length;
    const p = this.lloc(i);
    const q = sim.posa(game.ajuda.level(game.active));
    this.k[i] = 0;
    const b = game.me.body;
    const d = hyp(b.x - p.x, b.z - p.z);
    if (d < 0.85) {
      const a = d > 0.05 ? Math.atan2(b.x - p.x, b.z - p.z) : Math.PI;
      game.me.place(p.x + Math.sin(a) * 0.95, b.y, p.z + Math.cos(a) * 0.95, a + Math.PI);
    }
    game.audio.play('terra', 0.8);
    game.audio.play(q === 2 ? 'be' : q ? 'anella' : 'gairebe', i);
    game.fx.burst(p.x, p.y + 0.4, p.z, { n: q === 2 ? 26 : 12, color: q === 2 ? ['#ffd83d', '#ff7fb2', '#ffffff'] : ['#e2bd7c', '#f3d8a0'], kind: q === 2 ? 1 : 0, size: 0.22, speed: 2.8, up: 3, life: 0.7 });
    game.ui.toast(q === 2 ? 'Perfecta!' : q ? 'Molt bé!' : 'Una mica torta… però fa gràcia!', 1100);
    if (!sim.done) return;
    this.running = false;
    game.views[game.active].porta = false;
    const n = sim.perfectes;
    game.award(this, n >= g.n - 1 ? 'or' : n >= g.n / 2 ? 'plata' : 'bronze');
  }
  override tick(dt: number) {
    const { game, sim, g } = this;
    const t = game.time;
    const b = game.me.body;
    if (this.running) {
      sim.step(dt);
      if (hyp(b.x - g.at.x, b.z - g.at.z) > 18) {
        this.abort();
        game.say('El castell t’espera a la platja');
      }
    }
    const i = sim.torres.length;
    this.peces.forEach((o, j) => {
      const q = sim.torres[j];
      const up = q !== undefined;
      o.visible = up;
      this.k[j] = up ? this.k[j]! + (1 - this.k[j]!) * damp(9, dt) : 0;
      const k = this.k[j]!;
      const big = j === g.n - 1 ? 1.35 : 1;
      const w = Math.sin(k * Math.PI) * 0.25;
      o.scale.set(big * (1 + w), big * k * (q === 2 ? 1 : q ? 0.88 : 0.66), big * (1 + w));
      o.rotation.z = q === 0 ? 0.13 : 0;
      this.banderes[j]!.visible = q === 2 && k > 0.8;
      this.banderes[j]!.rotation.y = Math.sin(t * 2.2 + j) * 0.35 + 0.6;
      this.solids[j]!.active = up;
    });
    const p = this.running && !sim.done ? this.lloc(i) : null;
    this.guia.visible = !!p;
    this.anell.visible = !!p && sim.plena;
    this.fletxa.visible = !!p;
    if (p) {
      this.guia.position.set(p.x, p.y + 0.04, p.z);
      this.guia.scale.setScalar(ANELL + 0.03);
      this.anell.position.set(p.x, p.y + 0.06, p.z);
      this.anell.scale.setScalar(sim.anell);
      const be = Math.abs(sim.anell - ANELL) < sim.marge(game.ajuda.level(game.active));
      (this.anell.material as THREE.MeshBasicMaterial).color.set(be ? '#3ddc6a' : '#ffffff');
      const to = sim.plena ? p : g.aigua;
      this.fletxa.position.set(to.x, Math.max(0, to.y) + 1.7 + Math.sin(t * 5) * 0.1, to.z);
      this.fletxa.rotation.y = t * 1.6;
    }
    // the bucket: in her hands when it is full, waiting at the shore when it is not
    const v = game.views[game.active];
    const porta = this.running && sim.plena;
    v.porta = porta || (v.porta && game.challenges.some((c) => c !== this && c instanceof CastellSorra && c.running));
    game.views[game.pal.sis].porta = false;
    const m = game.me;
    if (porta) {
      const r = m.sis === 'mar' ? 0.42 : 0.5;
      this.galleda.position.set(b.x + Math.sin(m.yaw) * r, b.y + b.h * 0.36, b.z + Math.cos(m.yaw) * r);
      this.galleda.rotation.set(0, m.yaw, 0);
    } else {
      this.galleda.position.set(g.at.x + 2.9, game.terrain.heightAt(g.at.x + 2.9, g.at.z), g.at.z);
      if (this.running) this.galleda.position.set(g.aigua.x, Math.max(-0.05, g.aigua.y), g.aigua.z);
      this.galleda.rotation.set(0, 0.5, 0);
    }
  }
}
