/** What there is to do around the cathedral stairs and in the garden of the grandparents. */
import * as THREE from 'three';
import { Quadres } from '../engine/quadres.ts';
import { hyp } from '../engine/math.ts';
import type { Solid } from '../engine/physics.ts';
import { graons, ODA_CURTA, ODA_GRAONS } from '../ui/cancons.ts';
import { CATEDRAL, MASIA } from '../worlds/riu.ts';
import { Challenge, type Action } from './challenges.ts';
import type { Sis } from './control.ts';
import { Corral, Hortet } from './corral.ts';
import type { Game } from './game.ts';
import { fet, molts, type Of } from './viatge.ts';

const O = new THREE.Object3D();
const BLANC = new THREE.Color('#ffffff');
const NOTES = ['#f0484e', '#ff9a2e', '#ffd83d', '#52c46a', '#2fc1c9', '#3fa7e8', '#8d6be0', '#ff7fb2'];
const posa = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, yaw: number, s: number, pitch = 0) => {
  O.position.set(x, y, z);
  O.rotation.set(pitch, yaw, 0, 'YXZ');
  O.scale.setScalar(Math.max(0.0001, s));
  O.updateMatrix();
  m.setMatrixAt(i, O.matrix);
};

/** Sixteen steps, eight notes: the Ode to Joy is played with the feet. */
export class Escala extends Challenge<Of<'escala'>> {
  private readonly tapes: THREE.InstancedMesh;
  private readonly anell: THREE.Mesh;
  private readonly k: number[];
  private readonly c = new THREE.Color();
  private readonly cami = graons(ODA_GRAONS);
  private sobre: Solid | null = null;
  private quiet = 0;
  pas = 0;
  constructor(game: Game, g: Of<'escala'>) {
    super(game, g);
    const s = g.steps[0]!;
    this.tapes = new THREE.InstancedMesh(new THREE.BoxGeometry(s.hw * 2 - 0.5, 0.05, s.hd * 2 - 0.3), new THREE.MeshStandardMaterial({ roughness: 0.4 }), g.steps.length);
    this.tapes.receiveShadow = true;
    this.k = g.steps.map(() => 0);
    g.steps.forEach((q, i) => {
      posa(this.tapes, i, q.x, q.y1 + 0.015, q.z, 0, 1);
      this.tapes.setColorAt(i, this.c.set(NOTES[i >> 1]!));
    });
    this.anell = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.07, 8, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff2a8' }));
    this.group.add(this.tapes, this.anell);
  }
  get cal() { return this.game.active === 'mar' ? ODA_CURTA : ODA_GRAONS.length; }
  get seguent(): Solid | null { return this.done || this.star ? null : this.g.steps[this.cami[this.pas]!]!; }
  override abort() { this.pas = 0; }
  override tick(dt: number) {
    const { game, g } = this;
    if (!this.group.visible) return;
    const b = game.me.body;
    const s = b.grounded && b.ground && g.steps.includes(b.ground) ? b.ground : null;
    if (s && s !== this.sobre && !game.ocupada) {
      const i = g.steps.indexOf(s);
      game.audio.play('pedra', i >> 1);
      this.k[i] = 1;
      game.fx.burst(b.x, s.y1 + 0.3, s.z, { n: 7, color: [NOTES[i >> 1]!, '#ffffff'], kind: 1, size: 0.2, speed: 1.6, up: 3, life: 0.7 });
      // the other step of the same note is good too, if she is not on it already
      if (this.seguent && i >> 1 === this.cami[this.pas]! >> 1) {
        this.quiet = 0;
        if (i !== this.cami[this.pas]) for (let q = this.pas; q < this.cami.length && this.cami[q]! >> 1 === i >> 1; q++) this.cami[q]! ^= 1;
        if (++this.pas >= this.cal) {
          this.pas = 0;
          game.audio.play('be');
          this.drop({ x: CATEDRAL.x, y: CATEDRAL.y + 1.1, z: CATEDRAL.z + 6.4 });
          game.say('Has tocat l’Oda a l’alegria! Puja a buscar l’estrella', 3400);
        } else if (this.pas === 1) game.say('Això és música! Segueix el graó que brilla', 2600);
      }
    }
    if (b.grounded) this.sobre = s;
    if (this.pas && hyp(b.x - g.at.x, b.z - g.at.z) > 18 && (this.quiet += dt) > 6) this.pas = 0;
    const seg = this.seguent;
    g.steps.forEach((q, i) => {
      this.k[i] = Math.max(0, this.k[i]! - dt * 1.8);
      this.tapes.setColorAt(i, this.c.set(NOTES[i >> 1]!).lerp(BLANC, Math.max(this.k[i]! * 0.8, q === seg ? 0.45 + Math.sin(game.time * 7) * 0.35 : 0)));
    });
    this.tapes.instanceColor!.needsUpdate = true;
    this.anell.visible = !!seg;
    if (seg) this.anell.position.set(Math.max(seg.x - 3, Math.min(seg.x + 3, b.x)), seg.y1 + 0.35 + Math.sin(game.time * 5) * 0.1, seg.z);
  }
}

const VERDURES = ['pastanaga', 'tomaquera', 'carbassera'] as const;
/** Water from the well, twelve small jobs and a basket of vegetables. */
export class Hort extends Challenge<Of<'hort'>> {
  readonly h: Hortet;
  private readonly brots: THREE.InstancedMesh;
  private readonly fruits: THREE.InstancedMesh[];
  private readonly galleda: THREE.Group;
  private readonly mida: number[];
  private descans = 0;
  constructor(game: Game, g: Of<'hort'>) {
    super(game, g);
    this.h = new Hortet(g.plots.length);
    this.mida = g.plots.map(() => 0);
    const terra = new THREE.InstancedMesh(new THREE.SphereGeometry(0.72, 18, 8, 0, 6.29, 0, 1.57).scale(1, 0.24, 1), new THREE.MeshStandardMaterial({ color: '#6b4630', roughness: 1 }), g.plots.length);
    terra.receiveShadow = true;
    this.brots = molts(game, 'brot', g.plots.length);
    this.fruits = VERDURES.map((v) => molts(game, v, 2));
    g.plots.forEach((p, i) => posa(terra, i, p.x, p.y - 0.03, p.z, 0, 1));
    this.galleda = game.view.mesh('galleda');
    this.galleda.visible = false;
    game.scene.add(this.galleda);
    this.group.add(terra, this.brots, ...this.fruits);
  }
  protected override undone() {
    super.undone();
    this.h?.sembra();
  }
  private get cops() { return this.game.active === 'mar' ? 1 : 2; }
  override action(): Action | null {
    const { g, h } = this;
    if (this.game.race || this.game.muntades) return null;
    if (h.aigua < 6 && this.near(g.aigua, 1.9)) return { label: 'Omple la galleda', icon: 'galleda', run: () => this.omple() };
    const b = this.game.me.body;
    let [i, best] = [-1, 1.7];
    g.plots.forEach((p, k) => {
      const d = hyp(p.x - b.x, p.z - b.z);
      if (d < best && h.plantes[k]! >= 0 && Math.abs(p.y - b.y) < 1.5) [i, best] = [k, d];
    });
    if (i < 0) return null;
    if (h.madura(i)) return { label: 'Cull-la', icon: 'ma', run: () => this.cull(i) };
    return h.aigua ? { label: 'Rega la planta', icon: 'regadora', run: () => this.rega(i) } : { label: 'Cal aigua del pou', icon: 'galleda', run: () => this.game.say('El pou és aquí al costat: omple-hi la galleda', 2600) };
  }
  private omple() {
    const { game, g } = this;
    this.h.omple();
    game.audio.play('esquitx');
    game.fx.burst(g.aigua.x, g.aigua.y + 1, g.aigua.z, { n: 16, color: ['#8fdcf0', '#ffffff'], size: 0.2, speed: 2, up: 3, life: 0.7, gravity: 9 });
    game.ui.toast('Galleda plena! Ara a regar', 1800);
  }
  private rega(i: number) {
    const { game, g } = this;
    const p = g.plots[i]!;
    if (!this.h.rega(i, this.cops)) return;
    game.audio.play('esquitx', 0, 0, 0.7);
    game.fx.burst(p.x, p.y + 0.9, p.z, { n: 14, color: ['#8fdcf0', '#c9f2ff'], size: 0.16, speed: 1, up: 1.5, life: 0.7, gravity: 9 });
    if (this.h.madura(i)) {
      game.audio.play('be');
      game.ui.toast('Ja està madura!', 1300);
    } else game.audio.play('bolet', 0, 0, 0.5);
  }
  private cull(i: number) {
    const { game, g, h } = this;
    const p = g.plots[i]!;
    if (!h.cull(i)) return;
    game.audio.play('pop');
    game.tip(1, p.x, p.y + 0.6, p.z);
    game.fx.burst(p.x, p.y + 0.6, p.z, { n: 14, color: [['#ff8a2e', '#f0484e', '#ff9a2e'][i % 3]!, '#52c46a'], size: 0.22, speed: 2.2, up: 4, life: 0.9, gravity: 8 });
    if (!h.done) return void game.ui.toast(`${h.collides} de ${g.plots.length} verdures`, 1300);
    this.descans = 14;
    h.aigua = 0;
    if (!this.done) this.drop({ x: g.at.x, y: g.at.y + 1.1, z: g.at.z });
    game.say('Quina collita! Els avis en faran una sopa boníssima', 3200);
  }
  override tick(dt: number) {
    const { game, g, h } = this;
    const b = game.me.body;
    const prop = h.aigua > 0 && hyp(b.x - g.at.x, b.z - g.at.z) < 24 && !game.ocupada && !game.muntades;
    this.galleda.visible = prop;
    if (prop) {
      const y = game.me.yaw;
      this.galleda.position.set(b.x - Math.cos(y) * 0.42, b.y + 0.28 + Math.abs(Math.sin(game.time * 9)) * 0.05 * Math.min(1, game.me.speed), b.z + Math.sin(y) * 0.42);
      this.galleda.rotation.y = y;
    }
    // sown again for whoever comes next
    if (h.done && !this.star && (this.descans -= dt) < 0) h.sembra();
    if (!this.group.visible) return;
    g.plots.forEach((p, i) => {
      const q = h.plantes[i]!;
      const vol = q < 0 ? 0 : 0.55 + q * 0.75;
      this.mida[i]! += (vol - this.mida[i]!) * Math.min(1, dt * 5);
      const s = this.mida[i]!;
      const a = Math.sin(game.time * 1.7 + i) * 0.04;
      posa(this.brots, i, p.x, p.y + 0.12, p.z, i * 1.3, q >= 1 || q < 0 ? 0 : s * 1.2, a);
      posa(this.fruits[i % 3]!, Math.floor(i / 3), p.x, p.y + 0.1, p.z, i * 1.3, q >= 1 ? s * (1 + Math.sin(game.time * 3 + i) * 0.03) : 0, a);
    });
    fet(this.brots);
    this.fruits.forEach(fet);
  }
}

/** Five naughty hens that have to go back to their red house. */
export class Gallines extends Challenge<Of<'gallines'>> {
  readonly c: Corral;
  private readonly m: THREE.InstancedMesh;
  private fora = 0;
  private calla = 0;
  private explicat = false;
  constructor(game: Game, g: Of<'gallines'>) {
    super(game, g);
    this.c = new Corral(g.hens, g.casa, g.mig, g.r, [{ x: MASIA.x, z: MASIA.z + 0.2, r: 6 }, { x: MASIA.x - 4.6, z: MASIA.z + 9, r: 0.9 }, { x: MASIA.x - 11.5, z: MASIA.z + 6, r: 1.15 }]);
    this.m = molts(game, 'gallina', g.hens.length);
    this.group.add(this.m);
  }
  protected override undone() {
    super.undone();
    if (this.c?.done) this.c.surten();
  }
  override tick(dt: number) {
    const { game, g, c } = this;
    if (!this.group.visible) return;
    const b = game.me.body;
    this.calla -= dt;
    const pas = game.playing && !game.cine ? Math.min(dt, 0.05) : 0;
    const r = pas ? c.step(pas, b.x, b.z, game.active === 'mar' ? 1 : game.ajuda.level('mir') * 0.5) : null;
    if (r?.que === 'coc' && this.calla < 0) {
      this.calla = 0.5;
      game.audio.play('coc', Math.floor(Math.random() * 3), 0, 0.7);
      if (!this.explicat && !this.done) {
        this.explicat = true;
        game.say('Empaita-les cap a la caseta vermella!', 3000);
      }
    }
    if (r?.que === 'dins') {
      const n = g.hens.length;
      game.audio.play('nota', c.dins - 1);
      game.fx.burst(g.casa.x, g.casa.y + 0.8, g.casa.z, { n: 14, color: ['#ffffff', '#ffe7b8'], size: 0.2, speed: 2, up: 3, life: 0.9, gravity: 2 });
      if (c.done) {
        this.fora = 20;
        if (this.done) game.tip(3, b.x, b.y + 1, b.z);
        else this.drop({ x: g.mig.x, y: g.mig.y + 1.1, z: g.mig.z });
        game.say('Totes a casa! La iaia estarà ben contenta', 3000);
      } else game.ui.toast(`${c.dins} de ${n} gallines`, 1300);
    }
    if (c.done && !this.star && (this.fora -= dt) < 0) c.surten();
    c.l.forEach((q, i) => {
      const y = game.terrain.heightAt(q.x, q.z);
      const corre = Math.min(1, q.v / 2);
      const bec = q.estat === 'pica' ? Math.max(0, Math.sin(game.time * 5 + i * 2)) * 0.55 : 0;
      posa(this.m, i, q.x, y + Math.abs(Math.sin(game.time * (9 + q.v * 3) + i)) * 0.07 * corre, q.z, q.yaw + Math.sin(game.time * 14 + i) * 0.12 * corre, q.estat === 'dins' ? 0 : 1, bec);
    });
    fet(this.m);
  }
}

/** The pictures of the girls on the wall of the sitting room. */
export class QuadresCasa {
  private readonly l = {} as Record<Sis, { g: THREE.Group; t: THREE.Texture; img: string }>;
  constructor(game: Game) {
    const fusta = new THREE.MeshStandardMaterial({ color: '#b08a48', roughness: 0.45 });
    (['mar', 'mir'] as const).forEach((s, i) => {
      const g = new THREE.Group();
      const t = new THREE.Texture();
      t.colorSpace = THREE.SRGBColorSpace;
      const marc = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.98, 0.07), fusta);
      const tela = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.84), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
      tela.position.z = 0.04;
      g.add(marc, tela);
      g.position.set(MASIA.x + [-0.55, 1.66][i]!, MASIA.y + 2.68, MASIA.z - 3.16);
      g.visible = false;
      game.scene.add(g);
      this.l[s] = { g, t, img: '' };
      this.posa(s, Quadres.llegeix(s));
    });
  }
  posa(s: Sis, img: string) {
    const q = this.l[s];
    if (!img || q.img === img) return;
    q.img = img;
    const i = new Image();
    i.onload = () => {
      q.t.image = i;
      q.t.needsUpdate = true;
    };
    i.src = img;
  }
  /** Only from nearby: they are two drawings more. */
  update(x: number, z: number) {
    const prop = hyp(x - MASIA.x, z - MASIA.z) < 30;
    for (const s of ['mar', 'mir'] as const) this.l[s].g.visible = prop && !!this.l[s].t.image;
  }
}
