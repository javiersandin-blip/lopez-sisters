/** Every star of the game: races, puzzles, quizzes and climbs. */
import * as THREE from 'three';
import { shuffle, hyp } from '../engine/math.ts';
import type { Solid } from '../engine/physics.ts';
import { Fx } from '../engine/fx.ts';
import { paint } from '../engine/materials.ts';
import type { Sis } from './control.ts';
import type { Goal } from '../worlds/layout.ts';
import type { Point } from './pilot.ts';
import type { Game } from './game.ts';

import type { Icona } from '../ui/icones.ts';
export interface Action { label: string; icon: Icona; /** can be done on horseback */ munta?: boolean; run: () => void }
export const WHO_COLOR = { mar: '#ff7fb2', mir: '#29a9e8', tots: '#ffc933' } as const;
export const NOM = { mar: 'la Martina', mir: 'la Mireia' } as const;
type Of<K extends Goal['kind']> = Extract<Goal, { kind: K }>;

export abstract class Challenge<G extends Goal = Goal> {
  readonly g: G;
  protected readonly game: Game;
  readonly group = new THREE.Group();
  readonly beam: THREE.Mesh;
  protected star: THREE.Object3D | null = null;
  /** false just after changing sister: being next to her sister's star is not winning it */
  private venint = true;
  private starAt = new THREE.Vector3();
  private starT = 0;
  done = false;
  running = false;

  constructor(game: Game, g: G) {
    this.game = game;
    this.g = g;
    this.beam = Fx.beam(WHO_COLOR[g.who]);
    this.beam.position.set(g.at.x, g.at.y - 0.6, g.at.z);
    game.scene.add(this.group, this.beam);
  }
  /** Is something available for the action button here? */
  action(): Action | null {
    return null;
  }
  abort() {}
  tick(_dt: number) {}

  protected near(p: Point, r: number) {
    const b = this.game.me.body;
    return hyp(b.x - p.x, b.z - p.z) < r && Math.abs(b.y - p.y) < 2.6;
  }
  /** Starts with the right sister: switches by itself when needed. */
  protected right(): boolean {
    const w = this.g.who;
    if (w !== 'tots' && this.game.active !== w) this.game.swap(true);
    return true;
  }
  protected drop(at: Point) {
    if (this.star) return;
    this.star = this.game.view.mesh('estrella');
    this.star.position.set(at.x, at.y, at.z);
    this.starAt.set(at.x, at.y, at.z);
    this.starT = 0;
    this.venint = true;
    this.group.add(this.star);
    if (this.game.playing) {
      this.game.fx.burst(at.x, at.y, at.z, { n: 18, color: ['#ffe27a', '#ffffff'], kind: 1, size: 0.22, speed: 3, up: 3 });
      this.game.audio.play('be');
    }
  }
  markDone() {
    this.done = true;
    this.beam.visible = false;
    if (this.star) this.star.visible = false;
  }
  /** Not won yet by the one who plays now: everything ready again. */
  protected undone() {
    this.done = false;
    if (this.star) this.group.remove(this.star);
    this.star = null;
  }
  /** Who the star is for: for the games of both, each one wins her own. */
  get qui(): Sis {
    return this.g.who === 'tots' ? this.game.active : this.g.who;
  }
  sync() {
    const si = !!this.game.save.de(this.qui).stars[this.g.id];
    if (si === this.done) return;
    if (si) this.markDone();
    else {
      this.undone();
      this.venint = false;
    }
  }
  update(dt: number) {
    if (this.star && !this.done) {
      this.starT += dt;
      const s = this.star;
      s.position.y = this.starAt.y + Math.sin(this.starT * 2.4) * 0.14;
      s.rotation.y = Math.sin(this.starT * 1.3) * 0.9 + this.game.cam.yaw;
      s.scale.setScalar(Math.min(1, this.starT * 3));
      const b = this.game.me.body;
      const d = hyp(b.x - this.starAt.x, b.z - this.starAt.z);
      if (d > 2.5) this.venint = true;
      if (this.venint && d < 1.25 && b.y < this.starAt.y + 0.9 && b.y + b.h > this.starAt.y - 0.9) this.game.award(this, 'si');
    }
    if (!this.done) {
      const d = hyp(this.game.me.body.x - this.g.at.x, this.game.me.body.z - this.g.at.z);
      this.beam.visible = d > 9 && d < 170 && !this.game.race;
      (this.beam.material as THREE.ShaderMaterial).uniforms.uA!.value = Math.min(1, (d - 9) / 10);
    }
    // small things far away cost as much as near ones: leave them out
    const c = this.game.cam.cam.position;
    this.group.visible = this.running || hyp(c.x - this.g.at.x, c.z - this.g.at.z) < 78;
    this.tick(dt);
  }
}

// ------------------------------------------------------------------ stars you simply reach
class Punt extends Challenge<Of<'punt'>> {
  constructor(game: Game, g: Of<'punt'>) {
    super(game, g);
    this.drop(g.at);
  }
  protected override undone() {
    this.done = false;
    this.star!.visible = true;
  }
}

class Monedes extends Challenge<Of<'monedes'>> {
  got = 0;
  protected override undone() {
    super.undone();
    this.got = 0;
  }
  coin() {
    if (this.done) return;
    this.got++;
    if (this.got === this.g.n) {
      this.drop(this.g.at);
      this.game.say('Ha sortit una estrella davant de la font!');
    } else if (this.got < this.g.n) this.game.ui.toast(`${this.got} de ${this.g.n} llumetes`, 900);
  }
}

// ------------------------------------------------------------------ races
class Cursa extends Challenge<Of<'cursa'>> {
  private readonly rings: THREE.Mesh[] = [];
  private i = 0;
  private t = 0;
  private wait = 0;
  private readonly mats: THREE.MeshStandardMaterial[] = [];

  constructor(game: Game, g: Of<'cursa'>) {
    super(game, g);
    const arch = game.view.mesh('arc');
    const s = Math.sin(g.yaw);
    const c = Math.cos(g.yaw);
    arch.position.set(g.at.x + s * 1.6, game.world.support(g.at.x + s * 1.6, g.at.z + c * 1.6, g.at.y + 1).y, g.at.z + c * 1.6);
    arch.rotation.y = g.yaw + Math.PI;
    arch.scale.setScalar(0.82);
    this.group.add(arch);
    const geo = game.view.assets.get('anella').toy;
    g.rings.forEach((r, k) => {
      const m = new THREE.MeshStandardMaterial({ color: WHO_COLOR[g.who], emissive: WHO_COLOR[g.who], emissiveIntensity: 0.35, roughness: 0.3, transparent: true });
      const o = new THREE.Mesh(geo, m);
      const a = g.rings[k - 1] ?? g.at;
      const b = g.rings[k + 1] ?? r;
      o.position.set(r.x, r.y, r.z);
      o.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      o.visible = false;
      this.mats.push(m);
      this.rings.push(o);
      this.group.add(o);
    });
  }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 2.4)) return null;
    const { munta } = this.g;
    const { muntades } = this.game;
    if (munta) return { label: this.g.id !== 'salts' ? 'Comença la volta' : muntades ? 'Comença el concurs' : 'Munta i comença', icon: muntades ? 'joc' : munta, munta: true, run: () => this.start() };
    return { label: 'Comença la cursa', icon: 'joc', run: () => this.start() };
  }
  private start() {
    this.right();
    const g = this.g;
    if (g.munta) this.game.munta(g.munta);
    const m = this.game.me;
    m.place(g.at.x, g.at.y + 0.05, g.at.z, g.yaw);
    m.frozen = true;
    const side = { x: g.at.x + Math.cos(g.yaw) * (g.munta ? -2.4 : 1.3), z: g.at.z - Math.sin(g.yaw) * (g.munta ? -2.4 : 1.3) };
    this.game.pal.place(side.x, this.game.world.support(side.x, side.z, g.at.y + 1).y, side.z, g.yaw);
    this.game.cam.snap(g.at.x, g.at.y, g.at.z, g.yaw + Math.PI);
    this.running = true;
    this.game.race = this;
    this.i = 0;
    this.t = 0;
    this.wait = 3;
    this.game.ui.count('3');
    this.game.audio.play('compte');
    this.game.audio.fast = true;
    this.show();
  }
  override abort() {
    if (!this.running) return;
    this.running = false;
    this.game.race = null;
    this.game.me.frozen = false;
    this.game.audio.fast = false;
    this.rings.forEach((r) => (r.visible = false));
    this.game.ui.timer(null);
  }
  private show() {
    this.rings.forEach((r, k) => {
      r.visible = k >= this.i && k < this.i + 3;
      this.mats[k]!.opacity = k === this.i ? 1 : 0.3;
      this.mats[k]!.emissiveIntensity = k === this.i ? 0.7 : 0.1;
    });
  }
  override tick(dt: number) {
    if (!this.running) return;
    const { game, g } = this;
    if (this.wait > 0) {
      const a = Math.ceil(this.wait);
      this.wait -= dt * 1.35;
      const b = Math.ceil(this.wait);
      if (b < a) {
        game.ui.count(b > 0 ? String(b) : 'Som-hi!');
        game.audio.play('compte', b > 0 ? 0 : 1);
        if (b <= 0) game.me.frozen = false;
      }
      return;
    }
    this.t += dt;
    const r = g.rings[this.i]!;
    const o = this.rings[this.i]!;
    o.scale.setScalar(1 + Math.sin(this.t * 7) * 0.05);
    const b = game.me.body;
    const reach = 1.95 + game.ajuda.level(game.active) * 0.35;
    game.ui.timer(this.t, this.i, g.rings.length);
    if (hyp(b.x - r.x, b.y + b.h / 2 - r.y, b.z - r.z) < reach) {
      game.audio.play('anella', this.i);
      game.fx.burst(r.x, r.y, r.z, { n: 14, color: [WHO_COLOR[g.who], '#ffffff'], kind: 1, size: 0.2, speed: 4, up: 2.5 });
      this.i++;
      if (this.i >= g.rings.length) {
        const t = this.t;
        this.abort();
        const best = game.save.data.best[g.id];
        const rec = best === undefined || t < best;
        if (rec) game.save.data.best[g.id] = t;
        const medal = t <= g.or ? 'or' : t <= g.plata ? 'plata' : 'bronze';
        game.award(this, medal, { t, rec: rec && best !== undefined });
        return;
      }
      this.show();
    }
    const d = hyp(b.x - r.x, b.z - r.z);
    if (d > 70 || this.t > 240) {
      this.abort();
      game.say('Tornarem a fer la cursa quan vulguis');
    }
  }
  /** Where the arrow should point during the race. */
  get target(): Point {
    return this.g.rings[Math.min(this.i, this.g.rings.length - 1)]!;
  }
}

// ------------------------------------------------------------------ tiles
type Draw = (c: CanvasRenderingContext2D) => void;
export const FORMES: Record<string, { nom: string; color: string; draw: Draw }> = {
  cercle: { nom: 'el cercle', color: '#f0484e', draw: (c) => c.arc(64, 64, 34, 0, 7) },
  quadrat: { nom: 'el quadrat', color: '#3fa7e8', draw: (c) => c.rect(33, 33, 62, 62) },
  triangle: { nom: 'el triangle', color: '#52c46a', draw: (c) => { c.moveTo(64, 26); c.lineTo(102, 94); c.lineTo(26, 94); c.closePath(); } },
  estrella: { nom: 'l’estrella', color: '#ffb02e', draw: (c) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 19 : 44; const a = (i / 10) * 6.283; c.lineTo(64 + Math.sin(a) * r, 66 - Math.cos(a) * r); } c.closePath(); } },
  cor: { nom: 'el cor', color: '#ff7fb2', draw: (c) => { c.moveTo(64, 100); c.bezierCurveTo(8, 60, 26, 20, 64, 48); c.bezierCurveTo(102, 20, 120, 60, 64, 100); } },
};
function icon(color: string, draw: Draw | string): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#fffaf2';
  c.fillRect(0, 0, 128, 128);
  c.fillStyle = color;
  if (typeof draw === 'string') {
    c.font = '800 88px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(draw, 64, 69);
  } else {
    c.beginPath();
    draw(c);
    c.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

class Tile {
  readonly s: Solid;
  readonly mesh: THREE.Mesh;
  readonly face: THREE.MeshStandardMaterial;
  private readonly y: number;
  private readonly side: THREE.MeshStandardMaterial;
  glow = 0;
  hold = 0;
  constructor(group: THREE.Group, s: Solid, color: string, map: THREE.Texture | null) {
    this.s = s;
    this.y = s.y1;
    this.side = new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: color, emissiveIntensity: 0 });
    this.face = new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : color, map, roughness: 0.35, emissive: map ? '#ffffff' : color, emissiveMap: map, emissiveIntensity: 0 });
    const g = new THREE.CylinderGeometry(s.hw - 0.05, s.hw, 0.46, 40);
    g.groups.length = 2; // nobody sees the bottom
    this.mesh = new THREE.Mesh(g, [this.side, this.face]);
    this.mesh.receiveShadow = true;
    this.mesh.position.set(s.x, s.y1 - 0.23, s.z);
    group.add(this.mesh);
  }
  /** Icon upright when seen from the centre of the ring. */
  aim(x: number, z: number) {
    this.mesh.rotation.y = Math.atan2(this.s.x - x, this.s.z - z) - Math.PI / 2;
  }
  tint(color: string) {
    this.side.color.set(color);
    this.side.emissive.set(color);
    if (!this.face.map) {
      this.face.color.set(color);
      this.face.emissive.set(color);
    }
  }
  setMap(t: THREE.Texture) {
    this.face.map = this.face.emissiveMap = t;
    this.face.needsUpdate = true;
  }
  update(dt: number, on: boolean) {
    this.glow = Math.max(this.hold, this.glow - dt * 2.2);
    this.side.emissiveIntensity = this.glow * 0.9;
    this.face.emissiveIntensity = this.glow * (this.face.map ? 0.35 : 0.9);
    const want = this.y - 0.23 - (on ? 0.09 : 0);
    this.mesh.position.y += (want - this.mesh.position.y) * Math.min(1, dt * 18);
  }
}

abstract class Rajoles extends Challenge<Of<'simon' | 'formes' | 'ordre' | 'llums'>> {
  protected tiles: Tile[] = [];
  private last: Solid | null = null;
  protected abstract hit(i: number): void;
  protected abstract begin(): void;
  protected title = 'Comença';
  readonly centre = { x: 0, z: 0 };
  /** seconds without a good step, and mistakes since the last one */
  private idle = 0;
  protected errors = 0;
  /** tile that would be right now, or -1 */
  protected clue(): number { return -1; }
  protected good() {
    this.idle = this.errors = 0;
  }
  protected wrong() {
    this.errors++;
    this.game.stumble();
  }
  /** the camera shows the whole ring */
  get showing() { return false; }

  protected make(colors: string[], maps: (THREE.Texture | null)[]) {
    this.tiles = this.g.tiles.map((s, i) => new Tile(this.group, s, colors[i]!, maps[i]!));
    for (const t of this.tiles) {
      this.centre.x += t.s.x / this.tiles.length;
      this.centre.z += t.s.z / this.tiles.length;
    }
    for (const t of this.tiles) t.aim(this.centre.x, this.centre.z);
  }
  override action(): Action | null {
    if (this.running || this.done || !this.near(this.g.at, this.g.r + 1.6)) return null;
    return { label: this.title, icon: 'joc', run: () => { this.right(); this.running = true; this.good(); this.game.overview(); this.begin(); } };
  }
  protected win(at: Point) {
    this.running = false;
    this.drop(at);
    this.game.audio.play('estrella');
    for (const t of this.tiles) t.hold = 0.6;
  }
  override tick(dt: number) {
    const b = this.game.me.body;
    const g = b.grounded ? b.ground : null;
    this.tiles.forEach((t, i) => {
      t.update(dt, g === t.s);
      if (g === t.s && this.last !== g) {
        if (this.running) this.hit(i);
        else if (!this.done) {
          t.glow = 0.7;
          this.game.audio.play('nota', i);
        }
      }
    });
    this.last = g;
    if (this.running) {
      // the right tile beats softly after a mistake, or when she has been thinking for a while
      this.idle += dt;
      const lv = this.game.ajuda.level(this.game.active);
      const k = this.errors > 1 - Math.min(1, lv) || this.idle > 16 - lv * 5 ? this.clue() : -1;
      if (k >= 0) {
        const t = this.tiles[k]!;
        t.glow = Math.max(t.glow, 0.35 + 0.35 * Math.sin(this.game.time * 5));
      }
    }
    if (this.running && hyp(b.x - this.g.at.x, b.z - this.g.at.z) > this.g.r + 12) {
      this.running = false;
      this.stop();
    }
    this.play(dt);
  }
  protected play(_dt: number) {}
  protected stop() {}
}

class Simon extends Rajoles {
  private seq: number[] = [];
  private pos = 0;
  private show = -1;
  private timer = 0;
  private round = 0;
  constructor(game: Game, g: Goal) {
    super(game, g as Of<'simon'>);
    this.make(['#f0484e', '#3fa7e8', '#ffd83d', '#52c46a'], [null, null, null, null]);
  }
  protected begin() {
    this.round = 0;
    this.next();
    this.game.say('Mira els colors i després trepitja’ls en el mateix ordre');
  }
  private next() {
    this.round++;
    this.seq = [];
    while (this.seq.length < this.round + 1) {
      const k = Math.floor(Math.random() * 4);
      if (k !== this.seq.at(-1)) this.seq.push(k);
    }
    this.replay(1.4);
  }
  private replay(wait: number) {
    this.show = 0;
    this.pos = 0;
    this.timer = wait;
  }
  protected override play(dt: number) {
    if (!this.running || this.show < 0) return;
    this.timer -= dt;
    if (this.timer > 0) return;
    if (this.show >= this.seq.length) {
      this.show = -1;
      this.game.ui.toast('Ara tu!', 1200);
      return;
    }
    const k = this.seq[this.show++]!;
    this.tiles[k]!.glow = 1.5;
    this.game.audio.play('nota', k);
    this.game.fx.burst(this.tiles[k]!.s.x, this.tiles[k]!.s.y1 + 0.3, this.tiles[k]!.s.z, { n: 8, color: '#ffffff', kind: 1, size: 0.18, up: 3 });
    this.timer = 0.85 + this.game.ajuda.level(this.game.active) * 0.15;
  }
  protected override clue() {
    return this.show < 0 ? (this.seq[this.pos] ?? -1) : -1;
  }
  protected hit(i: number) {
    if (this.show >= 0) return;
    const { game } = this;
    this.tiles[i]!.glow = 1.3;
    game.audio.play('nota', i);
    if (this.seq[this.pos] === i) {
      this.good();
      this.pos++;
      if (this.pos === this.seq.length) {
        if (this.round >= 3) return this.win({ x: this.g.at.x, y: this.g.at.y + 1.1, z: this.g.at.z + this.g.r + 1.6 });
        game.say(this.round === 1 ? 'Molt bé! Una de més llarga' : 'Fantàstic! L’última');
        this.next();
      }
    } else {
      game.audio.play('gairebe');
      this.wrong();
      game.say(this.errors > 1 ? 'Gairebé! Segueix la rajola que brilla' : 'Gairebé! Torna-ho a mirar');
      this.replay(1.7);
    }
  }
  override get showing() { return this.running && this.show >= 0; }
  protected override stop() {
    this.show = -1;
  }
}

class Formes extends Rajoles {
  private readonly keys = Object.keys(FORMES);
  private readonly sign: THREE.Mesh;
  private readonly maps: Record<string, THREE.Texture> = {};
  private want = 0;
  private left: number[] = [];
  constructor(game: Game, g: Goal) {
    super(game, g as Of<'formes'>);
    for (const k of this.keys) this.maps[k] = icon(FORMES[k]!.color, FORMES[k]!.draw);
    this.make(this.keys.map((k) => FORMES[k]!.color), this.keys.map((k) => this.maps[k]!));
    this.sign = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.16, 40).rotateX(Math.PI / 2), [
      new THREE.MeshStandardMaterial({ color: '#8d6be0', roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ map: this.maps.cercle!, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ map: this.maps.cercle!, roughness: 0.4 }),
    ]);
    this.sign.position.set(g.at.x, g.at.y + 2.7, g.at.z);
    this.sign.visible = false;
    this.group.add(this.sign);
  }
  protected begin() {
    this.left = shuffle([0, 1, 2, 3, 4]);
    this.sign.visible = true;
    this.ask();
  }
  private ask() {
    this.want = this.left.pop()!;
    const k = this.keys[this.want]!;
    const m = this.sign.material as THREE.MeshStandardMaterial[];
    for (const i of [1, 2]) m[i]!.map = this.maps[k]!;
    this.game.say(`Trepitja ${FORMES[k]!.nom}`);
  }
  protected override play(dt: number) {
    if (!this.sign.visible) return;
    this.sign.rotation.y = this.game.cam.yaw;
    this.sign.position.y = this.g.at.y + 2.7 + Math.sin(this.game.time * 2) * 0.08;
    void dt;
  }
  protected hit(i: number) {
    const { game } = this;
    this.tiles[i]!.glow = 1.3;
    if (i === this.want) {
      this.good();
      game.audio.play('be');
      const s = this.tiles[i]!.s;
      game.fx.burst(s.x, s.y1 + 0.4, s.z, { n: 14, color: [FORMES[this.keys[i]!]!.color, '#ffffff'], kind: 1, size: 0.22, up: 4 });
      if (!this.left.length) {
        this.sign.visible = false;
        return this.win({ x: this.g.at.x, y: this.g.at.y + 1.1, z: this.g.at.z });
      }
      this.ask();
    } else {
      game.audio.play('gairebe');
      this.wrong();
      game.say(`Gairebé! Busca ${FORMES[this.keys[this.want]!]!.nom}`);
    }
  }
  protected override clue() {
    return this.want;
  }
  protected override stop() {
    this.sign.visible = false;
  }
}

class Ordre extends Rajoles {
  private nums: number[] = [];
  private n = 1;
  private readonly maps = [1, 2, 3, 4, 5].map((k) => icon('#1c2a4a', String(k)));
  constructor(game: Game, g: Goal) {
    super(game, g as Of<'ordre'>);
    this.nums = shuffle([1, 2, 3, 4, 5]);
    this.make(['#ff7fb2', '#ffd83d', '#49c3dc', '#8d6be0', '#52c46a'], this.nums.map((k) => this.maps[k - 1]!));
  }
  protected begin() {
    this.n = 1;
    for (const t of this.tiles) t.hold = 0;
    this.game.say('Comença per l’1. On és?');
  }
  protected hit(i: number) {
    const { game } = this;
    const k = this.nums[i]!;
    if (k === this.n) {
      this.good();
      this.tiles[i]!.hold = 0.8;
      this.tiles[i]!.glow = 1.3;
      game.audio.play('nota', k - 1);
      this.n++;
      if (k === 5) return this.win({ x: this.g.at.x, y: this.g.at.y + 1.1, z: this.g.at.z });
      game.say(['Un!', 'Dos!', 'Tres!', 'Quatre!'][k - 1]!);
    } else if (k > this.n) {
      game.audio.play('gairebe');
      this.wrong();
      game.say(`Aquest és el ${k}. Busca el ${this.n}`);
    }
  }
  protected override clue() {
    return this.nums.indexOf(this.n);
  }
}

class Llums extends Rajoles {
  private on: boolean[] = [];
  constructor(game: Game, g: Goal) {
    super(game, g as Of<'llums'>);
    this.make(Array(5).fill('#5c6a94'), Array(5).fill(null));
    this.title = 'Encén el temple';
  }
  protected begin() {
    this.steps = 0;
    this.on = Array(5).fill(true);
    for (const k of shuffle([0, 1, 2, 3, 4]).slice(0, 3)) this.flip(k);
    if (this.on.every(Boolean)) this.flip(0);
    this.paint();
    this.game.say('Cada rajola canvia la seva llum i les de les dues veïnes. Encén-les totes!');
  }
  private flip(i: number) {
    for (const k of [i, (i + 1) % 5, (i + 4) % 5]) this.on[k] = !this.on[k];
  }
  private paint() {
    this.tiles.forEach((t, i) => {
      t.tint(this.on[i] ? '#ffc933' : '#5c6a94');
      t.hold = this.on[i] ? 0.9 : 0;
      t.glow = t.hold;
    });
  }
  private steps = 0;
  /** Shortest list of tiles that lights everything. */
  solve(): number[] {
    let best: number[] = [];
    for (let m = 1; m < 32; m++) {
      const l = [0, 1, 2, 3, 4].filter((i) => m & (1 << i));
      const on = this.on.map((v, k) => l.filter((i) => i === k || (i + 1) % 5 === k || (i + 4) % 5 === k).length % 2 ? !v : v);
      if (on.every(Boolean) && (!best.length || l.length < best.length)) best = l;
    }
    return best;
  }
  protected override clue() {
    // Mireia should find it herself: only after many steps
    return this.steps > 12 - this.game.ajuda.level(this.game.active) * 4 ? (this.solve()[0] ?? -1) : -1;
  }
  protected hit(i: number) {
    this.steps++;
    this.flip(i);
    this.paint();
    this.game.audio.play('nota', i);
    if (this.on.every(Boolean)) this.win({ x: this.g.at.x, y: this.g.at.y + 1.1, z: this.g.at.z });
  }
}

// ------------------------------------------------------------------ crates
class Caixes extends Challenge<Of<'caixes'>> {
  private readonly meshes: THREE.Object3D[] = [];
  private readonly plates: Tile[] = [];
  private readonly home: Point[];
  private sound = 0;
  constructor(game: Game, g: Of<'caixes'>) {
    super(game, g);
    this.home = g.crates.map((c) => ({ x: c.x, y: c.y0, z: c.z }));
    for (const c of g.crates) {
      const m = game.view.mesh('caixa');
      m.position.set(c.x, c.y0, c.z);
      this.meshes.push(m);
      this.group.add(m);
    }
    for (const p of g.plates) {
      const fake = { ...g.crates[0]!, x: p.x, z: p.z, y1: p.y + 0.08, hw: 0.95 };
      this.plates.push(new Tile(this.group, fake, '#ff9a2e', null));
    }
    const lever = game.view.mesh('cartell');
    lever.position.set(g.reset.x, g.reset.y, g.reset.z);
    lever.rotation.y = 2.4;
    this.group.add(lever);
  }
  override action(): Action | null {
    if (this.done || !this.near(this.g.reset, 2)) return null;
    return { label: 'Torna les caixes', icon: 'refer', run: () => this.reset() };
  }
  private reset() {
    this.g.crates.forEach((c, i) => {
      const h = this.home[i]!;
      this.game.fx.burst(c.x, c.y1, c.z, { n: 10, color: '#e9d2a8', speed: 2, up: 2 });
      c.x = h.x;
      c.z = h.z;
      c.dx = c.dz = 0;
    });
    this.game.audio.play('canvi');
  }
  override tick(dt: number) {
    const { game, g } = this;
    const m = game.me;
    const b = m.body;
    const [x0, z0, x1, z1] = g.box;
    let push = false;
    for (const c of g.crates) {
      c.dx = c.dy = c.dz = 0;
      if (this.done || b.touching !== c || !b.grounded) continue;
      const wish = game.cmd;
      const into = -(wish.mx * b.touchNx + wish.mz * b.touchNz);
      if (into < 0.35) continue;
      push = true;
      const ax = Math.abs(b.touchNx) > Math.abs(b.touchNz);
      const v = (game.active === 'mir' ? 2.5 : 1.5) * dt;
      const dx = ax ? -Math.sign(b.touchNx) * v : 0;
      const dz = ax ? 0 : -Math.sign(b.touchNz) * v;
      // stay one body width inside the yard, so it can always be pushed back
      const nx = Math.max(x0 + 1.4, Math.min(x1 - 1.4, c.x + dx));
      const nz = Math.max(z0 + 1.4, Math.min(z1 - 1.4, c.z + dz));
      if (g.crates.some((o) => o !== c && Math.abs(o.x - nx) < 1.34 && Math.abs(o.z - nz) < 1.34)) continue;
      c.x = nx;
      c.z = nz;
    }
    game.pushing = push;
    this.sound -= dt;
    if (push && this.sound < 0) {
      this.sound = 0.22;
      game.audio.play('empeny');
      game.fx.burst(b.x, b.y + 0.1, b.z, { n: 3, color: '#e9d2a8', speed: 1, up: 0.8, size: 0.2 });
    }
    let all = true;
    this.plates.forEach((p, i) => {
      const q = g.plates[i]!;
      const on = g.crates.some((c) => hyp(c.x - q.x, c.z - q.z) < 0.62);
      if (on && !p.hold) {
        game.audio.play('be');
        game.fx.burst(q.x, q.y + 1.4, q.z, { n: 14, color: '#ffc933', kind: 1, size: 0.2, up: 3 });
      }
      p.hold = on ? 1 : 0;
      p.tint(on ? '#52c46a' : '#ff9a2e');
      p.update(dt, on);
      all &&= on;
    });
    if (all && !this.done) this.drop({ x: g.at.x, y: g.at.y + 1.1, z: g.at.z });
    g.crates.forEach((c, i) => this.meshes[i]!.position.set(c.x, c.y0, c.z));
  }
}

// ------------------------------------------------------------------ glowing flowers (Martina's light)
export class Flors extends Challenge<Of<'flors'>> {
  private readonly items: { o: THREE.Group; on: boolean; k: number; p: Point }[];
  constructor(game: Game, g: Of<'flors'>) {
    super(game, g);
    this.items = g.flowers.map((p) => {
      const o = game.view.mesh('llumflor');
      o.position.set(p.x, p.y, p.z);
      o.scale.setScalar(1.3);
      (o.children[1] as THREE.Mesh).visible = false;
      this.group.add(o);
      return { o, on: false, k: 0, p };
    });
  }
  light(x: number, z: number) {
    let n = 0;
    for (const f of this.items) {
      if (f.on || hyp(f.p.x - x, f.p.z - z) > 3.6) continue;
      f.on = true;
      n++;
      (f.o.children[1] as THREE.Mesh).visible = true;
      this.game.fx.burst(f.p.x, f.p.y + 1.1, f.p.z, { n: 20, color: ['#ffe27a', '#d9c8ff'], kind: 1, size: 0.2, up: 4, life: 1.1 });
      this.game.audio.play('nota', this.items.filter((q) => q.on).length - 1);
    }
    const on = this.items.filter((f) => f.on).length;
    if (n && !this.done) {
      if (on === this.items.length) this.drop(this.g.at);
      else this.game.ui.toast(`${on} de ${this.items.length} flors enceses`, 1300);
    }
  }
  /** Close to an unlit flower? */
  hint(x: number, z: number) {
    return !this.done && this.items.some((f) => !f.on && hyp(f.p.x - x, f.p.z - z) < 3.4);
  }
  override markDone() {
    super.markDone();
    for (const f of this.items) {
      f.on = true;
      (f.o.children[1] as THREE.Mesh).visible = true;
    }
  }
  protected override undone() {
    super.undone();
    for (const f of this.items) {
      f.on = false;
      (f.o.children[1] as THREE.Mesh).visible = false;
    }
  }
  override tick(dt: number) {
    for (const f of this.items) {
      f.k += ((f.on ? 1 : 0) - f.k) * Math.min(1, dt * 6);
      f.o.scale.setScalar(1.1 + f.k * 0.5 + Math.sin(this.game.time * 3 + f.p.x) * 0.03 * f.k);
    }
  }
}

// ------------------------------------------------------------------ two plates, two sisters
class Germanes extends Challenge<Of<'germanes'>> {
  private readonly tiles: Tile[];
  private readonly cage: THREE.Mesh;
  private k = 0;
  private told = false;
  constructor(game: Game, g: Of<'germanes'>) {
    super(game, g);
    this.tiles = g.plates.map((p, i) => {
      const s: Solid = { ...game.layout.goals.flatMap((x) => (x.kind === 'simon' ? x.tiles : []))[0]!, x: p.x, z: p.z, y1: p.y + 0.12, hw: 1.05 };
      return new Tile(this.group, s, i ? WHO_COLOR.mir : WHO_COLOR.mar, null);
    });
    const bars: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      bars.push(paint(new THREE.CapsuleGeometry(0.07, 1.7, 4, 10).translate(Math.cos(a) * 1.0, 1.0, Math.sin(a) * 1.0), i % 2 ? '#ffc933' : '#fffaf2', 0.3));
    }
    bars.push(paint(new THREE.TorusGeometry(1.0, 0.09, 8, 36).rotateX(Math.PI / 2).translate(0, 1.95, 0), '#8d6be0', 0.35));
    this.cage = new THREE.Mesh(game.merge(bars), game.view.toy);
    this.cage.castShadow = true;
    this.cage.position.set(g.at.x, g.at.y, g.at.z);
    this.group.add(this.cage);
    this.star0 = game.view.mesh('estrella');
    this.star0.position.set(g.at.x, g.at.y + 1.05, g.at.z);
    this.star0.scale.setScalar(0.85);
    this.group.add(this.star0);
  }
  private readonly star0: THREE.Object3D;
  override markDone() {
    super.markDone();
    this.cage.visible = this.star0.visible = false;
  }
  protected override undone() {
    super.undone();
    this.k = 0;
    this.cage.position.y = this.g.at.y;
    this.cage.visible = this.star0.visible = true;
  }
  override tick(dt: number) {
    const { game, g } = this;
    this.star0.rotation.y += dt * 1.5;
    if (this.done) return;
    const on = (p: Point, m: { body: { x: number; y: number; z: number } }) => hyp(m.body.x - p.x, m.body.z - p.z) < 1.05 && Math.abs(m.body.y - p.y) < 0.6;
    const a = game.me;
    const b = game.pal;
    const mine = g.plates.findIndex((p) => on(p, a));
    game.palTarget = mine >= 0 ? g.plates[1 - mine]! : null;
    if (mine >= 0 && !this.told) {
      this.told = true;
      game.say('Molt bé! La teva germana va cap a l’altra rajola');
    }
    let n = 0;
    this.tiles.forEach((t, i) => {
      const p = g.plates[i]!;
      const down = on(p, a) || on(p, b);
      if (down && !t.hold) game.audio.play('nota', i * 2);
      t.hold = down ? 1 : 0;
      t.update(dt, down);
      if (down) n++;
    });
    if (n === 2 || this.k > 0) {
      this.k += dt;
      this.cage.position.y = g.at.y - Math.min(2.3, this.k * 2.2);
      if (this.k > 1.1) {
        this.star0.visible = false;
        this.drop({ x: g.at.x, y: g.at.y + 1.1, z: g.at.z });
      }
    }
  }
}

// ------------------------------------------------------------------ quiz totems
class Quiz extends Challenge<Of<'quiz'>> {
  private readonly o: THREE.Group;
  private readonly base: number;
  constructor(game: Game, g: Of<'quiz'>) {
    super(game, g);
    this.o = game.view.mesh('totem');
    this.o.position.set(g.at.x, g.at.y, g.at.z);
    this.o.rotation.y = this.base = g.yaw;
    this.group.add(this.o);
  }
  override action(): Action | null {
    if (!this.near(this.g.at, 3)) return null;
    return { label: 'Respon les preguntes', icon: 'pregunta', run: () => this.game.quiz(this) };
  }
  override tick(dt: number) {
    const b = this.game.me.body;
    const d = hyp(b.x - this.g.at.x, b.z - this.g.at.z);
    let want = this.base;
    if (d < 9) want = Math.atan2(b.x - this.g.at.x, b.z - this.g.at.z);
    let q = (want - this.o.rotation.y) % 6.2832;
    if (q > Math.PI) q -= 6.2832;
    if (q < -Math.PI) q += 6.2832;
    this.o.rotation.y += q * Math.min(1, dt * 5);
    const k = d < 9 ? Math.abs(Math.sin(this.game.time * 5)) * 0.05 : 0;
    this.o.scale.set(1 - k * 0.5, 1 + k, 1 - k * 0.5);
  }
}

// ------------------------------------------------------------------ the great arch
class Arc extends Challenge<Of<'arc'>> {
  private readonly disc: THREE.Mesh;
  constructor(game: Game, g: Of<'arc'>) {
    super(game, g);
    const o = game.view.mesh('arc');
    o.position.set(g.at.x, g.at.y, g.at.z);
    o.scale.setScalar(1.25);
    this.group.add(o);
    this.disc = new THREE.Mesh(
      new THREE.CircleGeometry(2.45, 48),
      new THREE.ShaderMaterial({
        transparent: true, side: THREE.DoubleSide, depthWrite: false,
        uniforms: { uT: { value: 0 }, uK: { value: 0 } },
        vertexShader: 'varying vec2 vP; void main(){ vP = position.xy / 2.45; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: `varying vec2 vP; uniform float uT, uK; void main(){ float r = length(vP), a = atan(vP.y, vP.x);
          float s = .5 + .5 * sin(a * 3. + r * 9. - uT * 3.); vec3 c = .6 + .4 * cos(6.28 * (r * .7 - uT * .15 + vec3(0., .33, .67)));
          gl_FragColor = vec4(mix(c, vec3(1.), s * .45), smoothstep(1., .85, r) * (.12 + .7 * uK) * (.6 + .4 * s));
          #include <colorspace_fragment>
        }`,
      }),
    );
    this.disc.position.set(g.at.x, g.at.y + 2.2, g.at.z);
    this.disc.renderOrder = 5;
    this.group.add(this.disc);
  }
  override action(): Action | null {
    if (!this.near(this.g.at, 3)) return null;
    const falta = this.g.need - this.game.save.nStars;
    if (!this.done && falta > 0) return { label: falta === 1 ? 'Falta 1 estrella' : `Falten ${falta} estrelles`, icon: 'arc', run: () => this.game.say(falta === 1 ? 'Ens falta una estrella per obrir l’arc' : `Ens falten ${falta} estrelles per obrir l’arc`) };
    return { label: 'Comença la festa', icon: 'arc', run: () => this.game.party(this) };
  }
  override tick(dt: number) {
    const u = (this.disc.material as THREE.ShaderMaterial).uniforms;
    u.uT!.value += dt;
    const open = this.done || this.game.save.nStars >= this.g.need;
    u.uK!.value += ((open ? 1 : 0) - u.uK!.value) * Math.min(1, dt * 2);
  }
}

export function makeChallenge(game: Game, g: Exclude<Goal, { kind: 'kart' | 'baixada' | 'ninot' | 'boles' | 'aigua' | 'torres' | 'golf' | 'taula' | 'fulles' | 'vol' | 'russa' | 'cavallets' | 'gols' | 'equilibri' | 'melodia' | 'xoc' | 'avio' | 'tirolina' | 'corda' | 'explora' | 'escala' | 'hort' | 'gallines' | 'busseig' | 'aeri' | 'foguera' | 'estels' | 'tenda' | 'amagar' | 'comba' | 'xarranca' }>): Challenge {
  switch (g.kind) {
    case 'punt': return new Punt(game, g);
    case 'monedes': return new Monedes(game, g);
    case 'cursa': return new Cursa(game, g);
    case 'simon': return new Simon(game, g);
    case 'formes': return new Formes(game, g);
    case 'ordre': return new Ordre(game, g);
    case 'llums': return new Llums(game, g);
    case 'caixes': return new Caixes(game, g);
    case 'flors': return new Flors(game, g);
    case 'germanes': return new Germanes(game, g);
    case 'quiz': return new Quiz(game, g);
    case 'arc': return new Arc(game, g);
  }
}
export { Cursa, Monedes, Rajoles };
