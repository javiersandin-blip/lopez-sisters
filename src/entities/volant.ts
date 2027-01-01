/** Karts inside the game: getting on and off, driving around, and the races on the three circuits. */
import * as THREE from 'three';
import type { Goal } from '../worlds/layout.ts';
import { mysteryBox, noseGeometry, roadView } from '../worlds/roadview.ts';
import type { Road } from '../worlds/roads.ts';
import { Challenge, WHO_COLOR, type Action } from './challenges.ts';
import type { Sis } from './control.ts';
import type { Game } from './game.ts';
import { CursaKarts, Kart, OBJECTES, vaive, type Corredor, type KartCmd, type KartEvent, type Objecte, type Opcions, type RaceEvent } from './kart.ts';
import { Garatge, REAR, SEAT, type KartView } from './kartview.ts';
import type { Point } from './pilot.ts';
import { hyp } from '../engine/math.ts';
import { temps } from '../ui/ui.ts';

export interface Cotxe { kart: Kart; view: KartView; home: Point & { yaw: number } }
const COLORS: Record<string, [string, string]> = { mar: ['#ff6fa8', '#ffd83d'], mir: ['#27a4e6', '#ffffff'], a: ['#52c46a', '#fffaf2'], b: ['#ff9a2e', '#8d6be0'] };
/** friends that can hold a steering wheel */
const PILOTS = ['gat', 'marmota', 'tortuga', 'granota', 'isard', 'lloro'];
const NOM_OBJECTE: Record<Objecte, string> = { turbo: 'Turbo d’estrelles', bombolla: 'Bombolla protectora', ima: 'Imant de llumetes', ruixat: 'Ruixat', triple: 'Tres turbos', estel: 'Estel fugaç' };
/** points of a cup race by place */
export const PUNTS = [0, 10, 7, 5, 3];
export interface Copa { i: number; punts: Record<string, number>; rivals: string[]; o: Opcions }
const ORDINAL = ['', 'Primera', 'Segona', 'Tercera', 'Quarta'];

export class Karts {
  readonly parked: Cotxe[];
  /** kart being driven around, outside races */
  ride: Cotxe | null = null;
  race: Volta | null = null;
  readonly cmd: KartCmd = { steer: 0, gas: 0, hop: false, hold: false };
  readonly garage: Garatge;
  /** three races in a row */
  copa: Copa | null = null;
  private readonly game: Game;
  private readonly boxes: THREE.InstancedMesh;
  private readonly sparks: THREE.InstancedMesh;
  /** what crosses the road, one mesh for each circuit */
  private readonly nosa = new Map<Road, THREE.InstancedMesh>();
  private readonly o = new THREE.Object3D();
  /** where the boxes wait on each circuit while nobody races */
  private readonly idle = new Map<Road, { x: number; y: number; z: number }[]>();
  private cool = 0;
  private trailT = 0;
  private wet = 0;

  constructor(game: Game) {
    this.game = game;
    const v = game.view;
    for (const r of game.layout.roads) v.group.add(roadView(r, game.terrain, v.toy, v.glow));
    this.garage = new Garatge(game.assets, v.toy, v.toyMany, v.depthMany);
    game.scene.add(this.garage.wheels);
    this.boxes = new THREE.InstancedMesh(mysteryBox(0.95, '#8d6be0', '#ffd83d'), v.toyMany, 24);
    this.sparks = new THREE.InstancedMesh(v.assets.get('llumeta').toy, v.toyMany, 160);
    for (const m of [this.boxes, this.sparks]) {
      m.frustumCulled = false;
      m.count = 0;
      game.scene.add(m);
    }
    for (const r of game.layout.roads) {
      const m = new THREE.InstancedMesh(noseGeometry(r.def.tema), v.toyMany, r.def.nosa.length);
      m.castShadow = true;
      m.customDepthMaterial = v.depthMany;
      m.frustumCulled = false;
      m.visible = false;
      this.nosa.set(r, m);
      game.scene.add(m);
    }
    this.parked = game.layout.karts.map((home, i) => {
      const tema = (['nuvol', 'sorra', 'neu'] as const)[i % 3]!;
      const view = this.garage.make(tema, ['#8d6be0', '#ff6fa8', '#ef4b52'][i % 3]!, ['#ffd83d', '#49c3dc', '#fffaf2'][i % 3]!, true);
      const kart = new Kart();
      kart.place(home.x, home.y, home.z, home.yaw);
      game.scene.add(view.root);
      return { kart, view, home };
    });
  }

  get driving() {
    return !!this.ride || !!this.race;
  }
  /** Kart under the sister being played. */
  get mine(): Kart | null {
    return this.ride?.kart ?? this.race?.cursa?.me.kart ?? null;
  }

  // ------------------------------------------------------------------ on and off
  action(): Action | null {
    const b = this.game.me.body;
    for (const c of this.parked) {
      const k = c.kart.body;
      if (hyp(k.x - b.x, k.z - b.z) < 2.3 && Math.abs(k.y - b.y) < 1.6) return { label: 'Puja al kart', icon: 'kart', run: () => this.mount(c) };
    }
    return null;
  }
  private mount(c: Cotxe) {
    const g = this.game;
    g.baixa(true);
    g.settleFlights();
    this.ride = c;
    this.wet = 0;
    c.kart.max = g.active === 'mar' ? 10 : 12.5;
    c.kart.easy = g.active === 'mar';
    c.kart.onEvent = (e, k) => this.feel(c.kart, e, k, true);
    g.views[g.active].sit(c.view.tilt, SEAT.y, SEAT.z);
    g.views[g.pal.sis].sit(c.view.tilt, REAR.y, REAR.z);
    g.audio.play('motor');
    g.ui.drive('lliure');
    this.mirror();
    if (!g.save.data.seen.includes('kart')) {
      g.save.data.seen.push('kart');
      g.say(g.input.mode === 'touch' ? 'Condueix amb el dit. Toca Baixa per baixar' : 'Condueix amb les fletxes. Prem la Q per baixar', 4200);
    }
  }
  dismount() {
    const c = this.ride;
    if (!c) return;
    const g = this.game;
    const k = c.kart;
    this.ride = null;
    k.v = k.drift = k.charge = k.boost = 0;
    for (const s of ['mar', 'mir'] as const) g.views[s].stand(g.scene);
    // on her left, or wherever there is floor at the same height
    const spot = (from: number) => {
      for (let i = 0; i < 6; i++) {
        const a = k.yaw + from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.7;
        const x = k.body.x + Math.sin(a) * 1.6;
        const z = k.body.z + Math.cos(a) * 1.6;
        const s = g.world.support(x, z, k.body.y + 0.7, 0.1);
        if (Math.abs(s.y - k.body.y) < 0.8 && !g.world.blocked(x, s.y + 0.6, z, 0.3)) return { x, y: s.y, z };
      }
      return { x: k.body.x, y: k.body.y + 0.6, z: k.body.z };
    };
    const [a, b] = [spot(Math.PI / 2), spot(-Math.PI / 2)];
    g.me.place(a.x, a.y, a.z, k.yaw);
    g.pal.place(b.x, b.y, b.z, k.yaw);
    g.audio.play('terra', 0.6);
    g.audio.engine(-1);
    g.ui.drive('');
  }

  // ------------------------------------------------------------------ frame
  /** Reads the controls. True when they belong to a kart. */
  control(): boolean {
    if (!this.driving) return false;
    const g = this.game;
    const i = g.input;
    const c = this.cmd;
    c.steer = i.mx;
    c.hold = i.jumpHeld;
    c.hop = i.jump();
    const act = i.action();
    const swap = i.swap();
    if (this.race) {
      // the engine runs by itself: only brake when pulling back
      c.gas = i.my < -0.55 ? -1 : 1;
      if (act) this.race.use();
      return true;
    }
    c.gas = i.my < -0.35 ? -1 : Math.min(1, Math.max(0, i.my) * 1.1 + Math.abs(i.mx) * 0.55);
    if (swap) {
      this.dismount();
      return true;
    }
    if (act && this.cool <= 0) {
      this.cool = 3;
      this.ride!.kart.turbo(1.1);
    }
    return true;
  }
  step(dt: number) {
    this.cool -= dt;
    if (this.ride) {
      const k = this.ride.kart;
      k.update(this.game.world, this.cmd, dt);
      this.wet = k.body.swimming ? this.wet + dt : 0;
      if (this.wet > 9) {
        this.home(this.ride);
        this.game.cam.snap(k.body.x, k.body.y, k.body.z, k.yaw + Math.PI);
        this.game.say('La bombolla ens ha tornat a lloc');
        this.wet = 0;
      }
    } else if (this.race) this.race.step(dt, this.cmd);
    this.cmd.hop = false;
    this.mirror();
  }
  private home(c: Cotxe) {
    c.kart.place(c.home.x, c.home.y, c.home.z, c.home.yaw);
    this.game.fx.burst(c.home.x, c.home.y + 0.6, c.home.z, { n: 14, color: ['#bff2ff', '#ffffff'], speed: 2.5, up: 2, size: 0.2 });
  }
  /** Everything else in the game (camera, sparks, places) looks at the sister: put her where the kart is. */
  private mirror() {
    const k = this.mine;
    if (!k) return;
    const g = this.game;
    this.follow(g.active, k);
    const r = this.race?.cursa?.list[1];
    this.follow(g.pal.sis, r?.who === g.pal.sis ? r.kart : k);
  }
  private follow(s: Sis, k: Kart) {
    const m = this.game.movers[s];
    const b = m.body;
    b.x = k.body.x;
    b.y = k.body.y;
    b.z = k.body.z;
    b.vx = k.body.vx;
    b.vy = k.body.vy;
    b.vz = k.body.vz;
    b.grounded = k.body.grounded;
    b.swimming = false;
    m.yaw = k.dir;
    m.speed = Math.abs(k.v);
    m.floating = false;
    m.hook = null;
    const v = this.game.views[s];
    v.steer = k.steer;
    v.cheer = k.trick > 0 || (!!this.race && this.race.over);
  }

  present(dt: number, t: number) {
    const g = this.game;
    this.garage.begin();
    const b = g.me.body;
    for (const c of this.parked) {
      const d = hyp(c.kart.body.x - b.x, c.kart.body.z - b.z);
      // a kart left far away goes back to its place, ready for the next ride
      if (c !== this.ride && d > 45 && hyp(c.kart.body.x - c.home.x, c.kart.body.z - c.home.z) > 6) this.home(c);
      c.view.root.visible = d < 90;
      if (!c.view.root.visible) continue;
      c.view.update(c.kart, dt);
      this.garage.draw(c.view, c.kart);
    }
    const race = this.race?.cursa ?? null;
    if (this.race) this.race.draw(dt);
    this.garage.end();

    const k = this.mine;
    if (k) {
      g.audio.engine(Math.abs(k.v) / k.max + (k.boost > 0 ? 0.25 : 0));
      this.trailT -= dt;
      if (this.trailT < 0) {
        this.trailT = 0.035;
        for (const c of race ? race.list : [{ kart: k }]) this.trail(c.kart);
      }
    }
    // mystery boxes of the circuit that is near
    const near = race?.road ?? g.layout.roads.find((r) => hyp(r.x[0]! - b.x, r.z[0]! - b.z) < 85) ?? null;
    let n = 0;
    if (near) {
      const put = (x: number, y: number, z: number, s: number) => {
        this.o.position.set(x, y + Math.sin(t * 2.6 + n) * 0.08, z);
        this.o.rotation.set(0.18, t * 1.5 + n, 0.12);
        this.o.scale.setScalar(s);
        this.o.updateMatrix();
        this.boxes.setMatrixAt(n++, this.o.matrix);
      };
      if (race) for (const q of race.boxes) put(q.x, q.y, q.z, q.t > 0 ? Math.max(0.001, 1 - q.t * 3) : 1);
      else {
        let l = this.idle.get(near);
        if (!l) this.idle.set(near, (l = near.def.caixes.flatMap((f) => [-3, -1, 1, 3].map((lat) => near.at(f * near.len, lat)))));
        for (const p of l) put(p.x, p.y + 0.85, p.z, 1);
      }
      this.boxes.instanceMatrix.needsUpdate = true;
    }
    for (const [r, m] of this.nosa) {
      m.visible = r === near;
      if (r !== near) continue;
      r.def.nosa.forEach(([f, , amp, period], i) => {
        const q = race?.nosa[i];
        const time = race ? race.t : t;
        const s = { amp, period, ph: i * 1.7 };
        const lat = vaive(s, time);
        const p = r.at(f * r.len, lat);
        // it rolls, sways or floats, and shrinks for a moment when somebody runs into it
        const bump = q && q.hit < 0.5 ? Math.sin((q.hit / 0.5) * Math.PI) * 0.35 : 0;
        this.o.rotation.set(0, p.yaw + Math.PI, 0, 'YXZ');
        if (r.def.tema === 'sorra') this.o.rotation.z = lat / 0.85;
        else this.o.rotation.z = Math.cos((time / period) * Math.PI * 2 + s.ph) * 0.16;
        this.o.position.set(p.x, p.y + (r.def.tema === 'sorra' ? 0.85 : r.def.tema === 'nuvol' ? 0.95 + Math.sin(time * 3 + i) * 0.12 : 0), p.z);
        this.o.scale.set(1 + bump, 1 - bump, 1 + bump);
        this.o.updateMatrix();
        m.setMatrixAt(i, this.o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
    this.boxes.count = n;
    this.boxes.visible = n > 0;
    n = 0;
    if (race) {
      for (const q of race.coins) {
        if (q.got || n >= 160) continue;
        this.o.position.set(q.x, q.y + Math.sin(t * 2 + n) * 0.06, q.z);
        this.o.rotation.set(0, t * 2.4 + n, 0);
        // not in front of the lens
        const c = g.cam.cam.position;
        this.o.scale.setScalar(1.15 * Math.max(0.001, Math.min(1, (hyp(q.x - c.x, q.y - c.y, q.z - c.z) - 1.6) / 1.5)));
        this.o.updateMatrix();
        this.sparks.setMatrixAt(n++, this.o.matrix);
      }
      this.sparks.instanceMatrix.needsUpdate = true;
    }
    this.sparks.count = n;
    this.sparks.visible = n > 0;
  }

  /** Dust, sparks of the drift and flames of the turbo, from the back wheels. */
  private trail(k: Kart) {
    const b = k.body;
    if (Math.abs(k.v) < 3) return;
    const [s, c] = [Math.sin(k.yaw), Math.cos(k.yaw)];
    const back = (side: number, y: number, o: Parameters<Game['fx']['burst']>[3]) => this.game.fx.burst(b.x - s * 0.8 + c * side, b.y + y, b.z - c * 0.8 - s * side, o);
    if (k.boost > 0) back((Math.random() - 0.5) * 0.4, 0.55, { n: 2, color: ['#ffe27a', '#ff9a2e', '#ff6fa8'], kind: 1, size: 0.34, speed: 0.8, up: 0.6, life: 0.4, gravity: 0, spread: 0.1 });
    if (!b.grounded) return;
    const lv = k.level;
    if (k.drift || lv) for (const side of [-0.6, 0.6]) back(side, 0.1, { n: 1, color: lv === 2 ? '#ff9a2e' : lv === 1 ? '#3fb6ff' : '#ffffff', kind: lv ? 1 : 0, size: lv ? 0.26 : 0.2, speed: 1.4, up: 1.7, life: 0.35, gravity: 5 });
    else if (Math.random() < 0.3) back(Math.random() < 0.5 ? -0.6 : 0.6, 0.06, { n: 1, color: b.swimming ? '#ffffff' : k.road?.def.tema === 'neu' ? '#ffffff' : '#f0dcb4', size: 0.26, speed: 0.6, up: 0.8, life: 0.45 });
  }

  /** Sound and picture of what happens to a kart. */
  feel(k: Kart, e: KartEvent, p: number, mine: boolean) {
    const g = this.game;
    const b = k.body;
    if (e === 'turbo') {
      g.fx.burst(b.x, b.y + 0.5, b.z, { n: 14, color: ['#ffe27a', '#ff9a2e', '#ffffff'], kind: 1, size: 0.26, speed: 3.4, up: 1.6, life: 0.5 });
      if (mine) g.audio.play('turbo', p > 1 ? 1 : 0);
    } else if (e === 'aigua') g.fx.burst(b.x, 0.1, b.z, { n: 24, color: ['#ffffff', '#b7f1f5'], speed: 2.8, up: 4, size: 0.22, gravity: 12 });
    else if (e === 'terra' && p > 0.25) g.fx.burst(b.x, b.y + 0.05, b.z, { n: 9, color: '#ffffff', speed: 2.4, up: 0.8, size: 0.26, life: 0.45, flat: true });
    if (!mine) return;
    if (e === 'salt') g.audio.play('salt', 1);
    else if (e === 'derrapa') g.audio.play('derrapa');
    else if (e === 'terra' && p > 0.2) {
      g.audio.play('terra', p);
      if (p > 0.6) g.cam.shake(0.4);
    } else if (e === 'aigua') g.audio.play('esquitx');
    else if (e === 'rampa') g.audio.play('bolet');
    else if (e === 'truc') {
      g.audio.play('doble');
      g.fx.burst(b.x, b.y + 0.8, b.z, { n: 18, color: ['#ff7fb2', '#ffd83d', '#49c3dc'], kind: 1, size: 0.24, speed: 3.4, up: 2.4, life: 0.7 });
    } else if (e === 'xoc' || e === 'barana') g.audio.play('xoc', e === 'xoc' ? 1 : 0.4);
    else if (e === 'cop') {
      g.audio.play('xoc', 1);
      g.cam.shake(0.3);
    }
  }
}

// ------------------------------------------------------------------ the race as one more star
type GK = Extract<Goal, { kind: 'kart' }>;
export class Volta extends Challenge<GK> {
  cursa: CursaKarts | null = null;
  over = false;
  private wait = 0;
  private views: { v: KartView; o: THREE.Object3D | null }[] = [];
  o: Opcions = { mode: 'cursa', nivell: 1, voltes: 3, model: 'estel' };
  /** the best time trial, driven again by a see-through kart */
  private ghost: { v: KartView; p: number[] } | null = null;
  private lap = 0;
  private back = 0;
  private busy = false;
  private readonly road: Road;

  constructor(game: Game, g: GK) {
    super(game, g);
    this.road = g.road;
  }
  override action(): Action | null {
    if (this.busy || this.running || this.game.race || !this.near(this.g.at, 3)) return null;
    return { label: this.done ? 'Torna a córrer' : 'Comença la carrera', icon: 'kart', run: () => this.game.openRaces(this.g.id) };
  }
  /** With other options, or with those of last time. */
  start(o?: Opcions) {
    if (this.busy || this.running) return;
    this.o = { ...(o ?? this.game.save.data.cursa[this.game.active]) };
    if (this.o.mode !== 'copa') this.game.karts.copa = null;
    this.busy = true;
    this.game.ui.fade(() => {
      this.busy = false;
      this.begin();
    });
  }
  private begin() {
    const { game: g, road } = this;
    g.karts.dismount();
    g.baixa(true);
    g.settleFlights();
    const { copa } = g.karts;
    const o = this.o;
    const pets = copa?.rivals.length ? copa.rivals : [...PILOTS].sort(() => Math.random() - 0.5).slice(0, 2);
    if (copa) copa.rivals = pets;
    const sola = o.mode === 'crono';
    const c = (this.cursa = new CursaKarts(g.world, road, o.voltes, g.active, sola ? [g.active] : [g.active, g.pal.sis, ...pets], g.ajuda.level(g.active), Math.random, o));
    this.lap = 0;
    this.views = c.list.map((q, i) => {
      const [main, accent] = COLORS[q.who] ?? COLORS[i === 2 ? 'a' : 'b']!;
      const v = g.karts.garage.make(road.def.tema, main, accent, sola);
      g.scene.add(v.root);
      if (sola) g.views[g.pal.sis].sit(v.tilt, REAR.y, REAR.z);
      let o: THREE.Object3D | null = null;
      if (q.who === 'mar' || q.who === 'mir') g.views[q.who].sit(v.tilt, SEAT.y, SEAT.z);
      else {
        o = g.view.mesh(q.who);
        o.position.set(0, SEAT.y - 0.04, SEAT.z);
        o.scale.setScalar(0.78);
        v.tilt.add(o);
      }
      q.kart.onEvent = (e, k) => g.karts.feel(q.kart, e, k, i === 0);
      return { v, o };
    });
    const old = sola ? g.save.data.fantasmes[this.clau] : null;
    if (old) {
      const v = g.karts.garage.make(road.def.tema, '#ffffff', '#bfe9ff', false, true);
      v.root.visible = false;
      g.scene.add(v.root);
      this.ghost = { v, p: old };
    }
    c.onEvent = (e, q, k, it) => this.on(e, q, k, it);
    this.running = true;
    this.over = false;
    this.back = 0;
    g.race = this;
    g.karts.race = this;
    const b = c.me.kart.body;
    g.cam.dist = 6.6;
    g.cam.snap(b.x, b.y, b.z, c.me.kart.yaw + Math.PI);
    g.audio.fast = true;
    g.ui.drive('cursa');
    g.ui.map(road.x, road.z, WHO_COLOR);
    this.wait = 3.4;
    g.ui.count('3');
    g.audio.play('compte');
    if (!g.save.data.seen.includes('carrera')) {
      g.save.data.seen.push('carrera');
      g.say(g.active === 'mar' ? 'El kart corre sol! Mou el dit per girar' : 'Mantén el salt mentre gires per derrapar i guanyar un turbo', 4200);
    }
  }
  use() {
    const c = this.cursa;
    if (!c || this.wait > 0) return;
    if (c.me.item) c.use(c.me);
    else this.game.audio.play('claxon');
  }
  private on(e: RaceEvent, q: Corredor, k: number, it: Objecte | null) {
    const g = this.game;
    const b = q.kart.body;
    const me = q === this.cursa!.me;
    if (e === 'caixa') {
      g.fx.burst(b.x, b.y + 0.9, b.z, { n: me ? 20 : 8, color: ['#8d6be0', '#ffd83d', '#ffffff'], kind: 2, size: 0.17, speed: 3.6, up: 3, life: 0.8, gravity: 7 });
      if (me) g.audio.play('caixa');
    } else if (e === 'llumeta') {
      g.audio.play('llumeta', k);
      g.fx.burst(b.x, b.y + 0.8, b.z, { n: 5, color: '#ffe27a', kind: 1, size: 0.18, speed: 2, up: 2, life: 0.4 });
    } else if (e === 'objecte') {
      if (it === 'ruixat') {
        const [s, c] = [Math.sin(q.kart.yaw), Math.cos(q.kart.yaw)];
        const snow = this.road.def.tema === 'neu';
        for (let i = 1; i < 6; i++) g.fx.burst(b.x + s * i * 1.7, b.y + 0.7, b.z + c * i * 1.7, { n: 7, color: snow ? ['#ffffff', '#dff1ff'] : ['#7fdcf5', '#ffffff'], size: 0.24, speed: 1.8, up: 2.6, life: 0.7, gravity: 8 });
      }
      if (!me) return;
      if (it !== 'turbo' && it !== 'triple') g.audio.play(it === 'ruixat' ? 'esquitx' : it === 'bombolla' ? 'bombolla' : 'llum');
      g.ui.toast(NOM_OBJECTE[it!], 1100);
    } else if (e === 'mullat') {
      g.fx.burst(b.x, b.y + 1.2, b.z, { n: 16, color: ['#7fdcf5', '#ffffff'], size: 0.22, speed: 2.2, up: 3, life: 0.7, gravity: 9 });
      if (me) g.audio.play('esquitx');
    } else if (e === 'protegit') {
      g.fx.burst(b.x, b.y + 0.9, b.z, { n: 16, color: ['#bfefff', '#ffffff', '#ffd1e8'], size: 0.2, speed: 3, up: 2, life: 0.5 });
      if (me) g.audio.play('pop');
    } else if (e === 'trompada') {
      const col = { sorra: ['#ff6fa8', '#ffd83d', '#49c3dc'], neu: ['#ffffff', '#dff1ff'], nuvol: ['#ffffff', '#c9b8f5'] }[this.road.def.tema];
      g.fx.burst(b.x, b.y + 0.9, b.z, { n: me ? 22 : 9, color: col, size: 0.24, speed: 3.4, up: 3, life: 0.7, gravity: 7 });
    } else if (e === 'volta' && me) {
      g.audio.play('anella', k * 2);
      const l = this.cursa!.voltes.at(-1)!;
      g.ui.toast(`${temps(l)} segons · ${k === this.cursa!.laps ? 'Última volta!' : `Volta ${k} de ${this.cursa!.laps}`}`, 1900);
    } else if (e === 'final' && me) this.finish(q.place);
  }
  private finish(place: number) {
    const { game: g } = this;
    const c = this.cursa!;
    this.over = true;
    const t = c.t;
    const d = g.save.data;
    const lap = `volta:${this.g.id}`;
    this.lap = Math.min(...c.voltes);
    this.recLap = d.best[lap] !== undefined && this.lap < d.best[lap]!;
    d.best[lap] = Math.min(this.lap, d.best[lap] ?? 1e9);
    const best = d.best[this.clau];
    this.rec = this.o.mode === 'crono' && best !== undefined && t < best;
    if (this.o.mode === 'crono' && (best === undefined || t < best)) {
      d.best[this.clau] = t;
      d.fantasmes[this.clau] = c.rastre;
    }
    const { copa } = g.karts;
    if (copa) for (const q of c.list) copa.punts[q.who] = (copa.punts[q.who] ?? 0) + PUNTS[q.place]!;
    g.save.guanya(c.coin);
    g.ui.map(null, null, WHO_COLOR);
    g.audio.fast = false;
    if (this.o.mode === 'crono') {
      g.award(this, 'bronze', { t, rec: this.rec });
      g.ui.toast(`${c.coin} llumetes`, 2600);
    } else {
      g.award(this, place === 1 ? 'or' : place === 2 ? 'plata' : 'bronze', { t, rec: false });
      g.ui.toast(`${ORDINAL[place]} posició i ${c.coin} llumetes`, 3200);
    }
    this.back = 3.6;
  }
  private rec = false;
  private recLap = false;
  /** Name of the time trial with these laps in the saved records. */
  private get clau() {
    return `crono:${this.g.id}:${this.o.voltes}`;
  }
  /** Who came first, the points of the cup, and what to do next. */
  private results() {
    const { game: g } = this;
    const c = this.cursa!;
    const { copa } = g.karts;
    const last = !!copa && copa.i === 2;
    const files = [...c.list].sort((a, b) => a.place - b.place).map((q) => ({ who: q.who, punts: copa ? copa.punts[q.who]! : 0, mes: copa ? PUNTS[q.place]! : 0, jo: q === c.me }));
    if (last) files.sort((a, b) => b.punts - a.punts || (a.jo ? -1 : b.jo ? 1 : 0));
    const win = last && files[0]!.jo;
    if (win) {
      g.save.data.copes++;
      g.check();
      g.audio.play('festa');
    }
    g.save.write();
    const surt = () => this.surt(() => { g.karts.copa = null; });
    g.ui.resultats(
      {
        titol: last ? (win ? 'La copa és teva!' : 'Final de la copa') : copa ? `Copa, cursa ${copa.i + 1} de 3` : this.o.mode === 'crono' ? (this.rec ? 'Rècord nou!' : 'Contrarellotge') : `${ORDINAL[c.me.place]} posició`,
        files: this.o.mode === 'crono' ? [] : files, copa: !!copa, win,
        t: c.me.done, volta: this.lap, rec: this.recLap, millor: this.o.mode === 'crono' ? g.save.data.best[this.clau]! : 0,
        seguent: copa && !last ? 'Cursa següent' : last ? 'Una altra copa' : 'Torna-hi',
      },
      () => {
        const l = g.voltes;
        if (!copa) return this.surt(() => {}, () => this.start(this.o));
        if (last) return this.surt(() => {}, () => g.copa(this.o));
        copa.i++;
        this.surt(() => {}, () => l[(l.indexOf(this) + 1) % l.length]!.start(this.o));
      },
      surt,
    );
  }
  private surt(also: () => void, then?: () => void) {
    if (this.busy) return;
    this.busy = true;
    this.game.ui.fade(() => {
      this.busy = false;
      this.leave();
      also();
      then?.();
    });
  }
  step(dt: number, cmd: KartCmd) {
    const c = this.cursa;
    if (!c) return;
    const g = this.game;
    if (this.wait > 0) {
      const a = Math.ceil(this.wait);
      this.wait -= dt * 1.25;
      const b = Math.ceil(this.wait);
      if (b < a && b < 3) {
        g.ui.count(b > 0 ? String(b) : 'Som-hi!');
        g.audio.play('compte', b > 0 ? 0 : 1);
        // holding jump when the race starts gives a small push
        if (b <= 0 && cmd.hold) c.me.kart.turbo(0.8);
      }
      return;
    }
    c.step(dt, cmd);
    if (this.back > 0 && (this.back -= dt) <= 0 && !this.busy) this.results();
  }
  override abort() {
    if (!this.running || this.busy || this.over) return;
    this.game.karts.copa = null;
    this.leave();
  }
  /** Back on foot beside the start. */
  private leave() {
    const g = this.game;
    this.running = this.over = false;
    this.back = this.wait = 0;
    g.race = null;
    g.karts.race = null;
    this.cursa = null;
    for (const s of ['mar', 'mir'] as const) g.views[s].stand(g.scene);
    for (const { v } of this.views) v.root.removeFromParent();
    this.views = [];
    this.ghost?.v.root.removeFromParent();
    this.ghost = null;
    g.audio.fast = false;
    g.audio.engine(-1);
    g.ui.timer(null);
    g.ui.map(null, null, WHO_COLOR);
    g.ui.drive('');
    g.me.frozen = false;
    g.land(this.spot);
    g.refreshHud();
  }
  /** Same shape as a van stop: beside the road, looking at it. */
  get spot() {
    const { at } = this.g;
    const l = this.road.find(at.x, at.z, true)!;
    const p = this.road.at(l.s);
    return { id: this.g.id, nom: this.g.nom, x: at.x * 2 - p.x, y: at.y, z: at.z * 2 - p.z, yaw: 0, out: at };
  }
  draw(dt: number) {
    const c = this.cursa;
    if (!c) return;
    this.views.forEach(({ v }, i) => {
      const k = c.list[i]!.kart;
      v.update(k, dt);
      this.game.karts.garage.draw(v, k);
    });
    if (!this.ghost) return;
    const { v, p } = this.ghost;
    const u = c.t * 5;
    const i = Math.floor(u) * 3;
    v.root.visible = u > 0 && i + 5 < p.length;
    if (!v.root.visible) return;
    const f = u - Math.floor(u);
    const [dx, dy, dz] = [p[i + 3]! - p[i]!, p[i + 4]! - p[i + 1]!, p[i + 5]! - p[i + 2]!];
    v.root.position.set(p[i]! + dx * f, p[i + 1]! + dy * f, p[i + 2]! + dz * f);
    const yaw = Math.atan2(dx, dz);
    v.root.rotation.y += Math.atan2(Math.sin(yaw - v.root.rotation.y), Math.cos(yaw - v.root.rotation.y)) * Math.min(1, dt * 8);
  }
  hud() {
    const c = this.cursa;
    if (!c) return;
    const { ui } = this.game;
    if (!this.over && c.sola) ui.placing(0, c.lap(c.me), c.laps, c.t);
    else if (!this.over) ui.placing(c.me.place, c.lap(c.me), c.laps);
    else ui.timer(null);
    ui.dots(c.list.map((q) => ({ x: q.kart.body.x, z: q.kart.body.z })), c.list.map((q, i) => (q.who === 'mar' || q.who === 'mir' ? WHO_COLOR[q.who] : i === 2 ? COLORS.a![0] : COLORS.b![0])));
  }
  /** Icon of the action button: what comes out of the box spins before it stops. */
  get item(): Objecte | null {
    const me = this.cursa?.me;
    if (!me?.item || this.over) return null;
    return me.roll > 0 ? OBJECTES[Math.floor(this.game.time * 14) % OBJECTES.length]! : me.item;
  }
  get rolling() {
    return (this.cursa?.me.roll ?? 0) > 0;
  }
  /** Races have no arrow: the road is the way. */
  get target(): Point | null {
    return null;
  }
}
