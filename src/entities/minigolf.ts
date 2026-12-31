/** The minigolf over the sea of Calonge: what is seen and heard. The rules are in golf.ts. */
import * as THREE from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { merge } from '../engine/assets.ts';
import { angleDelta, clamp, damp, hyp } from '../engine/math.ts';
import type { Goal } from '../worlds/layout.ts';
import { alt, anecZ, BOLA, COBERTA, Partida, PORTA, portaTancada, type Forat, type GolfEvent } from './golf.ts';
import { Challenge, WHO_COLOR, type Action } from './challenges.ts';
import type { Sis } from './control.ts';
import type { Game } from './game.ts';
import type { Mode } from './modes.ts';
import type { Point } from './pilot.ts';

type Of<K extends Goal['kind']> = Extract<Goal, { kind: K }>;
const O = new THREE.Object3D();
const VERD = COBERTA.y + 0.05;
const PUNTS = 14;
const VORES = ['#ff7fb2', '#49c3dc', '#ffc933', '#8d6be0', '#ff8f4a'];

function paint(g: THREE.BufferGeometry, c: string): THREE.BufferGeometry {
  const { r, g: gg, b } = new THREE.Color(c);
  const n = g.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([r, gg, b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}
/** Mown grass in two greens. */
function gespa(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = '#58c465';
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#4db65b';
  x.fillRect(0, 0, 32, 32);
  x.fillRect(32, 32, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class Minigolf extends Challenge<Of<'golf'>> implements Mode {
  sim: Partida | null = null;
  readonly zona = 'platja';
  readonly asseguda = false;
  readonly segueix = 0;
  readonly pressa = 0;
  readonly mira = { x: 0, y: 0, z: 0 };
  private girar = 0;
  /** seconds with the button held, or -1 */
  private carrega = -1;
  /** the swing: seconds since it began, and the power that waits for the club to arrive */
  private swing = -1;
  private power = 0;
  private dinsT = 0;
  private dalt = false;
  private readonly bola: THREE.Mesh;
  private readonly fletxa: THREE.Mesh;
  private readonly punts: THREE.InstancedMesh;
  private readonly pals: Record<Sis, THREE.Group>;
  private readonly aspes: THREE.Group;
  private readonly porta: THREE.Mesh;
  private readonly anec: THREE.Group;
  private readonly cinta: THREE.InstancedMesh;
  private readonly bolets: { o: THREE.Group; k: number }[] = [];
  private readonly banderes: THREE.Group[] = [];
  private vist = { a: 9, p: 9, x: 0 };

  constructor(game: Game, g: Of<'golf'>) {
    super(game, g);
    const { view } = game;
    this.pista(g.forats);
    const put = (n: string, x: number, y: number, z: number, s = 1) => {
      const o = view.mesh(n);
      o.position.set(x, y, z);
      o.scale.setScalar(s);
      this.group.add(o);
      return o;
    };
    g.forats.forEach((f) => {
      this.banderes.push(put('golf_bandera', f.cup.x, VERD, f.cup.z, 0.95));
      for (const b of f.bolets) this.bolets.push({ o: put('bolet', b.x, VERD - 0.02, b.z, 0.44), k: 0 });
    });
    const m = g.forats.find((f) => f.moli)!.moli!;
    put('moli', m.x, COBERTA.y, m.z);
    this.aspes = put('moli_aspes', m.x, COBERTA.y + 2.36, m.z + 0.92);
    const ratlles = [0, 1, 2, 3].map((i) => paint(new THREE.BoxGeometry(PORTA * 2, 0.16, 0.09).translate(0, 0.08 + i * 0.16, 0), i % 2 ? '#ffffff' : '#f0484e'));
    this.porta = new THREE.Mesh(merge(ratlles), view.toy);
    this.porta.position.set(m.x, VERD, m.z);
    this.porta.castShadow = true;
    this.anec = put('aneguet', 0, VERD + 0.06, 0, 0.85);

    this.bola = new THREE.Mesh(new THREE.SphereGeometry(BOLA, 20, 14), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 }));
    this.bola.castShadow = true;
    const p = new THREE.Shape([[-0.07, 0], [0.07, 0], [0.07, 0.72], [0.2, 0.72], [0, 1], [-0.2, 0.72], [-0.07, 0.72]].map(([x, y]) => new THREE.Vector2(x, y)));
    this.fletxa = new THREE.Mesh(new THREE.ShapeGeometry(p).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false }));
    this.fletxa.renderOrder = 4;
    this.punts = new THREE.InstancedMesh(new THREE.CircleGeometry(0.055, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false }), PUNTS);
    this.punts.renderOrder = 3;
    const v = new THREE.Shape([[0, 0.34], [0.62, -0.08], [0.62, -0.34], [0, 0.08], [-0.62, -0.34], [-0.62, -0.08]].map(([x, y]) => new THREE.Vector2(x, y)));
    this.cinta = new THREE.InstancedMesh(new THREE.ShapeGeometry(v).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3a8', side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false }), 4);
    this.cinta.renderOrder = 2;
    this.punts.frustumCulled = this.cinta.frustumCulled = false;
    this.group.add(this.porta, this.bola, this.fletxa, this.punts, this.cinta);
    this.bola.visible = this.fletxa.visible = this.punts.visible = false;
    const pal = (s: Sis) => {
      const o = view.mesh(`putter_${s}`);
      o.scale.setScalar(s === 'mar' ? 0.74 : 1);
      o.visible = false;
      game.views[s].root.add(o);
      return o;
    };
    this.pals = { mar: pal('mar'), mir: pal('mir') };
  }
  /** Greens, curbs and cups in three meshes. */
  private pista(forats: Forat[]) {
    const verd: THREE.BufferGeometry[] = [];
    const vora: THREE.BufferGeometry[] = [];
    const cups: THREE.BufferGeometry[] = [];
    forats.forEach((f, i) => {
      const s = new THREE.Shape(f.vora.map((q) => new THREE.Vector2(q.x, -q.z)));
      let g: THREE.BufferGeometry = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).toNonIndexed();
      if (f.turons.length) g = new TessellateModifier(0.28, 7).modify(g);
      const p = g.getAttribute('position');
      const uv = new Float32Array(p.count * 2);
      for (let k = 0; k < p.count; k++) {
        p.setY(k, VERD + alt(f, p.getX(k), p.getZ(k)));
        uv[k * 2] = p.getX(k) / 1.2;
        uv[k * 2 + 1] = p.getZ(k) / 1.2;
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.computeVertexNormals();
      verd.push(g);
      const c = VORES[i % VORES.length]!;
      f.vora.forEach((a, k) => {
        const b = f.vora[(k + 1) % f.vora.length]!;
        const l = hyp(b.x - a.x, b.z - a.z);
        const yaw = Math.atan2(b.x - a.x, b.z - a.z);
        // the inner face is where the ball bounces
        vora.push(
          paint(new THREE.BoxGeometry(0.16, 0.26, l).translate(0.08, 0.13, 0).rotateY(yaw).translate((a.x + b.x) / 2, COBERTA.y, (a.z + b.z) / 2), c),
          paint(new THREE.CylinderGeometry(0.15, 0.15, 0.32, 14).translate(a.x, COBERTA.y + 0.16, a.z), '#ffffff'),
        );
      });
      cups.push(
        paint(new THREE.RingGeometry(0.17, 0.215, 28).rotateX(-Math.PI / 2).translate(f.cup.x, VERD + 0.012, f.cup.z), '#ffffff'),
        paint(new THREE.CircleGeometry(0.17, 28).rotateX(-Math.PI / 2).translate(f.cup.x, VERD + 0.012, f.cup.z), '#20352a'),
        paint(new THREE.RingGeometry(0.2, 0.26, 28).rotateX(-Math.PI / 2).translate(f.tee.x, VERD + 0.008, f.tee.z), '#ffffff'),
      );
    });
    const { toy } = this.game.view;
    const add = (l: THREE.BufferGeometry[], m: THREE.Material, cast: boolean) => {
      const o = new THREE.Mesh(merge(l), m);
      o.receiveShadow = true;
      o.castShadow = cast;
      this.group.add(o);
    };
    add(verd, new THREE.MeshStandardMaterial({ map: gespa(), roughness: 0.95 }), false);
    add(vora, toy, true);
    add(cups, new THREE.MeshBasicMaterial({ vertexColors: true }), false);
  }

  // ------------------------------------------------------------------ on and off
  get ocupada() { return !!this.sim; }
  get dist() { return this.dalt ? 13 : this.sim?.estat === 'roda' ? 7.4 : 5.6; }
  get target(): Point { return { x: this.g.at.x, y: this.g.at.y, z: this.g.at.z }; }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 2.6)) return null;
    return { label: 'Juga al minigolf', icon: 'golf', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    g.baixa(true);
    g.settleFlights();
    g.race = this;
    this.running = true;
    const sim = (this.sim = new Partida(this.g.forats, g.active));
    sim.onEvent = (e, k) => this.on(e, k);
    this.carrega = this.swing = -1;
    this.dinsT = 0;
    this.dalt = false;
    this.girar = 0;
    (this.bola.material as THREE.MeshStandardMaterial).color.set(g.active === 'mar' ? '#ff9cc4' : '#8fd4ff');
    this.pals[g.active].visible = true;
    g.ui.drive('golf');
    g.audio.play('click');
    this.lloc(0);
    g.cam.snap(sim.x, COBERTA.y, sim.z, sim.aim + Math.PI);
    if (!g.save.data.seen.includes('golf')) {
      g.save.data.seen.push('golf');
      g.say('Apunta amb el dit, mantén premut el botó gran i deixa’l anar!', 5200);
    }
  }
  baixa() {
    if (!this.sim) return;
    const g = this.game;
    this.sim = null;
    this.running = false;
    if (g.race === this) g.race = null;
    this.bola.visible = this.fletxa.visible = this.punts.visible = false;
    for (const s of ['mar', 'mir'] as const) {
      this.pals[s].visible = false;
      g.views[s].golf = null;
      g.views[s].cheer = false;
    }
    g.ui.timer(null);
    g.ui.drive('');
  }
  override abort() {
    if (!this.running) return;
    const { at } = this.g;
    this.baixa();
    this.game.me.place(at.x, at.y + 0.05, at.z, 0);
    this.game.pal.place(at.x + 1, at.y + 0.05, at.z, 0);
    this.game.enfoca();
    this.game.cam.snap(at.x, at.y, at.z, Math.PI);
  }
  private finish() {
    const n = this.sim!.total;
    this.abort();
    this.game.award(this, n <= this.g.or ? 'or' : n <= this.g.plata ? 'plata' : 'bronze');
    setTimeout(() => this.game.say(`Els cinc forats en ${n} cops!`, 3200), 2900);
  }

  // ------------------------------------------------------------------ frame
  control(): boolean {
    const s = this.sim;
    if (!s) return false;
    const i = this.game.input;
    this.girar = i.mx * Math.abs(i.mx);
    const press = i.jump();
    if (s.estat === 'quieta' && this.swing < 0) {
      if (press && this.arribat()) this.carrega = 0;
      else if (this.carrega >= 0 && !i.jumpHeld) this.pica(this.forca());
    }
    if (i.action()) {
      this.dalt = !this.dalt;
      this.game.audio.play('click');
    }
    if (i.swap()) this.game.ui.toast('Primer acabem la partida', 1400);
    return true;
  }
  /** The strength goes up and down while the button is held. */
  private forca() {
    const u = (this.carrega * (this.sim!.sis === 'mar' ? 0.42 : 0.6)) % 1;
    return 0.06 + 0.94 * (u < 0.5 ? u * 2 : 2 - u * 2);
  }
  pica(power: number) {
    this.carrega = -1;
    this.power = power;
    this.swing = 0;
    this.dalt = false;
  }
  /** Where she stands to play: beside the ball, with the target on her left. */
  private peu(): { x: number; z: number; yaw: number } {
    const s = this.sim!;
    const yaw = s.aim - Math.PI / 2;
    const r = s.sis === 'mar' ? 0.42 : 0.56;
    return { x: s.x - Math.sin(yaw) * r, z: s.z - Math.cos(yaw) * r, yaw };
  }
  private arribat() {
    const p = this.peu();
    const b = this.game.me.body;
    return hyp(p.x - b.x, p.z - b.z) < 0.3;
  }
  step(dt: number) {
    const s = this.sim!;
    const g = this.game;
    if (s.estat === 'quieta' && this.swing < 0) s.aim -= this.girar * dt * (s.sis === 'mar' ? 0.95 : 1.15);
    if (this.carrega >= 0) this.carrega += dt;
    if (this.swing >= 0) {
      const abans = this.swing;
      this.swing += dt;
      if (abans < 0.3 && this.swing >= 0.3) s.tira(this.power);
      if (this.swing > 0.85) this.swing = -1;
    }
    s.step(dt);
    if (s.estat === 'dins') {
      this.dinsT += dt;
      if (this.dinsT > 1.7) {
        this.dinsT = 0;
        s.segueix();
        if ((s.estat as string) === 'fi') {
          this.finish();
          return;
        }
        g.audio.play('compte', 1);
        g.ui.toast(s.forat.nom, 1700);
      }
    }
    this.lloc(dt);
  }
  /** Both sisters: one plays, the other one looks on. */
  private lloc(dt: number) {
    const g = this.game;
    const s = this.sim!;
    const juga = s.estat === 'quieta' || this.swing >= 0;
    const p = juga ? this.peu() : null;
    const b = g.me.body;
    if (p) this.cap(g.active, p.x, p.z, p.yaw, dt, true);
    else {
      const yaw = Math.atan2(s.x - b.x, s.z - b.z);
      g.situa(g.active, b.x, COBERTA.y + 0.05, b.z, g.me.yaw + angleDelta(g.me.yaw, yaw) * damp(5, dt), 0);
      g.views[g.active].golf = null;
    }
    g.views[g.active].cheer = g.views[g.pal.sis].cheer = s.estat === 'dins';
    const a = s.aim;
    if (juga || !dt) this.quiet = { x: s.x - Math.sin(a) * 1.3 + Math.cos(a) * 1.05, z: s.z - Math.cos(a) * 1.3 - Math.sin(a) * 1.05 };
    this.cap(g.pal.sis, this.quiet.x, this.quiet.z, Math.atan2(s.x - this.quiet.x, s.z - this.quiet.z), dt, false);
  }
  private quiet = { x: 0, z: 0 };
  private cap(s: Sis, x: number, z: number, yaw: number, dt: number, juga: boolean) {
    const g = this.game;
    const m = g.active === s ? g.me : g.pal;
    const b = m.body;
    const d = hyp(x - b.x, z - b.z);
    const y = COBERTA.y + 0.05;
    const lluny = dt > 0 && d > 0.24;
    if (lluny) {
      const v = Math.min(8, 2.5 + d * 3);
      const k = Math.min(1, (v * dt) / d);
      const to = Math.atan2(x - b.x, z - b.z);
      g.situa(s, b.x + (x - b.x) * k, y, b.z + (z - b.z) * k, m.yaw + angleDelta(m.yaw, to) * damp(12, dt), v);
    } else g.situa(s, dt ? b.x + (x - b.x) * damp(14, dt) : x, y, dt ? b.z + (z - b.z) * damp(14, dt) : z, dt ? m.yaw + angleDelta(m.yaw, yaw) * damp(12, dt) : yaw, 0);
    if (!juga) return;
    // back while the strength grows, forward to hit, and a long finish
    const w = this.swing;
    const enrere = -0.25 - (w >= 0 ? this.power : this.carrega >= 0 ? this.forca() : 0) * 0.95;
    g.views[s].golf = lluny ? null : { k: w < 0 ? (this.carrega >= 0 ? enrere : 0) : w < 0.3 ? enrere * (1 - (w / 0.3) ** 2) : clamp((w - 0.3) / 0.12) * (0.35 + this.power * 0.75) * (1 - clamp((w - 0.55) / 0.3)) };
  }
  private on(e: GolfEvent, k: number) {
    const { game: g } = this;
    const s = this.sim!;
    const f = s.forat;
    const at = { x: s.x, y: VERD + 0.15, z: s.z };
    if (e === 'cop') g.audio.play('bloc', 0, 0, 0.35 + k * 0.6);
    else if (e === 'paret' || e === 'porta') g.audio.play('pasFusta', 0, 0, Math.min(1, 0.3 + k * 0.2));
    else if (e === 'bolet') {
      g.audio.play('bolet', 0, 0, 0.7);
      const i = f.bolets.reduce((a, b, j) => (hyp(b.x - s.x, b.z - s.z) < hyp(f.bolets[a]!.x - s.x, f.bolets[a]!.z - s.z) ? j : a), 0);
      const n = this.g.forats.slice(0, s.i).reduce((a, q) => a + q.bolets.length, 0);
      this.bolets[n + i]!.k = 1;
      g.fx.burst(at.x, at.y + 0.2, at.z, { n: 7, color: ['#ffffff', '#ffd1e8'], speed: 1.6, up: 1.6, size: 0.14, life: 0.4 });
    } else if (e === 'anec') g.audio.play('bup', 1);
    else if (e === 'dins') {
      const un = k === 1;
      g.audio.play(un ? 'festa' : 'be');
      g.fx.burst(at.x, at.y + 0.2, at.z, { n: un ? 46 : 26, color: ['#ffd83d', '#ff7fb2', '#49c3dc', '#ffffff'], kind: un ? 2 : 1, size: 0.2, speed: 3.2, up: un ? 6 : 4, life: 1.1 });
      g.ui.toast(un ? 'D’un sol cop!' : k <= f.par ? 'Molt bé!' : 'Ja és dins!', 1500);
    }
  }
  hud() {
    const s = this.sim;
    if (!s) return;
    const g = this.game;
    g.ui.track(null);
    g.ui.action({ icon: 'escaner', label: this.dalt ? 'Torna a baixar' : 'Mira-ho de dalt' });
    const n = s.cops[s.i]!;
    g.ui.retol(`Forat ${s.i + 1} de ${s.forats.length}`, n === 1 ? '1 cop' : `${n} cops`);
  }
  present(dt: number, t: number) {
    if (!this.group.visible) return;
    const sim = this.sim;
    const sis = sim?.sis ?? this.game.active;
    const tt = sim ? sim.t : t;
    const at = this.g.forats;
    this.aspes.rotation.z = tt * 0.9;
    // open, the door hides in the lintel
    const k = portaTancada(tt, sis);
    this.porta.position.y = VERD + (1 - k) * 0.72;
    this.porta.scale.y = 1 - (1 - k) * 0.55;
    const f = at.find((q) => q.anec)!;
    const z = anecZ(f, tt, sis);
    const dz = anecZ(f, tt + 0.05, sis) - z;
    this.anec.position.set(f.anec!.x, VERD + Math.abs(Math.sin(tt * 7)) * 0.03, z);
    this.anec.rotation.set(0, dz > 0 ? 0 : Math.PI, Math.sin(tt * 7) * 0.09);
    for (const b of this.bolets) {
      b.k = Math.max(0, b.k - dt * 3);
      const w = Math.sin(b.k * 9) * b.k * 0.25;
      b.o.scale.set(0.44 * (1 + w), 0.44 * (1 - w), 0.44 * (1 + w));
    }
    const c = at.find((q) => q.cintes.length)!.cintes[0]!;
    const l = c.z1 - c.z0;
    for (let i = 0; i < 4; i++) {
      const u = (t * 0.45 + i / 4) % 1;
      O.position.set((c.x0 + c.x1) / 2, VERD + 0.015, c.z0 + u * l);
      O.rotation.set(0, 0, 0);
      O.scale.setScalar(Math.min(1, u * 6, (1 - u) * 6) + 0.001);
      O.updateMatrix();
      this.cinta.setMatrixAt(i, O.matrix);
    }
    this.cinta.instanceMatrix.needsUpdate = true;
    this.banderes.forEach((o, i) => {
      const p = at[i]!.cup;
      const prop = !!sim && sim.i === i && hyp(sim.x - p.x, sim.z - p.z) < 1.5;
      o.position.y += (VERD + (prop ? 0.8 : 0) - o.position.y) * damp(6, dt);
      o.rotation.y = Math.sin(t * 1.4 + i) * 0.3 + 0.4;
    });
    if (sim) this.jugada(sim, dt);
  }
  /** Ball, arrow, dots and camera. */
  private jugada(s: Partida, dt: number) {
    const g = this.game;
    const b = g.me.body;
    const dins = s.estat === 'dins';
    const y = VERD + alt(s.forat, s.x, s.z);
    this.bola.visible = !dins || this.dinsT < 0.25;
    this.bola.position.set(s.x, y + BOLA - (dins ? this.dinsT * 0.7 : 0), s.z);
    this.bola.rotation.x += s.v * dt * 6;
    const apunta = s.estat === 'quieta' && this.swing < 0 && this.arribat();
    this.fletxa.visible = this.punts.visible = apunta;
    const p = this.carrega >= 0 ? this.forca() : 0.5;
    if (apunta) {
      const mat = this.fletxa.material as THREE.MeshBasicMaterial;
      if (this.carrega >= 0) mat.color.setHSL(0.33 - p * 0.33, 0.9, 0.5);
      else mat.color.set(WHO_COLOR[s.sis]);
      this.fletxa.position.set(s.x + Math.sin(s.aim) * 0.2, VERD + 0.05, s.z + Math.cos(s.aim) * 0.2);
      this.fletxa.rotation.y = s.aim;
      this.fletxa.scale.set(1 + p * 0.5, 1, 0.45 + (this.carrega >= 0 ? p * 2.2 : 0.35));
      this.traca(s, p);
    }
    // behind the ball, looking along the shot
    const c = g.cam;
    if (s.estat !== 'roda' || this.dalt) c.yaw += angleDelta(c.yaw, s.aim + Math.PI) * damp(this.dalt ? 3 : 4.5, dt);
    c.pitch += ((this.dalt ? 1.15 : 0.4) - c.pitch) * damp(3.5, dt);
    const pose = g.views[s.sis].golf;
    const club = this.pals[s.sis];
    club.visible = !!pose;
    if (pose) {
      const [h, z] = s.sis === 'mar' ? [0.4, 0.21] : [0.6, 0.3];
      club.position.set(Math.sin(pose.k) * 0.1, h, z);
      club.rotation.set(-0.42, 0, pose.k);
    }
    // from above, the whole hole; if not, the ball
    const { cup } = s.forat;
    const u = this.dalt ? 0.5 : s.estat === 'roda' || dins ? 1 : 0;
    const [mx, mz] = this.dalt ? [s.x + (cup.x - s.x) * u, s.z + (cup.z - s.z) * u] : [b.x + (s.x - b.x) * (u || 0.8), b.z + (s.z - b.z) * (u || 0.8)];
    this.mira.x = mx;
    this.mira.z = mz;
  }
  /** Dots along the way that the ball would take: longer, and with the bounces, for Martina. */
  private traca(s: Partida, p: number) {
    const v = this.vist;
    if (Math.abs(v.a - s.aim) < 0.004 && Math.abs(v.p - p) < 0.03 && v.x === s.x) return;
    this.vist = { a: s.aim, p, x: s.x };
    const llarg = s.sis === 'mar' ? 7 : 2.8;
    const c = s.copia();
    c.tira(0.62);
    let d = 0;
    let n = 0;
    const pas = llarg / PUNTS;
    for (let i = 0; i < 400 && n < PUNTS && c.estat === 'roda'; i++) {
      const [x, z] = [c.x, c.z];
      c.step(1 / 90);
      const l = hyp(c.x - x, c.z - z);
      if (Math.floor((d + l) / pas) > Math.floor(d / pas)) {
        O.position.set(c.x, VERD + alt(s.forat, c.x, c.z) + 0.03, c.z);
        O.rotation.set(0, 0, 0);
        O.scale.setScalar(1.25 - (n / PUNTS) * 0.7);
        O.updateMatrix();
        this.punts.setMatrixAt(n++, O.matrix);
      }
      d += l;
    }
    this.punts.count = n;
    this.punts.instanceMatrix.needsUpdate = true;
  }
}
