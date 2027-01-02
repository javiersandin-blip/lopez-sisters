/** Camping in the woods as it is seen and played: the fire, the sky and the tent. The rules are in acampada.ts. */
import * as THREE from 'three';
import type { FollowCamera } from '../engine/camera.ts';
import { FOCS, shared } from '../engine/materials.ts';
import { clamp, damp, hyp } from '../engine/math.ts';
import { CAMP } from '../worlds/campescola.ts';
import { angle, Brases, CEL, Cerca, direccio, NUVOLS, POL, Torrat, type Dir, type FetTorrat } from './acampada.ts';
import type { Action } from './challenges.ts';
import type { Game } from './game.ts';
import type { Mood, Outfit } from './sister.ts';
import { fet, molts, SIS, Viatge, type Of } from './viatge.ts';

const O = new THREE.Object3D();
const V = new THREE.Vector3();
const U = new THREE.Vector3();
const QUI = { mar: 'Martina', mir: 'Mireia' } as const;
const DEIXA = 'Per deixar-ho, toca la creu de dalt';

/** What the three activities share: their place, and the night that falls when one begins. */
abstract class Nocturna<K extends 'foguera' | 'estels' | 'tenda'> extends Viatge<Of<K>> {
  get roba(): Outfit { return 'm'; }
  protected override entra(que: string, ajuda: string) {
    super.entra(que, ajuda);
    this.game.acampa();
  }
  protected override neteja() {
    for (const s of SIS) {
      const v = this.game.views[s];
      v.jeu = v.dorm = v.pal = false;
      v.mood = 'normal';
    }
  }
}

// ------------------------------------------------------------------ the fire
function flama() {
  return new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2).translate(0, 0.92, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: shared.uTime, uK: { value: 0 }, uV: { value: 0 } },
    // it turns around its own axis to look at the camera
    vertexShader: `varying vec2 vU; void main(){ vU = vec2(uv.x * 2. - 1., uv.y);
      vec3 o = modelMatrix[3].xyz; vec3 d = cameraPosition - o; vec2 r = normalize(vec2(d.z, -d.x));
      vec3 p = o + vec3(r.x * position.x, position.y, r.y * position.x); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec2 vU; uniform float uTime, uK, uV;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float y = vU.y / max(uK, .05), t = uTime;
        float w = n(vec2(vU.x * 2.2, vU.y * 3. - t * 2.6)) * .6 + n(vec2(vU.x * 5. + 9., vU.y * 6. - t * 4.4)) * .4;
        float x = vU.x - uV * y * y * .22 + (w - .5) * .75 * y;
        // three tongues, the middle one taller
        float a = 1. - smoothstep(0., 1., abs(x) / (.58 * (1. - y * .72)) );
        float b = 1. - smoothstep(0., 1., abs(x + .28 + .06 * sin(t * 5.)) / (.3 * (1. - y * 1.25)));
        float c = 1. - smoothstep(0., 1., abs(x - .3 - .05 * sin(t * 6.3)) / (.28 * (1. - y * 1.4)));
        float f = max(a * step(y, 1.36), max(b * step(y, .78), c * step(y, .7)));
        f *= smoothstep(1.3, .35, y + w * .5) * smoothstep(0., .07, vU.y) * (1. - smoothstep(.86, 1., abs(vU.x)));
        vec3 k = mix(vec3(.95, .13, .02), vec3(1., .5, .07), smoothstep(.1, .42, f));
        k = mix(k, vec3(1., .78, .3), smoothstep(.5, .95, f));
        gl_FragColor = vec4(k * smoothstep(.02, .3, f) * .82 * min(1., uK * 2.), 1.);
        #include <colorspace_fragment>
      }`,
  }));
}
const BLANC = new THREE.Color('#fffaf0');
const ROS = new THREE.Color('#dd9a45');
const FOSC = new THREE.Color('#6b3a1c');
const CARBO = new THREE.Color('#1d1512');

export class Foguera extends Nocturna<'foguera'> {
  override readonly asseguda = true;
  readonly rumb = 0;
  readonly pitch = 0.2;
  readonly mira: { x: number; y: number; z: number };
  brases: Brases | null = null;
  sim: Torrat | null = null;
  /** how big the flames are and how big they want to be */
  private alt = 0;
  private vol = 0;
  private readonly foc = flama();
  private readonly branques: THREE.InstancedMesh;
  readonly tenen: boolean[];
  buscant = false;
  private readonly seients: THREE.Group[] = [];
  private readonly pals: { pal: THREE.Group; nuvol: THREE.Mesh; mat: THREE.MeshStandardMaterial; baixa: number }[] = [];
  private prem = false;
  private altra = 0;
  private espurna = 0;
  private cruix = 0;
  private fi = 0;
  constructor(game: Game, g: Of<'foguera'>) {
    super(game, g);
    const { foc } = g;
    this.mira = { x: foc.x, y: foc.y + 0.82, z: foc.z };
    this.foc.position.set(foc.x, foc.y + 0.12, foc.z);
    this.foc.renderOrder = 8;
    this.foc.visible = false;
    this.branques = molts(game, 'branca', g.branques.length);
    this.tenen = g.branques.map(() => false);
    this.group.add(this.foc, this.branques);
    g.seients.forEach((p) => {
      const s = new THREE.Group();
      s.position.set(p.x, p.y, p.z);
      s.rotation.y = Math.atan2(foc.x - p.x, foc.z - p.z);
      this.seients.push(s);
      const pal = game.view.mesh('pal_nuvol');
      // its own colour: it changes as it toasts
      const mat = new THREE.MeshStandardMaterial({ color: BLANC, roughness: 0.85 });
      const nuvol = new THREE.Mesh(game.view.assets.get('nuvolet').toy, mat);
      pal.visible = nuvol.visible = false;
      game.scene.add(pal, nuvol);
      this.pals.push({ pal, nuvol, mat, baixa: 0 });
      this.group.add(s);
    });
    this.tinta();
  }
  get dist() { return this.sim ? 4.3 : 4.9; }
  get encesa() { return this.vol > 0; }
  get n() { return this.tenen.filter(Boolean).length; }
  private get llenya() { return this.done || this.n >= this.tenen.length; }
  private tinta() {
    this.g.branques.forEach((p, i) => {
      O.position.set(p.x, p.y + 0.12, p.z);
      O.rotation.set(0, i * 2.1, 0);
      O.scale.setScalar(this.tenen[i] ? 0.0001 : 1.25);
      O.updateMatrix();
      this.branques.setMatrixAt(i, O.matrix);
    });
    fet(this.branques);
  }
  /** Out: they have gone, or it is morning. */
  apaga() {
    this.vol = 0;
    this.buscant = false;
    this.tenen.fill(false);
    this.tinta();
  }
  protected override undone() {
    super.undone();
    if (this.tenen) this.apaga();
  }

  // ------------------------------------------------------------------ on foot: wood for the fire
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.foc, 3.1)) return null;
    if (this.encesa) return { label: 'Torra núvols', icon: 'foc', run: () => this.start() };
    if (this.llenya) return { label: 'Encén el foc', icon: 'foc', run: () => this.start() };
    return { label: this.buscant ? `Falten ${this.tenen.length - this.n} branques` : 'Busca llenya', icon: 'foc', run: () => this.busca() };
  }
  private busca() {
    this.buscant = true;
    this.game.acampa();
    this.game.say('Reculliu cinc branques entre els arbres per fer foc', 3600);
  }
  override tick(dt: number) {
    const { game: g } = this;
    const b = g.me.body;
    const d = hyp(b.x - CAMP.x, b.z - CAMP.z);
    if (this.encesa && !this.running && (d > 70 || !g.camp.on)) this.apaga();
    if (!this.group.visible) return;
    if (!this.llenya && !this.running && !g.race && !g.ocupada && !g.cine)
      this.g.branques.forEach((p, i) => {
        if (this.tenen[i] || hyp(b.x - p.x, b.z - p.z) > 1.15 || Math.abs(b.y - p.y) > 1.3) return;
        if (!this.buscant) this.busca();
        this.tenen[i] = true;
        g.audio.play('pasFusta');
        g.audio.play('nota', this.n - 1);
        g.fx.burst(p.x, p.y + 0.5, p.z, { n: 12, color: ['#ffe27a', '#ffffff'], kind: 1, size: 0.2, speed: 2, up: 3, life: 0.8 });
        this.tinta();
        if (this.llenya) g.say('Ja tenim prou llenya! Torneu a la rotllana de pedres', 3200);
        else g.ui.toast(`${this.n} de ${this.tenen.length} branques`, 1100);
      });
    // a wink where there is one left
    if (!this.llenya && Math.random() < dt * 1.6) {
      const i = Math.floor(Math.random() * this.tenen.length);
      const p = this.g.branques[i]!;
      if (!this.tenen[i]) g.fx.burst(p.x, p.y + 0.45, p.z, { n: 2, color: '#ffe9a0', kind: 1, size: 0.2, speed: 0.5, up: 1, life: 0.8, gravity: 0.5 });
    }
  }

  // ------------------------------------------------------------------ sitting by the fire
  start() {
    const { game: g } = this;
    const sis = g.active;
    this.entra(this.encesa ? 'nuvols' : 'foc', this.encesa ? 'Mantén premut per posar el núvol al foc i deixa’l anar quan sigui ros!' : 'Bufa les brases: toca el botó gran!');
    SIS.forEach((s) => {
      const i = s === 'mir' ? 0 : 1;
      const p = this.g.seients[i]!;
      g.situa(s, p.x, p.y, p.z, this.seients[i]!.rotation.y, 0);
      g.views[s].sit(this.seients[i]!, s === 'mar' ? 0.49 : 0.52, 0.02);
    });
    this.fi = 0;
    this.prem = false;
    if (this.encesa) this.torra();
    else {
      this.brases = new Brases(sis);
      g.ui.drive('golf', 'foc', 'Bufa');
    }
    g.cam.snap(this.mira.x, this.mira.y, this.mira.z, 0);
  }
  private torra() {
    const { game: g } = this;
    this.brases = null;
    const s = (this.sim = new Torrat(g.active, g.ajuda.level(g.active)));
    s.onEvent = (e) => this.on(e);
    g.ui.drive('golf', 'nuvol', 'Mantén premut per torrar el núvol');
    for (const v of SIS) g.views[v].pal = true;
    for (const p of this.pals) p.pal.visible = p.nuvol.visible = true;
    this.altra = 0;
  }
  protected override neteja() {
    super.neteja();
    this.sim = this.brases = null;
    this.game.ui.poder(null);
    for (const p of this.pals) p.pal.visible = p.nuvol.visible = false;
  }
  control(): boolean {
    if (!this.running) return false;
    const { game: g } = this;
    const i = g.input;
    if (i.jump()) this.bufa();
    this.prem = this.robot ?? i.jumpHeld;
    if (i.action() || i.swap()) g.ui.toast(DEIXA, 1400);
    return true;
  }
  /** for the robot of the tests */
  aguanta(si: boolean | null) { this.robot = si; this.prem = !!si; }
  private robot: boolean | null = null;
  bufa() {
    const { game: g, brases } = this;
    if (!brases || brases.enceses) return;
    const { foc } = this.g;
    brases.bufa();
    g.audio.play('bufa');
    g.fx.burst(foc.x, foc.y + 0.3, foc.z, { n: 16, color: ['#ffb347', '#ff7a2e', '#ffe27a'], size: 0.1, speed: 0.9, up: 3.4, life: 1, gravity: -0.6 });
    if (!brases.enceses) return;
    this.vol = 1;
    g.audio.play('turbo');
    this.confeti(foc.x, foc.y + 1, foc.z, 26);
    g.ui.count('Foc!');
    for (const s of SIS) g.views[s].cheer = true;
    this.fi = 1.9;
  }
  step(dt: number) {
    const { game: g } = this;
    if (this.brases) {
      this.brases.step(dt);
      if (this.brases.enceses && (this.fi -= dt) < 0) {
        for (const s of SIS) g.views[s].cheer = false;
        this.torra();
        const que = 'nuvols';
        if (!g.save.data.seen.includes(que)) {
          g.save.data.seen.push(que);
          g.say('Mantén premut per posar el núvol al foc i deixa’l anar quan sigui ros!', 5200);
        }
      }
      return;
    }
    const s = this.sim!;
    s.step(dt, this.prem);
    // her sister toasts hers in peace
    this.altra += dt;
    if (s.estat === 'fi' && (this.fi -= dt) < 0) {
      const m = s.medalla;
      const { rossos } = s;
      this.premi(m);
      setTimeout(() => g.say(rossos === NUVOLS ? 'Tres núvols ben rossos. Que bons!' : 'Mmm, que bons! Amb el foc ens hi podem quedar tanta estona com vulguem', 3200), 2900);
    }
  }
  private on(e: FetTorrat) {
    const { game: g } = this;
    const p = this.pals[g.active === 'mir' ? 0 : 1]!.nuvol.position;
    if (e === 'punt') g.audio.play('be');
    else if (e === 'cru') g.ui.toast('Encara és blanc: torna’l al foc', 1200);
    else if (e === 'ros' || e === 'torrat') {
      g.audio.play('pop', 0.6);
      g.audio.play(e === 'ros' ? 'llumeta' : 'click', 4);
      g.fx.burst(p.x, p.y, p.z, { n: 16, color: ['#ffe9c0', '#ffffff', '#ffd27a'], kind: 1, size: 0.18, speed: 1.6, up: 2, life: 0.8 });
      g.ui.toast(e === 'ros' ? 'Ros i cruixent!' : 'Molt torrat, però bo!', 1300);
      for (const s of SIS) g.views[s].cheer = e === 'ros';
    } else if (e === 'cremat') {
      g.audio.play('gairebe');
      g.stumble();
      g.fx.burst(p.x, p.y, p.z, { n: 18, color: ['#3a3230', '#6a5c56'], size: 0.3, speed: 0.6, up: 1.6, life: 1.2, gravity: -0.8, alpha: 0.5 });
      g.ui.toast('Uix, s’ha cremat! En posem un altre', 1500);
    } else if (e === 'seguent') for (const s of SIS) g.views[s].cheer = false;
    else this.fi = 0.5;
  }

  // ------------------------------------------------------------------ flames, sticks and light
  override present(dt: number, t: number) {
    const { game: g, g: { foc } } = this;
    const c = g.cam.cam.position;
    const d = hyp(c.x - foc.x, c.z - foc.z);
    const want = this.vol * 0.86 + (this.brases && !this.brases.enceses ? this.brases.k * 0.42 : 0);
    this.alt += (want - this.alt) * damp(3, dt);
    const f = FOCS[0]!;
    f.x = foc.x;
    f.y = foc.y + 0.75;
    f.z = foc.z;
    f.k = d < 90 ? this.alt * (2.5 + Math.sin(t * 11) * 0.16 + Math.sin(t * 17.3) * 0.14) * (0.25 + 0.75 * shared.uNit.value) : 0;
    this.foc.visible = this.alt > 0.02 && d < 90;
    const u = (this.foc.material as THREE.ShaderMaterial).uniforms;
    u.uK!.value = this.alt;
    u.uV!.value = this.sim ? this.sim.vent : Math.sin(t * 0.7) * 0.3;
    if (this.vol && d < 40) {
      if ((this.espurna -= dt) < 0) {
        this.espurna = 0.12 + Math.random() * 0.25;
        g.fx.burst(foc.x, foc.y + 0.9, foc.z, { n: 1, color: ['#ffb347', '#ff8a2e', '#ffe27a'], size: 0.07, speed: 0.35, up: 2.4, life: 1.9, gravity: -0.5, spread: 0.22 });
        if (Math.random() < 0.35) g.fx.burst(foc.x, foc.y + 1.7, foc.z, { n: 1, color: '#9a97a8', size: 0.7, speed: 0.25, up: 1.2, life: 2.6, gravity: -0.3, alpha: 0.1, spread: 0.15 });
      }
      if (d < 16 && (this.cruix -= dt) < 0) {
        this.cruix = 0.1 + Math.random() * 0.6;
        g.audio.play('cruix', Math.random(), 0, clamp(1 - d / 16) * 0.9);
      }
    }
    if (!this.sim) return;
    SIS.forEach((s) => {
      const meva = s === g.active;
      const i = s === 'mir' ? 0 : 1;
      const p = this.pals[i]!;
      const sim = this.sim!;
      const c0 = meva ? sim.c : Math.min(0.68, ((this.altra * 0.11) % 1.1));
      const on = meva ? sim.foc : this.altra * 0.11 % 1.1 < 0.68;
      p.baixa += ((on ? 1 : 0) - p.baixa) * damp(7, dt);
      const o = g.views[s].ma(p.pal.position);
      // on the fire, or up and close to her
      const lat = i ? 1 : -1;
      U.set(foc.x + lat * 0.9, foc.y + 1.75, foc.z + 0.35).lerp(V.set(foc.x + lat * 0.12, foc.y + 0.86 + Math.sin(t * 2 + i) * 0.02, foc.z + 0.16), p.baixa);
      p.pal.lookAt(U);
      V.set(0, 0, 1.2).applyQuaternion(p.pal.quaternion).add(o);
      p.nuvol.position.copy(V);
      p.nuvol.quaternion.copy(p.pal.quaternion);
      const menja = meva ? sim.estat === 'menja' : !on && this.altra * 0.11 % 1.1 > 0.8;
      const mida = menja ? 0 : 1.5;
      p.nuvol.scale.setScalar(Math.max(0.001, p.nuvol.scale.x + (mida - p.nuvol.scale.x) * damp(9, dt)));
      const k = p.mat.color;
      if (c0 < 0.55) k.copy(BLANC).lerp(ROS, Math.pow(c0 / 0.55, 1.5));
      else if (c0 < 0.85) k.copy(ROS).lerp(FOSC, (c0 - 0.55) / 0.5);
      else k.copy(FOSC).lerp(CARBO, (c0 - 0.85) / 0.15);
      p.mat.emissive.set(meva && sim.estat === 'crema' && sim.pausa > 0.9 ? '#ff6a1e' : '#000000');
    });
  }
  hud() {
    const { game: g } = this;
    g.ui.track(null);
    const s = this.sim;
    if (!s) return g.ui.retol('Bufa fort!', `${Math.round((this.brases?.k ?? 1) * 100)} % encès`);
    g.ui.retol(s.estat === 'crema' ? 'Cremat!' : s.estat !== 'torra' ? 'Nyam!' : s.c > s.punt.b ? 'Treu-lo, corre!' : s.ros ? 'Ara! Treu-lo' : 'Al foc', `${Math.min(NUVOLS, s.n + (s.estat === 'torra' ? 1 : 0))} de ${NUVOLS} núvols`);
    g.ui.poder('Núvol', s.c < s.punt.a ? '#e9c38a' : s.ros ? '#52c46a' : '#c0392b', 0.2 + 0.8 * s.c);
  }
  protected override get mira0() { return this.g.foc; }
}

// ------------------------------------------------------------------ the sky
const RADI = 300;
/** The constellations over the clearing: their stars, and the lines that join them. */
export class Firmament {
  readonly group = new THREE.Group();
  readonly linies: { m: THREE.Mesh; n: number; k: number }[] = [];
  private readonly punts: THREE.Points;
  private readonly uK = { value: 0 };
  private readonly uDestaca = { value: -1 };
  constructor(scene: THREE.Scene) {
    const pos: number[] = [];
    const mag: number[] = [];
    const de: number[] = [];
    CEL.forEach((c, i) => c.estels.forEach(([a, d, m]) => {
      pos.push(...direccio(a, d).map((v) => v * RADI));
      mag.push(m);
      de.push(i);
    }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aM', new THREE.Float32BufferAttribute(mag, 1));
    g.setAttribute('aC', new THREE.Float32BufferAttribute(de, 1));
    this.punts = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uK: this.uK, uTime: shared.uTime, uDestaca: this.uDestaca, uEsc: { value: 1 } },
      vertexShader: `attribute float aM, aC; uniform float uTime, uDestaca, uEsc; varying float vA; void main(){
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        float d = abs(aC - uDestaca) < .5 ? 1. : 0.;
        gl_PointSize = (23. - aM * 3.4) * uEsc * (1. + d * .35 * (.5 + .5 * sin(uTime * 4.)));
        vA = (.85 + .15 * sin(uTime * 2.3 + position.x)) * (1. + d * .5); }`,
      fragmentShader: `varying float vA; uniform float uK; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float d = length(p);
        float a = smoothstep(.32, .12, d) + smoothstep(1., 0., d) * .35 + smoothstep(.09, 0., abs(p.x)) * smoothstep(1., .1, abs(p.y)) * .4 + smoothstep(.09, 0., abs(p.y)) * smoothstep(1., .1, abs(p.x)) * .4;
        gl_FragColor = vec4(vec3(.9, .95, 1.) * a * vA * uK, 1.);
        #include <colorspace_fragment>
      }`,
    }));
    this.punts.renderOrder = -8;
    this.group.add(this.punts);
    const mat = new THREE.MeshBasicMaterial({ color: '#8fd3ff', transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
    for (const c of CEL) {
      const v: number[] = [];
      for (const t of c.tracos)
        for (let i = 1; i < t.length; i++) {
          const a = new THREE.Vector3(...direccio(c.estels[t[i - 1]!]![0], c.estels[t[i - 1]!]![1]));
          const b = new THREE.Vector3(...direccio(c.estels[t[i]!]![0], c.estels[t[i]!]![1]));
          const w = a.clone().cross(b).normalize().multiplyScalar(0.0016);
          // in pieces, so that it is drawn little by little and leaves room for the stars
          for (let k = 0; k < 8; k++) {
            const p = a.clone().lerp(b, 0.08 + (k / 8) * 0.84);
            const q = a.clone().lerp(b, 0.08 + ((k + 1) / 8) * 0.84);
            for (const [r, s] of [[p, -1], [p, 1], [q, 1], [p, -1], [q, 1], [q, -1]] as const) v.push(...r.clone().addScaledVector(w, s).multiplyScalar(RADI));
          }
        }
      const l = new THREE.BufferGeometry();
      l.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      l.setDrawRange(0, 0);
      const m = new THREE.Mesh(l, mat);
      m.frustumCulled = false;
      m.renderOrder = -9;
      this.group.add(m);
      this.linies.push({ m, n: v.length / 18, k: 0 });
    }
    this.punts.frustumCulled = false;
    this.group.visible = false;
    scene.add(this.group);
  }
  /** k: how much of its drawing is seen */
  dibuixa(i: number, k: number) {
    const l = this.linies[i]!;
    l.k = k;
    l.m.geometry.setDrawRange(0, Math.round(l.n * clamp(k)) * 6);
    l.m.visible = k > 0;
  }
  destaca(i: number) { this.uDestaca.value = i; }
  /** gir: how much the sky has turned, in radians */
  update(nit: number, cam: THREE.Vector3, gir: number, escala: number) {
    this.uK.value = nit;
    this.group.visible = nit > 0.3;
    this.group.position.copy(cam);
    this.group.quaternion.setFromAxisAngle(V.set(...POL), -gir);
    (this.punts.material as THREE.ShaderMaterial).uniforms.uEsc!.value = escala;
  }
}

export class CelNit extends Nocturna<'estels'> {
  sim: Cerca | null = null;
  readonly ull = { a: Math.PI, p: 0.6 };
  private t = 0;
  private fi = 0;
  private readonly anell: THREE.Mesh;
  private readonly fletxa: THREE.Mesh;
  private readonly visor = new THREE.Group();
  private readonly fugac: THREE.Mesh;
  private fug = { t: 9, espera: 7, d: new THREE.Vector3(), v: new THREE.Vector3() };
  private readonly dir: [number, number, number] = [0, 1, 0];
  constructor(game: Game, g: Of<'estels'>) {
    super(game, g);
    const m = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    this.anell = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 72), m('#ffffff', 0.5));
    this.fletxa = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[1.08, 0.13], [1.32, 0], [1.08, -0.13]].map(([x, y]) => new THREE.Vector2(x, y)))), m('#ffd83d', 0.95));
    this.visor.add(this.anell, this.fletxa);
    this.anell.renderOrder = this.fletxa.renderOrder = 20;
    this.visor.visible = false;
    this.fugac = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(-0.5, 0, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uK: { value: 1 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vU; uniform float uK; void main(){ float a = pow(vU.x, 2.5) * (1. - abs(vU.y * 2. - 1.)); gl_FragColor = vec4(vec3(1., .96, .85) * a * uK * 1.6, 1.); }',
    }));
    this.fugac.visible = false;
    this.fugac.frustumCulled = false;
    game.scene.add(this.visor, this.fugac);
  }
  get dist() { return 4; }
  get cerca() { return this.t > 2.4; }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.manta, 2.9)) return null;
    return { label: 'Mira els estels', icon: 'estel', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    this.entra('estels', g.active === 'mar' ? 'Mou el cel amb el dit i posa les estrelles grosses dins del cercle' : 'Mou el cel amb el dit i busca cada constel·lació amb el cercle');
    g.ui.drive('golf', 'estel', 'Mira els estels');
    const { manta: m } = this.g;
    for (const s of SIS) {
      g.situa(s, m.x + (s === 'mir' ? -0.55 : 0.55), m.y + 0.06, m.z + (s === 'mir' ? 0.62 : 0.34), 0, 0);
      g.views[s].jeu = true;
    }
    const sim = (this.sim = new Cerca(g.active));
    sim.onTroba = (i) => this.troba(i);
    CEL.forEach((_, i) => g.firmament.dibuixa(i, 0));
    Object.assign(this.ull, { a: 2.6, p: 0.95 });
    this.t = 0;
    this.fi = 3.4;
    g.cam.snap(m.x, m.y, m.z, 0.6);
  }
  protected override neteja() {
    super.neteja();
    this.sim = null;
    this.visor.visible = this.fugac.visible = false;
    this.fug.t = 9;
    this.game.firmament.destaca(-1);
    this.game.ui.figura(null);
  }
  control(): boolean {
    if (!this.running) return false;
    const i = this.game.input;
    i.jump();
    if (i.action() || i.swap()) this.game.ui.toast(DEIXA, 1400);
    return true;
  }
  step(dt: number) {
    const { game: g, ull } = this;
    const s = this.sim!;
    this.t += dt;
    const lent = g.active === 'mar' ? 0.95 : 1.2;
    if (this.cerca) {
      ull.a -= g.input.mx * dt * lent / Math.max(0.35, Math.cos(ull.p));
      ull.p = clamp(ull.p + g.input.my * dt * lent, 0.16, 1.5);
      this.dir[0] = Math.sin(ull.a) * Math.cos(ull.p);
      this.dir[1] = Math.sin(ull.p);
      this.dir[2] = Math.cos(ull.a) * Math.cos(ull.p);
      s.step(dt, this.dir);
    }
    if (s.done && (this.fi -= dt) < 0) {
      this.premi(s.medalla);
      setTimeout(() => g.say('Quina nit més bonica! Cap a la tenda?', 3000), 2900);
    }
  }
  private troba(i: number) {
    const { game: g } = this;
    const c = CEL[i]!;
    g.firmament.dibuixa(i, 1);
    g.audio.play('llum');
    g.audio.play('nota', i);
    g.ui.zone(c.nom);
    setTimeout(() => this.running && g.say(c.diu, 4200), 700);
  }
  camera(c: FollowCamera) {
    const { game: g, ull } = this;
    const { manta: m } = this.g;
    if (this.cerca) {
      ull.a -= g.input.lookX;
      ull.p = clamp(ull.p - g.input.lookY, 0.16, 1.5);
    }
    // first from outside, then through their eyes
    const k = c.calm ? (this.t > 1.4 ? 1 : 0) : clamp((this.t - 1.3) / 1.1);
    const e = k * k * (3 - 2 * k);
    c.cam.position.set(m.x + 1.5 * (1 - e), m.y + 0.75 + 1.75 * (1 - e), m.z - 0.2 + 2.9 * (1 - e));
    const p = (1 - e) * -0.6 + e * ull.p;
    const a = (1 - e) * (Math.PI + 0.42) + e * ull.a;
    U.set(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p));
    c.cam.lookAt(V.copy(c.cam.position).add(U));
    c.yaw = a + Math.PI;
  }
  override present(dt: number, t: number) {
    const s = this.sim;
    if (!s) return;
    const { game: g, visor } = this;
    const cam = g.cam.cam;
    const mar = s.sis === 'mar';
    visor.visible = this.cerca && !s.done;
    const obj = s.objectiu(this.dir);
    g.firmament.destaca(s.done || (!mar && !s.fletxa) ? -1 : obj);
    CEL.forEach((c, i) => {
      const l = g.firmament.linies[i]!;
      const want = s.fetes.includes(c.id) ? 1 : s.sobre === i ? s.fixa : 0;
      if (Math.abs(l.k - want) > 0.005) g.firmament.dibuixa(i, want);
    });
    visor.position.set(this.dir[0], this.dir[1], this.dir[2]).multiplyScalar(40).add(cam.position);
    visor.quaternion.copy(cam.quaternion);
    visor.scale.setScalar(40 * (mar ? 0.2 : 0.16));
    (this.anell.material as THREE.MeshBasicMaterial).color.set(s.sobre >= 0 ? '#ffd83d' : '#ffffff');
    this.fletxa.visible = false;
    if (obj >= 0 && s.fletxa) {
      const c: Dir = s.centreDe(obj);
      if (angle(this.dir, c) > 0.24) {
        V.set(c[0], c[1], c[2]).applyQuaternion(cam.quaternion.clone().invert());
        this.fletxa.visible = true;
        this.fletxa.rotation.z = Math.atan2(V.y, V.x);
        this.fletxa.scale.setScalar(1 + Math.sin(t * 5) * 0.06);
      }
    }
    // a shooting star now and then, where they look or beside it
    const f = this.fug;
    if (this.cerca && f.t > 1 && (f.espera -= dt) < 0) {
      f.t = 0;
      f.espera = 9 + Math.random() * 9;
      U.set((Math.random() - 0.5) * 0.9, 0.1 + Math.random() * 0.35, -1).normalize().applyQuaternion(cam.quaternion);
      f.d.copy(U);
      f.d.y = Math.max(0.35, f.d.y);
      f.d.normalize();
      f.v.set(Math.random() < 0.5 ? -1 : 1, -0.35, 0).applyQuaternion(cam.quaternion).addScaledVector(f.d, -f.v.dot(f.d)).normalize();
      g.audio.play('estel');
      if (Math.random() < 0.6) setTimeout(() => this.running && g.ui.toast('Un estel fugaç! Demaneu un desig', 1800), 500);
    }
    if (f.t <= 1) {
      f.t += dt / 0.95;
      const o = this.fugac;
      o.visible = f.t < 1;
      o.position.copy(f.d).addScaledVector(f.v, f.t * 0.42).normalize().multiplyScalar(RADI);
      U.copy(f.v).addScaledVector(o.position, -f.v.dot(o.position) / (RADI * RADI)).normalize();
      V.copy(o.position).normalize();
      const M = new THREE.Matrix4().makeBasis(U, V.clone().cross(U), V);
      o.quaternion.setFromRotationMatrix(M);
      o.scale.set(38, 1.5, 1);
      o.position.add(cam.position);
      (o.material as THREE.ShaderMaterial).uniforms.uK!.value = Math.sin(Math.min(1, f.t) * Math.PI);
    }
  }
  hud() {
    const { game: g } = this;
    const s = this.sim;
    g.ui.track(null);
    if (!s) return;
    const o = s.sis === 'mir' ? CEL[s.objectiu(this.dir)] : undefined;
    g.ui.retol(s.done ? 'Totes!' : o ? o.nom : 'Busca estels', `${s.fetes.length} de ${s.n} constel·lacions`);
    g.ui.figura(o ?? null);
  }
  protected override get mira0() { return { x: CAMP.x, z: CAMP.z + 1 }; }
}

// ------------------------------------------------------------------ a night in the tent
/** seconds: light out, looking up, the sky turns, sunrise, out of the tent, good morning */
const NITS = { apaga: 3.1, amunt: 3.9, gira: 5, alba: 10.6, surt: 13.4, fi: 16 } as const;
export class Tenda extends Nocturna<'tenda'> {
  t = 0;
  /** how much the sky has turned */
  gir = 0;
  private dit = '';
  get gest(): Mood { return this.t > NITS.surt ? 'festa' : 'normal'; }
  get dist() { return 4; }
  override action(): Action | null {
    if (this.running || this.game.race || !this.near(this.g.at, 1.9)) return null;
    return { label: 'Bona nit', icon: 'tenda', run: () => this.start() };
  }
  start() {
    const { game: g } = this;
    const { tenda: p } = this.g;
    this.entra('tenda', 'Bona nit! Demà serà un altre dia');
    for (const s of SIS) {
      g.situa(s, p.x + (s === 'mir' ? -0.6 : 0.6), p.y + 0.16, p.z - (s === 'mir' ? 0.72 : 0.5), Math.PI, 0);
      g.views[s].jeu = true;
      g.views[s].dorm = false;
    }
    this.t = this.gir = 0;
    this.dit = '';
  }
  protected override neteja() {
    super.neteja();
    this.gir = 0;
  }
  control(): boolean {
    if (!this.running) return false;
    const i = this.game.input;
    const surt = i.action() || i.swap();
    // whoever is in a hurry goes straight to the morning
    if (i.jump() && this.t > NITS.amunt + 0.5 && this.t < NITS.alba) this.t = NITS.alba;
    if (surt) this.game.ui.toast('Shhh! Dormen', 1000);
    return true;
  }
  private un(que: string, f: () => void) {
    if (this.dit.includes(que)) return;
    this.dit += que;
    f();
  }
  step(dt: number) {
    const { game: g, g: { tenda: p } } = this;
    this.t += dt;
    const { t } = this;
    if (t > 1) this.un('a', () => g.ui.toast(`Bona nit, ${QUI[g.pal.sis]}. Bona nit, ${QUI[g.active]}!`, 2200));
    if (t > NITS.apaga) this.un('b', () => {
      g.audio.play('click');
      for (const s of SIS) g.views[s].dorm = true;
    });
    if (t > NITS.gira && t < NITS.alba) this.gir += dt * 0.3 * Math.sin(clamp((t - NITS.gira) / (NITS.alba - NITS.gira)) * Math.PI);
    if (t > NITS.alba) this.un('c', () => {
      g.camp.alba(4.6);
      g.audio.play('piu');
      setTimeout(() => g.audio.play('piu'), 900);
    });
    if (t > NITS.surt) this.un('d', () => {
      for (const s of SIS) {
        const v = g.views[s];
        v.jeu = v.dorm = false;
        g.situa(s, p.x + (s === 'mir' ? -0.75 : 0.75), p.y, p.z + 2.5, 0, 0);
      }
      g.audio.play('abraca');
      g.ui.count('Bon dia!');
    });
    if (t > NITS.fi) {
      // the night is over, whatever the clock was doing
      g.despertaDeDia();
      this.premi('si');
    }
  }
  camera(c: FollowCamera) {
    const { t } = this;
    const { tenda: p } = this.g;
    const s = (a: number, b: number) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
    const k = s(NITS.amunt, NITS.gira + 0.6) * (1 - s(NITS.surt - 1.6, NITS.surt));
    const f = s(NITS.surt - 1.6, NITS.surt);
    c.cam.position.set(p.x + 0.5 * (1 - k), p.y + 1.15 + 0.5 * f + k * 0.5, p.z + 3.6 - t * 0.05 * (1 - f) + f * 2.3 + k * 1.2);
    const e = -0.2 + k * 1.02 + f * 0.06;
    const a = Math.PI + 0.12 * (1 - k);
    c.cam.lookAt(V.copy(c.cam.position).add(U.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e))));
    c.yaw = 0;
  }
  override present(dt: number, t: number) {
    const f = FOCS[1]!;
    const { tenda: p } = this.g;
    f.x = p.x;
    f.y = p.y + 1.35;
    f.z = p.z + 0.5;
    const d = hyp(this.game.cam.cam.position.x - p.x, this.game.cam.cam.position.z - p.z);
    const on = this.running ? this.t < NITS.apaga : true;
    f.k += ((on && d < 90 ? 1.15 * shared.uNit.value * (1 + Math.sin(t * 3) * 0.04) : 0) - f.k) * damp(7, dt);
  }
  hud() {
    this.game.ui.track(null);
    this.game.ui.retol(this.t < NITS.alba ? 'Bona nit' : 'Bon dia', this.t < NITS.alba ? 'Bons somnis' : 'Ja surt el sol');
  }
  protected override get mira0() { return { x: this.g.at.x, z: this.g.at.z + 2 }; }
}
