/** Diving at Calonge: pearls, pictures of animals and the golden fish. Rules in fons.ts, scenery in badia.ts. */
import * as THREE from 'three';
import { angleDelta, clamp, damp, hyp } from '../engine/math.ts';
import { Badia, AIGUA } from './badia.ts';
import type { Action } from './challenges.ts';
import type { Sis } from './control.ts';
import { BADIA, BESTIES, bestia, CERCLES, COFRE, fonsA, Immersio, PERLES, SORTIDA, SOSTRE, type FonsEvent } from './fons.ts';
import type { Game } from './game.ts';
import { FESTA, SIS, Viatge, type Of } from './viatge.ts';

const DIR = new THREE.Vector3();
const Q = { x: 0, y: 0, z: 0, yaw: 0 };
/** the bay is the same for the three games, and it is not made until somebody dives */
let badia: Badia | null = null;
const TITOL = { perles: 'Busca les perles', fotos: 'Fotografia els animals', corrent: 'Segueix el peix daurat' } as const;
const AJUDA = {
  perles: 'Neda amb la palanca i mantén premut el botó gran per pujar. Obre les cloïsses i porta les perles al cofre!',
  fotos: 'Neda a prop d’un animal, mira’l i toca el botó de la càmera. N’hi ha sis!',
  corrent: 'Passa per dins dels cercles de bombolles, darrere el peix daurat. El botó gran és per pujar!',
} as const;

export class Busseig extends Viatge<Of<'busseig'>> {
  sim: Immersio | null = null;
  readonly roba = 'b' as const;
  readonly dist = 5.2;
  override readonly segueix = 2.6;
  private over = 0;
  private alena = 0;
  private clar = -1;
  private readonly cmd = { x: 0, z: 0, puja: false };
  private readonly oberta: number[] = PERLES.map(() => 0);
  /** her sister, who swims behind */
  private readonly altra = { x: 0, y: 0, z: 0, yaw: 0, v: 0 };
  private readonly fletxa: THREE.Mesh;
  private readonly daurat = { x: 0, y: 0, z: 0 };
  private abans: { near: number; far: number; sun: number } | null = null;

  constructor(game: Game, g: Of<'busseig'>) {
    super(game, g);
    this.fletxa = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.56, 4).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#ffb62e', emissive: '#ff9a1e', emissiveIntensity: 0.6, roughness: 0.4 }));
    this.fletxa.visible = false;
    game.scene.add(this.fletxa);
  }
  protected override get mira0() { return { x: this.g.at.x, z: this.g.at.z - 1 }; }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 1.45)) return null;
    return { label: TITOL[this.g.que], icon: this.g.que === 'fotos' ? 'camera' : this.g.que === 'corrent' ? 'peix' : 'ulleres', run: () => this.start() };
  }
  private entrant = false;
  start() {
    if (this.entrant || this.running) return;
    this.entrant = true;
    this.right();
    const { game: g } = this;
    g.audio.play('esquitx');
    g.ui.fade(() => {
      this.entrant = false;
      this.avall();
    });
  }
  private avall() {
    const { game: g } = this;
    this.entra(`busseig-${this.g.que}`, AJUDA[this.g.que]);
    if (!badia) {
      badia = new Badia(g);
      g.scene.add(badia.group);
    }
    const sim = (this.sim = new Immersio(this.g.que, g.active === 'mar' || g.ajuda.level(g.active) > 1));
    sim.onEvent = (e, i) => this.on(e, i);
    this.over = this.alena = 0;
    this.clar = -1;
    this.oberta.fill(0);
    badia.group.visible = true;
    const perles = this.g.que === 'perles';
    badia.cloisses.visible = badia.tapes.visible = badia.perles.visible = badia.cofre.visible = perles;
    badia.cercles.visible = badia.daurat.visible = this.g.que === 'corrent';
    badia.tapa.rotation.x = 0;
    Object.assign(this.daurat, CERCLES[0]!);
    // from under the sea nothing else is seen: it is not drawn either
    g.view.group.visible = false;
    g.cam.cam.far = 75;
    g.cam.cam.updateProjectionMatrix();
    g.cam.maxim = SOSTRE + 0.45;
    this.abans = { near: g.sky.fog.near, far: g.sky.fog.far, sun: g.sky.sun.color.getHex() };
    g.canviaRoba();
    for (const s of SIS) {
      g.views[s].guarneix({ cap: '', cara: 'sub_ulleres', esquena: 'sub_ampolla' }, (k) => g.view.mesh(k));
      g.views[s].aletes(() => g.view.mesh('sub_aleta'));
    }
    Object.assign(this.altra, { x: SORTIDA.x + 1.5, y: SORTIDA.y, z: SORTIDA.z + 1.2, yaw: Math.PI, v: 0 });
    g.ui.drive('golf', 'salta', 'Mantén premut per pujar');
    g.audio.sota(true);
    this.step(0);
    const b = g.me.body;
    g.cam.snap(b.x, b.y, b.z, 0);
  }
  protected override neteja() {
    const { game: g } = this;
    if (badia) badia.group.visible = false;
    this.fletxa.visible = false;
    g.view.group.visible = true;
    g.cam.cam.far = 620;
    g.cam.cam.updateProjectionMatrix();
    g.cam.minim = 0.35;
    g.cam.maxim = Infinity;
    if (this.abans) {
      g.sky.fog.near = this.abans.near;
      g.sky.fog.far = this.abans.far;
      g.sky.sun.color.setHex(this.abans.sun);
    }
    this.abans = null;
    for (const s of SIS) {
      g.views[s].bus = null;
      g.views[s].aletes(null);
      g.movers[s].body.vx = g.movers[s].body.vz = 0;
    }
    g.guarneix();
    g.ui.ampolla(null);
    g.audio.sota(false);
    this.sim = null;
  }

  control(): boolean {
    if (!this.running) return false;
    const { game: g, cmd } = this;
    const i = g.input;
    const w = g.toWorld(i.mx, i.my);
    cmd.x = w.x;
    cmd.z = w.z;
    cmd.puja = i.jumpHeld;
    i.jump();
    if (i.action()) {
      if (this.g.que === 'fotos') this.dispara();
      else this.saluda();
    }
    if (i.swap()) g.ui.toast('Per sortir de l’aigua, toca la creu de dalt', 1400);
    return true;
  }
  private saluda() {
    const { game: g } = this;
    const p = this.sim!.nedadora;
    g.audio.play('bombolla');
    this.glops(p.x, p.y + 0.4, p.z, 9);
  }
  /** Bubbles from a place of the bay. */
  private glops(x: number, y: number, z: number, n: number) {
    this.game.fx.burst(x + BADIA.x, y, z + BADIA.z, { n, color: ['#ffffff', '#d8fbff'], kind: 0, size: 0.17, speed: 0.5, up: 1.3, life: 1.3, gravity: -1.4, spread: 0.12, alpha: 0.7 });
  }
  private ull() {
    const c = this.game.cam.cam;
    c.getWorldDirection(DIR);
    return { x: c.position.x - BADIA.x, y: c.position.y, z: c.position.z - BADIA.z };
  }
  private dispara() {
    const { game: g } = this;
    if (!this.sim || this.sim.wait > 0) return;
    g.audio.play('foto');
    g.ui.flaix();
    this.sim.foto(this.ull(), DIR);
  }

  step(dt: number) {
    const { game: g } = this;
    const s = this.sim!;
    s.step(dt, this.cmd);
    this.compta(s.wait);
    const p = s.nedadora;
    this.posa(g.active, p.x, p.y, p.z, p.yaw, p.v, p.vy, dt);
    // her sister swims a little behind, on the side that is free
    const o = this.altra;
    const [fx, fz] = [Math.sin(p.yaw), Math.cos(p.yaw)];
    const [tx, tz] = [p.x - fx * 0.3 + fz * 1.5, p.z - fz * 0.3 - fx * 1.5];
    const k = damp(2.2, dt);
    const [ox, oy, oz] = [o.x, o.y, o.z];
    o.x += (tx - o.x) * k;
    o.z += (tz - o.z) * k;
    o.y = clamp(o.y + (p.y + 0.15 - o.y) * k, fonsA(o.x, o.z) + 0.8, SOSTRE);
    if (dt > 0) {
      o.v += (Math.min(5, hyp(o.x - ox, o.z - oz) / dt) - o.v) * damp(6, dt);
      const vers = o.v > 0.35 ? Math.atan2(o.x - ox, o.z - oz) : p.yaw;
      o.yaw += angleDelta(o.yaw, vers) * damp(5, dt);
    }
    this.posa(g.active === 'mar' ? 'mir' : 'mar', o.x, o.y, o.z, o.yaw, o.v, dt > 0 ? (o.y - oy) / dt : 0, dt);
    g.cam.minim = fonsA(g.cam.cam.position.x - BADIA.x, g.cam.cam.position.z - BADIA.z) + 0.55;
    if (dt && (this.alena -= dt) < 0) {
      // she breathes out
      this.alena = 2.6 + Math.random();
      const h = 0.35 + p.v * 0.08;
      this.glops(p.x + fx * h, p.y + 0.35, p.z + fz * h, 5);
      g.audio.play('glopada');
    }
    if (s.done && (this.over += dt) > (this.g.que === 'perles' ? 2.4 : 1.5)) {
      this.over = -99;
      const t = s.t;
      const { or, plata } = this.g;
      const q = s.facil ? 1.6 : 1;
      g.ui.fade(() => this.running && this.premi(!or ? 'si' : t <= or * q ? 'or' : t <= plata * q ? 'plata' : 'bronze', or ? t : undefined));
    }
  }
  private posa(s: Sis, x: number, y: number, z: number, yaw: number, v: number, vy: number, dt: number) {
    const { game: g } = this;
    const m = g.movers[s];
    const old = m.yaw;
    g.situa(s, x + BADIA.x, y - m.body.h / 2, z + BADIA.z, yaw, v);
    const q = (g.views[s].bus ??= { pitch: 0, lean: 0, v: 0 });
    const k = damp(5, dt);
    q.pitch += (clamp(0.28 + v * 0.3 - vy * 0.16, 0.1, 1.75) - q.pitch) * k;
    q.lean += (clamp(-angleDelta(old, yaw) * 9, -0.5, 0.5) - q.lean) * k;
    q.v = v;
  }

  override present(dt: number, t: number) {
    const s = this.sim;
    if (!this.running || !s || !badia) return;
    const { game: g } = this;
    const c = g.cam.cam.position;
    badia.update(s.t, c);
    if (this.g.que === 'perles') {
      for (let i = 0; i < s.n; i++) this.oberta[i]! += (((s.fetes.has(i) ? 1 : hyp(PERLES[i]!.x - s.nedadora.x, PERLES[i]!.z - s.nedadora.z) < 4 ? 0.55 : 0.18) - this.oberta[i]!) * damp(4, dt));
      badia.posaCloisses(s.n, this.oberta, (i) => s.fetes.has(i), t);
      const a = s.done ? -1.9 : s.cofreObert ? -0.35 - Math.sin(t * 5) * 0.08 : 0;
      badia.tapa.rotation.x += (a - badia.tapa.rotation.x) * damp(5, dt);
    } else if (this.g.que === 'corrent') {
      badia.posaCercles(s.n, s.fetes.size, t);
      this.neda(dt, t);
    }
    // the arrow over what is next, or over the nearest thing that is missing
    const i = s.seguent(Q);
    const on = !s.done && s.wait <= 0 && this.g.que !== 'corrent' && (i >= 0 || s.cofreObert);
    this.fletxa.visible = on;
    if (on) {
      this.fletxa.position.set(Q.x + BADIA.x, Q.y + 1.5 + Math.sin(t * 4) * 0.14, Q.z + BADIA.z);
      this.fletxa.rotation.y = t * 1.5;
    }
    this.clar = this.g.que === 'fotos' ? s.enquadra(this.ull(), DIR) : -1;
  }
  /** The golden fish waits beside the next hoop and goes through it before her. */
  private neda(dt: number, t: number) {
    const s = this.sim!;
    const f = this.daurat;
    const a = CERCLES[Math.min(s.fetes.size, s.n - 1)]!;
    const b = CERCLES[Math.min(s.fetes.size + 1, s.n - 1)]!;
    const q = 0.5 + 0.5 * Math.sin(t * 0.9);
    const k = damp(2.4, dt);
    const [ox, oz] = [f.x, f.z];
    f.x += (a.x + (b.x - a.x) * q * 0.3 - f.x) * k;
    f.y += (a.y + (b.y - a.y) * q * 0.3 + Math.sin(t * 2) * 0.2 - f.y) * k;
    f.z += (a.z + (b.z - a.z) * q * 0.3 - f.z) * k;
    const m = badia!.daurat;
    m.position.set(f.x, f.y, f.z);
    if (hyp(f.x - ox, f.z - oz) > dt * 0.3) m.rotation.y += angleDelta(m.rotation.y, Math.atan2(f.x - ox, f.z - oz)) * damp(6, dt);
    m.rotation.z = Math.sin(t * 9) * 0.06;
    if (Math.random() < dt * 5) this.game.fx.burst(f.x + BADIA.x, f.y, f.z + BADIA.z, { n: 1, color: ['#ffe9a0', '#ffffff'], kind: 1, size: 0.16, speed: 0.3, up: 0.3, life: 0.9, gravity: 0, spread: 0.2 });
  }
  /** Light under the water: after the sky has put its own. */
  cel() {
    const { sky } = this.game;
    sky.fog.near = 3;
    sky.fog.far = 31;
    sky.fog.color.set(AIGUA);
    sky.sun.color.set('#eefaff');
    sky.sun.intensity = 2.5;
    sky.hemi.intensity = 1.25;
    this.game.scene.environmentIntensity = 0.55;
  }

  hud() {
    const { game: g } = this;
    const s = this.sim;
    if (!s) return;
    const m = Math.floor(s.t / 60);
    const sec = Math.floor(s.t % 60);
    const nom = this.g.que === 'perles' ? (s.cofreObert ? 'Porta-les al cofre!' : `${s.fetes.size} de ${s.n} perles`) : this.g.que === 'fotos' ? `${s.fetes.size} de ${s.n} animals` : `${s.fetes.size} de ${s.n} cercles`;
    g.ui.retol(`${m}:${String(sec).padStart(2, '0')}`, nom);
    g.ui.ampolla(s.nedadora.aire, s.nedadora.respira);
    if (this.g.que === 'fotos') g.ui.action({ icon: 'camera', label: this.clar < 0 || s.done ? '' : s.fetes.has(this.clar) ? '' : `Foto: ${BESTIES[this.clar]!.nom}` });
    else g.ui.action({ icon: 'bombolla', label: '' });
  }
  private on(e: FonsEvent, i: number) {
    const { game: g } = this;
    const s = this.sim!;
    const p = s.nedadora;
    const esclat = (x: number, y: number, z: number, color: string[], n = 22) => g.fx.burst(x + BADIA.x, y, z + BADIA.z, { n, color, kind: 1, size: 0.17, speed: 2.2, up: 1.6, life: 1.1, gravity: 0.4 });
    if (e === 'perla') {
      const q = PERLES[i]!;
      g.audio.play('anella', s.fetes.size);
      esclat(q.x, q.y + 0.4, q.z, ['#ffffff', '#ffd9ec', '#ffe9a0']);
      this.glops(q.x, q.y + 0.3, q.z, 10);
      if (s.cofreObert) g.say('Ja tens totes les perles! Porta-les al cofre, a prop del vaixell', 3600);
    } else if (e === 'cercle') {
      const q = CERCLES[i]!;
      g.audio.play('anella', i);
      esclat(q.x, q.y, q.z, ['#ffffff', '#9ff0ff', '#ffe9a0'], 26);
    } else if (e === 'foto') {
      g.audio.play('be');
      bestia(BESTIES[i]!.id, s.t, Q);
      esclat(Q.x, Q.y + 0.6, Q.z, ['#ffffff', '#ffd83d']);
      g.ui.toast(`Has fotografiat ${BESTIES[i]!.nom}!`, 1700);
    } else if (e === 'res') g.ui.toast(i < 0 ? 'No hi surt cap animal: acosta’t més i mira’l' : 'Aquest ja el tens! Busca’n un altre', 1700);
    else if (e === 'aire') {
      g.audio.play('bombolla');
      g.say('Puja a respirar una mica! L’aire també torna a les columnes de bombolles', 3600);
    }
    if (e === 'cofre' || e === 'fi') {
      g.audio.play('festa');
      for (const k of SIS) g.views[k].cheer = true;
      const q = e === 'cofre' ? COFRE : p;
      for (let n = 0; n < 3; n++) setTimeout(() => this.running && esclat(q.x, q.y + 0.8 + n * 0.3, q.z, FESTA, 34), n * 350);
    }
  }
}
