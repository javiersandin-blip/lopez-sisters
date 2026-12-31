/** The snow of Andorra inside the game: skis, sledge, chairlift, snowman and snowballs. The rules are in esqui.ts. */
import * as THREE from 'three';
import { clamp, damp, hyp } from '../engine/math.ts';
import type { Goal } from '../worlds/layout.ts';
import { Challenge, WHO_COLOR, type Action } from './challenges.ts';
import type { Sis } from './control.ts';
import { Baixada, Boles as Regles, MIDES, Ninot, PAS_PORTA, RAMPA, recorregut, type Baixant, type Mando, type NeuEvent, type Recorregut } from './esqui.ts';
import type { Game } from './game.ts';
import type { Point } from './pilot.ts';

type Of<K extends Goal['kind']> = Extract<Goal, { kind: K }>;
const GEL = ['#ffffff', '#cfe8ff', '#a8d6ff'];
const O = new THREE.Object3D();
const V = new THREE.Vector3();
const Q = new THREE.Quaternion();

/** Six-pointed snowflake to pick on the way down. */
function floc() {
  const s = new THREE.Shape();
  for (let i = 0; i < 24; i++) {
    const r = [0.36, 0.13, 0.2, 0.13][i % 4]!;
    const a = (i / 24) * Math.PI * 2;
    if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r);
    else s.moveTo(Math.sin(a) * r, Math.cos(a) * r);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 }).translate(0, 0, -0.025);
}
/** Ramp across the run, low end towards the top of the mountain. */
function rampa(hw: number) {
  const s = new THREE.Shape([new THREE.Vector2(-RAMPA.l, -0.3), new THREE.Vector2(0, -0.3), new THREE.Vector2(0, RAMPA.h), new THREE.Vector2(-RAMPA.l, 0.02)]);
  return new THREE.ExtrudeGeometry(s, { depth: hw * 2, bevelEnabled: false }).translate(0, 0, -hw).rotateY(-Math.PI / 2);
}

/** Everything of the snow that is not a star: who is riding what, the chairs and the falling snow. */
export class Neu {
  private readonly game: Game;
  baixada: Davallada | null = null;
  guerra: Boles | null = null;
  /** ride up: from 0 to 1 */
  private puja = -1;
  private readonly cadira: THREE.Group;
  private readonly seients: Record<Sis, THREE.Group>;
  private readonly cadires: THREE.InstancedMesh;
  /** points of the cable with the distance along it */
  private readonly cable: (Point & { s: number })[] = [];
  private readonly llarg: number;
  private readonly yaw: number;
  readonly esquis: Record<Sis, { o: THREE.Object3D[] }>;
  readonly trineu: THREE.Group;
  readonly tilt = new THREE.Group();
  private readonly cmd: Mando = { steer: 0, brake: false, hop: false };
  private readonly solcs: THREE.InstancedMesh;
  private solc = 0;
  private readonly gel = { floc: floc(), mat: new THREE.MeshStandardMaterial({ color: '#dff2ff', roughness: 0.25, emissive: '#58b4ff', emissiveIntensity: 0.55 }) };
  readonly pols = new THREE.MeshStandardMaterial({ color: '#f3f9ff', roughness: 0.75 });

  constructor(game: Game) {
    this.game = game;
    const { a, b, pilones } = game.layout.telecadira;
    this.yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const pts = [{ ...a, y: a.y + 2.98 }, ...pilones.map((p) => ({ ...p, y: p.y + 6.72 })), { ...b, y: b.y + 2.98 }];
    let s = 0;
    pts.forEach((p, i) => {
      if (i) s += hyp(p.x - pts[i - 1]!.x, p.y - pts[i - 1]!.y, p.z - pts[i - 1]!.z);
      this.cable.push({ ...p, s });
    });
    this.llarg = s;
    // the two cables, in one piece
    const side = { x: Math.cos(this.yaw) * 1.5, z: -Math.sin(this.yaw) * 1.5 };
    const wire = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#4c5a70' }), (pts.length - 1) * 2);
    for (let i = 1; i < pts.length; i++)
      for (const k of [0, 1]) {
        const [p, q] = [pts[i - 1]!, pts[i]!];
        const m = k ? 1 : -1;
        O.position.set((p.x + q.x) / 2 + side.x * m, (p.y + q.y) / 2, (p.z + q.z) / 2 + side.z * m);
        O.lookAt(q.x + side.x * m, q.y, q.z + side.z * m);
        O.scale.set(1, 1, hyp(p.x - q.x, p.y - q.y, p.z - q.z));
        O.updateMatrix();
        wire.setMatrixAt((i - 1) * 2 + k, O.matrix);
      }
    wire.frustumCulled = false;
    O.scale.set(1, 1, 1);
    game.scene.add(wire);
    this.cadires = new THREE.InstancedMesh(game.view.assets.get('cadira').toy, game.view.toyMany, 18);
    this.cadires.castShadow = true;
    this.cadires.customDepthMaterial = game.view.depthMany;
    this.cadires.frustumCulled = false;
    game.scene.add(this.cadires);
    this.cadira = game.view.mesh('cadira');
    this.cadira.visible = false;
    this.seients = { mar: new THREE.Group(), mir: new THREE.Group() };
    this.seients.mar.position.x = 0.3;
    this.seients.mir.position.x = -0.3;
    this.cadira.add(this.seients.mar, this.seients.mir);
    game.scene.add(this.cadira);

    const skis = (k: Sis) => {
      const v = game.views[k];
      const e = game.view.mesh(`esquis_${k}`);
      e.scale.setScalar(k === 'mar' ? 0.86 : 1.08);
      v.root.add(e);
      const l = [e, ...v.holds(() => { const p = game.view.mesh(`pal_${k}`); p.rotation.x = 1.15; return p; }, k === 'mar' ? 0.8 : 1.12)];
      l.forEach((o) => (o.visible = false));
      return { o: l };
    };
    this.esquis = { mar: skis('mar'), mir: skis('mir') };
    this.trineu = new THREE.Group();
    this.tilt.add(game.view.mesh('trineu'));
    this.trineu.add(this.tilt);
    this.trineu.visible = false;
    game.scene.add(this.trineu);

    // tracks left on the snow
    this.solcs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fb4d8', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 360);
    this.solcs.frustumCulled = false;
    this.solcs.renderOrder = 1;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < 360; i++) this.solcs.setMatrixAt(i, zero);
    game.scene.add(this.solcs);
  }

  get ocupada() {
    return !!this.baixada || this.puja >= 0 || !!this.guerra;
  }
  /** Sitting on something: her own shadow does not touch the ground. */
  get asseguda() {
    return this.puja >= 0 || this.baixada?.g.estil === 'trineu';
  }
  get dist() {
    return this.guerra ? 4.6 : this.puja >= 0 ? 6.4 : this.baixada?.g.estil === 'trineu' ? 6.6 : 5.9;
  }
  /** How fast the camera goes behind. On the chair it stays to one side, away from the cable. */
  get segueix() {
    return this.puja >= 0 ? 0 : 4;
  }
  get pressa() {
    const v = this.baixada?.sim?.me;
    return v ? clamp((v.v - 8) / 8) * 0.6 + (v.boost > 0 ? 0.3 : 0) : 0;
  }
  flocs(n: number) {
    const m = new THREE.InstancedMesh(this.gel.floc, this.gel.mat, n);
    m.frustumCulled = false;
    return m;
  }

  // ------------------------------------------------------------------ chairlift
  action(): Action | null {
    const { a } = this.game.layout.telecadira;
    const b = this.game.me.body;
    return hyp(a.x - b.x, a.z - 1.2 - b.z) < 3 && Math.abs(a.y - b.y) < 2 ? { label: 'Puja al telecadira', icon: 'telecadira', run: () => this.munta() } : null;
  }
  private munta() {
    const g = this.game;
    g.baixa(true);
    g.settleFlights();
    this.puja = 0;
    this.cadira.visible = true;
    g.views.mar.sit(this.seients.mar, -2.06, 0.02);
    g.views.mir.sit(this.seients.mir, -2.06, 0.02);
    g.audio.play('motor');
    if (!g.save.data.seen.includes('telecadira')) {
      g.save.data.seen.push('telecadira');
      g.say('Amunt! Prem saltar per arribar de seguida', 3600);
    }
    this.cap(0);
    const c = this.cadira.position;
    g.cam.snap(c.x, c.y - 2.5, c.z, this.yaw + Math.PI - 0.62);
  }
  /** Off whatever they are riding; used too when the van takes them somewhere else. */
  baixa() {
    if (this.puja < 0) return;
    this.puja = -1;
    this.cadira.visible = false;
    for (const s of ['mar', 'mir'] as const) this.game.views[s].stand(this.game.scene);
  }
  private readonly pt = { x: 0, y: 0, z: 0 };
  /** Point of the cable at a distance; the second half of the loop comes back down on the other side. */
  private at(d: number): { x: number; y: number; z: number; up: boolean } {
    const L = this.llarg;
    const u = ((d % (2 * L)) + 2 * L) % (2 * L);
    const up = u < L;
    const s = up ? u : 2 * L - u;
    let i = 1;
    while (i < this.cable.length - 1 && this.cable[i]!.s < s) i++;
    const [p, q] = [this.cable[i - 1]!, this.cable[i]!];
    const t = (s - p.s) / (q.s - p.s);
    // round the big wheels at both ends
    const e = Math.min(s, L - s);
    const k = (up ? -1 : 1) * 1.5 * Math.sqrt(1 - Math.max(0, 1 - e / 1.5) ** 2);
    const o = this.pt;
    o.x = p.x + (q.x - p.x) * t + Math.cos(this.yaw) * k;
    o.y = p.y + (q.y - p.y) * t;
    o.z = p.z + (q.z - p.z) * t - Math.sin(this.yaw) * k;
    return Object.assign(o, { up });
  }
  private cap(dt: number) {
    const g = this.game;
    this.puja += dt / 11;
    const p = this.at(2 + (this.llarg - 4) * clamp(this.puja));
    this.cadira.position.set(p.x, p.y, p.z);
    this.cadira.rotation.set(Math.sin(g.time * 1.7) * 0.03, this.yaw, Math.sin(g.time * 1.1) * 0.03);
    for (const s of ['mar', 'mir'] as const) this.posa(s, p.x, p.y - 2.5, p.z, this.yaw, 6.5);
    if (this.puja < 1) return;
    this.baixa();
    const { b } = g.layout.telecadira;
    g.me.place(b.x, b.y + 0.05, b.z + 4.2, this.yaw + Math.PI);
    g.pal.place(b.x + 1.1, b.y + 0.05, b.z + 4.2, this.yaw + Math.PI);
    g.audio.play('terra', 0.6);
    g.cam.snap(b.x, b.y, b.z + 4.2, this.yaw + 0.25);
  }
  /** Everything else in the game looks at the sisters: they are where their ride is. */
  posa(s: Sis, x: number, y: number, z: number, yaw: number, v: number) {
    const m = this.game.movers[s];
    const b = m.body;
    b.x = x;
    b.y = y;
    b.z = z;
    b.vx = Math.sin(yaw) * v;
    b.vz = Math.cos(yaw) * v;
    b.vy = 0;
    b.grounded = true;
    b.swimming = false;
    m.yaw = yaw;
    m.speed = v;
    m.floating = false;
    m.hook = null;
  }

  // ------------------------------------------------------------------ frame
  control(): boolean {
    if (!this.ocupada) return false;
    const i = this.game.input;
    const c = this.cmd;
    c.steer = i.mx;
    c.brake = i.my < -0.55;
    c.hop = i.jump();
    const act = i.action();
    if (i.swap() && this.game.race) this.game.ui.toast(this.guerra ? 'Primer acabem les boles' : 'Primer acabem la baixada', 1400);
    if (this.puja >= 0) {
      if (c.hop && this.puja > 0.06) this.puja = Math.max(this.puja, 0.97);
      c.hop = false;
    } else if (act) {
      if (this.guerra) this.guerra.tira();
      else if (this.baixada?.sim?.impuls()) this.game.audio.play('turbo');
    }
    return true;
  }
  step(dt: number) {
    if (this.puja >= 0) this.cap(dt);
    else if (this.baixada) this.baixada.step(dt, this.cmd);
    else if (this.guerra) this.guerra.step(dt, this.cmd);
    this.cmd.hop = false;
  }
  solca(x: number, z: number, yaw: number, w: number, l: number) {
    const y = this.game.terrain.heightAt(x, z);
    const [dx, dz] = [Math.sin(yaw) * 0.5, Math.cos(yaw) * 0.5];
    const p = Math.atan2(this.game.terrain.heightAt(x - dx, z - dz) - this.game.terrain.heightAt(x + dx, z + dz), 1);
    O.position.set(x, y + 0.02, z);
    O.rotation.set(p, yaw, 0, 'YXZ');
    O.scale.set(w, 1, l);
    O.updateMatrix();
    O.rotation.set(0, 0, 0, 'XYZ');
    O.scale.set(1, 1, 1);
    this.solcs.setMatrixAt(this.solc++ % 360, O.matrix);
    this.solcs.instanceMatrix.needsUpdate = true;
  }
  present(dt: number, t: number) {
    const g = this.game;
    const c = g.cam.cam.position;
    const { a } = g.layout.telecadira;
    const lluny = hyp(c.x - a.x, c.z - 80 - a.z + 45) > 190;
    this.cadires.visible = !lluny;
    if (!lluny) {
      const n = this.cadires.count;
      for (let i = 0; i < n; i++) {
        const p = this.at(t * 2.6 + (i / n) * 2 * this.llarg);
        O.position.set(p.x, p.y, p.z);
        O.rotation.set(0, this.yaw + (p.up ? 0 : Math.PI), Math.sin(t * 1.2 + i) * 0.03);
        O.updateMatrix();
        this.cadires.setMatrixAt(i, O.matrix);
      }
      O.rotation.set(0, 0, 0);
      this.cadires.instanceMatrix.needsUpdate = true;
    }
    // it snows a little
    if (g.playing && g.zone === 'andorra' && Math.random() < dt * 26) {
      const q = g.me.body;
      g.fx.burst(q.x, q.y + 5, q.z, { n: 1, color: '#ffffff', size: 0.11, speed: 0.5, up: -0.9, life: 4.5, gravity: 0.05, spread: 9, alpha: 0.9 });
    }
  }
  hud() {
    const g = this.game;
    g.ui.track(null);
    if (this.puja >= 0) g.ui.action({ icon: 'telecadira', label: '' });
    else if (this.guerra) {
      g.ui.action({ icon: 'floc', label: 'Llança!' });
      this.guerra.marcador();
    } else if (this.baixada) {
      g.ui.action({ icon: 'turbo', label: this.baixada.sim && this.baixada.sim.cool <= 0 && this.baixada.sim.wait <= 0 ? 'Impuls' : '' });
      this.baixada.marcador();
    }
  }
}

// ------------------------------------------------------------------ down the mountain
export class Davallada extends Challenge<Of<'baixada'>> {
  sim: Baixada | null = null;
  readonly r: Recorregut;
  private over = 0;
  private readonly flakes: THREE.InstancedMesh | null = null;
  private readonly things = new THREE.Group();
  private readonly mark = { mar: { x: 0, z: 0 }, mir: { x: 0, z: 0 } };

  constructor(game: Game, g: Of<'baixada'>) {
    super(game, g);
    const p = g.baixa;
    this.r = recorregut(g.id, p);
    const H = (x: number, z: number) => game.terrain.heightAt(x, z);
    const many = (name: string, n: number, geo?: THREE.BufferGeometry, mat?: THREE.Material) => {
      const m = new THREE.InstancedMesh(geo ?? game.view.assets.get(name).toy, mat ?? game.view.toyMany, n);
      m.castShadow = m.receiveShadow = true;
      m.customDepthMaterial = game.view.depthMany;
      m.frustumCulled = false;
      this.things.add(m);
      return m;
    };
    const put = (m: THREE.InstancedMesh, i: number, s: number, lat: number, turn = 0, scale = 1, down = 0) => {
      const q = p.at(s, lat);
      O.position.set(q.x, H(q.x, q.z) - down, q.z);
      O.rotation.set(0, q.yaw + turn, 0);
      O.scale.setScalar(scale);
      O.updateMatrix();
      m.setMatrixAt(i, O.matrix);
      O.rotation.set(0, 0, 0);
      O.scale.setScalar(1);
    };
    if (this.r.portes.length) {
      // red and blue gates in turns, the flags open outwards
      for (const c of [0, 1]) {
        const l = this.r.portes.filter((_, i) => i % 2 === c);
        const m = many(c ? 'porta_b' : 'porta_v', l.length * 2);
        l.forEach((q, i) => {
          put(m, i * 2, q.s, q.lat + PAS_PORTA + 0.15, Math.PI);
          put(m, i * 2 + 1, q.s, q.lat - PAS_PORTA - 0.15);
        });
      }
    }
    if (this.r.bonys.length) {
      const geo = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.95, 0.72, 0.95);
      const m = many('', this.r.bonys.length, geo, game.neu.pols);
      this.r.bonys.forEach((q, i) => put(m, i, q.s, q.lat, i, 1, 0.1));
      const f = many('porta_b', this.r.bonys.length);
      this.r.bonys.forEach((q, i) => { put(f, i, q.s, q.lat, 0, 0.55, -0.58); });
    }
    for (const s of this.r.salts) {
      const q = p.at(s);
      const hw = p.half(s) - 0.4;
      const o = new THREE.Mesh(rampa(hw), new THREE.MeshStandardMaterial({ color: '#8fd0ff', roughness: 0.5 }));
      o.position.set(q.x, H(q.x, q.z), q.z);
      const [a, b] = [p.at(s - RAMPA.l), q];
      o.rotation.set(Math.atan2(H(a.x, a.z) - H(b.x, b.z), RAMPA.l), q.yaw, 0, 'YXZ');
      o.receiveShadow = true;
      this.things.add(o);
      // arrows painted on it
      const ar = new THREE.Shape([[0, 0.45], [0.5, -0.05], [0.5, -0.45], [0, 0.05], [-0.5, -0.45], [-0.5, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)));
      const tilt = Math.atan2(RAMPA.h, RAMPA.l);
      for (const k of [-1, 0, 1]) {
        const w = new THREE.Mesh(new THREE.ShapeGeometry(ar).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }));
        w.position.set(k * hw * 0.62, RAMPA.h / 2 + 0.03, -RAMPA.l / 2);
        w.rotation.x = -tilt;
        o.add(w);
      }
    }
    if (this.r.flocs.length) {
      this.flakes = game.neu.flocs(this.r.flocs.length);
      this.things.add(this.flakes);
    }
    // start sign: the same poles on both sides
    const st = many('porta_v', 2);
    put(st, 0, 5, p.half(5) - 0.4, Math.PI, 1.5);
    put(st, 1, 5, -p.half(5) + 0.4, 0, 1.5);
    this.things.visible = false;
    this.group.add(this.things);
  }

  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 2.3)) return null;
    return this.g.estil === 'trineu' ? { label: this.done ? 'Torna a baixar en trineu' : 'Puja al trineu', icon: 'trineu', run: () => this.start() } : { label: this.g.who === 'mir' ? 'Comença l’eslàlom' : 'Posa’t els esquís', icon: 'esqui', run: () => this.start() };
  }
  start() {
    this.right();
    const g = this.game;
    g.baixa(true);
    g.settleFlights();
    const sim = (this.sim = new Baixada(this.g.baixa, this.r, g.active, g.ajuda.level(g.active), (x, z) => g.terrain.heightAt(x, z)));
    sim.onEvent = (e, q, k) => this.on(e, q, k);
    this.running = true;
    this.over = 0;
    g.race = this;
    g.neu.baixada = this;
    if (this.g.estil === 'trineu') {
      g.neu.trineu.visible = true;
      g.views[g.active].sit(g.neu.tilt, 0.5, 0.26);
      g.views[g.pal.sis].sit(g.neu.tilt, 0.5, -0.36);
    } else for (const s of ['mar', 'mir'] as const) for (const o of g.neu.esquis[s].o) o.visible = true;
    this.mirror(0);
    g.cam.snap(sim.me.x, sim.me.y, sim.me.z, sim.me.yaw + Math.PI);
    g.audio.fast = true;
    g.ui.count('3');
    g.audio.play('compte');
    const clau = `neu:${this.g.id}`;
    if (!g.save.data.seen.includes(clau)) {
      g.save.data.seen.push(clau);
      g.say(this.g.id === 'eslalom' ? 'Passa entre les banderes. Salta dues vegades per girar a l’aire' : this.g.estil === 'trineu' ? 'Atrapa els flocs i esquiva els munts de neu' : 'Mou el dit per girar i atrapa els flocs', 4200);
    }
  }
  override abort() {
    if (!this.running) return;
    this.leave();
    const g = this.game;
    const end = this.g.baixa.at(this.sim!.me.s, 0);
    g.me.place(end.x, end.y + 0.1, end.z, end.yaw);
    const q = this.g.baixa.at(this.sim!.me.s, 1.2);
    g.pal.place(q.x, q.y + 0.1, q.z, end.yaw);
    this.sim = null;
  }
  private leave() {
    const g = this.game;
    this.running = false;
    g.race = null;
    g.neu.baixada = null;
    g.neu.trineu.visible = false;
    for (const s of ['mar', 'mir'] as const) {
      g.views[s].stand(g.scene);
      g.views[s].esqui = null;
      g.views[s].cheer = false;
      for (const o of g.neu.esquis[s].o) o.visible = false;
    }
    g.audio.fast = false;
    g.ui.timer(null);
  }
  private finish() {
    const { sim, g } = this;
    const game = this.game;
    this.leave();
    game.me.place(sim!.me.x, sim!.me.y + 0.05, sim!.me.z, sim!.me.yaw);
    const q = g.baixa.at(sim!.me.s, sim!.me.lat + (sim!.me.lat > 0 ? -1.2 : 1.2));
    game.pal.place(q.x, q.y + 0.05, q.z, q.yaw);
    this.sim = null;
    if (g.id === 'eslalom') {
      const t = sim!.t;
      const best = game.save.data.best[g.id];
      const rec = best === undefined || t < best;
      if (rec) game.save.data.best[g.id] = t;
      game.award(this, t <= g.or ? 'or' : t <= g.plata ? 'plata' : 'bronze', { t, rec: rec && best !== undefined });
    } else {
      game.award(this, sim!.flocs >= g.or ? 'or' : sim!.flocs >= g.plata ? 'plata' : 'bronze');
      game.ui.toast(`${sim!.flocs} de ${this.r.flocs.length} flocs de neu`, 2600);
    }
  }

  step(dt: number, c: Mando) {
    const { game } = this;
    const sim = this.sim!;
    const a = Math.ceil(sim.wait);
    sim.step(dt, c);
    const b = Math.ceil(sim.wait);
    if (b < a) {
      game.ui.count(b > 0 ? String(b) : 'Avall!');
      game.audio.play('compte', b > 0 ? 0 : 1);
    }
    this.mirror(dt);
    if (sim.done && (this.over += dt) > 1.5) this.finish();
  }
  private mirror(dt: number) {
    const sim = this.sim!;
    const g = this.game;
    if (this.g.estil === 'trineu') {
      const { me } = sim;
      const n = g.neu;
      n.trineu.position.set(me.x, me.y, me.z);
      n.trineu.rotation.set(me.pitch * (me.air ? 0.4 : 1), me.yaw, me.lean * 0.6, 'YXZ');
      for (const s of ['mar', 'mir'] as const) {
        n.posa(s, me.x, me.y, me.z, me.yaw, me.v);
        const v = g.views[s];
        v.steer = clamp(me.off * 1.6, -1, 1);
        v.cheer = me.air || sim.done;
      }
      this.trail(me, dt, 0.36);
      return;
    }
    for (const q of [sim.me, sim.pal!]) {
      g.neu.posa(q.sis, q.x, q.y, q.z, q.yaw, q.v);
      g.movers[q.sis].body.grounded = !q.air;
      const v = g.views[q.sis];
      const e = (v.esqui ??= { pitch: 0, lean: 0, air: false, gir: 0, v: 0 });
      e.pitch += ((q.air ? 0.05 : q.pitch) - e.pitch) * (dt ? damp(14, dt) : 1);
      e.lean = clamp(q.lean, -0.6, 0.6);
      e.air = q.air;
      e.gir = q.gir;
      e.v = q.v;
      v.cheer = sim.done;
      this.trail(q, dt, 0.125 * (q.sis === 'mar' ? 0.86 : 1.08));
    }
  }
  /** Tracks behind, and powder when turning hard. */
  private trail(q: Baixant, dt: number, w: number) {
    if (q.air || q.v < 1 || !dt) return;
    const g = this.game;
    const m = this.mark[q.sis];
    if (hyp(m.x - q.x, m.z - q.z) > 0.85) {
      m.x = q.x;
      m.z = q.z;
      const dir = q.yaw;
      for (const s of [-1, 1]) g.neu.solca(q.x + Math.cos(dir) * w * s, q.z - Math.sin(dir) * w * s, dir, 0.085, 0.95);
    }
    const k = Math.abs(q.lean) + Math.abs(q.off) * 0.6;
    if (Math.random() < dt * 60 * clamp(k * q.v * 0.1 - 0.1)) g.fx.burst(q.x - Math.sin(q.yaw) * 0.4, q.y + 0.08, q.z - Math.cos(q.yaw) * 0.4, { n: 2, color: ['#ffffff', '#e4f1ff'], speed: 1.8, up: 1.5, size: 0.3, life: 0.5, gravity: 4, alpha: 0.8 });
  }
  private on(e: NeuEvent, q: Baixant, k: number) {
    const g = this.game;
    const mine = q === this.sim!.me;
    if (e === 'terra' || e === 'gir') {
      g.fx.burst(q.x, q.y + 0.1, q.z, { n: 14, color: GEL, speed: 3, up: 1.6, size: 0.32, life: 0.5, flat: true });
      g.views[q.sis].bump(0.5);
    }
    if (!mine) return;
    if (e === 'salt') g.audio.play('salt', q.sis === 'mir' ? 1 : 0);
    else if (e === 'rampa') g.audio.play('doble');
    else if (e === 'terra') g.audio.play('terra', 0.5);
    else if (e === 'gir') {
      g.audio.play('turbo', 1);
      g.ui.toast('Quin gir!', 900);
    } else if (e === 'floc') {
      const p = this.g.baixa.at(this.r.flocs[k]!.s, this.r.flocs[k]!.lat);
      g.audio.play('llumeta', this.sim!.flocs);
      g.fx.burst(p.x, q.y + 0.7, p.z, { n: 8, color: GEL, kind: 1, size: 0.2, speed: 2.4, up: 2.2, life: 0.5 });
    } else if (e === 'porta') g.audio.play('anella', k);
    else if (e === 'falla') {
      g.audio.play('gairebe');
      g.ui.toast('Porta perduda: un segon més', 900);
    } else if (e === 'xoc') {
      g.audio.play('xoc', 1);
      g.cam.shake(0.35);
      g.fx.burst(q.x, q.y + 0.4, q.z, { n: 26, color: GEL, speed: 3.4, up: 3.4, size: 0.36, life: 0.7 });
    } else if (e === 'meta') {
      g.audio.play('festa');
      g.fx.burst(q.x, q.y + 1.6, q.z, { n: 40, color: ['#ff7fb2', '#ffd83d', '#49c3dc', '#ffffff'], kind: 2, size: 0.17, speed: 4, up: 6, life: 1.5, gravity: 6 });
    }
  }
  marcador() {
    const s = this.sim;
    if (!s) return;
    if (this.r.portes.length) this.game.ui.timer(s.t, s.passades, this.r.portes.length, 'portes');
    else this.game.ui.timer(s.t, s.flocs, this.r.flocs.length, 'flocs');
  }
  override tick() {
    const g = this.game;
    // ready to be seen as soon as somebody of this run is at the top
    const w = this.g.who;
    this.things.visible = this.running || (!g.race && (w === 'tots' || w === g.active) && hyp(g.me.body.x - this.g.at.x, g.me.body.z - this.g.at.z) < 14);
    if (!this.things.visible || !this.flakes) return;
    const p = this.g.baixa;
    this.r.flocs.forEach((q, i) => {
      const c = p.at(q.s, q.lat);
      O.position.set(c.x, g.terrain.heightAt(c.x, c.z) + 0.55 + q.up + Math.sin(g.time * 2.4 + i) * 0.06, c.z);
      O.rotation.set(0, c.yaw + Math.sin(g.time * 1.8 + i) * 0.7, g.time * 0.6 + i);
      O.scale.setScalar(this.sim?.agafats[i] ? 0 : 1);
      O.updateMatrix();
      this.flakes!.setMatrixAt(i, O.matrix);
    });
    O.rotation.set(0, 0, 0);
    O.scale.setScalar(1);
    this.flakes.instanceMatrix.needsUpdate = true;
  }
  get target(): Point {
    return this.g.baixa.at(this.g.baixa.len);
  }
}

// ------------------------------------------------------------------ snowman
export class NinotNeu extends Challenge<Of<'ninot'>> {
  readonly sim: Ninot;
  private readonly balls: THREE.Mesh[];
  private readonly cara: THREE.Group;
  private readonly cos: THREE.Group;
  private readonly barrets: THREE.Group[];
  private readonly fletxa: THREE.Mesh;
  private readonly cercle: THREE.Mesh;
  private barret = 0;
  private hop = 0;
  constructor(game: Game, g: Of<'ninot'>) {
    super(game, g);
    this.sim = new Ninot(g.at, g.r, g.boles);
    const geo = new THREE.SphereGeometry(1, 28, 18);
    // not quite round, so that the rolling can be seen
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      V.fromBufferAttribute(pos, i);
      V.multiplyScalar(1 + 0.035 * Math.sin(V.x * 7 + V.y * 3) * Math.sin(V.z * 6 - V.y * 4));
      pos.setXYZ(i, V.x, V.y, V.z);
    }
    geo.computeVertexNormals();
    this.balls = MIDES.map(() => {
      const m = new THREE.Mesh(geo, game.neu.pols);
      m.castShadow = m.receiveShadow = true;
      this.group.add(m);
      return m;
    });
    this.cara = game.view.mesh('ninot_cara');
    this.cos = game.view.mesh('ninot_cos');
    this.barrets = [0, 1, 2].map((k) => game.view.mesh(`barret${k}`));
    this.group.add(this.cara, this.cos, ...this.barrets);
    this.fletxa = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 4).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#ffb62e', emissive: '#ff9a1e', emissiveIntensity: 0.4 }));
    this.cercle = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: WHO_COLOR.mar, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.cercle.position.set(g.at.x, g.at.y + 0.04, g.at.z);
    this.group.add(this.fletxa, this.cercle);
  }
  override markDone() {
    super.markDone();
    if (!this.running) this.sim.i = MIDES.length;
  }
  override action(): Action | null {
    if (this.running || !this.near(this.g.at, 3)) return null;
    if (!this.sim.fet || !this.done) return { label: 'Fem un ninot de neu', icon: 'floc', run: () => this.start() };
    const b = this.game.me.body;
    // hats from the front, a new one from the back
    return b.z > this.g.at.z - 0.4 ? { label: 'Canvia-li el barret', icon: 'floc', run: () => this.canvia() } : { label: 'Fem-ne un altre', icon: 'refer', run: () => this.start() };
  }
  private canvia() {
    this.barret = (this.barret + 1) % 3;
    this.hop = 1;
    this.game.audio.play('pop');
    this.game.fx.burst(this.g.at.x, this.g.at.y + 2.6, this.g.at.z, { n: 14, color: ['#ffd83d', '#ff7fb2', '#ffffff'], kind: 1, size: 0.2, speed: 2.4, up: 2.4 });
  }
  private start() {
    this.right();
    this.sim.reset();
    this.running = true;
    const b = this.game.me.body;
    // step out of the way of the first ball
    if (hyp(b.x - this.g.at.x, b.z - this.g.at.z) < 1.2) this.game.me.place(this.g.at.x + 1.6, this.g.at.y, this.g.at.z + 1.6, Math.PI);
    this.game.audio.play('click');
    this.game.say('Empeny la bola perquè es faci grossa', 3600);
  }
  override abort() {
    if (!this.running) return;
    this.running = false;
    if (this.done) this.sim.i = MIDES.length;
    else this.sim.reset();
  }
  override tick(dt: number) {
    const { sim, game, g } = this;
    const { at } = g;
    if (this.running) {
      const b = game.me.body;
      const e = sim.step(b.x, b.z, game.ajuda.level(game.active));
      const rolled = hyp(sim.roda.x, sim.roda.z);
      if (rolled > 0.004) {
        game.pushing = true;
        const m = this.balls[Math.min(sim.i, 2)]!;
        V.set(sim.roda.z, 0, -sim.roda.x).normalize();
        m.quaternion.premultiply(Q.setFromAxisAngle(V, rolled / sim.r));
        if (Math.random() < 0.2) {
          game.audio.play('empeny');
          game.fx.burst(sim.x, at.y + 0.1, sim.z, { n: 3, color: GEL, speed: 1.2, up: 1, size: 0.2, life: 0.4 });
        }
      }
      if (e === 1) {
        game.audio.play('be');
        game.say(sim.i ? 'Ja és prou grossa! Porta-la amb les altres' : 'Ja és ben grossa! Porta-la al cercle', 2600);
      } else if (e === 2) {
        this.hop = 1;
        game.audio.play('terra', 1);
        game.fx.burst(at.x, at.y + 0.8, at.z, { n: 24, color: GEL, speed: 3, up: 3, size: 0.32, life: 0.7 });
        if (sim.fet) {
          this.running = false;
          game.award(this, 'si');
        } else game.say(sim.i === 1 ? 'Molt bé! Ara una altra bola' : 'I ara el cap!', 2600);
      }
      if (this.running && hyp(b.x - at.x, b.z - at.z) > 17) {
        this.abort();
        game.say('El ninot t’espera a la neu');
      }
    }
    // what is seen: stacked balls, the one rolling, and the finishing touches
    let y = at.y;
    const k = 1 + Math.sin(this.hop * Math.PI * 3) * this.hop * 0.09;
    this.hop = Math.max(0, this.hop - dt * 1.6);
    const middle: number[] = [];
    MIDES.forEach((r, i) => {
      const m = this.balls[i]!;
      const up = i < sim.i;
      m.visible = up || (i === sim.i && (this.running || !this.done));
      if (up) {
        middle.push(y + r * 0.9);
        m.position.set(at.x, y + r * 0.9, at.z);
        m.scale.set(r / k, r * k, r / k);
        y += r * 1.62;
      } else {
        m.position.set(sim.x, at.y + sim.r * 0.92, sim.z);
        m.scale.setScalar(sim.r);
      }
    });
    const fet = sim.fet;
    this.cara.visible = this.cos.visible = fet;
    this.barrets.forEach((b, i) => (b.visible = fet && i === this.barret));
    if (fet) {
      this.cara.position.set(at.x, middle[2]!, at.z);
      this.cos.position.set(at.x, middle[1]!, at.z);
      const h = this.barrets[this.barret]!;
      h.position.set(at.x, middle[2]! + 0.34 + this.hop * 0.35, at.z);
      h.rotation.set(-0.06, 0, 0.1);
    }
    this.cercle.visible = !fet;
    this.cercle.scale.setScalar(1.05 + (sim.gran ? Math.sin(game.time * 6) * 0.08 : 0));
    this.fletxa.visible = this.running;
    const over = sim.gran ? { x: at.x, z: at.z, y: y + 0.9 } : { x: sim.x, z: sim.z, y: at.y + sim.r * 2 + 0.5 };
    this.fletxa.position.set(over.x, over.y + Math.sin(game.time * 5) * 0.1, over.z);
    this.fletxa.rotation.y = game.time * 1.6;
  }
}

// ------------------------------------------------------------------ snowball fight
export class Boles extends Challenge<Of<'boles'>> {
  sim: Regles | null = null;
  private readonly cares: THREE.Group[];
  private readonly boles: THREE.InstancedMesh;
  private readonly mira: THREE.Mesh;
  private wait = 0;
  private over = 0;
  private yaw = 0;
  private tret = 0;
  constructor(game: Game, g: Of<'boles'>) {
    super(game, g);
    this.cares = g.dianes.map((p, i) => {
      const o = game.view.mesh(i % 2 ? 'diana_b' : 'diana_a');
      o.position.set(p.x, p.y - 1.5, p.z);
      this.group.add(o);
      return o;
    });
    this.boles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 12, 8), game.neu.pols, 10);
    this.boles.count = 0;
    this.boles.castShadow = true;
    this.boles.customDepthMaterial = game.view.depthMany;
    this.boles.frustumCulled = false;
    this.mira = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 40), new THREE.MeshBasicMaterial({ color: '#ff5a3c', transparent: true, depthWrite: false, depthTest: false }));
    this.mira.renderOrder = 9;
    this.mira.visible = false;
    this.group.add(this.boles, this.mira);
  }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 2.6)) return null;
    return { label: 'Guerra de boles de neu', icon: 'floc', run: () => this.start() };
  }
  start() {
    const { game, g } = this;
    game.baixa(true);
    game.settleFlights();
    const sim = (this.sim = new Regles(g.dianes, game.active === 'mar'));
    sim.onUp = (i) => game.audio.play('pop', (i % 3) * 0.4, 0, 0.6);
    sim.onHit = (i, ok) => {
      const p = g.dianes[i]!;
      game.fx.burst(p.x, p.y + 1, p.z + 0.3, { n: ok ? 26 : 10, color: ok ? [...GEL, '#ffd83d'] : GEL, speed: 3.2, up: 3, size: 0.3, life: 0.6 });
      game.audio.play(ok ? 'anella' : 'terra', ok ? sim.tocades : 0.5);
    };
    this.running = true;
    this.over = 0;
    this.wait = 3;
    this.yaw = g.yaw;
    game.race = this;
    game.neu.guerra = this;
    this.posa();
    game.cam.snap(g.at.x, g.at.y, g.at.z, g.yaw + Math.PI);
    game.ui.count('3');
    game.audio.play('compte');
    if (!game.save.data.seen.includes('neu:boles')) {
      game.save.data.seen.push('neu:boles');
      game.say(game.active === 'mar' ? 'Quan surti una cara, llança la bola!' : 'Mou el dit per apuntar i llança', 3600);
    }
  }
  private posa() {
    const { game, g } = this;
    game.neu.posa(game.active, g.at.x, g.at.y, g.at.z, this.yaw, 0);
    game.neu.posa(game.pal.sis, g.at.x + (game.active === 'mar' ? 1.5 : -1.5), g.at.y, g.at.z + 0.7, g.yaw, 0);
  }
  override abort() {
    if (!this.running) return;
    const g = this.game;
    this.running = false;
    g.race = null;
    g.neu.guerra = null;
    this.sim = null;
    this.boles.count = 0;
    this.mira.visible = false;
    for (const s of ['mar', 'mir'] as const) {
      g.views[s].llanca = 0;
      const b = g.movers[s].body;
      g.movers[s].place(b.x, b.y, b.z, g.movers[s].yaw);
    }
    g.ui.timer(null);
  }
  tira() {
    const { sim, game } = this;
    if (!sim || this.wait > 0 || sim.done) return;
    const b = game.me.body;
    // help: she turns by herself towards the one that is out
    const i = sim.mira(b.x, b.z, this.yaw);
    const d = sim.dianes[i];
    if (d && sim.facil) this.yaw = Math.atan2(d.x - b.x, d.z - b.z);
    if (!sim.llanca(b.x + Math.sin(this.yaw) * 0.3, b.y + b.h * 0.95, b.z + Math.cos(this.yaw) * 0.3, this.yaw)) return;
    this.tret = 0.3;
    game.audio.play('ganxo');
  }
  step(dt: number, c: Mando) {
    const { game } = this;
    const sim = this.sim!;
    if (this.wait > 0) {
      const a = Math.ceil(this.wait);
      this.wait -= dt * 1.35;
      const b = Math.ceil(this.wait);
      if (b < a) {
        game.ui.count(b > 0 ? String(b) : 'Som-hi!');
        game.audio.play('compte', b > 0 ? 0 : 1);
      }
    } else {
      this.yaw = clamp(this.yaw - c.steer * dt * 2.6, this.g.yaw - 0.85, this.g.yaw + 0.85);
      if (c.hop) this.tira();
      sim.step(dt);
    }
    this.tret -= dt;
    this.posa();
    game.views[game.active].llanca = Math.max(0, this.tret / 0.3);
    game.views[game.pal.sis].mood = 'normal';
    if (!sim.done) return;
    game.views.mar.mood = game.views.mir.mood = 'festa';
    if ((this.over += dt) < 1) return;
    const { t } = sim;
    const k = sim.facil ? 1.25 : 1;
    this.abort();
    const id = `${this.g.id}:${game.active}`;
    const best = game.save.data.best[id];
    const rec = best === undefined || t < best;
    if (rec) game.save.data.best[id] = t;
    game.award(this, t <= 20 * k ? 'or' : t <= 30 * k ? 'plata' : 'bronze', { t, rec: rec && best !== undefined });
  }
  marcador() {
    if (this.sim) this.game.ui.timer(this.sim.t, this.sim.tocades, this.sim.meta, 'cares');
  }
  override tick() {
    const { sim, game } = this;
    this.cares.forEach((o, i) => {
      const p = this.g.dianes[i]!;
      const k = sim ? sim.dianes[i]!.k : 0;
      o.visible = k > 0.02;
      o.position.y = p.y - 1.45 + k * 1.75;
      o.rotation.set(sim && sim.dianes[i]!.hit > 0 ? -0.5 : 0, Math.sin(game.time * 5 + i) * 0.15, 0);
    });
    if (!sim) return;
    this.boles.count = Math.min(10, sim.boles.length);
    sim.boles.slice(0, 10).forEach((b, i) => {
      O.position.set(b.x, b.y, b.z);
      O.updateMatrix();
      this.boles.setMatrixAt(i, O.matrix);
    });
    this.boles.instanceMatrix.needsUpdate = true;
    const b = game.me.body;
    const i = this.wait > 0 ? -1 : sim.mira(b.x, b.z, this.yaw);
    this.mira.visible = i >= 0;
    if (i >= 0) {
      const p = sim.dianes[i]!;
      this.mira.position.set(p.x, p.y + 1, p.z + 0.5);
      this.mira.quaternion.copy(game.cam.cam.quaternion);
      this.mira.scale.setScalar(1 + Math.sin(game.time * 9) * 0.06);
    }
  }
  get target(): Point {
    return this.g.at;
  }
}
