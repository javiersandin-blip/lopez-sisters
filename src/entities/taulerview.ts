/** The board that tilts, at the fair of Barcelona: what is seen and heard. The rules are in equilibri.ts. */
import * as THREE from 'three';
import { merge } from '../engine/assets.ts';
import { damp, hyp } from '../engine/math.ts';
import { part, rbox } from '../worlds/roadview.ts';
import type { Action } from './challenges.ts';
import type { Sis } from './control.ts';
import { BOLA, Tauler, type TaulerEvent } from './equilibri.ts';
import type { Game } from './game.ts';
import { Viatge, type Of } from './viatge.ts';

/** metres of a cell, and height of the board over the ground */
const C = 0.34;
const ALT = 1.08;
const TEMA: Record<Sis, { base: string; clar: string; mur: string; vora: string; bola: string }> = {
  mar: { base: '#ffe3ef', clar: '#fff4f8', mur: '#ff8fbb', vora: '#ff6fa8', bola: '#ff4f93' },
  mir: { base: '#d9f0fb', clar: '#effaff', mur: '#4db6e8', vora: '#2a8fd0', bola: '#1f86d6' },
};
const Q = new THREE.Quaternion();
const V = new THREE.Vector3();

export class Equilibri extends Viatge<Of<'equilibri'>> {
  sim: Tauler;
  override readonly asseguda = false;
  readonly mira: { x: number; y: number; z: number };
  readonly pitch = 0.92;
  readonly rumb = 0;
  private readonly tauler = new THREE.Group();
  private peces = new THREE.Group();
  private readonly bola: THREE.Mesh;
  private readonly punts: THREE.Mesh[] = [];
  private coses: THREE.Object3D[] = [];
  private bandera!: THREE.Object3D;
  private fet = '';
  private dx = 0;
  private dz = 0;
  private over = 0;

  constructor(game: Game, g: Of<'equilibri'>) {
    super(game, g);
    const { taula: p } = g;
    this.mira = { x: p.x, y: p.y + ALT, z: p.z };
    this.sim = new Tauler(game.active);
    const peu = new THREE.Mesh(merge([
      part(new THREE.CylinderGeometry(0.75, 0.95, 0.16, 24).translate(0, 0.08, 0), '#3a5fa8'),
      part(new THREE.CylinderGeometry(0.2, 0.3, ALT - 0.22, 16).translate(0, ALT / 2, 0), '#fffaf2'),
      part(new THREE.SphereGeometry(0.24, 18, 12).translate(0, ALT - 0.24, 0), '#ffc933', 0.3),
    ]), game.view.toy);
    peu.position.set(p.x, p.y, p.z);
    peu.castShadow = peu.receiveShadow = true;
    this.tauler.position.set(p.x, p.y + ALT, p.z);
    this.bola = new THREE.Mesh(new THREE.SphereGeometry(BOLA * C, 24, 16), new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.05, map: ratlles() }));
    this.bola.castShadow = true;
    const dot = new THREE.CircleGeometry(0.045, 14).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: '#ffb62e', transparent: true, opacity: 0.9, depthWrite: false });
    for (let i = 0; i < 3; i++) {
      const o = new THREE.Mesh(dot, mat);
      o.renderOrder = 3;
      this.punts.push(o);
      this.tauler.add(o);
    }
    this.tauler.add(this.peces, this.bola);
    this.group.add(peu, this.tauler);
    this.munta();
  }
  get dist() { return 4.9; }
  protected override get mira0() { return this.g.taula; }
  private X(x: number) { return (x - this.sim.w / 2) * C; }
  private Z(z: number) { return (z - this.sim.h / 2) * C; }

  /** The board of this level, in one mesh, with its flag and its sparks. */
  private munta() {
    const { sim: s, game } = this;
    const clau = `${s.sis}${s.i}`;
    if (clau === this.fet) return;
    this.fet = clau;
    this.tauler.remove(this.peces);
    this.peces.traverse((o) => o instanceof THREE.Mesh && o.userData.meu && o.geometry.dispose());
    const t = TEMA[s.sis];
    const l: THREE.BufferGeometry[] = [];
    const { w, h } = s;
    for (let z = 0; z < h; z++)
      for (let x = 0; x < w; x++) {
        const c = s.cella(x, z);
        if (c === ' ') continue;
        const [px, pz] = [this.X(x + 0.5), this.Z(z + 0.5)];
        l.push(part(new THREE.BoxGeometry(C, 0.1, C).translate(px, -0.05, pz), (x + z) % 2 ? t.base : t.clar, 0.5));
        if (c === '#') l.push(rbox(C, 0.2, C, 0.05, t.mur, 0.35).translate(px, 0.1, pz));
        if (c === 'o' || c === 'M') {
          const be = c === 'M';
          l.push(
            part(new THREE.CircleGeometry(0.42 * C, 24).rotateX(-Math.PI / 2).translate(px, 0.004, pz), be ? '#52c46a' : '#20242c', 0.9),
            part(new THREE.TorusGeometry(0.43 * C, 0.016, 6, 24).rotateX(Math.PI / 2).translate(px, 0.006, pz), be ? '#ffffff' : '#f0484e', 0.4),
          );
        }
      }
    if (s.nivell.vora)
      for (const k of [-1, 1]) {
        l.push(rbox(w * C + 0.16, 0.24, 0.08, 0.035, t.vora, 0.35).translate(0, 0.02, k * (h * C * 0.5 + 0.04)));
        l.push(rbox(0.08, 0.24, h * C, 0.035, t.vora, 0.35).translate(k * (w * C * 0.5 + 0.04), 0.02, 0));
      }
    const g = new THREE.Group();
    const m = new THREE.Mesh(merge(l), game.view.toy);
    m.userData.meu = true;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    this.bandera = game.view.mesh('banderola');
    this.bandera.scale.setScalar(0.55);
    this.bandera.position.set(this.X(s.meta.x) + 0.1, 0, this.Z(s.meta.z) - 0.1);
    g.add(this.bandera);
    this.coses = s.coses.map((q) => {
      const o = game.view.mesh('llumeta', { shadow: false });
      o.scale.setScalar(0.42);
      o.position.set(this.X(q.x), 0.13, this.Z(q.z));
      o.userData.q = q;
      g.add(o);
      return o;
    });
    (this.bola.material as THREE.MeshStandardMaterial).color.set(t.bola);
    this.peces = g;
    this.tauler.add(g);
  }

  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 2.6)) return null;
    return { label: 'Juga a la bola tramposa', icon: 'bola', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    this.entra('equilibri', g.active === 'mar' ? 'Inclina el tauler a poc a poc i porta la bola fins al cercle verd' : 'Inclina el tauler i porta la bola al cercle verd. Compte: hi ha vores sense paret!');
    g.ui.drive('golf', 'enrere', 'Torna la bola al començament');
    this.posa(new Tauler(g.active, g.ajuda.level(g.active)));
    this.over = 0;
    this.lloc();
    g.cam.snap(this.mira.x, this.mira.y, this.mira.z, 0);
    g.cam.pitch = this.pitch;
  }
  private posa(s: Tauler) {
    this.sim = s;
    s.onEvent = (e, k) => this.on(e, k);
    this.munta();
  }
  /** The one who plays stands behind the board, facing the picture; her sister looks on. */
  private lloc() {
    const { game: g, g: { taula: p } } = this;
    const z = p.z - (this.sim.h * C) / 2 - 0.45;
    const y = g.world.support(p.x, z, p.y + 0.5).y;
    g.situa(g.active, p.x, y, z, 0, 0);
    g.situa(g.pal.sis, p.x - 1.2, y, z - 0.1, 0.5, 0);
  }
  control(): boolean {
    if (!this.running) return false;
    const i = this.game.input;
    const q = this.game.toWorld(i.mx, i.my);
    this.dx = q.x;
    this.dz = q.z;
    if (i.jump() && this.sim.estat === 'rodola') {
      // as many times as she likes, for free: the clock goes on
      const s = this.sim;
      const { files } = s.nivell;
      const fz = files.findIndex((f) => f.includes('S'));
      Object.assign(s, { x: files[fz]!.indexOf('S') + 0.5, z: fz + 0.5, vx: 0, vz: 0, estat: 'espera', k: 0 });
      this.game.audio.play('click');
    }
    if (i.action() || i.swap()) this.game.ui.toast('Per deixar-ho, toca la creu de dalt', 1400);
    return true;
  }
  step(dt: number) {
    this.sim.step(dt, this.dx, this.dz);
    this.lloc();
    const fi = this.sim.estat === 'fi' || this.sim.estat === 'meta';
    for (const s of ['mar', 'mir'] as const) this.game.views[s].mood = fi ? 'festa' : 'normal';
    if (this.sim.estat === 'fi' && (this.over += dt) > 0.3) {
      const s = this.sim;
      this.game.regala(s.espurnes);
      if (s.sis === 'mar') this.premi(s.medalla);
      else this.premi(s.medalla, s.total);
      this.posa(new Tauler(this.game.active));
    }
  }
  protected override neteja() {
    for (const s of ['mar', 'mir'] as const) this.game.views[s].mood = 'normal';
  }
  private on(e: TaulerEvent, k: number) {
    const { game: g, sim: s } = this;
    const at = this.bola.getWorldPosition(V);
    if (e === 'paret') g.audio.play('pasFusta', 0, 0, Math.min(1, 0.25 + k * 0.12));
    else if (e === 'cau') {
      g.audio.play('gairebe');
      g.stumble();
      if (k === 1) g.ui.toast('Cap problema! Torna-hi', 1300);
    } else if (e === 'espurna') {
      g.audio.play('llumeta', k);
      g.fx.burst(at.x, at.y + 0.1, at.z, { n: 9, color: ['#ffe27a', '#ffffff'], kind: 1, size: 0.12, speed: 1.2, up: 1.6, life: 0.5 });
    } else if (e === 'meta') {
      g.audio.play(k + 1 === s.n ? 'festa' : 'be');
      g.fx.burst(at.x, at.y + 0.1, at.z, { n: 26, color: ['#ffd83d', '#ff7fb2', '#49c3dc', '#ffffff'], kind: 1, size: 0.15, speed: 2, up: 3, life: 0.9 });
      g.ui.toast(k + 1 === s.n ? 'Ho has aconseguit!' : 'Molt bé! Un altre tauler', 1300);
    } else if (e === 'nivell') {
      this.munta();
      g.audio.play('compte', 1);
    }
  }
  override present(dt: number, t: number) {
    if (!this.group.visible) return;
    const s = this.sim;
    if (!this.running && s.sis !== this.game.active) this.posa(new Tauler(this.game.active));
    const jugant = this.running;
    // at rest it sways a little, so that it can be seen what it is
    const tx = jugant ? s.tx : Math.sin(t * 0.9) * 0.06;
    const tz = jugant ? s.tz : Math.cos(t * 0.7) * 0.06;
    this.tauler.rotation.set(tz * 1.25, 0, -tx * 1.25);
    const k = s.estat === 'cau' ? s.k : 0;
    this.bola.position.set(this.X(s.x), BOLA * C - k * k * 5, this.Z(s.z));
    this.bola.scale.setScalar(Math.max(0.01, 1 - k * 0.9));
    const v = hyp(s.vx, s.vz);
    if (v > 0.01) this.bola.quaternion.premultiply(Q.setFromAxisAngle(V.set(s.vz / v, 0, -s.vx / v), (v * dt) / BOLA));
    this.coses.forEach((o, i) => {
      o.visible = s.coses.includes(o.userData.q);
      o.rotation.y = t * 2 + i;
    });
    this.bandera.rotation.y = Math.sin(t * 2.2) * 0.3;
    // the little one sees the way; the big one only if she has fallen several times
    const ajuda = jugant && s.estat === 'rodola' && (s.sis === 'mar' || s.ajuda > 0 || s.caigudes > 3);
    this.punts.forEach((o, i) => {
      const q = ajuda ? s.guia(i + 1) : null;
      o.visible = !!q && hyp(q.x - s.x, q.z - s.z) > 0.6;
      if (!q) return;
      const f = damp(18, dt);
      o.position.set(o.position.x + (this.X(q.x) - o.position.x) * f, 0.012, o.position.z + (this.Z(q.z) - o.position.z) * f);
      o.scale.setScalar(1.25 - i * 0.25 + Math.sin(t * 6 - i) * 0.15);
    });
  }
  hud() {
    const { game: g, sim: s } = this;
    g.ui.track(null);
    g.ui.action({ icon: 'bola', label: '' });
    if (s.sis === 'mir') g.ui.timer(s.total, s.i, s.n, 'taulers');
    else g.ui.retol(`Tauler ${Math.min(s.n, s.i + 1)} de ${s.n}`, s.nivell.nom);
  }
}
/** White stripes, so that it can be seen to roll. */
function ratlles(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = '#ffffff';
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#ffd9a0';
  x.fillRect(0, 24, 64, 16);
  x.fillStyle = '#9a9aa8';
  for (const k of [8, 40]) x.fillRect(k, 0, 8, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
