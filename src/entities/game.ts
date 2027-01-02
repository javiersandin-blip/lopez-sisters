import * as THREE from 'three';
import { angleDelta, clamp, damp, smooth, hyp } from '../engine/math.ts';
import { PhysicsWorld, type Solid } from '../engine/physics.ts';
import { Assets, merge, pack } from '../engine/assets.ts';
import { FOCS, detailTexture, paint, shared } from '../engine/materials.ts';
import { FollowCamera } from '../engine/camera.ts';
import { Fx } from '../engine/fx.ts';
import type { Input } from '../engine/input.ts';
import { Quality } from '../engine/quality.ts';
import type { Save } from '../engine/save.ts';
import type { Audio } from '../audio/audio.ts';
import { buildLayout, type Goal, type Layout, type Parada, type Sorpresa, type Stop } from '../worlds/layout.ts';
import { updateMotions } from '../worlds/motion.ts';
import { Sky } from '../worlds/sky.ts';
import { hora, moment, NitCamp, salta } from '../worlds/llum.ts';
import { Terrain, zoneAt, type Zone } from '../worlds/terrain.ts';
import { makeFalls, makeSea } from '../worlds/water.ts';
import { WorldView } from '../worlds/build.ts';
import { Nav } from '../worlds/nav.ts';
import { ZONA, type Joc, type UI } from '../ui/ui.ts';
import { alRepte, arribada, grup } from '../worlds/arribada.ts';
import { aPunt, llocDe, LLOCS, RAO, situa } from '../ui/catalunya.ts';
import { pinta } from '../ui/mapa.ts';
import { MARTINA, MIREIA } from '../ui/preguntes.ts';
import { makeChallenge, Flors, Monedes, Rajoles, WHO_COLOR, type Action, type Challenge } from './challenges.ts';
import { Mover, other, type Command, type MoveEvent, type Sis } from './control.ts';
import type { Nau } from './aeri.ts';
import { Ajuda } from './ajuda.ts';
import { Bombolles } from './bombolles.ts';
import { Mascota, RONDES, type Fet, type Permis } from './mascotes.ts';
import { MascotaView } from './mascotaview.ts';
import { Cavalls, RODES } from './cavalls.ts';
import { BiciView } from './biciview.ts';
import { Golden, type FetGolden } from './golden.ts';
import { AutosXoc, Avio, Classic, CordaFluixa, Explora, GranTirolina, Tirolines } from './parcview.ts';
import { AVENTURA, FIRA } from '../worlds/ponent.ts';
import { AERODROM } from '../worlds/riu.ts';
import { CavallView } from './cavallview.ts';
import { Papis, type FetPapis, type Papi, type Qui } from './papis.ts';
import { abraca, frase, JOC, premi } from './visites.ts';
import { noves, REGALS, seves, type Regal } from './premis.ts';
import { clau, type Peca } from './botiga.ts';
import { Entorn } from './entorn.ts';
import { Karts, Volta } from './volant.ts';
import { AlMar, CastellSorra, Mar } from './mar.ts';
import { Secrets } from './secrets.ts';
import { Animals } from './animals.ts';
import { Cavallets, Globus, Gols, Russa } from './atraccions.ts';
import { Fulles, Melodia } from './garrotxa.ts';
import { Parc } from './parc.ts';
import { Sorpreses } from './sorpreses.ts';
import { Equilibri } from './taulerview.ts';
import { Viatge } from './viatge.ts';
import { SECRETS, type SecretId } from './secretsdades.ts';
import { Minigolf } from './minigolf.ts';
import { Taula, TAULA } from './taules.ts';
import { dibuixa, LAMINES } from './lamina.ts';
import { Taules } from '../ui/taules.ts';
import { Caramels } from './caramels.ts';
import { VistaCaramels } from './caramelsview.ts';
import { Busseig } from './busseig.ts';
import { Vols } from './aeriview.ts';
import { FetIAmagar, Pati, SaltaCorda, SaltaXarranca } from './patiview.ts';
import { CelNit, Firmament, Foguera, Tenda } from './acampadaview.ts';
import { CAMP, ESCOLA } from '../worlds/campescola.ts';
import type { Mode } from './modes.ts';
import type { Canco } from '../audio/musica.ts';
import type { Icona } from '../ui/icones.ts';
import { Boles, Davallada, NinotNeu, Neu } from './neu.ts';
import type { Opcions } from './kart.ts';
import { Escala, Gallines, Hort, QuadresCasa } from './bigues.ts';
import { Quadres } from '../engine/quadres.ts';
import { ArtUI } from '../ui/art.ts';
import { MusicaUI } from '../ui/musica.ts';
import { Pilot, type Point } from './pilot.ts';
import { SisterView, type Outfit } from './sister.ts';

interface Pet { id: string; nom: string; o: THREE.Group; x: number; y: number; z: number; yaw: number; saved: boolean; t: number; home: Point; bub: THREE.Mesh }
interface Flight { m: Mover; v: SisterView; from: THREE.Vector3; to: Point; t: number; len: number; then: (() => void) | null }

const QUI: readonly Qui[] = ['pap', 'mam', 'tio', 'tia', 'avi', 'iai'];
const pera = <T>(f: (q: Qui) => T) => Object.fromEntries(QUI.map((q) => [q, f(q)])) as Record<Qui, T>;
const present = (v: Papis) => v.aqui;
const running = (c: Challenge) => c.running;
const FULL = new THREE.Color('#ffffff');
const EMPTY = new THREE.Color('#8d8a94');
const QUIET: Command = { mx: 0, mz: 0, jump: false, hold: false };
const ARROWS = 9;
const V = new THREE.Vector3();
const RAINBOW = ['#f0484e', '#ff9a2e', '#ffd83d', '#52c46a', '#3fa7e8', '#8d6be0'];

/** A present with its ribbon, in one piece. */
function gift(color: string): THREE.BufferGeometry {
  const box = (w: number, h: number, d: number, y: number, c: string) => paint(new THREE.BoxGeometry(w, h, d).translate(0, y, 0), c, 0.4);
  const bow = (k: number) => paint(new THREE.TorusGeometry(0.17, 0.06, 8, 18).rotateZ(k * 0.5).translate(k * 0.18, 1.12, 0), '#fffaf2', 0.4);
  return merge([box(0.95, 0.72, 0.95, 0.36, color), box(1.06, 0.2, 1.06, 0.8, color), box(0.2, 0.925, 1.075, 0.462, '#fffaf2'), box(1.075, 0.925, 0.2, 0.462, '#fffaf2'), bow(1), bow(-1)]);
}

/** Pictures of the newest games in the list beside the map. */
const ICONA: Partial<Record<Goal['kind'], Icona>> = { melodia: 'nota', fulles: 'amic', vol: 'globus', russa: 'russa', cavallets: 'cavall', gols: 'pilota', equilibri: 'bola', xoc: 'auto', avio: 'avio', tirolina: 'tirolina', corda: 'corda', explora: 'lupa', escala: 'nota', hort: 'regadora', gallines: 'gallina', busseig: 'ulleres', foguera: 'foc', estels: 'estel', tenda: 'tenda', amagar: 'lupa', comba: 'comba', xarranca: 'xarranca' };
const NAU: Record<Nau, Icona> = { avioneta: 'avio', helicopter: 'helicopter', ala: 'ala' };

export class Game {
  readonly scene = new THREE.Scene();
  readonly renderer: THREE.WebGLRenderer;
  readonly cam: FollowCamera;
  readonly terrain = new Terrain();
  readonly world = new PhysicsWorld(this.terrain);
  readonly layout: Layout;
  readonly sky: Sky;
  readonly fx: Fx;
  readonly view: WorldView;
  readonly sea: THREE.Mesh;
  readonly movers: Record<Sis, Mover> = { mar: new Mover('mar'), mir: new Mover('mir') };
  readonly views: Record<Sis, SisterView>;
  readonly challenges: Challenge[];
  readonly quality: Quality;
  readonly merge = merge;
  active: Sis = 'mar';
  time = 0;
  playing = false;
  paused = true;
  race: (Challenge & { readonly target: Point | null }) | null = null;
  readonly neu: Neu;
  readonly mar: Mar;
  private readonly modes: Mode[];
  /** the one that is moving them now */
  private get mode(): Mode | null {
    for (const m of this.modes) if (m.ocupada) return m;
    return null;
  }
  /** Something else moves her: a kart, the skis, the chairlift. */
  get ocupada() {
    return this.karts.driving || !!this.mode;
  }
  readonly karts: Karts;
  /** swings, balls, pianos, the big wheel */
  readonly parc: Parc;
  readonly animals: Animals;
  /** the friends from school */
  readonly pati: Pati;
  readonly sorpreses: Sorpreses;
  pushing = false;
  palTarget: Point | null = null;
  tracked: string | null = null;
  readonly cmd: Command = { mx: 0, mz: 0, jump: false, hold: false };

  readonly ajuda = new Ajuda();
  readonly nav: Nav;
  readonly soap = new Bombolles();
  readonly mascota = new Mascota();
  private readonly mascotaView: MascotaView;
  private readonly mascotaBlob: THREE.Mesh;
  readonly papis: Papis;
  readonly tiets: Papis;
  readonly avis: Papis;
  /** the couples that visit: one at a time */
  readonly visites: readonly Papis[];
  readonly papiViews: Record<Qui, SisterView>;
  private readonly papiBlobs: Record<Qui, THREE.Mesh>;
  readonly cavalls: Cavalls;
  readonly cavallViews: Record<Sis, CavallView>;
  readonly bicis: Cavalls;
  readonly biciViews: Record<Sis, BiciView>;
  readonly golden = new Golden();
  private readonly goldenView: MascotaView;
  private readonly goldenBlob: THREE.Mesh;
  readonly tirolines: Tirolines;
  readonly classic: Classic;
  /** a hug with Papa or Mama */
  private hug = false;
  /** bytes of geometry on the GPU */
  readonly bytes: number;
  private way: Point[] = [];
  private wayT = 0;
  private wayTo = '';
  private readonly arrows: THREE.InstancedMesh;
  private arrowWho = '';
  private readonly gifts: { r: Regal; o: THREE.Mesh; y: number }[];
  private trailT = 0;
  private callT = 3;
  private stillT = 0;
  private pops = 0;
  private badges: { nom: string; color: string }[] = [];
  private badgeT = 0;
  /** the menu covers a picture that does not change: no need to draw it again */
  private frozen = false;
  private readonly tv = { x: 0, z: 0 };
  private readonly eye = { x: 0, y: 0, z: 0, h: 1, grounded: true, speed: 0, yaw: 0, vx: 0, vz: 0, follow: 1.15 };
  private readonly palCmd: Command = { mx: 0, mz: 0, jump: false, hold: false };
  private readonly pilot = new Pilot();
  private crumbs: Point[] = [];
  private palStuck = 0;
  private flights: Flight[] = [];
  private readonly coins: { p: Point; got: boolean; t: number }[];
  private readonly coinMesh: THREE.InstancedMesh;
  private readonly o3 = new THREE.Object3D();
  readonly pets: Pet[];
  private readonly blobs: Record<Sis, THREE.Mesh>;
  private readonly hooks: THREE.Group[] = [];
  private readonly rope: THREE.Mesh;
  cine = 0;
  private partyT = 0;
  zone: Zone = 'placa';
  private zoneT = 0;
  private outfit: Record<Sis, Outfit> = { mar: 'a', mir: 'a' };
  private cool = 0;
  private hudT = 0;
  private lastPrint = 0;
  private readonly ringFx: THREE.Mesh;
  private ringT = 9;
  private readonly fall: THREE.Group;
  private act: Action | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    readonly_: { assets: Assets; ui: UI; input: Input; audio: Audio; save: Save },
  ) {
    this.assets = readonly_.assets;
    this.ui = readonly_.ui;
    this.input = readonly_.input;
    this.audio = readonly_.audio;
    this.save = readonly_.save;

    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.quality = new Quality(r, this.save.data.set.qualitat);

    this.cam = new FollowCamera(innerWidth / innerHeight);
    this.cam.calm = this.save.data.set.tranquil || matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.sky = new Sky(this.scene, this.quality.shadow);
    this.scene.environment = this.sky.environment(r);
    this.scene.environmentIntensity = 0.6;
    this.layout = buildLayout(this.terrain, this.world);
    this.bassa = this.layout.piscines[0]!;
    const detail = detailTexture();
    this.view = new WorldView(this.assets, this.layout, this.terrain, this.world, detail, this.quality.grass);
    this.sea = makeSea(this.terrain, detail, this.sky);
    this.scene.add(this.view.group, this.sea);
    this.fall = makeFalls(detail);
    this.scene.add(this.fall);
    this.fx = new Fx(this.scene);

    this.views = { mar: new SisterView(this.assets, 'mar', this.view.toySkin), mir: new SisterView(this.assets, 'mir', this.view.toySkin) };
    this.blobs = { mar: this.fx.blob(), mir: this.fx.blob() };
    for (const s of ['mar', 'mir'] as const) {
      this.scene.add(this.views[s].root);
      this.movers[s].onEvent = (e, p, solid) => this.onMove(s, e, p, solid);
    }

    this.dolcos = new VistaCaramels(this, new Caramels(this.layout.dolcos));
    this.coins = this.layout.coins.map((p) => ({ p, got: false, t: 0 }));
    const coin = this.assets.get('llumeta').toy;
    this.coinMesh = new THREE.InstancedMesh(coin, this.view.toyMany, this.coins.length);
    this.coinMesh.frustumCulled = false;
    this.coinMesh.castShadow = false;
    this.scene.add(this.coinMesh);

    for (const h of this.layout.hooks) {
      const g = this.view.mesh('ganxo');
      g.position.set(h.x, h.y, h.z);
      this.scene.add(g);
      this.hooks.push(g);
    }
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6).translate(0, 0.5, 0).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff9a2e' }));
    this.rope.visible = false;
    this.scene.add(this.rope);

    this.ringFx = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.ringFx.visible = false;
    this.ringFx.renderOrder = 7;
    this.scene.add(this.ringFx);

    this.pets = this.layout.friends.map((f, i) => {
      const o = this.view.mesh(f.id);
      const a = 0.9 + (i / this.layout.friends.length) * 4.5;
      const saved = this.save.data.friends.includes(f.id);
      const home = { x: Math.sin(a) * 11.6, y: 4, z: Math.cos(a) * 11.6 };
      const bub = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 16), new THREE.MeshPhysicalMaterial({ color: '#bfefff', transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false }));
      bub.position.y = 0.6;
      bub.renderOrder = 6;
      o.add(bub);
      this.scene.add(o);
      const p: Pet = { id: f.id, nom: f.nom, o, x: f.x, y: f.y, z: f.z, yaw: f.yaw, saved, t: i, home, bub };
      if (saved) this.settle(p);
      return p;
    });

    this.mascotaView = new MascotaView(this.view);
    this.scene.add(this.mascotaView.group);
    this.mascotaBlob = this.fx.blob();
    this.mascotaBlob.visible = false;
    this.mascota.onFet = (f, x, y, z) => this.onMascota(f, x, y, z);
    this.papis = new Papis(this.layout.papis);
    this.tiets = new Papis(this.layout.tiets, 'tiets');
    this.avis = new Papis(this.layout.avis, 'avis');
    this.visites = [this.papis, this.tiets, this.avis];
    for (const v of this.visites) v.onFet = (f, p) => this.onVisita(v, f, p);
    const gran = (q: Qui) => new SisterView(this.assets, q, this.view.toySkin);
    this.papiViews = pera(gran);
    this.papiBlobs = pera(() => this.fx.blob());
    this.cavalls = new Cavalls(this.layout.quadres);
    this.cavallViews = { mar: new CavallView(this.view, 'mar'), mir: new CavallView(this.view, 'mir') };
    for (const s of QUI) {
      this.papiViews[s].root.visible = this.papiBlobs[s].visible = false;
      this.scene.add(this.papiViews[s].root);
    }
    this.bicis = new Cavalls(this.layout.bicis, RODES, [0.62, 0.95]);
    this.biciViews = { mar: new BiciView(this.view, 'mar'), mir: new BiciView(this.view, 'mir') };
    for (const s of ['mar', 'mir'] as const) this.scene.add(this.cavallViews[s].root, this.biciViews[s].root);
    this.goldenView = new MascotaView(this.view, ['golden']);
    this.goldenBlob = this.fx.blob();
    this.goldenBlob.visible = false;
    this.scene.add(this.goldenView.group);
    this.golden.onFet = (f) => this.onGolden(f);
    this.quadres = new QuadresCasa(this);
    this.secrets = new Secrets(this);
    this.soap.onPop = (x, y, z, r) => this.popped(x, y, z, r);
    this.scene.add(this.soap.mesh);
    // arrows on the ground, along the way to the star
    const ar = new THREE.Shape();
    for (const [i, [x, y]] of ([[0, 0.42], [0.46, -0.1], [0.46, -0.42], [0, 0.1], [-0.46, -0.42], [-0.46, -0.1]] as const).entries()) if (i) ar.lineTo(x, y); else ar.moveTo(x, y);
    this.arrows = new THREE.InstancedMesh(
      new THREE.ShapeGeometry(ar).rotateX(-Math.PI / 2).rotateY(Math.PI),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }),
      ARROWS,
    );
    this.arrows.frustumCulled = false;
    this.arrows.renderOrder = 4;
    this.arrows.count = 0;
    this.scene.add(this.arrows);

    this.gifts = REGALS.map((r) => {
      const y = this.world.support(r.x, r.z, 99).y;
      const o = new THREE.Mesh(gift(r.color), this.view.toy);
      o.castShadow = o.receiveShadow = true;
      o.position.set(r.x, y, r.z);
      this.scene.add(o);
      return { r, o, y };
    });

    this.entorn = new Entorn(this);
    this.karts = new Karts(this);
    this.neu = new Neu(this);
    this.mar = new Mar(this);
    this.parc = new Parc(this);
    this.animals = new Animals(this);
    this.pati = new Pati(this);
    this.sorpreses = new Sorpreses(this);
    this.tirolines = new Tirolines(this);
    this.classic = new Classic(this);
    this.modes = [this.neu, this.mar, this.parc, this.tirolines];
    this.challenges = this.layout.goals.map((g) => this.repte(g));
    this.modes.push(...this.challenges.filter((c) => c instanceof Minigolf || c instanceof Viatge));
    const fulles = this.challenges.find((c) => c instanceof Fulles);
    this.parc.onMunt = (i) => fulles?.remena(i);
    this.nav = new Nav(this.layout, this.terrain, this.world);
    this.blocs = this.layout.blocs.map((q) => ({ s: q.solid, que: q.que, full: true, k: 0 }));
    this.active = this.save.data.sis;
    for (const c of this.challenges) c.sync();
    this.guarneix();
    this.soap.amount = this.save.data.regals.includes('bombolles') ? 28 : 12;
    this.quality.saving = this.save.data.set.estalvi;
    this.bytes = pack(this.scene, [...this.views.mar.geometries, ...this.views.mir.geometries, ...QUI.flatMap((q) => this.papiViews[q].geometries), ...this.pati.geometries], [...this.assets.map.values()].flatMap((a) => (a.glow ? [a.toy, a.low, a.glow] : [a.toy, a.low])));
    const s = this.layout.spawn;
    this.me.place(s.x + 0.6, s.y, s.z, 0);
    this.pal.place(s.x - 0.6, s.y, s.z, 0);
    this.input.onMode = (m) => this.ui.mode(m);
    this.input.onTap = (x, y) => void this.soap.tap(x, y, innerWidth, innerHeight, this.cam.cam);
    this.resize();
  }
  readonly assets: Assets;
  readonly ui: UI;
  readonly input: Input;
  readonly audio: Audio;
  readonly save: Save;

  get me() { return this.movers[this.active]; }
  get pal() { return this.movers[other(this.active)]; }
  get saved() { return this.save.data.friends.length; }

  resize() {
    this.frozen = false;
    const c = this.cam.cam;
    c.aspect = innerWidth / innerHeight;
    // keep a comfortable horizontal field in portrait
    this.cam.fov = c.fov = c.aspect < 1 ? 66 : 52;
    c.updateProjectionMatrix();
    this.quality.resize(innerWidth, innerHeight);
    this.fx.uScale.value = this.renderer.domElement.height / (2 * Math.tan((c.fov * Math.PI) / 360));
  }

  /** Faces and whole bodies again, after changing clothes. */
  retrats(que: readonly ('' | 'Cos')[] = ['', 'Cos'], qui: readonly Sis[] = ['mar', 'mir'], size = 192, gir = 0.32) {
    return this.portraits([], size, qui, que, gir);
  }
  /** Small pictures of the real models for the interface. */
  portraits(names: string[], size = 192, qui: readonly Sis[] = ['mar', 'mir'], que: readonly ('' | 'Cos')[] = ['', 'Cos'], gir = 0.32): Record<string, string> {
    const r = this.renderer;
    const out: Record<string, string> = {};
    const s = new THREE.Scene();
    s.environment = this.scene.environment;
    const sun = new THREE.DirectionalLight('#fff4e0', 2.6);
    sun.position.set(2, 3, 4);
    s.add(sun, new THREE.HemisphereLight('#ffffff', '#c8d4e8', 1.1));
    const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 200);
    const sh = r.shadowMap.enabled;
    r.shadowMap.enabled = false;
    r.setPixelRatio(1);
    r.setSize(size, size, false);
    r.setClearColor(0x000000, 0);
    const shot = (o: THREE.Object3D, key: string, box: THREE.Box3, az: number, el: number, fill: number) => {
      s.add(o);
      const c = box.getCenter(new THREE.Vector3());
      const rad = box.getBoundingSphere(new THREE.Sphere()).radius * fill;
      const d = rad / Math.sin((12 * Math.PI) / 180);
      cam.position.set(c.x + Math.sin(az) * Math.cos(el) * d, c.y + Math.sin(el) * d, c.z + Math.cos(az) * Math.cos(el) * d);
      cam.lookAt(c);
      r.setClearColor(0x000000, 0);
      r.clear();
      r.render(s, cam);
      out[key] = r.domElement.toDataURL('image/png');
      s.remove(o);
    };
    for (const k of qui) {
      const v = this.views[k];
      const parent = v.root.parent;
      const lloc = v.root.position.clone();
      const yaw = v.root.rotation.y;
      v.update(this.movers[k], 0.001);
      v.root.position.set(0, 0, 0);
      v.root.rotation.y = 0;
      v.root.updateMatrixWorld(true);
      const y = k === 'mar' ? 0.84 : 1.175;
      // room for the hats
      const alt = this.save.de(k).posat.cap ? 0.1 : 0;
      if (que.includes('')) shot(v.root, k, new THREE.Box3(new THREE.Vector3(-0.2, y - 0.2, -0.2), new THREE.Vector3(0.2, y + 0.2 + alt, 0.2)), 0.25, 0.08, k === 'mar' ? 0.98 : 1.0);
      const full = new THREE.Box3(new THREE.Vector3(-0.3, 0, -0.2), new THREE.Vector3(0.3, k === 'mar' ? 1.12 : 1.47, 0.2));
      if (size > 200) full.max.y += 0.24;
      if (que.includes('Cos')) shot(v.root, `${k}Cos`, full, gir, 0.1, 0.98);
      v.root.position.copy(lloc);
      v.root.rotation.y = yaw;
      parent?.add(v.root);
    }
    if (names.length) for (const p of this.visites) for (const q of [p.ell, p.ella]) {
      const k = q.qui;
      const v = this.papiViews[k];
      const parent = v.root.parent;
      const seen = v.root.visible;
      v.root.visible = true;
      v.update(q, 0.001);
      v.root.position.set(0, 0, 0);
      v.root.rotation.y = 0;
      v.root.updateMatrixWorld(true);
      const y = { pap: 1.44, mam: 1.35, tio: 1.45, tia: 1.34, avi: 1.4, iai: 1.27 }[k];
      shot(v.root, k, new THREE.Box3(new THREE.Vector3(-0.2, y - 0.2, -0.2), new THREE.Vector3(0.2, y + 0.2, 0.2)), 0.25, 0.08, 1.02);
      v.root.visible = seen;
      parent?.add(v.root);
    }
    for (const n of names) {
      const g = this.view.mesh(n);
      shot(g, n === 'tio' ? 'cagatio' : n, new THREE.Box3().setFromObject(g), n === 'cabana' ? 0.5 : 0.45, 0.22, 0.92);
    }
    r.shadowMap.enabled = sh;
    this.quality.apply();
    this.resize();
    return out;
  }

  say(text: string, ms = 2600) {
    this.ui.toast(text, ms);
  }

  // ------------------------------------------------------------------ flow
  start(sis: Sis) {
    this.active = sis;
    this.canviaNena();
    this.save.write();
    this.playing = true;
    this.paused = false;
    this.input.reset();
    this.input.enabled = true;
    this.crumbs = [];
    // go on from the last place, not always from the square
    const stop = this.save.data.lloc !== 'placa' && this.layout.stops.find((q) => q.id === this.save.data.lloc);
    if (stop) {
      this.land(stop);
      this.zone = stop.zone;
      this.sky.set(stop.zone);
      this.audio.setZone(stop.zone);
      this.wear(this.roba());
      this.ui.zone(stop.nom);
    }
    const b = this.me.body;
    if (!stop) this.cam.snap(b.x, b.y, b.z, 0);
    this.ui.drive('');
    this.ui.sister(sis);
    this.views.mar.ghost = sis === 'mar';
    this.views.mir.ghost = sis === 'mir';
    this.autoTrack();
    this.refreshHud();
    this.views.mar.mood = this.views.mir.mood = 'normal';
    if (!this.save.data.seen.includes('inici')) {
      this.save.data.seen.push('inici');
      this.save.write();
      this.say('Hola! Recull deu llumetes a la plaça', 4000);
      const touch = this.input.mode === 'touch';
      this.tips = [
        { t: 4.6, text: touch ? 'Mou el dit a l’esquerra per caminar' : 'Camina amb les fletxes' },
        { t: 5, text: sis === 'mar' ? 'Mantén premut el salt per flotar dins la bombolla' : 'Salta dues vegades i mantén premut per planar' },
        { t: 6, text: touch ? 'Toca la cara de la teva germana per canviar' : 'Prem la Q per canviar de germana' },
      ];
    }
  }
  private tips: { t: number; text: string }[] = [];
  setPaused(p: boolean) {
    this.paused = p;
    // books, cards and tiles have a quiet song
    if (p && this.ui.panel.matches('.taula')) this.audio.posa('taula');
    this.frozen = false;
    this.input.enabled = !p;
    this.input.reset();
  }

  swap(force = false) {
    if (this.ocupada) return;
    this.superT = 0;
    if (this.race && !force) {
      this.ui.toast('Primer acabem la cursa', 1400);
      return;
    }
    if (this.flights.some((f) => f.m === this.me || f.m === this.pal)) this.finishFlights();
    if (this.me.hook) return;
    this.active = other(this.active);
    this.canviaNena();
    this.crumbs = [];
    this.palStuck = 0;
    this.me.frozen = false;
    this.me.boost = 1;
    const b = this.me.body;
    this.audio.play('canvi');
    this.fx.burst(b.x, b.y + 0.7, b.z, { n: 16, color: [WHO_COLOR[this.active], '#ffffff'], kind: 1, size: 0.2, speed: 3, up: 3 });
    this.ui.sister(this.active);
    this.views.mar.ghost = this.active === 'mar';
    this.views.mir.ghost = this.active === 'mir';
    const t = this.challenges.find((c) => c.g.id === this.tracked);
    if (!t || t.done || (t.g.who !== 'tots' && t.g.who !== this.active)) this.autoTrack();
  }

  /** Each sister has her own stars and sparks: the world shows what the one who plays has done. */
  private canviaNena() {
    this.save.data.sis = this.active;
    for (const c of this.challenges) c.sync();
    this.soap.amount = this.save.data.regals.includes('bombolles') ? 28 : 12;
    this.refreshHud();
  }
  /** What they have bought and wear. */
  guarneix() {
    for (const s of ['mar', 'mir'] as const) this.views[s].guarneix(this.save.de(s).posat, (k) => this.view.mesh(`v_${k}`));
  }
  /** Her picture with something on that may not be hers yet. Null: as she is. */
  emprova(p: Peca | null): string {
    const s = this.active;
    const posat = { ...this.save.de(s).posat };
    if (p && p.lloc !== 'rastre') posat[p.lloc] = clau(p);
    this.views[s].guarneix(posat, (k) => this.view.mesh(`v_${k}`));
    const o = this.retrats(['Cos'], [s], 640, p?.lloc === 'esquena' ? 2.7 : 0.32)[`${s}Cos`]!;
    this.guarneix();
    return o;
  }
  /** Follow a star picked in the album, switching sister when it needs the other one. */
  guide(id: string, sis: Sis = this.active) {
    const c = this.challenges.find((q) => q.g.id === id);
    if (!c) return;
    if ((c.g.who === 'tots' ? sis : c.g.who) !== this.active) this.swap();
    this.guided = c.done;
    this.tracked = id;
    this.picked = true;
  }
  private guided = false;
  private picked = false;

  autoTrack() {
    this.guided = this.picked = false;
    const b = this.me.body;
    let best: Challenge | null = null;
    let bd = 1e9;
    for (const c of this.challenges) {
      if (c.done || (c.g.who !== 'tots' && c.g.who !== this.active)) continue;
      if (c.g.kind === 'arc' && this.save.nStars < c.g.need) continue;
      const d = hyp(c.g.at.x - b.x, c.g.at.z - b.z) + (c.g.id === 'benvinguda' && this.zone === 'placa' ? -100 : 0);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    this.tracked = best?.g.id ?? null;
  }

  award(c: Challenge, medal: 'or' | 'plata' | 'bronze' | 'si', race?: { t: number; rec: boolean }) {
    const first = !c.done;
    const abans = this.save.nStars;
    this.ajuda.win(this.active);
    const rank = { si: 0, bronze: 1, plata: 2, or: 3 };
    // the gate of the sisters is opened by the two of them
    for (const s of c.g.kind === 'germanes' ? (['mar', 'mir'] as const) : [c.qui]) {
      const { stars } = this.save.de(s);
      const prev = stars[c.g.id];
      if (!prev || rank[medal] > rank[prev]) stars[c.g.id] = medal;
    }
    c.markDone();
    this.save.write();
    this.audio.play('estrella');
    this.cine = 2.7;
    this.me.frozen = true;
    this.palTarget = null;
    const b = this.me.body;
    this.views.mar.mood = this.views.mir.mood = 'festa';
    this.fx.burst(b.x, b.y + 1.6, b.z, { n: 46, color: ['#ff7fb2', '#ffd83d', '#49c3dc', '#8d6be0', '#52c46a'], kind: 2, size: 0.17, speed: 4, up: 6, life: 1.7, gravity: 6 });
    this.ui.star(c.g.nom, medal, first, race);
    this.autoTrack();
    this.refreshHud();
    this.check();
    const arc = this.challenges.find((q) => q.g.kind === 'arc')!;
    const { need } = arc.g as { need: number };
    if (c.qui !== this.active) this.badgeT = Math.max(this.badgeT, 3.1);
    if (!arc.done && abans < need && this.save.nStars >= need) setTimeout(() => this.say('El gran arc de la plaça s’ha obert!', 4000), 3200);
  }

  /** Lifts the camera for a moment so that the whole puzzle can be seen. */
  overview() {
    this.look = 1.6;
  }
  private look = 0;
  private focus = { x: 0, z: 0 };
  /** Back to looking at her at once, after a cut. */
  enfoca() {
    this.focus.x = this.focus.z = 0;
  }

  quiz(c: Challenge) {
    const z = c.g.zone as Exclude<Zone, 'placa' | 'andorra' | 'bigues'>;
    const mar = this.active === 'mar';
    this.setPaused(true);
    this.ui.quiz({
      sis: this.active,
      bank: (mar ? MARTINA : MIREIA)[z],
      n: mar ? 3 : 4,
      done: (ok) => {
        this.setPaused(false);
        if (ok) this.award(c, 'si');
      },
    });
  }

  readonly secrets: Secrets;
  /** A hidden surprise found for the first time. */
  secret(id: SecretId) {
    const l = this.save.data.secrets;
    if (l.includes(id)) return;
    l.push(id);
    this.save.write();
    this.audio.play('estrella');
    this.ui.big('Secret descobert!', `${SECRETS.find((q) => q.id === id)!.nom} · ${l.length} de ${SECRETS.length}`);
    this.check();
  }
  /** Sparks as a present. */
  regala(n: number) {
    this.save.guanya(n);
    this.save.write();
    this.refreshHud();
  }
  private taules: Taules | null = null;
  private musicaUI: MusicaUI | null = null;
  private artUI: ArtUI | null = null;
  private readonly quadres: QuadresCasa;
  jugaTaula(c: Taula) {
    const { que } = c.g;
    this.setPaused(true);
    const sis = this.active;
    const cfg = {
      sis,
      done: (m: 'or' | 'plata' | 'bronze' | 'si' | null) => {
        this.setPaused(false);
        this.audio.calla = false;
        if (m) this.award(c, m);
      },
    };
    if (que === 'piano' || que === 'ritmes') return (this.musicaUI ??= new MusicaUI(this.ui))[que](cfg);
    if (que === 'estrelles' || que === 'pintura') {
      this.artUI ??= new ArtUI(this.ui);
      this.artUI.penja = (s, img) => {
        Quadres.desa(s, img);
        this.quadres.posa(s, img);
      };
      return this.artUI[que](cfg);
    }
    const t = (this.taules ??= new Taules(this.ui));
    if (que === 'busca') t.busca(cfg, LAMINES, (id) => dibuixa(this, id, sis));
    else t[que](cfg);
  }

  party(c: Challenge) {
    const first = !c.done;
    this.baixa(true);
    this.partyT = 11;
    this.cine = 11;
    this.me.frozen = true;
    this.me.place(0.6, 4, -6.2, 0);
    this.pal.place(-0.6, 4, -6.2, 0);
    this.views.mar.mood = this.views.mir.mood = 'festa';
    this.audio.play('festa');
    if (first) {
      for (const s of ['mar', 'mir'] as const) this.save.de(s).stars[c.g.id] = 'si';
      c.markDone();
      this.save.write();
    }
    this.ui.big('Visca les Lopez Sisters!', `${this.save.nStars} estrelles i ${this.saved} amics`);
    this.refreshHud();
  }

  get voltes() {
    return this.challenges.filter((c): c is Volta => c instanceof Volta);
  }
  /** Circuit and options of a race, all in one page. */
  openRaces(id?: string) {
    if (this.cine) return;
    const l = this.voltes;
    const d = this.save.data;
    this.ui.cursa(
      {
        sis: this.active,
        o: d.cursa[this.active],
        tria: id ?? l.find((c) => !c.done)?.g.id ?? l[0]!.g.id,
        pistes: l.map((c) => ({ id: c.g.id, nom: c.g.nom, feta: c.done, volta: d.best[`volta:${c.g.id}`] ?? 0, len: c.g.road.len, x: c.g.road.x, z: c.g.road.z })),
        crono: (q, v) => d.best[`crono:${q}:${v}`] ?? 0,
      },
      (q, o) => {
        d.cursa[this.active] = o;
        this.save.write();
        this.race?.abort();
        if (o.mode === 'copa') this.copa(o, q);
        else l.find((c) => c.g.id === q)!.start(o);
      },
    );
  }
  /** The three circuits in a row, beginning with one of them. */
  copa(o: Opcions, id?: string) {
    this.karts.copa = { i: 0, punts: {}, rivals: [], o };
    const l = this.voltes;
    (l.find((c) => c.g.id === id) ?? l[0]!).start(o);
  }
  /** The whole world from above, drawn the first time it is asked for. */
  openMap() {
    if (this.cine) return;
    this.mapImg ||= pinta().toDataURL('image/jpeg', 0.88);
    const { stops } = this.layout;
    const llocs = stops.map((s) => ({ ...s, zone: zoneAt(s.x, s.z) }));
    const spots: Parada[] = [...stops, ...this.challenges.filter((c): c is Volta => c instanceof Volta).map((c) => c.spot)];
    const fetes: Record<string, [number, number]> = {};
    for (const q of this.layout.goals) {
      const n = (fetes[q.kind === 'kart' ? q.id : llocDe(q.at, q.zone, llocs).id] ??= [0, 0]);
      n[0] += this.feta(q) ? 1 : 0;
      n[1]++;
    }
    const b = this.karts.mine?.body ?? this.me.body;
    this.ui.mon(
      {
        img: this.mapImg,
        ratio: RAO,
        marques: spots.map((s) => {
          const l = LLOCS[s.id]!;
          const p = aPunt(l.geo);
          return { id: s.id, nom: s.nom, x: l.pin[0], y: l.pin[1], px: p.x, py: p.y, petit: !stops.some((q) => q.id === s.id), fetes: fetes[s.id] ?? [0, 0] };
        }),
        jo: { ...situa(b, stops), sis: this.active },
        jocs: this.jocs(),
      },
      (id) => this.travel(spots.find((s) => s.id === id)!),
      (id) => this.juga(id),
    );
  }
  private repte(g: Goal): Challenge {
    switch (g.kind) {
      case 'kart': return new Volta(this, g);
      case 'baixada': return new Davallada(this, g);
      case 'ninot': return new NinotNeu(this, g);
      case 'boles': return new Boles(this, g);
      case 'aigua': return new AlMar(this, g);
      case 'torres': return new CastellSorra(this, g);
      case 'golf': return new Minigolf(this, g);
      case 'taula': return new Taula(this, g);
      case 'russa': return new Russa(this, g);
      case 'cavallets': return new Cavallets(this, g);
      case 'vol': return new Globus(this, g);
      case 'gols': return new Gols(this, g);
      case 'equilibri': return new Equilibri(this, g);
      case 'melodia': return new Melodia(this, g);
      case 'fulles': return new Fulles(this, g);
      case 'xoc': return new AutosXoc(this, g);
      case 'avio': return new Avio(this, g);
      case 'tirolina': return new GranTirolina(this, g);
      case 'corda': return new CordaFluixa(this, g);
      case 'explora': return new Explora(this, g);
      case 'escala': return new Escala(this, g);
      case 'hort': return new Hort(this, g);
      case 'gallines': return new Gallines(this, g);
      case 'busseig': return new Busseig(this, g);
      case 'aeri': return new Vols(this, g);
      case 'foguera': return new Foguera(this, g);
      case 'estels': return new CelNit(this, g);
      case 'tenda': return new Tenda(this, g);
      case 'amagar': return new FetIAmagar(this, g);
      case 'comba': return new SaltaCorda(this, g);
      case 'xarranca': return new SaltaXarranca(this, g);
      default: return makeChallenge(this, g);
    }
  }
  private feta(g: Goal) {
    return !!this.save.de(g.who === 'tots' ? this.active : g.who).stars[g.id];
  }
  /** Everything there is to play, for the list beside the map. */
  private jocs(): Joc[] {
    const l: Joc[] = this.layout.goals.map((g) => ({
      id: g.id, nom: g.nom, grup: grup(g), who: g.who, feta: this.feta(g),
      icona: g.kind === 'kart' ? 'kart' : g.kind === 'cursa' ? (g.munta ?? 'bandera') : g.kind === 'quiz' ? 'pregunta' : g.kind === 'punt' ? 'cim' : g.kind === 'monedes' ? 'llumeta' : g.kind === 'arc' ? 'arc' : g.kind === 'flors' ? 'llum' : g.kind === 'germanes' ? 'cor' : g.kind === 'baixada' ? g.estil : g.kind === 'ninot' || g.kind === 'boles' ? 'floc' : g.kind === 'aigua' ? (g.amarra.que === 'barca' ? 'barca' : 'rem') : g.kind === 'torres' ? 'galleda' : g.kind === 'golf' ? 'golf' : g.kind === 'aeri' ? NAU[g.que] : g.kind === 'taula' ? TAULA[g.que].icon : (ICONA[g.kind] ?? 'tauler'),
    }));
    l.push({ id: 'passeig', nom: 'Passeig a cavall i en poni', grup: 'motor', who: 'tots', feta: false, icona: 'cavall' });
    l.push({ id: 'passeigGarrotxa', nom: 'A cavall per la Garrotxa', grup: 'motor', who: 'tots', feta: false, icona: 'cavall' });
    l.push({ id: 'passeigBici', nom: 'Passeig amb bici per la Garrotxa', grup: 'motor', who: 'tots', feta: false, icona: 'bici' });
    l.push({ id: 'passeigTaula', nom: 'Passeig amb la taula de rem', grup: 'mar', who: 'tots', feta: false, icona: 'rem' });
    l.push({ id: 'passeigBarca', nom: 'Passeig en barca', grup: 'mar', who: 'tots', feta: false, icona: 'barca' });
    l.push({ id: 'sinia', nom: 'La sínia', grup: 'fira', who: 'tots', feta: false, icona: 'sinia' });
    l.push({ id: 'passeigGlobus', nom: 'Passeig amb globus', grup: 'aire', who: 'tots', feta: false, icona: 'globus' });
    l.push({ id: 'lliure-avioneta', nom: 'Passeig en avioneta', grup: 'aire', who: 'tots', feta: false, icona: 'avio' });
    l.push({ id: 'lliure-helicopter', nom: 'Passeig en helicòpter', grup: 'aire', who: 'tots', feta: false, icona: 'helicopter' });
    l.push({ id: 'lliure-ala', nom: 'Passeig en ala delta', grup: 'aire', who: 'tots', feta: false, icona: 'ala' });
    return l;
  }
  /** Straight to an activity: a race starts, for the rest they appear beside it with the arrows on. */
  juga(id: string) {
    const c = this.challenges.find((q) => q.g.id === id);
    if (c instanceof Volta) {
      this.openRaces(id);
      return;
    }
    if (id.startsWith('lliure-')) {
      const v = this.challenges.find((q): q is Vols => q instanceof Vols && `lliure-${q.g.que}` === id)!;
      this.travel(alRepte(v.g, this.world), () => v.start(true));
      return;
    }
    if (id === 'passeigTaula' || id === 'passeigBarca') {
      const a = this.layout.amarres.find((q) => q.que === (id === 'passeigBarca' ? 'barca' : 'taula'))!;
      this.travel(arribada({ id, nom: '' }, a.at, { ...a.nau, y: 0 }, this.world), () => this.mar.puja(a, null));
      return;
    }
    if (id === 'sinia' || id === 'passeigGlobus') {
      const { roda, globus } = this.layout.fira;
      const p = id === 'sinia' ? { ...roda, z: roda.z + 4 } : globus;
      const vol = this.challenges.find((q) => q instanceof Globus)!;
      this.travel(arribada({ id, nom: '' }, p, id === 'sinia' ? roda : globus, this.world), () => (id === 'sinia' ? this.parc.pujaRoda() : vol.start(true)));
      return;
    }
    if (!c) {
      const bici = id === 'passeigBici';
      const q = bici ? this.layout.bicis[0]! : id === 'passeigGarrotxa' ? this.layout.quadres.find((k) => k.x < -101)! : this.layout.quadres[0]!;
      this.travel(arribada({ id, nom: '' }, q, q, this.world), () => {
        // they have to be at this rail, wherever they were left
        const l = bici ? this.bicis : this.cavalls;
        l.torna();
        l.update(this.world, this.me.body, this.movers);
        this.munta(bici ? 'bici' : 'cavall');
      });
      return;
    }
    // the race from the top of the tower: first the tower has to be climbed
    const g = id === 'vent' && !this.save.de('mir').stars.torre ? this.challenges.find((q) => q.g.id === 'torre')!.g : c.g;
    this.travel(alRepte(g, this.world), () => {
      if (g.who !== 'tots' && this.active !== g.who) this.swap(true);
      this.guide(g.id);
      if (g.kind === 'cursa' && g.munta) {
        // the horse and the pony come along
        for (const k of ['mar', 'mir'] as const) {
          const m = this.movers[k];
          Object.assign((g.munta === 'bici' ? this.bicis : this.cavalls)[k], { x: m.body.x, y: m.body.y, z: m.body.z, yaw: m.yaw, speed: 0 });
        }
        this.munta(g.munta);
      }
    });
  }
  private mapImg = '';
  settleFlights() {
    this.finishFlights();
    this.crumbs = [];
  }

  travel(s: Parada, then?: () => void) {
    this.audio.play('motor');
    this.ui.fade(() => {
      this.karts.dismount();
      this.race?.abort();
      for (const q of this.modes) q.baixa();
      this.baixa(true);
      this.finishFlights();
      this.land(s);
      this.crumbs = [];
      this.zoneT = 9;
      then?.();
    });
  }
  /** Both sisters beside the van of a place. */
  land(s: Parada) {
    this.baixa(true);
    const y = this.world.support(s.out.x, s.out.z, s.y + 1).y;
    const mira = (s as Partial<Stop>).mira;
    const face = mira ? Math.atan2(mira.x - s.out.x, mira.z - s.out.z) : Math.atan2(s.out.x - s.x, s.out.z - s.z);
    this.me.place(s.out.x, y, s.out.z, face);
    this.pal.place(s.out.x + Math.cos(face) * 1.1, y, s.out.z - Math.sin(face) * 1.1, face);
    // behind her, or a bit to one side when the van would fill the picture
    let yaw = face + Math.PI;
    let best = 0;
    for (const k of [0, 0.5, -0.5, 0.9, -0.9, 1.3, -1.3]) {
      const a = face + Math.PI + k;
      const l = this.world.clear(s.out.x, y + 1.1, s.out.z, Math.sin(a) * 0.95, 0.3, Math.cos(a) * 0.95, 6.5, 0.24);
      if (l > best + 0.5) {
        best = l;
        yaw = a;
      }
    }
    this.cam.snap(s.out.x, y, s.out.z, yaw);
    this.soap.clear();
    this.mascota.treu(false);
    for (const v of this.visites) v.treu(false);
  }

  refreshHud() {
    const meves = seves(this.layout.goals, this.active);
    this.ui.counts(meves.filter((g) => this.save.data.stars[g.id]).length, meves.length, this.save.data.coins, this.saved, this.pets.length);
  }

  // ------------------------------------------------------------------ events
  private onMove(s: Sis, e: MoveEvent, p: number, solid: Solid | null) {
    const surf = solid?.surf ?? null;
    const b = this.movers[s].body;
    const v = this.views[s];
    const mine = s === this.active;
    const sound = mine && this.playing;
    const under = surf ?? this.surface(b.x, b.y, b.z);
    const dust = under === 'sorra' ? '#f0d49a' : under === 'neu' ? '#ffffff' : under === 'nuvol' ? '#ffffff' : '#e8dcc4';
    if (e === 'cop') {
      if (solid?.tag === 'bloc') this.hitBloc(solid, sound);
      else if (sound && !solid?.oneWay) this.audio.play('terra', 0.4);
    } else if (e === 'gira') {
      if (sound) this.audio.play('plana');
    } else if (e === 'frena') {
      const a = this.movers[s].yaw;
      if (sound) this.audio.play(under === 'neu' || under === 'sorra' ? 'pasSorra' : 'empeny', 0, 0, 0.8);
      this.fx.burst(b.x + Math.sin(a) * 0.3, b.y + 0.05, b.z + Math.cos(a) * 0.3, { n: 9, color: dust, speed: 1.5, up: 0.9, size: 0.24, life: 0.5, spread: 0.18 });
    } else if (e === 'picat') {
      v.bump(1);
      this.entorn.sacseja(b.x, b.y, b.z, 3.2);
      if (sound) this.audio.play('picat');
      if (mine) {
        this.cam.shake(0.9);
        this.pulse('#ffffff', b.x, b.y, b.z);
        this.soap.burst(b.x, b.y + 0.8, b.z, 4);
        for (const q of this.blocs) if (hyp(q.s.x - b.x, q.s.z - b.z) < 2.4 && Math.abs(b.y - q.s.y1) < 3.4) this.hitBloc(q.s, sound);
      }
      this.fx.burst(b.x, b.y + 0.08, b.z, { n: 22, color: [dust, '#ffffff'], speed: 4.6, up: 1, size: 0.3, life: 0.5, flat: true });
      this.fx.burst(b.x, b.y + 0.3, b.z, { n: 10, color: '#ffe27a', kind: 1, speed: 3.4, up: 3, size: 0.22, life: 0.6 });
    } else if (e === 'jump') {
      v.stretch();
      if (sound) this.audio.play('salt', s === 'mir' ? 1 : 0);
      if (sound && this.cavalls.muntat && Math.random() < 0.3) this.audio.play('renill', s === 'mar' ? 1 : 0, 0, 0.7);
      this.fx.burst(b.x, b.y + 0.05, b.z, { n: 5, color: dust, speed: 1.4, up: 0.8, size: 0.22, life: 0.4, flat: true });
    } else if (e === 'double') {
      v.stretch();
      if (sound) this.audio.play('doble');
      this.fx.burst(b.x, b.y, b.z, { n: 12, color: ['#ffffff', '#bfe9ff'], speed: 2.4, up: 0.4, size: 0.2, gravity: 0, flat: true });
    } else if (e === 'land') {
      v.bump(p);
      if (sound) this.audio.play('terra', p);
      if (p > 0.2) this.fx.burst(b.x, b.y + 0.05, b.z, { n: Math.round(4 + p * 10), color: dust, speed: 2.2, up: 0.9, size: 0.26, life: 0.5, flat: true });
      if (mine && p > 0.9) this.cam.shake(0.6);
      if (mine && p > 0.25 && this.dolcos.r.que === 'geganta') {
        // a giant makes the ground shake, and the trees around her
        this.cam.shake(0.8);
        if (sound) this.audio.play('xoc', 1);
        this.pulse('#ffe7b0', b.x, b.y + 0.05, b.z);
        this.entorn.sacseja(b.x, b.y, b.z, 5);
        this.fx.burst(b.x, b.y + 0.05, b.z, { n: 26, color: dust, speed: 5, up: 1.4, size: 0.4, life: 0.7, flat: true });
      }
    } else if (e === 'bounce') {
      v.bump(1);
      if (sound) this.audio.play('bolet');
      this.fx.burst(b.x, b.y, b.z, { n: 14, color: ['#ff6b6b', '#ffffff'], speed: 2.5, up: 2.5, size: 0.2 });
    } else if (e === 'float') {
      if (sound) this.audio.play(s === 'mar' ? 'bombolla' : 'plana');
    } else if (e === 'ledge') {
      v.stretch();
      if (sound) this.audio.play('salt', 1);
      this.fx.burst(b.x, b.y + 0.1, b.z, { n: 6, color: ['#ffffff', '#ffe27a'], kind: 1, speed: 1.2, up: 1.6, size: 0.18, life: 0.5 });
    } else if (e === 'splash') {
      if (sound) this.audio.play('esquitx');
      if (mine) this.pulse('#ffffff', b.x, 0, b.z);
      this.fx.burst(b.x, 0.1, b.z, { n: 26, color: ['#ffffff', '#b7f1f5'], speed: 2.6, up: 4.5, size: 0.2, gravity: 12 });
    } else if (e === 'step') {
      if (this.moll && mine) {
        this.fx.burst(b.x, this.bassa.y, b.z, { n: 7, color: ['#ffffff', '#b7f1f5'], speed: 1.4, up: 2.6, size: 0.16, gravity: 11, life: 0.5 });
        if (sound) this.audio.play('esquitx', 0, 0, 0.35);
        return;
      }
      if (b.swimming) {
        this.fx.burst(b.x, 0.02, b.z, { n: 4, color: '#ffffff', speed: 0.8, up: 0.8, size: 0.24, life: 0.6 });
        return;
      }
      if (this.muntades) {
        if (this.bicis.muntat) return;
        if (sound) this.audio.play('casc', s === 'mar' ? 0 : 1, 0, under === 'sorra' || under === 'neu' ? 0.5 : 1);
        this.fx.burst(b.x, b.y + 0.05, b.z, { n: 3, color: dust, speed: 1, up: 0.9, size: 0.24, life: 0.5 });
        return;
      }
      if (sound) this.audio.play(under === 'fusta' ? 'pasFusta' : under === 'sorra' || under === 'neu' ? 'pasSorra' : 'pas');
      if (under === 'sorra' || under === 'neu') {
        const y = this.movers[s].yaw;
        this.lastPrint = -this.lastPrint || 1;
        this.fx.footprint(b.x + Math.cos(y) * 0.07 * this.lastPrint, b.y, b.z - Math.sin(y) * 0.07 * this.lastPrint, y);
      }
      if (!surf) this.entorn.pas(b.x, b.y, b.z, this.movers[s].speed, this.movers[s].yaw);
      if (this.movers[s].speed > 4.4) this.fx.burst(b.x, b.y + 0.05, b.z, { n: 2, color: dust, speed: 0.7, up: 0.7, size: 0.18, life: 0.4 });
    }
  }
  // ------------------------------------------------------------------ surprise blocks
  private readonly blocs: { s: Solid; que: Sorpresa; full: boolean; k: number }[];
  private superT = 0;
  readonly dolcos: VistaCaramels;
  private hitBloc(s: Solid, sound: boolean) {
    const q = this.blocs.find((x) => x.s === s);
    if (!q || q.k > 0) return;
    q.k = 1;
    if (!q.full) {
      if (sound) this.audio.play('terra', 0.6);
      return;
    }
    q.full = false;
    this.audio.play('bloc');
    const y = s.y1 + 0.5;
    this.fx.burst(s.x, y, s.z, { n: 22, color: ['#ffe27a', '#ffffff', '#ff9a2e'], kind: 1, size: 0.26, speed: 3, up: 4.5, life: 0.9, gravity: 8 });
    if (q.que === 'llumetes') {
      this.save.guanya(5);
      this.ui.toast('Cinc llumetes!', 1400);
    } else if (q.que === 'bombolles') {
      this.save.guanya(2);
      this.soap.party(s.x, y, s.z);
      this.ui.toast('Bombolles! Peta-les totes', 1600);
    } else {
      this.superT = 9;
      this.ui.toast('Sabates màgiques: corres molt!', 1800);
    }
    this.refreshHud();
  }
  private updateBlocs(dt: number, t: number) {
    const b = this.me.body;
    const m = this.view.blocs;
    this.blocs.forEach((q, i) => {
      q.k = Math.max(0, q.k - dt * 3.2);
      if (!q.full && hyp(q.s.x - b.x, q.s.z - b.z) > 38) q.full = true;
      this.o3.position.set(q.s.x, (q.s.y0 + q.s.y1) / 2 + Math.sin(q.k * Math.PI) * 0.35 + (q.full ? Math.sin(t * 2.2 + i) * 0.04 : 0), q.s.z);
      this.o3.rotation.set(0, 0, 0);
      this.o3.scale.setScalar(1 + Math.sin(q.k * Math.PI) * 0.16);
      this.o3.updateMatrix();
      m.setMatrixAt(i, this.o3.matrix);
      m.setColorAt(i, q.full ? FULL : EMPTY);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    if (this.superT > 0) {
      this.superT -= dt;
      if (this.me.speed > 3 && Math.random() < dt * 30) this.fx.burst(b.x, b.y + 0.15, b.z, { n: 1, color: ['#ffd83d', '#ff7fb2', '#49c3dc'], kind: 1, size: 0.24, speed: 0.5, up: 0.8, life: 0.6 });
    }
  }
  private surface(x: number, y: number, z: number) {
    if (zoneAt(x, z) === 'andorra') return 'neu';
    if (y > 22 && z < -60) return 'neu';
    if ((y < 2.4 && y > -1) || (z > 30 && y < 3)) return 'sorra';
    return 'herba';
  }

  // ------------------------------------------------------------------ bubble rides
  private fly(m: Mover, to: Point, len: number, then: (() => void) | null = null) {
    const v = this.views[m.sis];
    this.flights = this.flights.filter((f) => f.m !== m);
    v.carried = true;
    m.hook = null;
    this.flights.push({ m, v, from: new THREE.Vector3(m.body.x, Math.max(m.body.y, -0.4), m.body.z), to, t: 0, len, then });
  }
  private finishFlights() {
    for (const f of this.flights) {
      f.m.place(f.to.x, f.to.y, f.to.z);
      f.v.carried = false;
    }
    this.flights = [];
  }
  private updateFlights(dt: number) {
    for (const f of [...this.flights]) {
      f.t += dt / f.len;
      const k = smooth(0, 1, f.t);
      const b = f.m.body;
      // the leader keeps walking: aim at where she is now
      if (f.m === this.pal && !this.palTarget && this.under() !== null && !this.flying(this.me)) f.to = this.beside();
      b.x = f.from.x + (f.to.x - f.from.x) * k;
      b.z = f.from.z + (f.to.z - f.from.z) * k;
      b.y = f.from.y + (f.to.y + 0.1 - f.from.y) * k + Math.sin(k * Math.PI) * 1.6;
      b.vx = b.vy = b.vz = 0;
      b.grounded = false;
      if (f.t >= 1) {
        this.flights = this.flights.filter((q) => q !== f);
        f.v.carried = false;
        f.m.place(f.to.x, f.to.y + 0.05, f.to.z);
        this.fx.burst(b.x, b.y + 0.6, b.z, { n: 14, color: ['#bff2ff', '#ffd1e8'], speed: 2.5, up: 2, size: 0.16, gravity: 2 });
        f.then?.();
      }
    }
  }
  private flying(m: Mover) {
    return this.flights.some((f) => f.m === m);
  }

  // ------------------------------------------------------------------ companion
  private updatePal(dt: number) {
    const m = this.pal;
    const a = this.me.body;
    const b = m.body;
    if (this.ocupada || this.flying(m)) return;
    const two = this.input.second;
    const d = hyp(a.x - b.x, a.z - b.z);
    const dy = Math.abs(a.y - b.y);
    let cmd = QUIET;
    m.boost = two ? 1 : 1 + clamp((d - 3.5) * 0.12, 0, 0.5);

    if (two && !this.cine) {
      // second player with a gamepad
      const c = this.toWorld(two.x, two.y);
      cmd = this.palCmd;
      cmd.mx = c.x;
      cmd.mz = c.z;
      cmd.jump = two.jump;
      cmd.hold = two.hold;
      this.palStuck = d > 26 || dy > 16 || m.lost ? 9 : 0;
    } else if (this.palTarget) {
      this.pilot.drive(m, this.world, this.palTarget, dt, 0.25);
      cmd = this.pilot.cmd;
      this.palStuck = m.lost ? 9 : 0;
    } else {
      // breadcrumbs: walk where the leader walked, so narrow bridges are safe
      const last = this.crumbs.at(-1);
      const u = this.under();
      if (u !== null && !a.swimming && (!last || hyp(a.x - last.x, a.z - last.z) > 0.8 || Math.abs(u - last.y) > 0.6)) {
        this.crumbs.push({ x: a.x, y: u, z: a.z });
        if (this.crumbs.length > 60) this.crumbs.shift();
      }
      if (a.swimming) this.crumbs = [];
      // jumping under the leader's platform is not being next to her
      const room = this.muntades ? 1.8 : 1;
      const close = d < 1.9 * (room > 1 ? 1.5 : 1) && dy < 1.2 && (b.grounded || b.swimming || !a.grounded || b.y > a.y - 0.1);
      if (close) {
        this.crumbs = [];
        this.palStuck = 0;
        // never stand inside the other sister
        if (d < 0.8 * room) {
          const w = this.me.yaw;
          const x = d > 0.05 ? (b.x - a.x) / d : Math.cos(w);
          const z = d > 0.05 ? (b.z - a.z) / d : -Math.sin(w);
          cmd = this.palCmd;
          cmd.mx = x * 0.45;
          cmd.mz = z * 0.45;
          cmd.jump = cmd.hold = false;
        }
      } else if (a.swimming || this.crumbs.length) {
        let to = a.swimming ? { x: a.x, y: a.y, z: a.z } : this.crumbs[0]!;
        // skip ahead when a later crumb is already closer
        while (this.crumbs.length > 1) {
          const n = this.crumbs[1]!;
          if (hyp(n.x - b.x, n.z - b.z) < hyp(to.x - b.x, to.z - b.z) + 0.1 || hyp(to.x - b.x, to.z - b.z) < 0.6) {
            this.crumbs.shift();
            to = this.crumbs[0]!;
            this.palStuck = Math.max(0, this.palStuck - 0.5);
          } else break;
        }
        this.pilot.drive(m, this.world, to, dt, 0.3, d > 5 ? 1 : 0.85);
        cmd = this.pilot.cmd;
        if (d > 3.2 || dy > 1) this.palStuck += dt;
      }
      if (d > 10 || dy > 6 || m.lost) this.palStuck = 9;
    }
    if (this.cine) cmd = QUIET;
    m.update(this.world, cmd, dt);

    if (this.palStuck > 3 && this.under() !== null && !this.me.hook) {
      this.palStuck = 0;
      this.crumbs = [];
      if (this.muntades) {
        // too big for a bubble
        const q = this.beside();
        for (const o of [b, q]) this.fx.burst(o.x, o.y + 0.8, o.z, { n: 16, color: '#ffffff', size: 0.4, speed: 1.6, up: 1.2, life: 0.5, gravity: 0, alpha: 0.7 });
        m.place(q.x, q.y + 0.05, q.z, this.me.yaw);
      } else this.fly(m, this.beside(), clamp(d / 16, 0.55, 1.5));
    }
    if (this.cine && !this.flying(m)) m.yaw += Math.atan2(Math.sin(this.me.yaw - m.yaw), Math.cos(this.me.yaw - m.yaw)) * damp(6, dt);
  }

  /** Height of the floor the leader stands on or flies over; null above water, or too high to follow. */
  private under(): number | null {
    const a = this.me.body;
    if (a.grounded) return a.y;
    const s = this.world.support(a.x, a.z, a.y + 0.1, 0.1);
    return s.water || a.y - s.y > 9 ? null : s.y;
  }

  /** A spot with floor beside or behind the leader. */
  private beside(): Point {
    const b = this.me.body;
    const a = { x: b.x, y: this.under() ?? b.y, z: b.z };
    const y = this.me.yaw;
    const far = this.muntades ? 1.9 : 1;
    for (const [r0, q] of [[1.2, 2.6], [1.2, -2.6], [1.0, Math.PI], [0.8, 1.57], [0.8, -1.57]] as const) {
      const r = r0 * far;
      const x = a.x + Math.sin(y + q) * r;
      const z = a.z + Math.cos(y + q) * r;
      const s = this.world.support(x, z, a.y + 0.6, 0.1);
      if (Math.abs(s.y - a.y) < 0.6 && !this.world.blocked(x, s.y + 0.6, z, 0.3)) return { x, y: s.y, z };
    }
    return { x: a.x, y: a.y, z: a.z };
  }

  /** The result is reused by the next call. */
  toWorld(x: number, y: number) {
    const s = Math.sin(this.cam.yaw);
    const c = Math.cos(this.cam.yaw);
    this.tv.x = c * x - s * y;
    this.tv.z = -s * x - c * y;
    return this.tv;
  }

  /** Everything else in the game looks at the sisters: they are where their ride is. */
  situa(s: Sis, x: number, y: number, z: number, yaw: number, v: number) {
    const m = this.movers[s];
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

  // ------------------------------------------------------------------ abilities
  private hookTarget(): number {
    if (this.active !== 'mir' || this.muntades) return -1;
    const b = this.me.body;
    let best = -1;
    let bd = 14;
    const f = this.toWorld(0, 1);
    this.layout.hooks.forEach((h, i) => {
      const d = hyp(h.x - b.x, h.y - b.y - 1, h.z - b.z);
      const ahead = ((h.x - b.x) * f.x + (h.z - b.z) * f.z) / Math.max(0.1, hyp(h.x - b.x, h.z - b.z));
      if (d < bd && d > 1.6 && h.y > b.y - 1 && ahead > 0.1) {
        bd = d;
        best = i;
      }
    });
    return best;
  }

  private ability() {
    const b = this.me.body;
    if (this.muntades) {
      if (this.cool > 0) return;
      this.cool = this.bicis.muntat ? 0.5 : 1.2;
      this.toc();
      return;
    }
    if (this.active === 'mar') {
      if (this.cool > 0) return;
      this.cool = 0.7;
      this.audio.play('llum');
      this.pulse('#ffe27a', b.x, b.y, b.z);
      this.fx.burst(b.x, b.y + 0.8, b.z, { n: 26, color: ['#ffe27a', '#ffffff', '#ffd1e8'], kind: 1, size: 0.2, speed: 5, up: 3, life: 0.8 });
      for (const c of this.challenges) if (c instanceof Flors) c.light(b.x, b.z);
      for (const q of this.blocs) if (hyp(q.s.x - b.x, q.s.z - b.z) < 2.6 && Math.abs(q.s.y0 - b.y) < 3.4) this.hitBloc(q.s, true);
      this.soap.burst(b.x, b.y + 0.8, b.z, 4.5);
      for (const c of this.coins) if (!c.got && hyp(c.p.x - b.x, c.p.y - b.y, c.p.z - b.z) < 7) c.t = 0.001;
      return;
    }
    const h = this.hookTarget();
    if (h >= 0) {
      this.me.hook = { ...this.layout.hooks[h]! };
      this.audio.play('ganxo');
      return;
    }
    if (this.cool > 0) return;
    this.cool = 1.5;
    // scanner: what is still hidden around here?
    this.audio.play('llum');
    this.pulse('#7fd6ff', b.x, b.y, b.z);
    let near: Pet | null = null;
    let nd = 60;
    for (const p of this.pets) {
      const d = hyp(p.x - b.x, p.z - b.z);
      if (!p.saved && d < nd) {
        nd = d;
        near = p;
      }
    }
    if (near) {
      this.ui.toast(`Escàner: hi ha un amic a ${Math.round(nd)} m`, 2200);
      this.scan = { p: near, t: 6 };
    } else this.ui.toast('Escàner: cap amic a prop', 1600);
  }
  private scan: { p: Pet; t: number } | null = null;

  private pulse(color: string, x: number, y: number, z: number) {
    (this.ringFx.material as THREE.MeshBasicMaterial).color.set(color);
    this.ringFx.position.set(x, y + 0.12, z);
    this.ringT = 0;
  }

  // ------------------------------------------------------------------ frame
  frame(real: number) {
    const dt = Math.min(real, 0.05);
    this.input.poll(dt);
    if (this.playing && this.input.pause()) this.ui.togglePause();
    if (!this.paused || !this.playing) {
      const n = Math.max(1, Math.ceil(dt / 0.0175));
      this.cmd.jump = this.cmd.pound = false;
      if (this.playing) this.control();
      for (let i = 0; i < n; i++) {
        this.simulate(dt / n);
        this.cmd.jump = this.cmd.pound = false;
      }
      this.present(dt);
    } else {
      this.audio.update(dt);
      if (this.frozen) return;
      this.frozen = true;
    }
    this.renderer.render(this.scene, this.cam.cam);
    if (!this.frozen) this.quality.sample(real, this.onQuality);
  }
  private readonly onQuality = () => this.resize();

  private control() {
    if (this.karts.control() || this.modes.some((q) => q.control())) return;
    const i = this.input;
    const w = this.toWorld(i.mx, i.my);
    this.cmd.mx = w.x;
    this.cmd.mz = w.z;
    this.cmd.hold = i.jumpHeld;
    this.cmd.jump = i.jump();
    if (i.swap() && !this.cine) this.swap();
    if (i.action() && !this.cine && !this.flying(this.me)) {
      if (this.act) {
        this.audio.play('click');
        this.act.run();
      } else if (this.hookTarget() < 0 && this.me.high(this.world)) this.cmd.pound = true;
      else this.ability();
    }
  }

  private simulate(dt: number) {
    this.time += dt;
    updateMotions(this.layout.motions, this.time, dt);
    if (!this.playing) {
      this.movers.mar.update(this.world, QUIET, dt);
      this.movers.mir.update(this.world, QUIET, dt);
      return;
    }
    const m = this.me;
    if (this.karts.driving) this.karts.step(dt);
    else if (this.mode) this.mode.step(dt);
    else if (!this.flying(m)) {
      m.help = this.ajuda.level(this.active);
      if (this.cine) m.update(this.world, QUIET, dt);
      else m.update(this.world, this.cmd, dt);
      if (m.lost) {
        const s = { ...m.safe };
        this.stumble();
        this.audio.play('bombolla');
        this.fly(m, s, clamp(hyp(m.body.x - s.x, m.body.z - s.z) / 14, 0.8, 1.6));
        if (!this.save.data.seen.includes('bombolla')) {
          this.save.data.seen.push('bombolla');
          this.say('Cap problema! La bombolla et torna a lloc');
        }
      }
    }
    this.updatePal(dt);
    this.updateFlights(dt);
  }

  private present(dt: number) {
    const t = (shared.uTime.value = this.time);
    const m = this.me;
    const b = m.body;
    if (this.playing) {
      this.dolcos.step(dt, !this.ocupada && !this.race && !this.muntades && !this.cine);
      if (!this.ocupada && !this.muntades) this.me.boost = Math.max(this.superT > 0 ? 1.4 : 1, this.dolcos.v);
      this.updateCoins(dt);
      this.act = null;
      this.pushing = false;
      let near = 1e9;
      for (const c of this.challenges) {
        c.update(dt);
        if (this.cine || !b.grounded || this.ocupada) continue;
        const d = hyp(c.g.at.x - b.x, c.g.at.z - b.z);
        const a = d < near ? c.action() : null;
        if (a) {
          near = d;
          this.act = a;
        }
      }
      if (!this.act && !this.cine && !this.race && !this.ocupada && b.grounded) this.act = this.karts.action() ?? this.neu.action() ?? this.mar.action() ?? this.parc.action() ?? this.tirolines.action() ?? this.classic.action();
      if (!this.act && !this.cine && !this.race && !this.ocupada && b.grounded)
        for (const s of this.layout.stops)
          if (hyp(s.x - b.x, s.z - b.z) < 3.3 && Math.abs(s.y - b.y) < 2) this.act = { label: 'Viatja amb la furgoneta', icon: 'furgo', run: () => this.ui.travel(this.layout.stops, s.id, (q) => this.travel(q)) };
      if (!this.act && !this.cine && !this.race && !this.ocupada && b.grounded)
        for (const q of this.gifts) if (hyp(q.r.x - b.x, q.r.z - b.z) < 2.1 && Math.abs(q.y - b.y) < 2) this.act = this.offer(q);
      if (!this.act && !this.cine && !this.race && !this.ocupada && b.grounded) this.act = this.secrets.action() ?? this.sorpreses.action();
      if (!this.act && !this.cine && !this.race && !this.ocupada && !this.muntades && b.grounded) this.act = this.animals.action();
      if (this.act && this.muntades && !this.act.munta) {
        const { run } = this.act;
        this.act = { ...this.act, run: () => { this.baixa(); run(); } };
      }
      this.updateMascota(dt, t);
      this.hug = false;
      this.updateGolden(dt, t);
      for (const v of this.visites) this.updateVisita(v, dt);
      this.updateExtras(dt, t);
      this.updatePets(dt, t);
      const tip = this.tips[0];
      if (tip && (tip.t -= dt) < 0 && !this.cine && !this.race) {
        this.tips.shift();
        this.say(tip.text, 3800);
      }
      this.updateZone(dt);
      this.updateCavalls();
    } else this.idleCoins(t);
    this.cavalls.update(this.world, b, this.movers);
    this.bicis.update(this.world, b, this.movers);
    for (const s of ['mar', 'mir'] as const) {
      const q = this.cavalls[s];
      this.cavallViews[s].update(q, this.cavalls.muntat, hyp(q.x - b.x, q.z - b.z), dt, t);
      const r = this.bicis[s];
      this.biciViews[s].update(r, this.bicis.muntat, hyp(r.x - b.x, r.z - b.z), dt, t);
      if (this.bicis.muntat) this.views[s].pedal = this.biciViews[s].pedal;
    }
    this.karts.present(dt, t);
    for (const q of this.modes) q.present(dt, t);
    this.secrets.update(dt, t);
    this.animals.update(dt, t);
    this.pati.update(dt);
    this.sorpreses.update(dt, t);
    this.classic.update(dt, t);
    this.updateBlocs(dt, t);
    this.dolcos.present(dt, t);
    this.cool -= dt;

    if (this.cine > 0) {
      this.cine -= dt;
      if (this.cine <= 0) {
        this.cine = 0;
        m.frozen = false;
        this.views.mar.mood = this.views.mir.mood = 'normal';
      }
    } else if (this.playing) {
      const gest = this.mode?.gest;
      this.views[this.active].mood = gest ?? (this.hug ? 'abraca' : this.pushing ? 'empeny' : 'normal');
      this.views[this.pal.sis].mood = gest ?? (this.hug ? 'abraca' : 'normal');
      // her silhouette behind things is for walking: on a ride it would only get in the way
      for (const k of ['mar', 'mir'] as const) this.views[k].ghost = k === this.active && !this.mode?.volant;
    }
    if (this.partyT > 0) this.fireworks(dt);

    this.entorn.update(dt);
    for (const s of ['mar', 'mir'] as const) {
      const v = this.views[s];
      v.update(this.movers[s], dt);
      const q = this.movers[s].body;
      const g = this.world.support(q.x, q.z, q.y + 0.3, 0.1);
      const h = q.y - g.y;
      const bl = this.blobs[s];
      bl.visible = !q.swimming && h < 16 && !this.karts.driving && !this.mode?.asseguda;
      const top = g.water ? 0.03 : g.y;
      bl.position.set(q.x, top + 0.025, q.z);
      const k = clamp(1 - h / 16);
      bl.scale.setScalar((0.34 + 0.12 * (1 - k)) * (this.muntades ? 1.9 : v.mida));
      (bl.material as THREE.ShaderMaterial).uniforms.uA!.value = h < 0.15 ? 0.22 : 0.5 * k;
    }
    const hk = m.hook;
    this.rope.visible = !!hk;
    if (hk) {
      this.rope.position.set(b.x, b.y + b.h * 0.95, b.z);
      this.rope.lookAt(hk.x, hk.y, hk.z);
      this.rope.scale.z = this.rope.position.distanceTo(V.set(hk.x, hk.y, hk.z));
    }
    const ht = this.playing && !this.ocupada ? this.hookTarget() : -1;
    this.hooks.forEach((g, i) => {
      g.rotation.y = t * 0.8 + i;
      const s = i === ht ? 1.35 + Math.sin(t * 8) * 0.12 : 1;
      g.scale.setScalar(g.scale.x + (s - g.scale.x) * damp(10, dt));
    });
    this.ringT += dt * 1.9;
    this.ringFx.visible = this.ringT < 1;
    if (this.ringFx.visible) {
      this.ringFx.scale.setScalar(0.5 + this.ringT * 7);
      (this.ringFx.material as THREE.MeshBasicMaterial).opacity = (1 - this.ringT) * 0.8;
    }

    // camera
    const c = this.cam;
    const ara = this.mode;
    if (!this.playing) this.titleCamera(t);
    else {
      let lx = this.input.lookX;
      let ly = this.input.lookY;
      if (this.cine > 0) {
        const want = m.yaw + 0.35;
        const d = Math.atan2(Math.sin(want - c.yaw), Math.cos(want - c.yaw));
        const k = damp(c.calm ? 1.2 : 3.2, dt);
        c.yaw += d * k;
        c.pitch += (0.14 - c.pitch) * k;
        c.dist += ((this.partyT > 0 ? 6.4 : 3.6) - c.dist) * k;
        lx = ly = 0;
      } else {
        const puzzle = this.challenges.find((q): q is Rajoles => q instanceof Rajoles && q.running);
        c.over = (!!puzzle && c.pitch > 0.55) || !!ara?.volant;
        if (ara?.rumb !== undefined) {
          c.yaw += angleDelta(c.yaw, ara.rumb) * damp(5, dt);
          lx = 0;
        }
        if (ara?.pitch !== undefined) {
          c.pitch += (ara.pitch - c.pitch) * damp(6, dt);
          ly = 0;
        }
        const casa = this.dins >= 0 ? this.layout.cases[this.dins]! : null;
        c.casa = casa ? { x: (casa.x0 + casa.x1) / 2, hw: (casa.x1 - casa.x0) / 2 } : null;
        const mix = puzzle ? (puzzle.showing || this.look > 0 ? 0.85 : 0.3) : 0;
        const fk = damp(ara?.mira ? 9 : 4, dt);
        this.focus.x += ((puzzle ? (puzzle.centre.x - b.x) * mix : ara?.mira ? ara.mira.x - b.x : 0) - this.focus.x) * fk;
        this.focus.z += ((puzzle ? (puzzle.centre.z - b.z) * mix : ara?.mira ? ara.mira.z - b.z : 0) - this.focus.z) * fk;
        c.dist += ((puzzle ? 11.5 : casa ? 7.6 : ara ? ara.dist : this.karts.driving ? 7 : this.race || this.muntades ? 7.4 : (this.active === 'mar' ? 5.3 : 6.1) * (0.35 + 0.65 * this.dolcos.talla)) - c.dist) * damp(2.5, dt);
        if (this.look > 0) {
          this.look -= dt;
          c.pitch += (0.82 - c.pitch) * damp(3.5, dt);
        }
      }
      const e = this.eye;
      e.x = b.x + this.focus.x;
      e.y = ara?.mira?.y ?? b.y;
      e.z = b.z + this.focus.z;
      e.h = ara?.mira?.y === undefined ? b.h * this.dolcos.talla : 0;
      e.grounded = b.grounded;
      e.speed = this.cine ? 0 : m.speed;
      e.yaw = m.yaw;
      e.vx = b.vx;
      e.vz = b.vz;
      // Martina hardly ever moves the camera: it turns behind her sooner
      const kart = this.karts.mine;
      e.follow = kart ? 5.5 : ara ? ara.segueix : this.active === 'mar' ? 1.9 : 1.15;
      c.rush = kart && !this.cine ? clamp((Math.abs(kart.v) / kart.max - 0.6) * 1.2) * 0.5 + (kart.boost > 0 ? 0.5 : 0) : (ara?.pressa ?? 0);
      c.update(dt, this.world, e, lx, ly, t);
      this.views[this.active].root.visible = c.cam.position.distanceTo(V.set(b.x, b.y + b.h * 0.7, b.z)) > 0.75;
      const q = this.pal.body;
      this.views[this.pal.sis].root.visible = c.cam.position.distanceTo(V.set(q.x, q.y + q.h * 0.7, q.z)) > 1.3;
    }
    if (this.playing && !this.cine) ara?.camera?.(c, dt);
    this.input.lookX = this.input.lookY = 0;

    const p = c.cam.position;
    // on a race and on the title screen it is always day
    this.updateCamp(dt, p);
    const h = this.camp.on ? hora(this.camp.q) : hora(this.time + this.avanc, this.playing ? this.save.data.set.llum : 'dia');
    this.sky.update(dt, this.playing ? V.set(b.x, b.y, b.z) : V.set(0, 4, 4), p, h);
    this.scene.environmentIntensity = this.sky.entorn;
    if (this.playing) this.mode?.cel?.();
    this.view.update(t, dt, p, this.quality.grassDist, this.playing ? b.x : 0, this.playing ? b.z : 6);
    this.view.nits.update(shared.uNit.value, this.dins < 0 && (this.zone === 'garrotxa' || this.zone === 'placa' || this.zone === 'bigues' || (this.zone === 'pirineu' && b.y < 20)), b.x, b.y, b.z, dt);
    this.audio.nit = shared.uNit.value > 0.6 && this.dins < 0;
    this.view.house(this.playing ? this.dins : -1, b.x, b.z, p, dt);
    if (this.playing) {
      const y = b.y + b.h * 0.6;
      this.view.clear(p, b.x, y, b.z);
      this.cam.cam.updateMatrixWorld();
      shared.uEye.value.set(b.x, y, b.z).applyMatrix4(this.cam.cam.matrixWorldInverse);
      FOCS.forEach((f, i) => {
        V.set(f.x, f.y, f.z).applyMatrix4(this.cam.cam.matrixWorldInverse);
        shared.uFoc.value[i]!.set(V.x, V.y, V.z, f.k);
      });
    }
    this.fall.visible = hyp(p.x - 32, p.z + 58) < 110;
    if (this.fall.visible && Math.random() < dt * 22) this.fx.burst(32 + (Math.random() - 0.5) * 6, 10.3, -58.6, { n: 1, color: '#ffffff', speed: 0.8, up: 1.1, size: 1.5, life: 1.1, gravity: 0.6, alpha: 0.3 });
    if (hyp(p.x, p.z) < 45 && Math.random() < dt * 40) this.fx.burst(0, 7.0, 0, { n: 1, color: ['#dff6ff'], speed: 0.9, up: 2.6, size: 0.17, life: 0.9, gravity: 8, spread: 0.05 });
    this.fx.update(dt);
    this.audio.update(dt);

    if (this.playing) {
      this.hudT -= dt;
      if (this.hudT < 0) {
        this.hudT = 0.09;
        this.hud();
      }
    }
  }

  /** the night of those who camp, and the stars that are seen from there */
  readonly camp = new NitCamp();
  readonly firmament = new Firmament(this.scene);
  /** It gets dark at once, and it stays night for as long as they camp. */
  acampa() {
    this.camp.comenca(moment(this.time + this.avanc, this.save.data.set.llum));
  }
  /** They have slept: it is morning, also on the clock of always. */
  despertaDeDia() {
    const s = this.save.data.set;
    this.camp.para();
    if (s.llum === 'nit') s.llum = 'dia';
    else if (s.llum === 'auto') this.avanc += salta(this.time + this.avanc, false);
    this.save.write();
  }
  private updateCamp(dt: number, cam: THREE.Vector3) {
    const c = this.camp;
    if (c.step(dt)) this.despertaDeDia();
    const b = this.me.body;
    const d = hyp(b.x - CAMP.x, b.z - CAMP.z);
    if (c.on && !c.matina && !this.ocupada && (d > 42 || !this.playing)) {
      // they leave: with the usual clock the night goes on, and dawn comes in its own time
      if (this.save.data.set.llum === 'auto' && c.quieta) this.avanc += salta(this.time + this.avanc, true);
      c.para();
    }
    const u = this.sky.u;
    const aprop = this.playing && d < 60;
    u.uVia.value += ((aprop && c.on ? 1 : 0) - u.uVia.value) * damp(0.9, dt);
    u.uGir.value = this.mode instanceof Tenda ? this.mode.gir : 0;
    this.view.sostre = this.mode instanceof Vols ? 40 : c.on && aprop ? 90 : 0;
    this.firmament.update(aprop && c.on ? shared.uNit.value : 0, cam, u.uGir.value, this.renderer.domElement.height / 900);
  }

  private entorn!: Entorn;
  /** seconds that the clock of the sky has been moved forward */
  avanc = 0;
  get esNit() { return shared.uNit.value > 0.5; }
  /** From day to night, or from night to morning. */
  passaHores() {
    const nit = !this.esNit;
    const s = this.save.data.set;
    if (s.llum !== 'auto') s.llum = nit ? 'nit' : 'dia';
    else this.avanc += salta(this.time + this.avanc, nit);
    this.save.write();
    this.audio.play(nit ? 'llum' : 'piu');
    this.say(nit ? 'Bona nit! Mira quantes estrelles' : 'Bon dia! Ja ha sortit el sol');
  }

  private hud() {
    const b = this.me.body;
    if (this.mode) {
      this.mode.hud();
      return;
    }
    if (this.karts.driving) {
      this.kartHud();
      return;
    }
    const flor = this.challenges.some((c) => c instanceof Flors && c.hint(b.x, b.z));
    if (this.muntades && !this.act) this.ui.action({ icon: this.bicis.muntat ? 'claxon' : 'cavall', label: '' });
    const air = !this.act && !b.grounded && this.hookTarget() < 0 && this.me.high(this.world);
    if (!this.muntades || this.act) this.ui.action(air ? { icon: 'picat', label: '' } : this.act ? { icon: this.act.icon, label: this.act.label } : this.active === 'mar' ? { icon: 'llum', label: flor ? 'Encén la flor' : '' } : this.hookTarget() >= 0 ? { icon: 'ganxo', label: 'Llança el ganxo' } : { icon: 'escaner', label: '' });
    let at: Point | null = null;
    let nom = '';
    let color = '#ffc933';
    if (this.race) {
      at = this.race.target;
      nom = '';
      color = WHO_COLOR[this.race.g.who];
    } else if (this.scan) {
      at = this.scan.p;
      nom = 'Amic perdut';
      color = '#7fd6ff';
      this.scan.t -= 0.09;
      if (this.scan.t < 0 || this.scan.p.saved) this.scan = null;
    } else {
      const c = this.challenges.find((q) => q.g.id === this.tracked);
      if (c && (!c.done || this.guided)) {
        at = c.g.at;
        nom = c.g.nom;
        color = WHO_COLOR[c.g.who];
      }
    }
    if (!at || this.cine) this.ui.track(null);
    else {
      const d = hyp(at.x - b.x, at.z - b.z);
      // along the path, not straight through the mountain
      let nx: Point = at;
      if (!this.race && !this.scan && this.way.length > 2) nx = this.way.find((q, i) => i && hyp(q.x - b.x, q.z - b.z) > 4) ?? at;
      const f = this.toWorld(0, 1);
      const [fx, fz] = [f.x, f.z];
      const rx = this.toWorld(1, 0);
      const ang = Math.atan2((nx.x - b.x) * rx.x + (nx.z - b.z) * rx.z, (nx.x - b.x) * fx + (nx.z - b.z) * fz);
      const up = at.y - b.y;
      this.ui.track({ nom, d, ang, color, up: up > 5 ? 1 : up < -5 ? -1 : 0 });
    }
  }

  private kartHud() {
    const r = this.karts.race;
    this.ui.track(null);
    if (!r) {
      this.ui.action({ icon: 'turbo', label: '' });
      return;
    }
    const it = r.item;
    this.ui.action(it ? { icon: it, label: r.rolling ? '' : 'Fes-ho servir' } : { icon: 'claxon', label: '' });
    r.hud();
  }

  private titleCamera(t: number) {
    const c = this.cam.cam;
    const wide = c.aspect > 1;
    const a = Math.sin(t * 0.12) * 0.10;
    // sisters on the right, title on the left
    const tx = wide ? -1.05 : 0;
    c.position.set(tx + Math.sin(a) * 3.2, 4.95 + Math.sin(t * 0.3) * 0.05, 8.5 + Math.cos(a) * (wide ? 3.15 : 5.6));
    c.lookAt(tx, wide ? 4.8 : 4.5, 8.5);
    this.views.mar.mood = Math.sin(t * 0.55) > 0.1 ? 'saluda' : 'normal';
    this.views.mir.mood = Math.sin(t * 0.55 + 2) > 0.1 ? 'saluda' : 'normal';
  }

  // ------------------------------------------------------------------ coins, friends, zones
  private idleCoins(t: number) {
    this.coinN = 0;
    this.coins.forEach((c, i) => this.putCoin(c.p.x, c.p.y, c.p.z, t * 2.4 + i));
    this.coinMesh.count = this.coinN;
    this.coinMesh.instanceMatrix.needsUpdate = true;
  }
  private coinN = 0;
  /** Only the sparks that can be told apart: far ones are left out. */
  private putCoin(x: number, y: number, z: number, r: number) {
    const c = this.cam.cam.position;
    const d = (c.x - x) ** 2 + (c.z - z) ** 2;
    if (d > 60 * 60 || d + (c.y - y) ** 2 < 2.2) return;
    this.o3.position.set(x, y, z);
    this.o3.rotation.set(0, r, 0);
    this.o3.scale.setScalar(Math.min(1, (60 - Math.sqrt(d)) / 8));
    this.o3.updateMatrix();
    this.coinMesh.setMatrixAt(this.coinN++, this.o3.matrix);
  }
  private updateCoins(dt: number) {
    const b = this.me.body;
    const mag = Math.max(this.active === 'mar' ? 2.7 : 1.3, this.dolcos.imant);
    const cy = b.y + b.h * 0.5;
    this.coinN = 0;
    this.coins.forEach((c, i) => {
      if (c.got) return;
      const p = c.p;
      const dx = b.x - p.x;
      const dy = cy - p.y;
      const dz = b.z - p.z;
      const d = hyp(dx, dy, dz);
      if (c.t > 0 || d < mag) {
        c.t += dt;
        const v = Math.min(d, (4 + c.t * 26) * dt);
        if (d > 1e-3) {
          p.x += (dx / d) * v;
          p.y += (dy / d) * v;
          p.z += (dz / d) * v;
        }
      }
      if (d < 0.62) {
        c.got = true;
        this.save.guanya(1);
        this.streak = this.streakT > 0 ? this.streak + 1 : 0;
        this.streakT = 1.6;
        this.audio.play('llumeta', this.streak);
        this.fx.burst(p.x, p.y, p.z, { n: 6, color: '#ffe27a', kind: 1, size: 0.16, speed: 2, up: 2, life: 0.45 });
        this.refreshHud();
        for (const q of this.challenges) if (q instanceof Monedes) q.coin();
        return;
      }
      this.putCoin(p.x, p.y + Math.sin(this.time * 2 + i) * 0.07, p.z, this.time * 2.4 + i);
    });
    this.coinMesh.count = this.coinN;
    this.streakT -= dt;
    this.coinMesh.instanceMatrix.needsUpdate = true;
  }
  private streak = 0;
  private streakT = 0;

  private settle(p: Pet) {
    p.saved = true;
    p.bub.visible = false;
    p.x = p.home.x;
    p.y = p.home.y;
    p.z = p.home.z;
    p.yaw = Math.atan2(-p.x, -p.z);
  }
  private updatePets(dt: number, t: number) {
    const b = this.me.body;
    for (const p of this.pets) {
      p.t += dt;
      const d = hyp(p.x - b.x, p.z - b.z);
      const hop = this.partyT > 0 || p.saved ? Math.abs(Math.sin(p.t * (this.partyT > 0 ? 7 : 2.4))) * (this.partyT > 0 ? 0.35 : 0.07) : Math.abs(Math.sin(p.t * 3)) * 0.06;
      p.o.visible = d < 95;
      p.o.position.set(p.x, p.y + hop, p.z);
      let yaw = p.yaw;
      if (d < 7) yaw = Math.atan2(b.x - p.x, b.z - p.z);
      const q = Math.atan2(Math.sin(yaw - p.o.rotation.y), Math.cos(yaw - p.o.rotation.y));
      p.o.rotation.y += q * damp(5, dt);
      const sq = 1 + Math.sin(p.t * 5) * 0.025;
      p.o.scale.set(1.15 / sq, 1.15 * sq, 1.15 / sq);
      p.bub.scale.setScalar(1 + Math.sin(t * 3 + p.t) * 0.04);
      if (!p.saved && d < 1.5 && Math.abs(p.y - b.y) < 1.5) this.rescue(p);
    }
  }
  private rescue(p: Pet) {
    this.audio.play('amic');
    this.fx.burst(p.x, p.y + 0.8, p.z, { n: 30, color: ['#ff7fb2', '#ffffff', '#ffd83d'], kind: 1, size: 0.24, speed: 4, up: 5, life: 1.2 });
    this.save.data.friends.push(p.id);
    this.save.write();
    const n = this.pets.length - this.saved;
    this.settle(p);
    this.check();
    this.say(n === 0 ? `Has trobat ${p.nom}! Ja hi són tots a la plaça` : `Has trobat ${p.nom}! Ara t’espera a la plaça`, 3400);
    this.refreshHud();
  }

  /** What they are doing has its own song; if not, the one of the place. */
  private tema(z: Zone, b: { x: number; z: number }): Canco | null {
    if (this.karts.driving) return 'curses';
    const { carrusel: c } = this.layout.fira;
    if (this.mode instanceof Russa || this.mode instanceof Cavallets || this.mode instanceof AutosXoc || this.mode instanceof Avio || (z === 'barcelona' && (hyp(b.x - c.x - 4, b.z - c.z) < 30 || this.alParc(b)))) return 'fira';
    if (this.mode instanceof Vols) return 'vol';
    if (this.camp.on && hyp(b.x - CAMP.x, b.z - CAMP.z) < 36) return 'acampada';
    if (this.muntades) return 'cavall';
    if (this.sorpreses.musica || this.classic.musica) return 'fira';
    return null;
  }
  /** up on the hill of the rides */
  private alParc(b: { x: number; z: number }) { return b.x < -183 && b.z > 3 && b.z < 64 && hyp(b.x - FIRA.x, b.z - FIRA.z) < 44; }
  private updateZone(dt: number) {
    const b = this.me.body;
    // a long circuit crosses other places: the sky stays the one of the race
    const z = this.karts.race ? this.karts.race.g.zone : this.mode ? this.mode.zona : zoneAt(b.x, b.z);
    this.updateLlocs(dt);
    this.audio.posa(this.tema(z, b));
    if (z !== this.zone) {
      this.zoneT += dt;
      if (this.zoneT > 0.5) {
        this.zone = z;
        this.zoneT = 0;
        this.sky.set(z);
        this.audio.setZone(z);
        this.ui.zone(this.lloc || ZONA[z]);
        if (!this.picked) this.autoTrack();
        this.save.data.lloc = z;
        this.save.write();
      }
    } else this.zoneT = 0;
    // a moment of doubt, so that walking along a border does not change them all the time
    const o = this.roba();
    if (o === this.outfit.mar && o === this.outfit.mir) this.robaT = 0;
    else if ((this.robaT += dt) > 0.4) this.wear(o);
  }
  /** index of the house she is in, -1 outside */
  private dins = -1;
  private lloc = '';
  private gelT = 0;
  /** Houses, the garden of l'Ametlla, the ice cream shop and the pool. */
  private updateLlocs(dt: number) {
    const b = this.me.body;
    this.quadres.update(b.x, b.z);
    const m = this.dins < 0 ? 0 : 0.35;
    this.dins = this.ocupada ? -1 : this.layout.cases.findIndex((c) => b.x > c.x0 - m && b.x < c.x1 + m && b.z > c.z0 - m && b.z < c.z1 + m - 0.15 && b.y > c.y0 && b.y < c.y1);
    const nom = this.dins >= 0 ? this.layout.cases[this.dins]!.nom : hyp(b.x + 58, b.z - 11) < 15 ? 'Casa a l’Ametlla' : this.alParc(b) ? 'El parc d’atraccions' : hyp(b.x - AVENTURA.x, b.z - AVENTURA.z) < 15 ? 'El parc d’aventures' : hyp(b.x - AERODROM.x, b.z - AERODROM.z) < 24 && !this.ocupada ? 'L’aeròdrom' : hyp(b.x - CAMP.x, b.z - CAMP.z) < 15 ? 'El campament' : hyp(b.x - ESCOLA.x, b.z - ESCOLA.z - 8) < 13.5 ? 'L’escola' : '';
    if (nom !== this.lloc) {
      this.lloc = nom;
      if (nom && !this.race && !this.ocupada) this.ui.zone(nom);
    }
    const g = this.layout.gelats;
    this.gelT -= dt;
    if (!this.act && !this.cine && !this.race && !this.ocupada && b.grounded && this.gelT < 0 && hyp(g.x - b.x, g.z - b.z) < 1.9 && Math.abs(g.y - b.y) < 1) this.act = { label: 'Demana un gelat', icon: 'gelat', run: this.gelat };
    // the beds upstairs: to sleep until it is night, or until morning
    if (!this.act && !this.cine && b.grounded && this.dins >= 0 && !['masia', 'escola'].includes(this.layout.cases[this.dins]!.model) && b.y > this.layout.cases[this.dins]!.y0 + 2) this.act = { label: this.esNit ? 'Desperta’t de dia' : 'Espera que es faci de nit', icon: 'casa', run: () => this.passaHores() };
    for (const p of this.layout.piscines) if (hyp(b.x - p.x, b.z - p.z) < hyp(b.x - this.bassa.x, b.z - this.bassa.z)) this.bassa = p;
    const p = this.bassa;
    this.moll = b.y < p.y && b.y > p.y - 0.6 && Math.abs(b.x - p.x) < p.hw && Math.abs(b.z - p.z) < p.hd;
  }
  /** the nearest pool, and whether she is paddling in it */
  private bassa!: Layout['piscines'][number];
  private moll = false;
  private readonly gelat = () => {
    const b = this.me.body;
    this.gelT = 25;
    this.audio.play('regal');
    const k = Math.floor(Math.random() * 3);
    this.fx.burst(b.x, b.y + b.h, b.z, { n: 22, color: [['#ff9ac4', '#ffffff'], ['#8a5a3c', '#ffe7b8'], ['#fff1c9', '#ffd83d']][k]!, kind: 1, size: 0.22, speed: 2.4, up: 4, life: 0.9 });
    if (k === 0) {
      this.superT = 10;
      this.say('Gelat de maduixa: ara corres molt!', 3000);
    } else if (k === 1) {
      this.soap.party(b.x, b.y + 1, b.z);
      this.say('Gelat de xocolata: quantes bombolles!', 3000);
    } else {
      this.tip(3, b.x, b.y, b.z);
      this.say('Gelat de vainilla: tres llumetes!', 3000);
    }
  };
  /** The clothes for where they are: snow suit, life jacket at sea and in the pool, summer, mountain or adventure. */
  private roba(): Outfit {
    const b = this.me.body;
    const p = this.bassa;
    if (this.mode?.roba) return this.mode.roba;
    if (this.mar.ocupada) return 'b';
    // in the pool, and until she walks away from it
    if (!this.ocupada && hyp(b.x - p.x, b.z - p.z) < 16 && (this.moll || (this.outfit.mar === 'b' && Math.abs(b.x - p.x) < p.hw + 2.5 && Math.abs(b.z - p.z) < p.hd + 2.5))) return 'b';
    if (this.zone === 'andorra' || this.karts.race?.g.id === 'kartPirineu') return 'n';
    if (this.zone === 'pirineu' || this.zone === 'garrotxa') return 'm';
    if (this.zone === 'bigues') return 'e';
    return this.zone === 'platja' || this.lloc === 'Casa a l’Ametlla' ? 'e' : 'a';
  }
  private robaT = 0;
  /** At once, without waiting to see whether she stays. */
  canviaRoba() { this.wear(this.roba()); }
  private wear(o: Outfit) {
    this.robaT = 0;
    for (const s of ['mar', 'mir'] as const)
      if (this.outfit[s] !== o) {
        this.outfit[s] = o;
        this.views[s].dress(o);
        const q = this.movers[s].body;
        this.fx.burst(q.x, q.y + 0.6, q.z, { n: 18, color: ['#ffffff', WHO_COLOR[s]], kind: 1, size: 0.2, speed: 2.4, up: 2.5 });
      }
  }

  // ------------------------------------------------------------------ help, arrows, bubbles, presents
  /** A fall or a mistake: the game takes note and helps a little more if it happens again. */
  stumble() {
    if (this.ajuda.fail(this.active, this.time) && this.ajuda.level(this.active) === 2) this.ui.toast('Tu pots! T’ajudo una mica', 2200);
  }
  /** Badges won just now, shown one at a time after whatever is on screen. */
  check() {
    const l = noves(this.save.data, this.layout.goals);
    if (!l.length) return;
    this.save.write();
    this.badges.push(...l);
    this.badgeT = Math.max(this.badgeT, 3.1);
  }
  private popped(x: number, y: number, z: number, r: number) {
    this.audio.play('pop', 1 - r * 2.5, this.side(x, z));
    this.fx.burst(x, y, z, { n: 9, color: ['#ffffff', '#bfefff', '#ffd1e8'], speed: 2.2, up: 1.4, size: 0.11, life: 0.45, gravity: 3, spread: r * 0.6 });
    this.save.data.pops++;
    if (++this.pops % 5 === 0) {
      this.save.guanya(1);
      this.audio.play('llumeta', 4);
      this.fx.burst(x, y, z, { n: 8, color: '#ffe27a', kind: 1, size: 0.2, speed: 2, up: 3, life: 0.7 });
      this.refreshHud();
    }
    this.check();
  }
  /** Left or right of the camera, for the ears: -1..1. */
  private side(x: number, z: number) {
    const b = this.me.body;
    const d = hyp(x - b.x, z - b.z);
    if (d < 0.5) return 0;
    const r = this.toWorld(1, 0);
    return (((x - b.x) * r.x + (z - b.z) * r.z) / d) * Math.min(1, d / 4) * 0.8;
  }
  private offer(q: Game['gifts'][number]): Action {
    const { r } = q;
    const d = this.save.data;
    if (!d.regals.includes(r.id)) {
      const n = r.need - d.total;
      if (n > 0) return { label: `Falten ${n} llumetes`, icon: 'regal', run: () => this.say(`Aquest regal s’obre quan n’has recollit ${r.need}. Te’n falten ${n}`) };
      return {
        label: 'Obre el regal', icon: 'regal', run: () => {
          d.regals.push(r.id);
          if (r.rastre) d.rastre = r.id;
          if (r.id === 'bombolles') this.soap.amount = 28;
          this.save.write();
          this.audio.play('regal');
          this.fx.burst(r.x, q.y + 0.9, r.z, { n: 50, color: [r.color, '#ffffff', '#ffd83d'], kind: 2, size: 0.17, speed: 3.6, up: 7, life: 1.6, gravity: 7 });
          this.say(r.diu, 3800);
          if (r.id === 'focs') this.partyT = 7;
        },
      };
    }
    if (r.id === 'focs') return { label: 'Focs artificials', icon: 'regal', run: () => { this.partyT = 7; } };
    if (r.id === 'bombolles') return { label: 'Fes bombolles', icon: 'regal', run: () => this.fx.burst(r.x, q.y + 1, r.z, { n: 24, color: ['#ffffff', '#bfefff', '#ffd1e8'], speed: 1.4, up: 3, size: 0.24, life: 1.8, gravity: -0.5, alpha: 0.7 }) };
    return { label: d.rastre === r.id ? 'Treu el rastre' : 'Posa el rastre', icon: 'regal', run: () => { d.rastre = d.rastre === r.id ? '' : r.id; this.save.write(); this.audio.play('regal'); } };
  }
  private updateExtras(dt: number, t: number) {
    const m = this.me;
    const b = m.body;
    this.soap.update(dt, t, this.world, b);
    for (const q of this.gifts) {
      q.o.visible = hyp(q.r.x - b.x, q.r.z - b.z) < 70;
      if (!q.o.visible) continue;
      const mine = this.save.data.regals.includes(q.r.id);
      const ready = !mine && this.save.data.total >= q.r.need;
      const k = ready ? Math.abs(Math.sin(t * 4 + q.r.x)) : 0;
      q.o.position.y = q.y + k * 0.22;
      q.o.scale.set(1 - k * 0.05, 1 + k * 0.07, 1 - k * 0.05);
    }
    // trail won in the cabin
    this.trailT -= dt;
    const r = this.save.data.rastre;
    if (r && m.speed > 2.5 && this.trailT < 0 && !b.swimming) {
      this.trailT = 0.055;
      const a = m.yaw;
      const o = { n: 1, color: '#ffe27a', speed: 0.3, up: 0.5, life: 0.9, gravity: 0.4, spread: 0.12 };
      if (r === 'rcors') this.fx.burst(b.x - Math.sin(a) * 0.3, b.y + 0.4, b.z - Math.cos(a) * 0.3, { ...o, color: ['#ff7fb2', '#f0484e', '#ffb3cf'], kind: 3, size: 0.24, up: 0.9, gravity: 0 });
      else if (r === 'rneu') this.fx.burst(b.x - Math.sin(a) * 0.3, b.y + 0.7, b.z - Math.cos(a) * 0.3, { ...o, n: 2, color: ['#ffffff', '#bfe6ff'], size: 0.15, spread: 0.4, up: 0.8, gravity: 1.4, life: 1.1 });
      else if (r === 'estrelles') this.fx.burst(b.x - Math.sin(a) * 0.3, b.y + 0.35, b.z - Math.cos(a) * 0.3, { ...o, kind: 1, size: 0.2 });
      else for (let i = 0; i < 3; i++) this.fx.burst(b.x - Math.sin(a) * 0.3, b.y + 0.25 + i * 0.16, b.z - Math.cos(a) * 0.3, { ...o, color: RAINBOW[(i * 2 + (Math.floor(t * 9) % 2)) % 6]!, size: 0.24 });
    }
    // sounds that come from a place, and friends that call when somebody is near
    const near = (x: number, z: number, reach: number) => Math.max(0, 1 - hyp(x - b.x, z - b.z) / reach) ** 2;
    this.audio.place('aigua', near(32, -59, 42), this.side(32, -59));
    this.audio.place('font', near(0, 0, 17) * 0.45, this.side(0, 0));
    this.audio.place('mar', near(b.x, 66, 44) * 0.8, this.side(b.x, 90) * 0.5);
    this.callT -= dt;
    if (this.callT < 0 && !this.cine && !this.race) {
      this.callT = 4.5;
      for (const p of this.pets) {
        const d = hyp(p.x - b.x, p.z - b.z);
        if (p.saved || d > 26 || d < 2) continue;
        this.audio.play('crida', 0, this.side(p.x, p.z), 1 - (d / 26) * 0.75);
        this.fx.burst(p.x, p.y + 1.9, p.z, { n: 3, color: '#ffffff', kind: 1, size: 0.3, speed: 0.6, up: 1.4, gravity: 0, life: 0.9 });
        break;
      }
    }
    if (this.badges.length && (this.badgeT -= dt) < 0) {
      const q = this.badges.shift()!;
      this.badgeT = 2.8;
      this.ui.badge(q.nom, q.color);
      this.audio.play('insignia');
    }
    this.updateArrows(dt, t);
  }
  // ------------------------------------------------------------------ the kitten and the puppy
  private updateMascota(dt: number, t: number) {
    const p = this.mascota;
    const m = this.me;
    const b = m.body;
    let permis: Permis = this.cine || this.flying(m) || m.hook ? 'pausa' : 'si';
    if (this.race || this.ocupada || this.muntades || this.challenges.some(running)) permis = 'no';
    else if (this.visites.some(present) && !p.aqui) permis = 'pausa';
    if (!p.aqui && p.wait < dt * 2) {
      // the one that has come less; each visit the other one
      const d = this.save.data.mascotes;
      p.qui = this.lastPet ? (this.lastPet === 'gatet' ? 'gosset' : 'gatet') : d.gatet < d.gosset ? 'gatet' : 'gosset';
      p.model = p.qui === 'gatet' ? 'gatet' : this.salsitxa ? 'salsitxa' : 'gosset';
    }
    p.update(dt, this.world, b, m.yaw, permis, this.soap);
    this.mascotaView.update(p, dt, t);
    const bl = this.mascotaBlob;
    bl.visible = p.aqui;
    if (!p.aqui) return;
    const q = p.body;
    const g = this.world.support(q.x, q.z, q.y + 0.3, 0.1);
    bl.position.set(q.x, g.y + 0.025, q.z);
    bl.scale.setScalar(0.3);
    (bl.material as THREE.ShaderMaterial).uniforms.uA!.value = q.y - g.y < 0.12 ? 0.22 : 0.4;
    if (p.estat === 'caricia') {
      this.pushing = true;
      m.yaw = Math.atan2(q.x - b.x, q.z - b.z);
      if (Math.random() < dt * 9) this.fx.burst(q.x, q.y + 0.75, q.z, { n: 1, color: ['#ff6fa8', '#ff9ac4'], kind: 3, size: 0.24, speed: 0.5, up: 1.5, life: 1.1, gravity: -0.4, spread: 0.22 });
    }
    // the light and the hook keep the button when they are needed
    if (this.act || permis !== 'si' || (this.active === 'mir' && this.hookTarget() >= 0)) return;
    const can = p.pot(b);
    if (!can || this.challenges.some((c) => c instanceof Flors && !c.done && hyp(c.g.at.x - b.x, c.g.at.z - b.z) < 14)) return;
    const cat = p.qui === 'gatet';
    if (can === 'acaricia') this.act = { label: cat ? 'Acaricia el gatet' : 'Acaricia el gosset', icon: 'cor', run: this.petStroke };
    else this.act = { label: cat ? 'Fes-li bombolles' : 'Tira-li la pilota', icon: cat ? 'bombolla' : 'pilota', run: this.petPlay };
  }
  private lastPet: Mascota['qui'] | null = null;
  /** the next puppy is a dachshund: one visit yes, one visit no */
  private salsitxa = Math.random() < 0.5;
  private readonly petStroke = () => this.mascota.acaricia();
  private readonly petPlay = () => this.mascota.juga(this.world, this.me.body, this.me.yaw, this.soap);
  /** Small sparks as a present: they go straight to the counter. */
  /** One little light that falls from somewhere. */
  premia(x: number, y: number, z: number) {
    this.audio.play('llumeta', 3);
    this.fx.burst(x, y, z, { n: 10, color: ['#ffd83d', '#fff2b0'], kind: 1, size: 0.24, speed: 1.4, up: 2, life: 0.9 });
    this.tip(1, x, y, z);
  }
  tip(n: number, x: number, y: number, z: number) {
    this.save.guanya(n);
    this.audio.play('llumeta', n);
    this.fx.burst(x, y + 0.5, z, { n: n * 4, color: '#ffe27a', kind: 1, size: 0.24, speed: 2.2, up: 4, life: 0.9 });
    this.refreshHud();
  }
  private onMascota(f: Fet, x: number, y: number, z: number) {
    const p = this.mascota;
    const cat = p.qui === 'gatet';
    const pan = this.side(x, z);
    const speak = (k: number, v = 1) => this.audio.play(cat ? 'miau' : 'bup', k, pan, v);
    switch (f) {
      case 'arriba':
        this.lastPet = p.qui;
        if (!cat) this.salsitxa = !this.salsitxa;
        speak(1, 0.8);
        this.say(cat ? 'Mira, ve un gatet!' : p.model === 'salsitxa' ? 'Mira, ve un gos salsitxa!' : 'Mira, ve un gosset!');
        break;
      case 'crida':
        speak(0, 0.7);
        this.fx.burst(x, y + 0.85, z, { n: 2, color: '#ffffff', kind: 1, size: 0.24, speed: 0.5, up: 1.3, gravity: 0, life: 0.8 });
        if (!this.save.data.seen.includes('mascota')) {
          this.save.data.seen.push('mascota');
          this.say('Queda’t quieta al seu costat i acaricia’l', 3600);
        }
        break;
      case 'caricia':
        if (cat) this.audio.play('ronc', 0, pan);
        else speak(1, 0.8);
        break;
      case 'amic':
        this.audio.play('be');
        this.say(cat ? 'Li agrades! Fes-li bombolles i les caçarà' : 'Li agrades! Tira-li la pilota i te la tornarà', 3400);
        break;
      case 'llança':
        if (cat) {
          this.audio.play('bombolla');
          speak(1, 0.7);
        } else {
          this.audio.play('plana');
          speak(1);
        }
        break;
      case 'bot': this.audio.play('bota', 0, pan); break;
      case 'salta': if (p.estat === 'bombolles') this.audio.play('plana', 0, pan, 0.5); break;
      case 'torna':
        speak(0);
        this.tip(3, x, y, z);
        break;
      case 'ronda':
        this.tip(3, x, y, z);
        if (p.caught) this.say(p.caught === 1 ? 'El gatet ha caçat 1 bombolla!' : `El gatet ha caçat ${p.caught} bombolles!`);
        break;
      case 'cava':
        this.audio.play('cava', 0, pan);
        this.fx.burst(x + Math.sin(p.yaw) * 0.3, y + 0.05, z + Math.cos(p.yaw) * 0.3, { n: 5, color: ['#b98a55', '#8a6236', '#d9b07a'], size: 0.13, speed: 1.4, up: 2.8, life: 0.55, gravity: 9 });
        break;
      case 'tresor': {
        const d = this.save.data;
        d.mascotes[p.qui]++;
        this.tip(10, x, y, z);
        this.audio.play('regal', 0, pan);
        this.fx.burst(x, y + 0.3, z, { n: 26, color: ['#ffd83d', '#ff7fb2', '#3fa7e8', '#ffffff'], kind: 2, size: 0.16, speed: 2.6, up: 6, life: 1.4, gravity: 7 });
        this.say(cat ? 'El gatet ha trobat un tresor: 10 llumetes!' : 'El gosset ha desenterrat un tresor: 10 llumetes!', 3400);
        this.save.write();
        this.check();
        break;
      }
      case 'adeu':
        speak(1, 0.8);
        if (p.rondes >= RONDES) this.say(cat ? 'Adeu, gatet! Tornarà aviat' : 'Adeu, gosset! Tornarà aviat');
        break;
      case 'puf': this.fx.burst(x, y + 0.3, z, { n: 12, color: '#ffffff', size: 0.3, speed: 1.2, up: 1, life: 0.5, gravity: 0, alpha: 0.7 }); break;
    }
  }
  // ------------------------------------------------------------------ the family comes to visit
  private updateVisita(p: Papis, dt: number) {
    const m = this.me;
    const b = m.body;
    let permis: Permis = this.cine || this.flying(m) || m.hook || this.pushing ? 'pausa' : 'si';
    if (this.race || this.ocupada || this.muntades || this.challenges.some(running)) permis = 'no';
    else if (!p.aqui && (this.mascota.aqui || this.visites.some(present))) permis = 'pausa';
    p.update(dt, this.world, b, m.yaw, permis, m.t.speed * m.boost);
    if (p.estat === 'abraca') {
      this.hug = true;
      const near = [p.a, p.b].reduce((q, r) => (r && q && hyp(r.body.x - b.x, r.body.z - b.z) < hyp(q.body.x - b.x, q.body.z - b.z) ? r : q))!;
      m.yaw = Math.atan2(near.body.x - b.x, near.body.z - b.z);
      const o = this.pal;
      const far = p.b && near === p.a ? p.b : p.a;
      o.yaw = Math.atan2(far.body.x - o.body.x, far.body.z - o.body.z);
      if (Math.random() < dt * 12) this.fx.burst(near.body.x, b.y + 1.3, near.body.z, { n: 1, color: ['#ff6fa8', '#ff9ac4', '#f0484e'], kind: 3, size: 0.3, speed: 0.6, up: 1.6, life: 1.2, gravity: -0.4, spread: 0.4 });
    }
    this.vesteix(p, p.ell, dt);
    this.vesteix(p, p.ella, dt);
    if (this.act || permis !== 'si') return;
    const can = p.pot(b);
    if (can === 'abraca') this.act = { label: abraca(p), icon: 'cor', run: () => p.abraca() };
    else if (can === 'juga') this.act = { label: JOC[p.familia][p.qui === 'ella' ? 'ella' : 'ell'], icon: 'joc', run: () => p.juga(this.world, this.me.body, this.me.yaw) };
  }
  /** The golden comes and goes with the uncle and the aunt. */
  private updateGolden(dt: number, t: number) {
    const g = this.golden;
    const b = this.me.body;
    g.update(dt, this.world, this.tiets, b);
    this.goldenView.update(g, dt, t);
    this.goldenBlob.visible = g.aqui;
    if (!g.aqui) return;
    const s = this.world.support(g.body.x, g.body.z, g.body.y + 0.3, 0.1);
    this.goldenBlob.position.set(g.body.x, s.y + 0.025, g.body.z);
    this.goldenBlob.scale.setScalar(0.46);
    if (g.estat === 'caricia' && Math.random() < dt * 8) this.fx.burst(g.body.x, g.body.y + 1.1, g.body.z, { n: 1, color: ['#ff6fa8', '#ffb62e', '#ff9ac4'], kind: 3, size: 0.28, speed: 0.6, up: 1.5, life: 1.1, gravity: -0.4, spread: 0.3 });
    // the button is for whoever is closest
    const d = hyp(g.body.x - b.x, g.body.z - b.z);
    const primer = !this.tiets.pot(b) || [this.tiets.a, this.tiets.b].every((q) => !q || hyp(q.body.x - b.x, q.body.z - b.z) > d);
    if (!this.act && primer && !this.tiets.jugant && !this.race && !this.cine && !this.ocupada && b.grounded && g.pot(b)) this.act = { label: 'Acaricia el golden', icon: 'cor', run: () => g.acaricia() };
  }
  private onGolden(f: FetGolden) {
    const { x, y, z } = this.golden.body;
    const pan = this.side(x, z);
    if (f === 'puf') this.fx.burst(x, y + 0.5, z, { n: 16, color: '#ffffff', size: 0.36, speed: 1.5, up: 1.1, life: 0.5, gravity: 0, alpha: 0.7 });
    else if (f === 'borda') this.audio.play('bup', 1, pan, 0.6);
    else if (f === 'arriba') {
      this.audio.play('bup', 1, pan, 0.7);
      if (!this.save.data.seen.includes('golden')) {
        this.save.data.seen.push('golden');
        this.tips.push({ t: 6, text: 'Els tiets porten el seu golden! Acosta-t’hi i acaricia’l' });
      }
    } else {
      this.audio.play('bup', 1, pan, 0.5);
      this.audio.play('abraca');
    }
  }
  /** The picture of one of them: clothes, gesture and shadow. */
  private vesteix(p: Papis, q: Papi, dt: number) {
    const v = this.papiViews[q.qui];
    const bl = this.papiBlobs[q.qui];
    v.root.visible = bl.visible = p.aqui && (q === p.a || q === p.b);
    if (!v.root.visible) return;
    v.mood = q.gest;
    const o: Outfit = this.zone === 'pirineu' || this.zone === 'andorra' || this.zone === 'garrotxa' ? 'm' : 'e';
    if (v.worn !== o) v.dress(o);
    v.update(q, dt);
    const g = this.world.support(q.body.x, q.body.z, q.body.y + 0.3, 0.1);
    bl.position.set(q.body.x, g.y + 0.025, q.body.z);
    bl.scale.setScalar(0.42);
    (bl.material as THREE.ShaderMaterial).uniforms.uA!.value = q.body.y - g.y < 0.12 ? 0.24 : 0.4;
  }
  private onVisita(p: Papis, f: FetPapis, w: Papi) {
    const { x, y, z } = w.body;
    const pan = this.side(x, z);
    const veu = p.qui === 'ella' ? 1 : 0;
    const d = this.save.data;
    const conf = (n: number) => this.fx.burst(x, y + 1.7, z, { n, color: ['#ffd83d', '#ff7fb2', '#3fa7e8', '#52c46a'], kind: 2, size: 0.16, speed: 3, up: 5, life: 1.5, gravity: 6 });
    const diu = frase(p, f);
    if (diu) this.say(diu[0], diu[1]);
    switch (f) {
      case 'arriba':
      case 'casa': this.audio.play('amic', 0, pan); break;
      case 'crida': this.audio.play('riu', veu, pan, 0.8); break;
      case 'abraca': this.audio.play('abraca'); break;
      case 'amic': this.audio.play('be'); break;
      case 'comença': this.audio.play(veu ? 'click' : 'riu', 0, pan); break;
      case 'pillat':
        this.audio.play('riu', 0, pan);
        this.audio.play('nota', p.n);
        conf(12);
        break;
      case 'pessigolles':
        this.audio.play('riu', 0, pan);
        this.audio.play('riu', 1, pan, 0.8);
        this.fx.burst(this.me.body.x, y + 1.1, this.me.body.z, { n: 8, color: ['#ff6fa8', '#ffd83d'], kind: 3, size: 0.26, speed: 1.2, up: 2, life: 0.9, gravity: 0 });
        break;
      case 'ara':
        this.audio.play('compte', 1);
        this.ui.count('Ara!');
        break;
      case 'salt':
        this.audio.play('nota', p.n - 1);
        conf(10);
        break;
      case 'un':
      case 'dos':
      case 'tres': {
        const k = f === 'un' ? 0 : f === 'dos' ? 1 : 2;
        this.audio.play('nota', k);
        this.ui.count(['Un', 'Dos', 'Tres'][k]!);
        break;
      }
      case 'mira':
        this.audio.play('compte', 1);
        this.ui.count('Quieta!');
        break;
      case 'vista': this.audio.play('riu', 1, pan); break;
      case 'fred':
      case 'tebi':
      case 'calent': this.audio.play('nota', { fred: 0, tebi: 3, calent: 6 }[f]); break;
      case 'tocada':
        this.audio.play('be');
        conf(16);
        break;
      case 'berenar':
        this.audio.play('regal', 0, pan);
        if (p.familia !== 'tiets') this.fx.burst(x, y + 1.1, z, { n: 14, color: ['#e8a03c', '#f0484e', '#8a5a3c'], size: 0.2, speed: 1.6, up: 3, life: 0.9, gravity: 7 });
        break;
      case 'premi': {
        if (p.a) d.papis[p.a.qui]++;
        if (p.b) d.papis[p.b.qui]++;
        conf(30);
        this.tip(premi(p), x, y + 1, z);
        if (p.qui === 'tots') {
          this.superT = 12;
          if (p.familia === 'tiets') this.ui.flaix();
        }
        this.save.write();
        this.check();
        break;
      }
      case 'adeu': this.audio.play('riu', veu, pan, 0.7); break;
      case 'puf': this.fx.burst(x, y + 0.8, z, { n: 18, color: '#ffffff', size: 0.4, speed: 1.6, up: 1.2, life: 0.5, gravity: 0, alpha: 0.7 }); break;
    }
  }

  // ------------------------------------------------------------------ horse and pony, and the bicycles
  /** sitting on something that they drive themselves */
  get muntades() { return this.cavalls.muntat || this.bicis.muntat; }
  private get muntura() { return this.bicis.muntat ? { c: this.bicis, v: this.biciViews } : { c: this.cavalls, v: this.cavallViews }; }
  /** Both get on at once. */
  munta(que: 'cavall' | 'bici' = 'cavall') {
    const bici = que === 'bici';
    if ((bici ? this.bicis : this.cavalls).muntat) return;
    if (this.muntades) {
      // from the saddle of one to the saddle of the other, where they are
      this.baixa(true);
    }
    const { c: l, v: views } = bici ? { c: this.bicis, v: this.biciViews } : { c: this.cavalls, v: this.cavallViews };
    this.karts.dismount();
    this.finishFlights();
    this.crumbs = [];
    l.munta(this.movers);
    for (const s of ['mar', 'mir'] as const) {
      const c = l[s];
      this.movers[s].place(c.x, c.y + 0.02, c.z, c.yaw);
      const v = views[s];
      this.views[s].sit(v.sella, v.seient, v.enrere, true);
    }
    this.toc();
    if (!this.save.data.seen.includes(que)) {
      this.save.data.seen.push(que);
      this.say(bici ? 'En bici! El botó de l’acció fa sonar el timbre. Toca Baixa per baixar' : 'A cavall! Corre i salta. Toca Baixa per baixar', 4200);
    }
  }
  /** The horse neighs, the bicycle rings. */
  private toc() {
    if (!this.bicis.muntat) return this.audio.play('renill', this.active === 'mar' ? 1 : 0);
    this.audio.play('timbre', this.active === 'mar' ? 1 : 0);
  }
  /** Off the horse and the pony; home = they go back to the closest rail. */
  baixa(home = false) {
    if (!this.muntades) return;
    const { c: l } = this.muntura;
    l.baixa(this.world, this.movers);
    for (const s of ['mar', 'mir'] as const) {
      this.views[s].stand(this.scene);
      this.views[s].pedal = null;
      const c = l[s];
      if (home) this.fx.burst(c.x, c.y + 0.8, c.z, { n: 16, color: '#ffffff', size: 0.4, speed: 1.6, up: 1.2, life: 0.5, gravity: 0, alpha: 0.7 });
    }
    this.crumbs = [];
    if (home) l.torna();
  }
  private readonly pujar = () => this.munta();
  private readonly pedalar = () => this.munta('bici');
  private readonly baixar = () => this.baixa();
  private updateCavalls() {
    const b = this.me.body;
    if (this.muntades) {
      const bici = this.bicis.muntat;
      // no swimming and no horses inside the house
      const porta = this.layout.cases.some((c) => hyp(c.porta.x - b.x, c.porta.z - b.z) < 2.3 && Math.abs(c.porta.y - b.y) < 2);
      if (b.swimming || this.pal.body.swimming || this.dins >= 0 || porta) {
        if (this.race) this.race.abort();
        this.baixa(true);
        const aigua = b.swimming || this.pal.body.swimming;
        this.say(bici ? (aigua ? 'Les bicis no neden! Les trobareu al seu lloc' : 'Les bicis us esperen fora') : aigua ? 'A l’aigua no hi van! T’esperen a la quadra' : 'El cavall i el poni t’esperen fora', 2600);
      } else if (!this.act && !this.cine && !this.race && b.grounded) this.act = { label: bici ? 'Baixa de la bici' : this.secrets.sobre?.s === this.active ? 'Baixa de l’unicorn' : this.active === 'mar' ? 'Baixa del poni' : 'Baixa del cavall', icon: 'baixa', munta: true, run: this.baixar };
      return;
    }
    if (this.act || this.cine || this.race || this.ocupada || !b.grounded || b.swimming || this.flying(this.me)) return;
    if (this.cavalls.prop('mar', b) || this.cavalls.prop('mir', b)) this.act = { label: this.active === 'mar' ? 'Munta el poni' : 'Munta el cavall', icon: 'cavall', munta: true, run: this.pujar };
    else if (this.bicis.prop('mar', b) || this.bicis.prop('mir', b)) this.act = { label: 'Puja a la bici', icon: 'bici', munta: true, run: this.pedalar };
  }
  private updateArrows(dt: number, t: number) {
    const b = this.me.body;
    this.stillT = this.me.speed > 0.6 ? 0 : this.stillT + dt;
    const c = this.challenges.find((q) => q.g.id === this.tracked);
    const to = c && (!c.done || this.guided) ? c.g : null;
    if (!to || this.race || this.ocupada || this.cine || c!.running) {
      this.arrows.count = 0;
      this.way.length = 0;
      this.wayTo = '';
      return;
    }
    this.wayT -= dt;
    if (this.wayT < 0 || this.wayTo !== to.id) {
      this.wayT = 0.6;
      this.wayTo = to.id;
      this.way = this.nav.way(b, to.at);
    }
    // always for Martina; Mireia sees them when she stops to think
    const on = this.save.data.set.fletxes && (this.active === 'mar' || this.stillT > 3.5 || this.ajuda.level('mir') > 0);
    let n = 0;
    if (on && hyp(to.at.x - b.x, to.at.z - b.z) > 6) {
      if (this.arrowWho !== to.who) (this.arrows.material as THREE.MeshBasicMaterial).color.set(WHO_COLOR[(this.arrowWho = to.who)]);
      let s = 2.2 + ((t * 1.5) % 1.7);
      let run = 0;
      let px = b.x;
      let pz = b.z;
      let py = b.y;
      for (let i = 1; i < this.way.length && n < ARROWS; i++) {
        const q = this.way[i]!;
        const l = hyp(q.x - px, q.z - pz);
        for (; s <= run + l && n < ARROWS && s < 17; s += 1.7) {
          const k = l ? (s - run) / l : 0;
          const x = px + (q.x - px) * k;
          const z = pz + (q.z - pz) * k;
          const g = this.world.support(x, z, py + (q.y - py) * k + 1.1);
          // no arrow over a gap: the next one is on the other side
          if (g.water || Math.abs(g.y - py - (q.y - py) * k) > 1.3) continue;
          this.o3.position.set(x, g.y + 0.09, z);
          const [ux, uz] = l ? [(q.x - px) / l, (q.z - pz) / l] : [0, 1];
          const top = g.y;
          const h = (a: number, c: number) => {
            const y = this.world.support(x + ux * a - uz * c, z + uz * a + ux * c, top + 0.6).y;
            return Math.abs(y - top) < 0.6 ? y - top : 0;
          };
          const [f, k0, s0, s1] = [h(0.45, 0), h(-0.45, 0), h(0, 0.45), h(0, -0.45)];
          this.o3.rotation.set(-Math.atan2(f - k0, 0.9), Math.atan2(ux, uz), Math.atan2(s1 - s0, 0.9), 'YXZ');
          this.o3.position.y = Math.max(top, top + (f + k0) / 2, top + (s0 + s1) / 2) + 0.1;
          this.o3.scale.setScalar(Math.min(1, (s - 1.9) / 1.4) * Math.min(1, (17 - s) / 3) * 1.05);
          this.o3.updateMatrix();
          this.arrows.setMatrixAt(n++, this.o3.matrix);
          this.o3.rotation.set(0, 0, 0, 'XYZ');
        }
        run += l;
        px = q.x;
        pz = q.z;
        py = q.y;
      }
    }
    this.arrows.count = n;
    if (n) this.arrows.instanceMatrix.needsUpdate = true;
  }

  private fireworks(dt: number) {
    this.partyT -= dt;
    if (Math.random() < dt * 3.4) {
      const a = Math.random() * 6.28;
      const c = ['#ff7fb2', '#ffd83d', '#49c3dc', '#8d6be0', '#52c46a', '#ff9a2e'][Math.floor(Math.random() * 6)]!;
      this.fx.burst(Math.sin(a) * 9, 9 + Math.random() * 5, -8 + Math.cos(a) * 6, { n: 34, color: [c, '#ffffff'], kind: 1, size: 0.42, speed: 5, up: 5, life: 1.4, gravity: 4 });
      this.audio.play('petard');
    }
  }
}
