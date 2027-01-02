/** The plane, the helicopter and the hang glider as they are seen and handled. The rules are in aeri.ts. */
import * as THREE from 'three';
import { clamp, damp, hyp } from '../engine/math.ts';
import { ferm } from '../worlds/arribada.ts';
import { zoneAt } from '../worlds/terrain.ts';
import { Aeri, CEL, TERMICA, type AeriEvent, type Nau, type Ordre } from './aeri.ts';
import type { Action } from './challenges.ts';
import type { Game } from './game.ts';
import type { Icona } from '../ui/icones.ts';
import type { Outfit } from './sister.ts';
import { aterra, fet, molts, SIS, Viatge, type Of } from './viatge.ts';

const O = new THREE.Object3D();
const C = new THREE.Color();
const GROC = new THREE.Color('#ffe08a');
const BLANC = new THREE.Color('#ffffff');
/** from the wheels to the origin of each model */
const PEUS: Record<Nau, number> = { avioneta: 0.95, helicopter: 1, ala: 0 };
const DIU: Record<Nau, { icon: Icona; repte: string; lliure: string; ajuda: string; passeig: string }> = {
  avioneta: { icon: 'avio', repte: 'Fes la volta', lliure: 'Vola amb l’avioneta', ajuda: 'Gira amb el dit i mantén premut el botó gran per pujar. Passa per les anelles!', passeig: 'Gira amb el dit i mantén premut el botó gran per pujar. Vola on vulguis!' },
  helicopter: { icon: 'helicopter', repte: 'Reparteix els paquets', lliure: 'Vola amb l’helicòpter', ajuda: 'Posa’t damunt de la diana i deixa anar el paquet', passeig: 'Porta’l on vulguis amb el dit i mantén premut el botó gran per pujar' },
  ala: { icon: 'ala', repte: 'Salta fins a la platja', lliure: 'Vola amb l’ala delta', ajuda: 'Gira amb el dit. Les columnes d’aire calent us fan pujar!', passeig: 'Gira amb el dit i mantén premut el botó gran per pujar amb el vent' },
};
/** column of light or of warm air: bright below, nothing above */
let columna: THREE.BufferGeometry | null = null;
function llumColumna() {
  if (columna) return columna;
  const g = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0);
  const p = g.attributes.position!;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(p.getY(i) < 0.5 ? 1 : 0, i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return (columna = g);
}

export class Vols extends Viatge<Of<'aeri'>> {
  sim: Aeri | null = null;
  readonly ordre: Ordre = { gir: 0, puja: 0, dx: 0, dz: 0, boto: false };
  /** hers, and for the wing also the one of her sister */
  private readonly naus: THREE.Group[] = [];
  private readonly rotors: { o: THREE.Object3D; eix: 'y' | 'z' | 'x' }[] = [];
  private readonly seients: THREE.Object3D[] = [];
  private readonly marques: THREE.InstancedMesh;
  private readonly columnes: THREE.InstancedMesh | null = null;
  private readonly dianes: THREE.InstancedMesh | null = null;
  private readonly fletxa: THREE.Mesh;
  private readonly ombra: THREE.Mesh;
  private readonly paquet: THREE.Group | null = null;
  private readonly lliurats: THREE.InstancedMesh | null = null;
  /** her sister flies a little behind */
  private readonly altra = { x: 0, y: 0, z: 0 };
  private readonly fum = { t: 0, vent: 0 };
  private over = 0;
  private marxa = false;
  private readonly sota = (x: number, z: number) => {
    const s = this.game.world.support(x, z, 200);
    return s.water ? 0 : Math.max(0, s.y);
  };

  constructor(game: Game, g: Of<'aeri'>) {
    super(game, g);
    const ala = g.que === 'ala';
    const v = game.view;
    for (let i = 0; i < (ala ? 2 : 1); i++) {
      const o = v.mesh(ala ? 'ala_delta' : g.que);
      o.rotation.order = 'YXZ';
      this.naus.push(o);
      game.scene.add(o);
    }
    const nau = this.naus[0]!;
    if (g.que === 'avioneta') {
      const h = v.mesh('helix', { shadow: false });
      h.position.set(0, 0.02, 2.02);
      h.scale.setScalar(1.15);
      nau.add(h);
      this.rotors.push({ o: h, eix: 'z' });
      this.seients.push(nau, nau);
    } else if (g.que === 'helicopter') {
      const r = v.mesh('rotor');
      r.position.set(0, 2.02, -0.1);
      const c = v.mesh('helix', { shadow: false });
      c.position.set(0.24, 0.98, -3.35);
      c.rotation.y = Math.PI / 2;
      c.scale.setScalar(0.72);
      nau.add(r, c);
      this.rotors.push({ o: r, eix: 'y' }, { o: c, eix: 'x' });
      for (const s of [-1, 1]) {
        const q = new THREE.Group();
        q.position.set(s * 0.42, 0, 0);
        nau.add(q);
        this.seients.push(q);
      }
      this.paquet = new THREE.Group();
      const sac = v.mesh('paquet');
      sac.position.y = -0.95; // hangs from the ropes
      this.paquet.add(sac, v.mesh('paracaigudes'));
      this.paquet.visible = false;
      this.lliurats = molts(game, 'paquet', g.punts.length);
      this.lliurats.visible = false;
      game.scene.add(this.paquet, this.lliurats);
    }
    this.marques = molts(game, ala ? 'estrella' : 'anella', g.punts.length, !ala);
    this.marques.castShadow = this.marques.visible = false;
    const nc = ala ? g.termiques.length + 1 : g.que === 'helicopter' ? g.punts.length : 0;
    if (nc) {
      this.columnes = new THREE.InstancedMesh(llumColumna(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), nc);
      for (let i = 0; i < nc; i++) this.columnes.setColorAt(i, BLANC);
      this.dianes = molts(game, 'diana', ala ? 1 : nc);
      this.dianes.castShadow = false;
      this.columnes.visible = this.dianes.visible = false;
      game.scene.add(this.columnes, this.dianes);
    }
    this.fletxa = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2, 4).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#ffb62e', emissive: '#ff9a1e', emissiveIntensity: 0.45 }));
    this.ombra = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1c2a3a', transparent: true, opacity: 0.24, depthWrite: false }));
    this.fletxa.visible = this.ombra.visible = false;
    game.scene.add(this.marques, this.fletxa, this.ombra);
    this.casa();
  }
  private get nom() { return this.g.que; }
  /** beside hers */
  private costat() {
    const { base: b, yaw } = this.g;
    return { x: b.x + Math.cos(yaw) * 4.4 - Math.sin(yaw) * 0.8, z: b.z - Math.sin(yaw) * 4.4 - Math.cos(yaw) * 0.8 };
  }
  /** Waiting where they belong. */
  private casa() {
    const { base: b, yaw } = this.g;
    this.naus.forEach((o, i) => {
      const p = i ? this.costat() : b;
      const y = this.nom === 'ala' ? this.game.world.support(p.x, p.z, 200).y + 0.4 : b.y + PEUS[this.nom];
      o.position.set(p.x, y, p.z);
      o.rotation.set(this.nom === 'ala' ? 0.16 : 0, yaw, 0);
    });
  }

  // ------------------------------------------------------------------ camera, sky and clothes
  get dist() { return this.nom === 'ala' ? 8.5 : this.nom === 'avioneta' ? 11.5 : 12.5; }
  get pitch() {
    const s = this.sim;
    if (this.nom !== 'helicopter' || !s) return this.nom === 'ala' ? 0.34 : 0.24;
    const p = s.propera;
    // over a target one looks down
    return p ? 0.42 + 0.42 * clamp(1 - (hyp(p.x - s.x, p.z - s.z) - 5) / 14) : 0.4;
  }
  get rumb(): number | undefined { return this.nom === 'helicopter' ? undefined : (this.sim?.yaw ?? 0) + Math.PI; }
  override readonly segueix = 1.5;
  override get pressa() { return this.nom === 'helicopter' ? 0 : 0.35; }
  get roba(): Outfit { return this.nom === 'ala' ? 'n' : 'a'; }
  cel() {
    const { sky, sea, cam } = this.game;
    sky.fog.near = Math.max(sky.fog.near, 110);
    sky.fog.far = Math.max(sky.fog.far, 390);
    // the sea goes along, or its edge would be seen from up there
    sea.position.x = Math.round(cam.cam.position.x / 10) * 10;
    sea.position.z = Math.round(cam.cam.position.z / 10) * 10;
  }
  protected override get mira0() { return this.g.base; }

  // ------------------------------------------------------------------ on and off
  override action(): Action | null {
    if (this.running || this.game.race) return null;
    const d = DIU[this.nom];
    if (this.near(this.g.at, 2.4)) return { label: d.repte, icon: d.icon, run: () => this.start(false) };
    if (this.near(this.g.base, 4.2)) return { label: d.lliure, icon: d.icon, run: () => this.start(true) };
    return null;
  }
  start(lliure: boolean) {
    const { game: g } = this;
    const d = DIU[this.nom];
    this.entra(`${lliure ? 'lliure' : 'aeri'}-${this.nom}`, lliure ? d.passeig : d.ajuda);
    g.ui.drive('golf', 'salta', this.nom === 'ala' && !lliure ? 'Mantén premut per planar' : 'Mantén premut per pujar');
    const sim = (this.sim = new Aeri(this.nom, this.g, this.sota, g.ajuda.level(g.active), lliure));
    sim.onEvent = (e, i) => this.on(e, i);
    this.over = 0;
    this.marxa = false;
    Object.assign(this.ordre, { gir: 0, puja: 0, dx: 0, dz: 0, boto: false });
    Object.assign(this.altra, { ...this.costat(), y: sim.y - 0.2 });
    g.view.sostre = 40;
    g.canviaRoba();
    if (this.nom !== 'ala')
      SIS.forEach((k) => {
        const meva = k === g.active;
        if (this.nom === 'avioneta') g.views[k].sit(this.seients[0]!, 0.08, meva ? -0.86 : 0.12);
        else g.views[k].sit(this.seients[meva ? 1 : 0]!, 0.36, 0.2);
      });
    this.step(0);
    g.cam.snap(sim.x, sim.y, sim.z, sim.yaw + Math.PI);
  }
  protected override neteja() {
    const { game: g } = this;
    this.sim = null;
    this.fletxa.visible = this.ombra.visible = this.marques.visible = false;
    for (const o of [this.columnes, this.dianes, this.paquet, this.lliurats]) if (o) o.visible = false;
    for (const s of SIS) {
      g.views[s].bus = null;
      g.views[s].mood = 'normal';
      g.movers[s].body.vx = g.movers[s].body.vz = 0;
    }
    g.view.sostre = 0;
    g.sea.position.set(0, g.sea.position.y, 0);
    g.audio.engine(-1);
    this.zona = this.g.zone;
    this.casa();
  }

  control(): boolean {
    if (!this.running) return false;
    const { game: g, ordre: o } = this;
    const s = this.sim!;
    const i = g.input;
    const w = g.toWorld(i.mx, i.my);
    o.gir = i.mx;
    o.puja = Math.abs(i.my) > 0.4 ? i.my : 0;
    o.dx = w.x;
    o.dz = w.z;
    o.boto = i.jumpHeld;
    i.jump();
    const acte = i.action();
    const canvi = i.swap();
    if (s.lliure && (acte || canvi)) this.surt();
    else if (acte && this.nom === 'helicopter') this.deixa();
    else if (acte || canvi) g.ui.toast('Per deixar-ho, toca la creu de dalt', 1400);
    return true;
  }
  /** The parcel, with its parachute. */
  deixa() {
    if (this.sim?.deixa()) this.game.audio.play('ales');
  }
  /** Down to the nearest meadow. */
  private surt() {
    const { game: g } = this;
    const s = this.sim!;
    if (this.marxa || s.fase !== 'vola') return;
    for (let r = 0; r < 20; r += 2.5)
      for (let k = 0; k < (r ? 12 : 1); k++) {
        const a = (k * Math.PI) / 6 + s.yaw;
        const [x, z] = [s.x + Math.sin(a) * r, s.z + Math.cos(a) * r];
        const y = g.terrain.heightAt(x, z);
        if (y < 0.6 || Math.abs(this.sota(x, z) - y) > 0.3 || !ferm(g.world, x, y, z)) continue;
        this.marxa = true;
        g.audio.play('ales');
        g.ui.fade(() => {
          if (this.sim !== s) return;
          this.baixa();
          aterra(g, { x, y, z }, { x: x + Math.sin(s.yaw), z: z + Math.cos(s.yaw) });
        });
        return;
      }
    g.ui.toast('Aquí no es pot aterrar: busca un prat', 1600);
  }

  step(dt: number) {
    const { game: g } = this;
    const s = this.sim!;
    s.step(dt, this.ordre);
    this.compta(s.wait);
    if (s.fase !== 'compte') this.zona = zoneAt(s.x, s.z);
    const t = g.time;
    const o = this.naus[0]!;
    const aire = s.fase === 'vola' ? 1 : 0;
    o.position.set(s.x, s.y + PEUS[this.nom] + Math.sin(t * 1.3) * 0.1 * aire, s.z);
    const puja = this.nom === 'helicopter' ? s.v * 0.016 : clamp(-s.vy * 0.055, -0.5, 0.4);
    o.rotation.set(puja, s.yaw, s.inclina * (this.nom === 'helicopter' ? 0.3 : 0.62));
    if (this.nom === 'ala') this.pengen(dt, t);
    else {
      SIS.forEach((k) => {
        g.situa(k, s.x, o.position.y, s.z, s.yaw, s.v);
        g.views[k].cheer = s.done;
        g.views[k].steer = k === g.active ? s.inclina : 0;
      });
      g.audio.engine(s.done ? 0.1 : this.nom === 'avioneta' ? 0.35 + clamp(s.v / 16) * 0.45 + s.vy * 0.02 : 0.28 + s.v * 0.012 + Math.max(0, s.vy) * 0.03);
    }
    for (const k of SIS) g.views[k].mood = s.done ? 'festa' : 'normal';
    if (dt) this.aire(dt, s);
    if (s.done && (this.over += dt) > 2) this.acaba(s);
  }
  /** Both hanging from their wings. */
  private pengen(dt: number, t: number) {
    const { game: g } = this;
    const s = this.sim!;
    const a = this.altra;
    const [sn, cs] = [Math.sin(s.yaw), Math.cos(s.yaw)];
    if (s.fase !== 'compte') {
      const k = damp(1.9, dt);
      a.x += (s.x - sn * 5.5 + cs * 4.6 - a.x) * k;
      a.z += (s.z - cs * 5.5 - sn * 4.6 - a.z) * k;
      a.y += (Math.max(s.y - 0.7, this.sota(a.x, a.z) + 1.1) - a.y) * damp(3, dt);
    }
    const dret = s.fase === 'compte' || s.done;
    this.naus.forEach((o, i) => {
      if (i) {
        o.position.set(a.x, a.y + Math.sin(t * 1.1 + 2) * 0.16, a.z);
        o.rotation.copy(this.naus[0]!.rotation);
      }
      const k = (i ? g.pal : g.me).sis;
      const b = g.movers[k].body;
      const p = o.position;
      const terra = dret ? this.sota(p.x, p.z) : -99;
      g.situa(k, p.x, Math.max(p.y - b.h / 2, terra), p.z, s.yaw, s.v);
      g.views[k].bus = dret ? null : { pitch: 1.42 - s.vy * 0.03, lean: s.inclina * 0.5, v: 0, barra: true };
      g.views[k].cheer = s.done;
    });
  }
  /** Smoke, wind and the warm air that goes up. */
  private aire(dt: number, s: Aeri) {
    const { game: g, fum } = this;
    const o = this.naus[0]!.position;
    if (this.nom === 'avioneta' && s.fase !== 'compte' && (fum.t -= dt) < 0) {
      fum.t = 0.07;
      const [sn, cs] = [Math.sin(s.yaw), Math.cos(s.yaw)];
      // her trail, in the colours of the rainbow
      C.setHSL((s.t * 0.12) % 1, 0.75, 0.72);
      g.fx.burst(o.x - sn * 2.8, o.y + 0.1, o.z - cs * 2.8, { n: 1, color: `#${C.getHexString()}`, size: 1.1, speed: 0.15, up: 0.1, life: 2.6, gravity: 0, alpha: 0.5 });
    }
    if (this.nom === 'ala') {
      if ((fum.vent -= dt) < 0) {
        fum.vent = 1.6 + Math.random();
        g.audio.play('plana', 0, 0, 0.5);
      }
      if ((fum.t -= dt) < 0) {
        fum.t = 0.05;
        for (const q of this.g.termiques) {
          if (hyp(q.x - s.x, q.z - s.z) > 90) continue;
          const a = Math.random() * 6.28;
          const r = TERMICA.r * (0.35 + Math.random() * 0.6);
          const y = this.sota(q.x, q.z);
          g.fx.burst(q.x + Math.sin(a) * r, y + 2 + Math.random() * (TERMICA.dalt - y - 8), q.z + Math.cos(a) * r, { n: 1, color: '#ffffff', size: 0.55, speed: 0.2, up: 7, life: 1.3, gravity: -2, alpha: 0.7 });
        }
      }
    }
  }
  private acaba(s: Aeri) {
    const { game: g } = this;
    if (s.lliure) return;
    const m = s.medalla(this.g.or, this.g.plata);
    if (this.nom === 'ala') {
      const [n, d] = [s.fets.size, s.precisio];
      const { fi } = this.g;
      this.baixa();
      aterra(g, fi!, { x: fi!.x, z: fi!.z + 1 });
      g.award(this, m);
      setTimeout(() => g.say(d < 2 ? `Al mig de la diana, i ${n} estrelles!` : `${n} estrelles, i a ${d.toFixed(1).replace('.', ',')} metres del centre`, 3000), 2900);
    } else this.premi(m, s.t);
  }

  private on(e: AeriEvent, i: number) {
    const { game: g } = this;
    const s = this.sim!;
    const o = this.naus[0]!.position;
    const q = this.g.punts[i];
    if (e === 'vola') g.audio.play('ales');
    else if (e === 'punt') {
      g.audio.play('anella', i);
      g.fx.burst(o.x, o.y + 0.5, o.z, { n: 26, color: ['#ffd83d', '#ffffff'], kind: 1, size: 0.4, speed: 6, up: 3, life: 0.9 });
      if (q?.nom) g.ui.toast(q.nom, 1500);
    } else if (e === 'perdut') {
      g.audio.play('gairebe');
      g.ui.toast(this.nom === 'ala' ? 'Aquesta estrella s’escapa. Cap a la següent!' : 'Gairebé! Cap a la següent', 1400);
    } else if (e === 'deixa') g.audio.play('plana');
    else if (e === 'lliurat') {
      g.audio.play('regal');
      this.confeti(q!.x, q!.y + 1, q!.z, 30);
      g.ui.toast(`Paquet lliurat a ${q!.nom}!`, 1900);
    } else if (e === 'fora') {
      g.audio.play('gairebe');
      g.ui.toast('Fora de la diana! Aquí en tens un altre', 1700);
    } else if (e === 'termica') {
      g.audio.play('bolet');
      g.ui.toast('Aire calent: amunt!', 1100);
    } else if (e === 'rafega') {
      g.audio.play('ales');
      g.ui.toast('Una ràfega de vent us torna a enlairar!', 1500);
    } else if (e === 'toca') {
      g.audio.play('terra', 0.7);
      g.fx.burst(s.x, s.y + 0.2, s.z, { n: 16, color: '#f3e6c8', size: 0.5, speed: 2.4, up: 1, life: 0.8, gravity: 1, alpha: 0.6 });
    } else {
      g.audio.play('festa');
      this.confeti(o.x, o.y + 3, o.z, 60);
    }
  }

  // ------------------------------------------------------------------ what is seen
  override get target() { return this.sim?.propera ?? this.g.at; }
  override present(dt: number, t: number) {
    const s = this.sim;
    const b = this.g.base;
    for (const o of this.naus) o.visible = !!s || !this.lluny(b.x, b.z, 150);
    const gira = s ? (s.fase === 'compte' ? 8 + (3 - s.wait) * 6 : 24) : 0;
    for (const r of this.rotors) r.o.rotation[r.eix] += dt * gira * (r.eix === 'y' ? 0.75 : 1);
    if (!s) return;
    // where it is over the ground
    const y = this.sota(s.x, s.z);
    this.ombra.visible = s.fase !== 'compte';
    this.ombra.position.set(s.x, y + 0.08, s.z);
    this.ombra.scale.setScalar(clamp(1.9 - (s.y - y) * 0.018, 0.8, 1.9));
    if (this.paquet) {
      const q = s.paquet;
      this.paquet.visible = !!q;
      if (q) {
        this.paquet.position.set(q.x, q.y + 0.95, q.z);
        this.paquet.rotation.set(Math.sin(t * 3) * 0.12, t * 0.6, Math.cos(t * 2.6) * 0.12);
      }
    }
    if (s.lliure) return;
    const p = s.propera;
    this.fletxa.visible = !!p;
    if (p) {
      this.fletxa.position.set(p.x, p.y + (this.nom === 'avioneta' ? 9 : this.nom === 'ala' && s.i < s.n ? 3.6 : 5) + Math.sin(t * 4) * 0.4, p.z);
      this.fletxa.rotation.y = t * 1.6;
    }
    if (this.nom === 'helicopter') this.llocs(s, t);
    else this.cami(s, t);
  }
  /** Hoops or stars that are still to come. */
  private cami(s: Aeri, t: number) {
    const m = this.marques;
    m.visible = true;
    const ala = this.nom === 'ala';
    const l = this.g.punts;
    l.forEach((_, i) => {
      const q = s.punt(i, O.position as unknown as { x: number; y: number; z: number });
      const [a, e] = [l[i - 1] ?? this.g.base, l[i + 1] ?? this.g.fi ?? this.g.base];
      O.rotation.set(0, ala ? t * 1.8 + i : Math.atan2(e.x - a.x, e.z - a.z), 0);
      const ara = i === s.i;
      O.scale.setScalar(i < s.i ? 0.001 : ala ? (ara ? 4.2 : 3) : ara ? 3.5 + Math.sin(t * 5) * 0.12 : 2.8);
      O.position.set(q.x, q.y, q.z);
      O.updateMatrix();
      m.setMatrixAt(i, O.matrix);
      if (!ala) m.setColorAt(i, ara ? GROC : BLANC);
    });
    fet(m);
    if (!ala) m.instanceColor!.needsUpdate = true;
    if (!ala) return;
    const { fi, termiques } = this.g;
    O.rotation.set(0, 0, 0);
    this.diana(0, fi!, 4.5);
    termiques.forEach((q, i) => this.columna(i, q.x, this.sota(q.x, q.z), q.z, TERMICA.r, TERMICA.dalt, '#cfe6ff'));
    this.columna(termiques.length, fi!.x, fi!.y, fi!.z, 4.5, s.i < s.n ? 0.001 : 30, '#ffb0a0');
    this.acabaMarques();
  }
  /** Targets of the parcels, and the ones that have arrived. */
  private llocs(s: Aeri, t: number) {
    const p = s.propera;
    this.g.punts.forEach((q, i) => {
      const be = s.fets.has(i);
      O.rotation.set(0, 0, 0);
      this.diana(i, q, be ? 0.001 : 4);
      this.columna(i, q.x, q.y, q.z, 3.6, be ? 0.001 : 42, q === p ? '#ffc86a' : '#9fc4e8');
      O.position.set(q.x, q.y + (be ? 0 : -9), q.z);
      O.rotation.y = i * 1.3 + Math.sin(t + i) * 0.03;
      O.scale.setScalar(be ? 1.7 : 0.001);
      O.updateMatrix();
      this.lliurats!.setMatrixAt(i, O.matrix);
    });
    this.lliurats!.visible = s.fets.size > 0;
    fet(this.lliurats!);
    this.acabaMarques();
  }
  private diana(i: number, q: { x: number; y: number; z: number }, r: number) {
    O.position.set(q.x, q.y + 0.05, q.z);
    O.scale.set(r, 1.5, r);
    O.updateMatrix();
    this.dianes!.setMatrixAt(i, O.matrix);
  }
  private columna(i: number, x: number, y: number, z: number, r: number, h: number, color: string) {
    O.position.set(x, y, z);
    O.scale.set(r, h, r);
    O.updateMatrix();
    this.columnes!.setMatrixAt(i, O.matrix);
    this.columnes!.setColorAt(i, C.set(color));
  }
  private acabaMarques() {
    O.scale.setScalar(1);
    this.dianes!.visible = this.columnes!.visible = true;
    fet(this.dianes!);
    fet(this.columnes!);
    this.columnes!.instanceColor!.needsUpdate = true;
  }

  hud() {
    const { game: g, sim: s } = this;
    if (!s) return;
    const p = s.propera;
    if (p && s.fase === 'vola') {
      const f = g.toWorld(0, 1);
      const [fx, fz] = [f.x, f.z];
      const r = g.toWorld(1, 0);
      const [dx, dz] = [p.x - s.x, p.z - s.z];
      const i = this.nom === 'helicopter' ? this.g.punts.findIndex((q) => q === p) : -1;
      const up = p.y - s.y;
      g.ui.track({ nom: i >= 0 ? this.g.punts[i]!.nom : '', d: hyp(dx, dz), ang: Math.atan2(dx * r.x + dz * r.z, dx * fx + dz * fz), color: '#ffc933', up: this.nom !== 'avioneta' ? 0 : up > 5 ? 1 : up < -5 ? -1 : 0 });
    } else g.ui.track(null);
    if (s.lliure) {
      g.ui.action({ icon: 'baixa', label: s.fase === 'vola' ? 'Aterra aquí' : '' });
      g.ui.retol(`${Math.round(Math.min(CEL.sostre, s.alt))} m`, 'd’alçada');
    } else if (this.nom === 'avioneta') {
      g.ui.action({ icon: 'mapa', label: '' });
      g.ui.timer(s.t, s.i, s.n, 'anelles');
    } else if (this.nom === 'helicopter') {
      const sobre = !!p && !s.paquet && s.fase === 'vola' && hyp(p.x - s.x, p.z - s.z) < 7;
      g.ui.action({ icon: 'regal', label: sobre ? 'Deixa’l anar!' : '' });
      g.ui.timer(s.t, s.fets.size, s.n, 'paquets');
    } else {
      g.ui.action({ icon: 'estrella', label: '' });
      g.ui.retol(`${s.fets.size} de ${s.n}`, s.i < s.n ? 'estrelles' : 'ara, a la diana!');
    }
  }
}
