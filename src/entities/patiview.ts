/** The friends from school and the games of the yard as they are seen and played. The rules are in pati.ts. */
import * as THREE from 'three';
import { paint } from '../engine/materials.ts';
import { clamp, hyp } from '../engine/math.ts';
import { ESCOLA } from '../worlds/campescola.ts';
import { Amagar, Amic, AMIGUES, Comba, Xarranca, type Amiga, type FetAmagar, type FetComba, type FetXarranca } from './pati.ts';
import type { Action } from './challenges.ts';
import type { Game } from './game.ts';
import { SisterView, type Mood } from './sister.ts';
import { SIS, Viatge, type Of } from './viatge.ts';

const QUI = { mar: 'Martina', mir: 'Mireia' } as const;
const DEIXA = 'Per deixar-ho, toca la creu de dalt';
const CENTRE = { x: ESCOLA.x, z: ESCOLA.z + 9 };

const dinsEscola = (p: { x: number; z: number }) => Math.abs(p.x - ESCOLA.x) < 4.9 && Math.abs(p.z - ESCOLA.z) < 3.25;

interface Un { a: Amic; v: SisterView; ombra: THREE.Mesh; casa: { x: number; y: number; z: number; yaw: number }; /** where they are going; null: at home */ va: { x: number; y: number; z: number; yaw: number } | null; t: number; hola: number }

/** A rope between two hands. Its points move; the mesh is always the same. */
const TRAMS = 26;
const COSTATS = 5;
class Corda {
  readonly mesh: THREE.Mesh;
  private readonly pos: THREE.BufferAttribute;
  constructor() {
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.Float32BufferAttribute(new Float32Array((TRAMS + 1) * COSTATS * 3), 3);
    this.pos.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    const nor = new THREE.Float32BufferAttribute(new Float32Array((TRAMS + 1) * COSTATS * 3), 3);
    const idx: number[] = [];
    for (let i = 0; i <= TRAMS; i++)
      for (let k = 0; k < COSTATS; k++) {
        const a = (k / COSTATS) * Math.PI * 2;
        nor.setXYZ(i * COSTATS + k, 0, Math.cos(a), Math.sin(a));
        if (i === TRAMS) continue;
        const [p, q] = [i * COSTATS + k, i * COSTATS + ((k + 1) % COSTATS)];
        idx.push(p, q, p + COSTATS, q, q + COSTATS, p + COSTATS);
      }
    g.setAttribute('normal', nor);
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffd23d', roughness: 0.6, side: THREE.DoubleSide }));
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }
  /** a: 0 on the ground, .5 up. It goes from p to q along x, and its middle turns around the line of the hands */
  posa(p: THREE.Vector3, q: THREE.Vector3, terra: number, a: number) {
    const g = a * Math.PI * 2;
    const my = (p.y + q.y) / 2;
    const r = my - terra - 0.03;
    for (let i = 0; i <= TRAMS; i++) {
      const s = i / TRAMS;
      const k = Math.pow(Math.sin(Math.PI * s), 0.62);
      const x = p.x + (q.x - p.x) * s;
      const y = Math.max(terra + 0.02, p.y + (q.y - p.y) * s - Math.cos(g) * r * k * (Math.cos(g) < 0 ? 1.12 : 1));
      const z = p.z + (q.z - p.z) * s + Math.sin(g) * r * k;
      for (let c = 0; c < COSTATS; c++) {
        const b = (c / COSTATS) * Math.PI * 2;
        this.pos.setXYZ(i * COSTATS + c, x, y + Math.cos(b) * 0.02, z + Math.sin(b) * 0.02);
      }
    }
    this.pos.needsUpdate = true;
  }
}

/** The five friends. They wait in the yard, say hello and play. */
export class Pati {
  readonly l: Un[];
  readonly corda = new Corda();
  private readonly game: Game;
  /** the turn of the rope, and who decides it: the game of the rope, or nobody */
  volta = 0;
  mana = false;
  private saludat = false;
  private readonly p = new THREE.Vector3();
  private readonly q = new THREE.Vector3();
  constructor(game: Game) {
    this.game = game;
    const g = game.layout.goals.find((k) => k.kind === 'comba')! as Of<'comba'>;
    const x = game.layout.goals.find((k) => k.kind === 'xarranca')! as Of<'xarranca'>;
    const f = x.files[0]!;
    const terra = (px: number, pz: number, yaw: number) => ({ x: px, y: game.world.support(px, pz, ESCOLA.y + 1).y, z: pz, yaw });
    const cases: Record<Amiga, Un['casa']> = {
      tre: terra(g.a.x, g.a.z, Math.PI / 2),
      ull: terra(g.b.x, g.b.z, -Math.PI / 2),
      rin: terra(f.x - 1.7, f.z - 1.6, 1.4),
      pun: terra(f.x + 1.6, f.z - 3.2, -1.6),
      pig: terra(ESCOLA.x + 1.9, ESCOLA.z + 15.6, 0.1),
    };
    this.l = AMIGUES.map((qui) => {
      const a = new Amic(qui);
      const v = new SisterView(game.assets, qui, game.view.toySkin);
      // whoever hides is not to be seen through the walls
      v.ghost = false;
      const ombra = game.fx.blob();
      v.root.visible = ombra.visible = false;
      game.scene.add(v.root);
      const casa = cases[qui];
      a.place(game.world, casa.x, casa.y + 0.3, casa.z, casa.yaw);
      return { a, v, ombra, casa, va: null, t: 0, hola: 0 };
    });
    this.corda.mesh.visible = false;
    game.scene.add(this.corda.mesh);
  }
  get geometries() { return this.l.flatMap((u) => u.v.geometries); }
  de(q: Amiga) { return this.l[AMIGUES.indexOf(q)]!; }
  /** everybody back where they belong */
  aCasa(alMoment = false) {
    for (const u of this.l) {
      u.a.gest = 'normal';
      u.va = alMoment ? null : { ...u.casa };
      u.t = 0;
      if (alMoment) u.a.place(this.game.world, u.casa.x, u.casa.y + 0.3, u.casa.z, u.casa.yaw);
    }
  }
  tots(gest: Amic['gest']) { for (const u of this.l) u.a.gest = gest; }
  /** both are at the ends of the rope */
  private get enlloc() { return (['tre', 'ull'] as const).every((q) => { const u = this.de(q); return !u.va && hyp(u.a.body.x - u.casa.x, u.a.body.z - u.casa.z) < 0.3; }); }

  update(dt: number) {
    const { game: g } = this;
    const b = g.me.body;
    const c = g.cam.cam.position;
    const d = hyp(c.x - CENTRE.x, c.z - CENTRE.z);
    const on = g.playing && d < 62;
    if (!on) {
      if (this.corda.mesh.visible || this.l[0]!.v.root.visible) {
        for (const u of this.l) u.v.root.visible = u.ombra.visible = false;
        this.corda.mesh.visible = false;
      }
      this.saludat = false;
      return;
    }
    const joc = g.race;
    for (const u of this.l) {
      const { a, v } = u;
      const w = g.world;
      u.t += dt;
      u.hola -= dt;
      const lluny = hyp(a.body.x - b.x, a.body.z - b.z);
      if (u.va) {
        const q = a.go(w, u.va.x, u.va.z, dt, 0.25);
        // somebody stuck behind a wall gets there anyway
        if (q < 0.3 || u.t > 9) {
          if (u.t > 9) a.place(w, u.va.x, u.va.y + 0.3, u.va.z, u.va.yaw);
          a.yaw = u.va.yaw;
          u.va = null;
          u.t = 0;
        }
      } else {
        a.stop(dt);
        if (!joc && !g.ocupada && a.gest !== 'festa') {
          if (lluny < 7 && u.hola < 0) {
            u.hola = 9 + Math.random() * 8;
            u.t = 0;
            a.gest = 'saluda';
          } else if (a.gest === 'saluda' && u.t > 2.2) a.gest = 'normal';
        }
      }
      a.fall(w, dt);
      v.mood = a.gest;
      v.mira = lluny < 9 && !u.va ? [b.x, b.y + b.h * 0.85, b.z] : null;
      v.root.visible = true;
      v.lluny = hyp(c.x - a.body.x, c.z - a.body.z) > 17;
      v.update(a, dt);
      u.ombra.visible = true;
      const y = w.support(a.body.x, a.body.z, a.body.y + 0.3, 0.1).y;
      u.ombra.position.set(a.body.x, y + 0.025, a.body.z);
      u.ombra.scale.setScalar(0.34);
      (u.ombra.material as THREE.ShaderMaterial).uniforms.uA!.value = 0.22;
    }
    if (!this.saludat && !joc && !g.cine && hyp(b.x - CENTRE.x, b.z - CENTRE.z) < 9) {
      this.saludat = true;
      g.audio.play('abraca');
      g.say(`Hola, ${QUI[g.active]}! Juguem?`, 2400);
    }
    // the rope
    const [p, q] = [this.de('tre'), this.de('ull')];
    const puc = this.enlloc;
    this.corda.mesh.visible = puc;
    if (!puc) {
      p.v.corda = q.v.corda = null;
      return;
    }
    if (!this.mana) {
      // turning slowly for themselves; it rests on the ground when somebody comes near
      const mig = { x: (p.casa.x + q.casa.x) / 2, z: p.casa.z };
      const para = hyp(b.x - mig.x, b.z - mig.z) < 2.2;
      if (!para || (this.volta % 1 > 0.04 && this.volta % 1 < 0.96)) this.volta = (this.volta + dt / 1.5) % 1;
    }
    p.v.corda = this.volta * Math.PI * 2;
    q.v.corda = -this.volta * Math.PI * 2;
    p.v.ma(this.p);
    q.v.ma(this.q);
    this.corda.posa(this.p, this.q, p.casa.y, this.volta);
  }
}

// ------------------------------------------------------------------ hide and seek
export class FetIAmagar extends Viatge<Of<'amagar'>> {
  sim: Amagar | null = null;
  override readonly asseguda = false;
  override readonly volant = false;
  readonly pitch = 0.16;
  private hudT = 0;
  private fi = 0;
  /** only while she counts is she not free to walk */
  override get ocupada() { return this.running && this.sim?.estat === 'compta'; }
  override get target(): never { return null as never; }
  get dist() { return 3.3; }
  get rumb() { return this.cara + 2.5; }
  /** looking at the wall, hands on her eyes */
  private get cara() { return Math.PI * 0.94; }
  get gest(): Mood { return 'compta'; }
  override action(): Action | null {
    if (this.running || this.game.race || !(this.near(this.g.at, 2.6) || this.near(this.g.compta, 2))) return null;
    return { label: 'Fet i amagar', icon: 'lupa', run: () => this.start() };
  }
  start() {
    const { game: g, g: { compta: p } } = this;
    this.entra('amagar', 'Tapa’t els ulls i compta. Després, busca els cinc amics!');
    g.ui.drive('golf', 'lupa', 'Compta');
    const s = (this.sim = new Amagar(g.active, AMIGUES.length, this.g.llocs.length, g.ajuda.level(g.active)));
    s.onEvent = (e, i) => this.on(e, i);
    g.situa(g.active, p.x, p.y, p.z, this.cara, 0);
    g.situa(g.pal.sis, p.x + 1, p.y, p.z + 0.15, this.cara, 0);
    g.pati.l.forEach((u, i) => {
      const q = this.g.llocs[s.lloc[i]!]!;
      // they hide looking at the yard, to see whether anybody comes
      u.va = { x: q.x, y: q.y, z: q.z, yaw: Math.atan2(CENTRE.x - q.x, CENTRE.z - q.z) };
      u.t = 0;
      u.a.gest = 'normal';
    });
    this.fi = 0;
    g.cam.snap(p.x, p.y, p.z, this.rumb);
    g.ui.count(String(Math.ceil(s.compte)));
  }
  control(): boolean {
    if (!this.ocupada) return false;
    const i = this.game.input;
    i.jump();
    if (i.action() || i.swap()) this.game.ui.toast('No miris!', 900);
    return true;
  }
  /** both inside the school, or both outside */
  private readonly veu = (p: { x: number; z: number }) => dinsEscola(p) === dinsEscola(this.game.me.body);
  step(dt: number) { this.sim!.step(dt, this.game.me.body, this.g.llocs); }
  override tick(dt: number) {
    const { game: g, sim: s } = this;
    if (!this.running || !s || s.estat === 'compta') return;
    if (s.estat === 'busca' && !g.cine) {
      s.step(dt, g.me.body, this.g.llocs, this.veu);
      const b = g.me.body;
      if (hyp(b.x - CENTRE.x, b.z - CENTRE.z) > 32) {
        g.say('Els amics us esperen a l’escola!', 2200);
        this.abort();
        return;
      }
    }
    if ((this.hudT -= dt) < 0) {
      this.hudT = 0.1;
      g.ui.timer(s.t, s.n, s.lloc.length, 'amics');
    }
    if (s.done && (this.fi += dt) > 1) {
      const m = s.medalla(this.g.or, this.g.plata);
      const { t } = s;
      this.premi(m, t);
      g.pati.tots('festa');
      setTimeout(() => g.pati.aCasa(), 3200);
    }
  }
  private on(e: FetAmagar, i: number) {
    const { game: g } = this;
    const u = g.pati.l[i];
    if (e === 'numero') {
      g.ui.count(String(i));
      g.audio.play('compte', 0);
    } else if (e === 'vinc') {
      g.ui.count('Ja vinc!');
      g.audio.play('compte', 1);
      g.ui.drive('');
      g.pati.l.forEach((q, k) => {
        const p = this.g.llocs[this.sim!.lloc[k]!]!;
        q.a.place(g.world, p.x, p.y + 0.3, p.z, Math.atan2(CENTRE.x - p.x, CENTRE.z - p.z));
        q.va = null;
      });
    } else if (e === 'riu') {
      const b = u!.a.body;
      const r = g.toWorld(1, 0);
      const m = g.me.body;
      const d = hyp(b.x - m.x, b.z - m.z) + 0.01;
      u!.a.gest = 'riu';
      g.audio.play('riu', 1, clamp((((b.x - m.x) * r.x + (b.z - m.z) * r.z) / d) * 0.8, -0.8, 0.8), 0.9);
      g.fx.burst(b.x, b.y + 1.9, b.z, { n: this.sim!.sis === 'mar' ? 12 : 5, color: ['#ffd83d', '#ff9cc4', '#ffffff'], kind: 1, size: 0.24, speed: 0.7, up: 2.2, life: 1.5, gravity: 0.4 });
      if (this.sim!.n === 0) g.ui.toast('Ji, ji! Algú riu per aquí…', 1500);
    } else if (e === 'trobat') {
      const b = u!.a.body;
      u!.a.gest = 'festa';
      g.audio.play('amic');
      g.fx.burst(b.x, b.y + 1.2, b.z, { n: 24, color: ['#ff7fb2', '#ffd83d', '#49c3dc', '#ffffff'], kind: 2, size: 0.15, speed: 3, up: 5, life: 1.2, gravity: 6 });
      g.ui.toast(['T’he trobat!', 'Oh, m’has vist!', 'Aquí hi ha algú!', 'Ja et veig!', 'Ets aquí!'][i % 5]!, 1300);
    }
  }
  /** Without moving her from where she is. */
  override abort() {
    if (!this.running) return;
    this.baixa();
  }
  protected override neteja() {
    this.sim = null;
    this.game.pati.aCasa();
    for (const s of SIS) this.game.views[s].mood = 'normal';
  }
  hud() { this.game.ui.track(null); }
}

// ------------------------------------------------------------------ the long rope
export class SaltaCorda extends Viatge<Of<'comba'>> {
  sim: Comba | null = null;
  override readonly asseguda = false;
  readonly rumb = 0;
  readonly pitch = 0.14;
  readonly mira: { x: number; y: number; z: number };
  private fi = 0;
  private readonly mig: { x: number; y: number; z: number };
  constructor(game: Game, g: Of<'comba'>) {
    super(game, g);
    this.mig = { x: (g.a.x + g.b.x) / 2, y: game.world.support((g.a.x + g.b.x) / 2, g.a.z, ESCOLA.y + 1).y, z: g.a.z };
    this.mira = { ...this.mig, y: this.mig.y + 0.95 };
  }
  get dist() { return 5.2; }
  get gest(): Mood { return this.fi > 0 ? 'festa' : 'normal'; }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 2.3)) return null;
    return { label: 'Salta a corda', icon: 'comba', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    this.entra('comba', 'Toca el botó gran per saltar just quan passa la corda!');
    g.ui.drive('golf', 'salta', 'Salta');
    g.pati.aCasa(true);
    const s = (this.sim = new Comba(g.active, g.ajuda.level(g.active)));
    s.onEvent = (e, n) => this.on(e, n);
    g.pati.mana = true;
    this.fi = 0;
    this.lloc();
    g.cam.snap(this.mira.x, this.mira.y, this.mira.z, 0);
  }
  protected override neteja() {
    this.sim = null;
    this.game.pati.mana = false;
    this.game.pati.tots('normal');
  }
  control(): boolean {
    if (!this.running) return false;
    const i = this.game.input;
    if (i.jump()) this.sim!.salta();
    if (i.action() || i.swap()) this.game.ui.toast(DEIXA, 1400);
    return true;
  }
  step(dt: number) {
    const s = this.sim!;
    s.step(dt);
    this.compta(s.wait);
    this.game.pati.volta = s.a;
    this.lloc();
    if (s.estat === 'fi' && (this.fi += dt) > 0.9) {
      const { n, caigudes } = s;
      this.premi(s.medalla);
      this.game.pati.tots('festa');
      setTimeout(() => { this.game.pati.tots('normal'); this.game.say(caigudes ? `${n} salts a corda!` : `${n} salts seguits, sense parar!`, 2800); }, 2900);
    }
  }
  private lloc() {
    const { game: g, mig: p } = this;
    const s = this.sim!;
    for (const [k, h, t] of [[g.active, s.alt, s.aire], [g.pal.sis, s.altAltra, s.altra]] as const) {
      g.situa(k, p.x + (k === 'mir' ? -0.48 : 0.48), p.y + h, p.z, 0, 0);
      const b = g.movers[k].body;
      b.grounded = h <= 0;
      b.vy = t < 0 ? 0 : t < s.cfg.aire / 2 ? 2 : -1;
    }
  }
  private on(e: FetComba, n: number) {
    const { game: g, mig: p } = this;
    if (e === 'salt') g.audio.play('salt', g.active === 'mar' ? 1 : 0);
    else if (e === 'passa' || e === 'fi') {
      g.audio.play('corda');
      g.audio.play(e === 'fi' ? 'festa' : 'nota', n - 1);
      g.ui.count(String(n));
      if (e === 'fi') this.confeti(p.x, p.y + 1.5, p.z);
    } else if (e === 'travat') {
      g.audio.play('gairebe');
      g.stumble();
      g.ui.toast('Uix! Salta quan la corda toqui a terra', 1500);
      g.views[g.active].bump(0.3);
    }
  }
  hud() {
    const { game: g } = this;
    const s = this.sim;
    g.ui.track(null);
    if (s) g.ui.retol(s.estat === 'travat' ? 'Uix!' : `${s.n}`, `de ${s.cfg.n} salts`);
  }
  protected override get mira0() { return this.mig; }
}

// ------------------------------------------------------------------ hopscotch
const pedra = () => paint(new THREE.SphereGeometry(0.15, 14, 10).scale(1, 0.5, 0.85), '#8d7bd8', 0.5);
export class SaltaXarranca extends Viatge<Of<'xarranca'>> {
  sim: Xarranca | null = null;
  override readonly asseguda = false;
  readonly rumb = 0;
  readonly pitch = 0.5;
  private readonly roc: THREE.Mesh;
  private readonly marca: THREE.InstancedMesh;
  private readonly lloca = { x: 0, y: 0, z: 0 };
  private premut = -1;
  private fi = 0;
  private cau = 1;
  constructor(game: Game, g: Of<'xarranca'>) {
    super(game, g);
    this.roc = new THREE.Mesh(pedra(), game.view.toy);
    this.roc.castShadow = true;
    this.marca = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.8, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), 2);
    this.marca.frustumCulled = false;
    this.roc.visible = this.marca.visible = false;
    this.group.add(this.roc, this.marca);
    Object.assign(this.lloca, this.fila(-1));
  }
  get dist() { return 4.9; }
  get mira() { return { x: this.lloca.x, y: this.lloca.y + 0.7, z: this.lloca.z - 0.8 }; }
  get gest(): Mood { return this.fi > 0 ? 'festa' : 'normal'; }
  private fila(i: number) {
    const f = this.g.files[Math.max(0, i)]!;
    return { x: f.x, y: f.y, z: i < 0 ? f.z + 1 : f.z, d: i < 0 ? 0.2 : f.d };
  }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 1.9)) return null;
    return { label: 'Salta la xarranca', icon: 'xarranca', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    this.entra('xarranca', 'Toca per saltar. Si hi ha la pedra, mantén premut per saltar-hi per sobre!');
    g.ui.drive('golf', 'xarranca', 'Salta; mantén premut per fer un salt llarg');
    const s = (this.sim = new Xarranca(g.active));
    s.onEvent = (e) => this.on(e);
    this.premut = -1;
    this.fi = 0;
    this.cau = 0;
    Object.assign(this.lloca, this.fila(-1));
    this.posa();
    g.cam.snap(this.lloca.x, this.lloca.y, this.lloca.z, 0);
  }
  protected override neteja() {
    this.sim = null;
    this.roc.visible = this.marca.visible = false;
    for (const s of SIS) this.game.views[s].coix = 0;
    this.game.pati.tots('normal');
  }
  control(): boolean {
    if (!this.running) return false;
    const i = this.game.input;
    if (i.jump() && this.premut < 0) this.premut = 0;
    if (this.premut >= 0) {
      // a long press jumps by itself: nobody has to guess when to let go
      if (this.premut > 0.3) this.bota(true);
      else if (!i.jumpHeld) this.bota(false);
    }
    if (i.action() || i.swap()) this.game.ui.toast(DEIXA, 1400);
    return true;
  }
  bota(llarg: boolean) {
    this.premut = -1;
    if (this.fi || this.cau < 1) return;
    this.sim!.salta(llarg);
  }
  step(dt: number) {
    const s = this.sim!;
    if (this.premut >= 0) this.premut += dt;
    this.cau = Math.min(1, this.cau + dt / 0.55);
    s.step(dt);
    this.posa();
    if (s.estat === 'fi' && (this.fi += dt) > 0.9) {
      this.premi(s.medalla);
      this.game.pati.tots('festa');
      setTimeout(() => this.game.pati.tots('normal'), 3000);
    }
  }
  private posa() {
    const { game: g } = this;
    const s = this.sim!;
    const a = this.fila(s.fila);
    const b = this.fila(s.estat === 'salta' ? s.a : s.fila);
    const k = s.estat === 'salta' ? s.k : 0;
    const l = this.lloca;
    l.x = a.x + (b.x - a.x) * k;
    l.z = a.z + (b.z - a.z) * k;
    l.y = a.y;
    const llarg = Math.abs(s.a - s.fila) > 1;
    const h = s.estat === 'salta' ? Math.sin(k * Math.PI) * (llarg ? 0.62 : 0.34) : 0;
    g.situa(g.active, l.x, l.y + h, l.z, s.dir > 0 ? Math.PI : 0, 0);
    const c = g.me.body;
    c.grounded = h < 0.01;
    c.vy = h ? (k < 0.5 ? 2 : -1) : 0;
    const d = s.estat === 'salta' ? (k > 0.6 ? b.d : 0) : a.d;
    // feet apart on a double one, on one foot on the others
    g.views[g.active].coix = s.estat === 'uix' || (s.fila < 0 && s.estat !== 'salta') || this.fi ? 0 : d > 0.3 ? 2 : 1;
    const f = this.g.files[0]!;
    g.situa(g.pal.sis, f.x + 1.45, f.y, f.z + 0.5, -Math.PI / 2 - 0.6, 0);
  }
  private on(e: FetXarranca) {
    const { game: g } = this;
    const s = this.sim!;
    const l = this.lloca;
    if (e === 'salt') g.audio.play('salt', g.active === 'mar' ? 1 : 0);
    else if (e === 'cau') {
      g.audio.play('pedra', clamp(s.fila, 0, 7));
      g.views[g.active].bump(0.15);
      g.fx.burst(l.x, l.y + 0.1, l.z, { n: 6, color: ['#ffffff', '#ffe27a'], kind: 1, size: 0.16, speed: 1.4, up: 1.6, life: 0.5 });
    } else if (e === 'pedra' || e === 'deixada') {
      g.audio.play('gairebe');
      g.stumble();
      g.ui.toast(e === 'pedra' ? 'Uix, la pedra! Mantén premut per saltar-la' : 'Te n’has deixat una! Mantén premut només davant de la pedra', 2000);
    } else if (e === 'gira') {
      g.audio.play('be');
      g.ui.zone('I ara, tornada!');
    } else {
      g.audio.play('festa');
      this.confeti(l.x, l.y + 1.2, l.z, 26);
      if (e === 'ronda') g.ui.zone(`Ronda ${s.ronda + 1}`);
      this.cau = 0;
    }
  }
  override present(_dt: number, t: number) {
    const s = this.sim;
    this.roc.visible = !!s && s.estat !== 'fi';
    this.marca.visible = !!s && s.estat === 'quieta' && this.cau >= 1;
    if (!s) return;
    const p = this.fila(s.pedra);
    // the stone is thrown from the beginning
    const o = this.fila(-1);
    const k = this.cau;
    this.roc.position.set(p.x, p.y + 0.07 + Math.sin(k * Math.PI) * 1.1, o.z + (p.z - o.z) * k);
    this.roc.rotation.y = k * 5;
    const q = this.fila(s.seguent);
    const e = 1 + Math.sin(t * 6) * 0.05;
    for (const [i, c] of [-1, 1].entries()) {
      const M = new THREE.Matrix4().makeScale(e, 1, e).setPosition(q.x + c * (q.d > 0.3 ? q.d : 0), q.y + 0.02, q.z);
      this.marca.setMatrixAt(i, M);
    }
    this.marca.count = q.d > 0.3 ? 2 : 1;
    this.marca.instanceMatrix.needsUpdate = true;
  }
  hud() {
    const { game: g } = this;
    const s = this.sim;
    g.ui.track(null);
    if (s) g.ui.retol(s.estat === 'uix' ? 'Uix!' : s.fila + s.dir === s.pedra ? 'Salt llarg!' : 'Salta!', `Ronda ${Math.min(s.rondes, s.ronda + 1)} de ${s.rondes}`);
  }
  protected override get mira0() { const f = this.fila(3); return { x: f.x, z: f.z }; }
}
