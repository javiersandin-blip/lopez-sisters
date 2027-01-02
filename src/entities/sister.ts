/** Look and animation of a sister. Every pose is procedural and blended, no clips to download. */
import * as THREE from 'three';
import { damp } from '../engine/math.ts';
import { merge, plain, type Assets } from '../engine/assets.ts';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import type { Body } from '../engine/physics.ts';
import type { Sis } from './control.ts';
import { AMIGUES, PETITES, type Amiga } from './pati.ts';

type J = 'hips' | 'torso' | 'head' | 'armL' | 'armR' | 'foreL' | 'foreR' | 'legL' | 'legR' | 'shinL' | 'shinR';
const JOINTS: J[] = ['hips', 'torso', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'];
type Pose = Record<J, [number, number, number]>;
const pose = () => Object.fromEntries(JOINTS.map((j) => [j, [0, 0, 0]])) as unknown as Pose;
const set = (v: [number, number, number], x: number, y: number, z: number) => {
  v[0] = x;
  v[1] = y;
  v[2] = z;
};
/** a = adventure (concept art), e = summer, m = mountain */
export type Outfit = 'a' | 'e' | 'm' | 'n' | 'b';
export type Mood = 'normal' | 'festa' | 'saluda' | 'empeny' | 'abraca' | 'compta' | 'mira' | 'riu';
/** What the picture needs to know: a Mover, or one of the parents. */
export interface Cos { readonly body: Body; readonly yaw: number; readonly speed: number; readonly t: { readonly speed: number }; readonly floating: boolean; readonly pounding: number; readonly hook: unknown; readonly jumps: number }
export type Persona = Sis | 'pap' | 'mam' | 'tio' | 'tia' | 'avi' | 'iai' | Amiga;

export class SisterView {
  readonly root = new THREE.Group();
  /** squash and stretch */
  private readonly body: THREE.Object3D;
  readonly sis: Persona;
  /** anybody who is not one of the sisters: fewer clothes, no bubble */
  private readonly gran: boolean;
  /** a child, tall as Mireia or small as Martina */
  private readonly nen: boolean;
  private readonly petit: boolean;
  private readonly n = {} as Record<J, THREE.Object3D>;
  private readonly rest = new Map<THREE.Object3D, THREE.Vector3>();
  private readonly eyes: THREE.Object3D[] = [];
  private readonly soft: { o: THREE.Object3D; side: number; x: number; z: number; vx: number; vz: number }[] = [];
  private readonly hat: THREE.Object3D | null;
  /** woolly hat of the snow suit */
  private readonly gorra: THREE.Object3D | null;
  /** the size it comes with from the file, which is not 1 */
  private readonly gorraMida: number;
  /** clothes of the dressing room: what is on, and its model */
  private readonly roba: Record<'cap' | 'cara' | 'esquena', { k: string; o: THREE.Object3D | null }> = { cap: { k: '', o: null }, cara: { k: '', o: null }, esquena: { k: '', o: null } };
  private vol = 0;
  private readonly hatPos = new THREE.Vector3();
  private readonly outfits = {} as Record<Outfit, THREE.BufferGeometry>;
  private readonly simple = {} as Record<Outfit, THREE.BufferGeometry>;
  worn: Outfit = 'a';
  private readonly pose: Pose;
  /** pose wanted in this frame, reused */
  private readonly next: Pose;
  /** speed of every joint: they move as springs, so that arms and head arrive a little late and settle */
  private readonly vel: Pose = pose();
  /** lean of the whole body, forward and sideways */
  private readonly cos = { x: 0, vx: 0, z: 0, vz: 0, lastYaw: 0, ajup: 0 };
  /** something to look at, in the world */
  mira: readonly [number, number, number] | null = null;
  private readonly cap = { y: 0, x: 0 };
  /** slope of the ground: towards her front and towards her left */
  readonly pendent: [number, number] = [0, 0];
  private readonly pend = [0, 0];
  private gest = { k: -1, t: 0, next: 4 };
  private phase = 0;
  private blink = 2;
  private squash = 0;
  private squashV = 0;
  private glide = 0;
  private lvx = 0;
  private lvz = 0;
  private t = Math.random() * 9;
  mood: Mood = 'normal';
  readonly bubble: THREE.Mesh | null;
  private bubbleK = 0;
  /** forced bubble (rescue or catching up) */
  carried = false;
  /** in a kart: steering -1..1, and arms up */
  steer = 0;
  /** on a bicycle: turn of the pedals */
  pedal: number | null = null;
  cheer = false;
  /** giant or tiny for a while */
  mida = 1;
  private seat: { y: number; z: number; genet: boolean } | null = null;
  /** Rides on something: she becomes part of it until stand(). */
  sit(on: THREE.Object3D, y: number, z: number, genet = false) {
    on.add(this.root);
    this.seat = { y: y - this.rest.get(this.n.hips)!.y, z, genet };
    this.root.visible = true;
    // the kart always covers part of her: no silhouette
    this.shade.visible = false;
  }
  /** On skis: leaning, knees bent, the poles in her hands. */
  esqui: { pitch: number; lean: number; air: boolean; gir: number; v: number } | null = null;
  /** Diving: how flat she swims, how she leans into the turns, and how fast. The body turns around its middle. */
  bus: { pitch: number; lean: number; v: number; /** hanging from the wing, hands on its bar */ barra?: boolean } | null = null;
  private fins: THREE.Object3D[] = [];
  /** A fin on each foot, or none. */
  aletes(make: (() => THREE.Object3D) | null) {
    for (const o of this.fins) o.removeFromParent();
    this.fins = make ? (['shinL', 'shinR'] as const).map((j) => {
      const o = make();
      o.position.set(0, this.sis === 'mar' ? -0.15 : -0.25, 0.02);
      o.rotation.x = 0.9;
      o.scale.setScalar(this.sis === 'mar' ? 1 : 1.25);
      this.n[j].add(o);
      return o;
    }) : [];
  }
  /** Standing on a board with a paddle: the stroke, and the side from -1 to 1. */
  rem: { fase: number; costat: number } | null = null;
  /** Hanging from a bar with both hands. */
  penja = false;
  /** Leaning to a side, and arms open to keep the balance. */
  inclina = 0;
  equilibri = false;
  /** Carrying something with both hands. */
  porta = false;
  /** lying on her back; the eyes close when she sleeps */
  jeu = false;
  dorm = false;
  /** turning a long rope: the angle of the hand */
  corda: number | null = null;
  /** hopscotch: 1 on one foot, 2 feet apart */
  coix = 0;
  /** holding a stick in front of her */
  pal = false;
  /** where her right hand is, in the world */
  ma(out: THREE.Vector3) {
    this.n.foreR.updateWorldMatrix(true, false);
    return out.set(0, this.petit ? -0.13 : -0.185, 0.02).applyMatrix4(this.n.foreR.matrixWorld);
  }
  /** at the ball with the putter: how far the club is, back (-) or forward (+) */
  golf: { k: number } | null = null;
  /** Throwing a snowball: from 1 to 0. */
  llanca = 0;
  /** What she holds: one copy in each hand. */
  holds(make: () => THREE.Object3D, scale = 1): THREE.Object3D[] {
    return (['foreL', 'foreR'] as const).map((j) => {
      const o = make();
      o.position.set(0, this.sis === 'mar' ? -0.13 : -0.185, 0);
      o.scale.setScalar(scale);
      this.n[j].add(o);
      return o;
    });
  }
  stand(scene: THREE.Object3D) {
    if (!this.seat) return;
    scene.add(this.root);
    this.seat = null;
    this.shade.visible = this.isGhost;
    this.cheer = false;
  }

  constructor(assets: Assets, sis: Persona, mat: THREE.Material) {
    this.sis = sis;
    this.gran = sis !== 'mar' && sis !== 'mir';
    this.nen = !this.gran || (AMIGUES as readonly string[]).includes(sis);
    this.petit = sis === 'mar' || (PETITES as readonly string[]).includes(sis);
    const src = assets.people.getObjectByName(sis)!;
    this.body = src.clone(true);
    this.root.add(this.body);
    this.body.updateMatrixWorld(true);
    const get = (n: string) => this.body.getObjectByName(`${sis}_${n}`)!;
    for (const j of JOINTS) this.n[j] = get(j);
    this.eyes = [get('eyeL'), get('eyeR')];
    this.hat = sis === 'mir' ? get('hat') : null;
    if (this.hat) this.hatPos.copy(this.hat.position);
    this.gorra = this.body.getObjectByName(`${sis}_gorra__n`) ?? null;
    this.gorraMida = this.gorra?.scale.x ?? 1;

    for (const j of JOINTS) this.rest.set(this.n[j], this.n[j].position.clone());
    for (const s of sis === 'mar' ? ['tailL', 'tailR', 'melena'] : sis === 'mir' ? ['hairB', 'cua'] : sis === 'mam' ? ['melena'] : []) this.soft.push({ o: get(s), side: s === 'tailL' ? 1 : s === 'tailR' ? -1 : 0, x: 0, z: 0, vx: 0, vz: 0 });
    this.pose = pose();
    this.next = pose();
    this.skin(mat);
    this.dress('a');
    this.bubble = null;
    if (this.gran) return;

    const g = new THREE.SphereGeometry(sis === 'mar' ? 0.86 : 1.02, 32, 20);
    this.bubble = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uK: { value: 0 }, uT: { value: 0 } },
        vertexShader: `varying vec3 vN, vV; uniform float uT; void main(){
          vec3 p = position * (1. + .025 * sin(position.y * 6. + uT * 7.));
          vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec3 vN, vV; uniform float uK, uT; void main(){
          vec3 n = normalize(vN); float f = pow(1. - max(dot(n, normalize(vV)), 0.), 2.2);
          vec3 c = .62 + .38 * cos(6.28 * (f * 1.1 + n.y * .35 + uT * .12 + vec3(0., .33, .62)));
          float hl = smoothstep(.93, .97, dot(n, normalize(vec3(-.45, .6, .65))));
          gl_FragColor = vec4(mix(c, vec3(1.), hl), (f * .75 + .07 + hl * .8) * uK);
          #include <colorspace_fragment>
        }`,
      }),
    );
    this.bubble.position.y = sis === 'mar' ? 0.56 : 0.75;
    this.bubble.renderOrder = 6;
    this.bubble.visible = false;
    this.root.add(this.bubble);
  }

  /**
   * Turns the articulated model (some thirty small meshes) into a single skinned one: each piece follows
   * its joint, with a soft passage at elbows and knees, in one draw call instead of thirty.
   * The outfits share the vertices and differ only in the index.
   */
  private skin(mat: THREE.Material) {
    const bones: THREE.Object3D[] = [this.body, ...JOINTS.map((j) => this.n[j]), ...this.eyes, ...this.soft.map((h) => h.o)];
    if (this.hat) bones.push(this.hat);
    if (this.gorra) bones.push(this.gorra);
    const parts: { g: THREE.BufferGeometry; wear: string }[] = [];
    const drop: THREE.Object3D[] = [];
    this.body.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const id = `${o.name} ${o.parent?.name ?? ''}`;
      const own = /__([aemnb]+)(?![a-z])/.exec(id)?.[1];
      let up: THREE.Object3D = o;
      while (!bones.includes(up)) up = up.parent!;
      const g = plain(o, o.matrixWorld);
      const n = g.getAttribute('position').count;
      const at = new Uint8Array(n * 4);
      const w = new Uint8Array(n * 4);
      // elbows and knees: what is close to the joint follows both bones, so sleeves and legs bend without a cut
      const name = up.name.slice(this.sis.length + 1);
      const limb = /^(arm|fore|leg|shin)([LR])$/.exec(name);
      const [a, b] = limb ? (limb[1] === 'arm' || limb[1] === 'fore' ? ['arm', 'fore'] : ['leg', 'shin']) : ['', ''];
      const from = limb ? bones.indexOf(this.n[`${a}${limb[2]}` as J]) : bones.indexOf(up);
      const to = limb ? bones.indexOf(this.n[`${b}${limb[2]}` as J]) : 0;
      const joint = limb ? new THREE.Vector3().setFromMatrixPosition(this.n[`${b}${limb[2]}` as J].matrixWorld).y : -99;
      const pos = g.getAttribute('position');
      for (let i = 0; i < n; i++) {
        const k = Math.round(255 * THREE.MathUtils.smoothstep(joint - pos.getY(i), -0.034, 0.034));
        at[i * 4] = from;
        at[i * 4 + 1] = to;
        w[i * 4] = limb ? 255 - k : 255;
        w[i * 4 + 1] = limb ? k : 0;
      }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(at, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true));
      parts.push({ g, wear: own ?? (/_(hair|tailL|tailR|hairB)__c/.test(id) ? 'emnb' : 'aemnb') });
      drop.push(o);
    });
    // a mesh can also be a joint or hold one: empty it, keep the node
    for (const o of drop) if (!bones.includes(o) && !o.children.length) o.removeFromParent();
    for (const o of drop) (o as THREE.Mesh).geometry = new THREE.BufferGeometry();

    const all = merge(parts.map((p) => p.g));
    const idx = all.getIndex()!.array;
    const at = all.getAttribute('position').array as Float32Array;
    // the parents have two sets of clothes, not three
    for (const k of this.gran ? (['e', 'm'] as const) : (['a', 'e', 'm', 'n', 'b'] as const)) {
      const list: number[] = [];
      let from = 0;
      for (const p of parts) {
        const n = p.g.getIndex()!.count;
        if (p.wear.includes(k)) for (let i = from; i < from + n; i++) list.push(idx[i]!);
        from += n;
      }
      const g = new THREE.BufferGeometry();
      for (const [n, t] of Object.entries(all.attributes)) g.setAttribute(n, t);
      // shadow and silhouette use a simpler body: same vertices, a second list of triangles behind the first
      const [low] = MeshoptSimplifier.simplify(new Uint32Array(list), at, 3, Math.floor((list.length * 0.28) / 3) * 3, 0.012);
      const full = list.length;
      const index = new THREE.BufferAttribute(new Uint32Array(full + low.length), 1);
      (index.array as Uint32Array).set(list);
      (index.array as Uint32Array).set(low, full);
      g.setIndex(index);
      g.setDrawRange(0, full);
      this.outfits[k] = g;
      const s = new THREE.BufferGeometry();
      for (const n of ['position', 'skinIndex', 'skinWeight']) s.setAttribute(n, all.getAttribute(n));
      s.setIndex(index);
      s.setDrawRange(full, low.length);
      this.simple[k] = s;
    }
    if (this.gran) {
      this.outfits.a = this.outfits.e;
      this.simple.a = this.simple.e;
      for (const k of ['n', 'b'] as const) {
        this.outfits[k] = this.outfits[k === 'n' ? 'm' : 'e'];
        this.simple[k] = this.simple[k === 'n' ? 'm' : 'e'];
      }
    }
    const skeleton = new THREE.Skeleton(bones as THREE.Bone[]);
    this.mesh = new THREE.SkinnedMesh(this.outfits.a, mat);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial();
    let whole = 0;
    this.mesh.onBeforeShadow = () => {
      const s = this.simple[this.worn].drawRange;
      whole = this.mesh.geometry.drawRange.count;
      this.mesh.geometry.setDrawRange(s.start, s.count);
    };
    this.mesh.onAfterShadow = () => this.mesh.geometry.setDrawRange(0, whole);

    // flat colour drawn only where something hides her, so that she is never lost behind a tree
    this.shade = new THREE.SkinnedMesh(this.simple.a, new THREE.ShaderMaterial({
      depthFunc: THREE.GreaterDepth,
      depthWrite: false,
      uniforms: { uC: { value: new THREE.Color(this.sis === 'mar' ? '#ff9cc4' : '#7cc9f2') } },
      // compare depth as if she were 0.6 m closer: feet in the grass do not count as hidden
      vertexShader: `#include <common>
        #include <skinning_pars_vertex>
        void main(){
        #include <skinbase_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 mv = modelViewMatrix * vec4(transformed, 1.); gl_Position = projectionMatrix * mv;
        vec4 q = projectionMatrix * vec4(mv.xy, min(mv.z + .6, -.15), 1.); gl_Position.z = q.z / q.w * gl_Position.w; }`,
      fragmentShader: 'uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, 1.);\n#include <colorspace_fragment>\n}',
    }));
    this.mesh.renderOrder = 2;
    this.shade.renderOrder = 1;
    for (const m of [this.mesh, this.shade]) {
      m.frustumCulled = false;
      m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.6);
      this.body.add(m);
      m.bind(skeleton, this.body.matrixWorld);
    }
  }
  private mesh!: THREE.SkinnedMesh;
  private shade!: THREE.SkinnedMesh;
  private isGhost = false;
  /** Far away: the body of the shadow, with a third of the triangles, and no shadow of her own. */
  set lluny(on: boolean) {
    if (on === this.esLluny) return;
    this.esLluny = on;
    const s = this.simple[this.worn].drawRange;
    this.mesh.castShadow = !on;
    if (on) this.mesh.geometry.setDrawRange(s.start, s.count);
    else this.mesh.geometry.setDrawRange(0, s.start);
  }
  private esLluny = false;
  set ghost(on: boolean) {
    this.isGhost = on;
    this.shade.visible = on && !this.seat;
  }
  /** Every outfit, also the ones not worn yet. */
  get geometries() {
    return [...Object.values(this.outfits), ...Object.values(this.simple)];
  }

  dress(o: Outfit) {
    this.worn = o;
    this.ajusta();
    this.mesh.geometry = this.outfits[o];
    this.shade.geometry = this.simple[o];
  }

  /** Hats, glasses, cape and wings over whatever she wears. The model is asked for only when it changes. */
  guarneix(q: { cap: string; cara: string; esquena: string }, make: (k: string) => THREE.Object3D) {
    for (const l of ['cap', 'cara', 'esquena'] as const) {
      const r = this.roba[l];
      if (r.k === q[l]) continue;
      r.o?.removeFromParent();
      r.k = q[l];
      r.o = r.k ? make(r.k) : null;
      if (!r.o) continue;
      (l === 'esquena' ? this.n.torso : this.n.head).add(r.o);
    }
    this.ajusta();
  }
  /** Cape and wings go over the backpack, and close to the back when there is none. */
  private ajusta() {
    const { k, o } = this.roba.esquena;
    if (!o) return;
    const mar = this.sis === 'mar';
    if (k === 'sub_ampolla') {
      // outside the jacket
      o.position.set(0, mar ? 0.12 : 0.17, mar ? -0.085 : -0.075);
      o.rotation.x = 0;
      o.scale.setScalar(mar ? 0.85 : 1.1);
      return;
    }
    const motxilla = this.worn === 'a' || this.worn === 'm';
    // with her hair down the wings go lower and lean back
    const baix = (mar ? this.worn === 'a' : !motxilla) && k !== 'capa';
    o.position.set(0, (mar ? 0.225 : 0.315) - (baix ? 0.085 : 0), (mar ? -0.012 : 0) - (baix ? 0.04 : 0));
    o.rotation.x = k === 'capa' ? 0 : baix ? -0.3 : -0.12;
    o.scale.set(mar ? 0.8 : 1, mar ? 0.8 : 1, motxilla ? (mar ? 0.96 : 1) : 0.58);
  }

  /** Leans into the turns, forward when she starts and back when she brakes. */
  private decanta(m: Cos, dt: number, k: number) {
    const q = this.cos;
    const b = m.body;
    const gir = Math.atan2(Math.sin(m.yaw - q.lastYaw), Math.cos(m.yaw - q.lastYaw)) / Math.max(dt, 1e-3);
    q.lastYaw = m.yaw;
    const wz = k > 0.1 && b.grounded ? Math.max(-0.24, Math.min(0.24, -gir * 0.045 * k)) : 0;
    const lz = b.vx * Math.sin(m.yaw) + b.vz * Math.cos(m.yaw);
    const a = (lz - this.lvz) / Math.max(dt, 1e-3);
    const wx = b.grounded && !this.seat && !this.esqui ? Math.max(-0.26, Math.min(0.2, a * 0.0042)) : 0;
    const n = Math.max(1, Math.ceil(dt / 0.011));
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      q.vx += ((wx - q.x) * 150 - q.vx * 17) * h;
      q.vz += ((wz - q.z) * 130 - q.vz * 15) * h;
      q.x += q.vx * h;
      q.z += q.vz * h;
    }
  }
  /** Small things people do while they wait. Returns how much she goes up. */
  private gestos(p: Pose, dt: number): number {
    const g = this.gest;
    if (g.k < 0) {
      if ((g.next -= dt) > 0) return 0;
      g.k = Math.floor(Math.random() * 5);
      g.t = 0;
    }
    const len = [2.2, 2.4, 1.6, 2.6, 2][g.k]!;
    const u = (g.t += dt) / len;
    if (u >= 1) {
      g.k = -1;
      g.next = 3 + Math.random() * 5;
      return 0;
    }
    const e = Math.sin(Math.min(1, u * 3.2) * 1.57) * Math.sin(Math.min(1, (1 - u) * 3.2) * 1.57);
    const t = g.t;
    if (g.k === 0) {
      // a good stretch
      set(p.armL, -2.9 * e, 0, 0.25 * e);
      set(p.armR, -2.9 * e, 0, -0.25 * e);
      p.torso[0] -= 0.14 * e;
      p.head[0] -= 0.25 * e;
      return 0.02 * e;
    }
    if (g.k === 1) {
      // hands behind, rocking on her feet
      set(p.armL, 0.5 * e, 0, -0.16 * e);
      set(p.armR, 0.5 * e, 0, 0.16 * e);
      p.foreL[0] = p.foreR[0] = -0.5 * e;
      p.hips[0] = Math.sin(t * 5) * 0.07 * e;
      return Math.max(0, Math.sin(t * 5)) * 0.015 * e;
    }
    if (g.k === 2) {
      // two little hops
      const q = Math.abs(Math.sin(t * 5.9)) * e;
      p.legL[0] = p.legR[0] = -0.2 * (1 - q) * e;
      p.shinL[0] = p.shinR[0] = 0.4 * (1 - q) * e;
      p.armL[2] += 0.5 * q;
      p.armR[2] -= 0.5 * q;
      return q * 0.09;
    }
    if (g.k === 3) {
      // looks far away, a hand over her eyes
      set(p.armR, -2.15 * e, 0, 0.12 * e);
      p.foreR[0] = -0.18 - 1.25 * e;
      p.head[1] = Math.sin(t * 1.8) * 0.6 * e;
      p.torso[0] += 0.1 * e;
      return 0;
    }
    // draws a circle on the ground with the tip of her shoe
    p.legL[0] += (-0.28 + Math.sin(t * 5) * 0.13) * e;
    p.legL[2] += Math.cos(t * 5) * 0.12 * e;
    p.head[0] += 0.3 * e;
    p.armL[0] = p.armR[0] = 0.35 * e;
    return 0;
  }

  bump(power: number) {
    this.squashV -= 5 + power * 7;
    this.cos.ajup = Math.min(0.85, this.cos.ajup + 0.25 + power * 0.6);
  }
  stretch() {
    this.squashV += 5;
  }

  update(m: Cos, dt: number) {
    const b = m.body;
    const mar = this.petit;
    this.t += dt;
    const t = this.t;
    const root = this.root;
    if (this.seat) {
      root.position.set(0, this.seat.y, this.seat.z);
      root.rotation.set(0, 0, 0);
    } else if (this.esqui) {
      root.position.set(b.x, b.y, b.z);
      root.rotation.set(this.esqui.pitch, m.yaw + this.esqui.gir * Math.PI * 2, this.esqui.lean, 'YXZ');
    } else if (this.bus) {
      const [a, h] = [this.bus.pitch, b.h / 2];
      const k = Math.sin(a) * h;
      root.position.set(b.x - Math.sin(m.yaw) * k, b.y + h * (1 - Math.cos(a)) + Math.sin(t * 1.7) * 0.05, b.z - Math.cos(m.yaw) * k);
      root.rotation.set(a, m.yaw, this.bus.lean, 'YXZ');
    } else if (this.jeu) {
      root.position.set(b.x, b.y + 0.13, b.z);
      root.rotation.set(-Math.PI / 2, m.yaw, 0, 'YXZ');
    } else {
      root.position.set(b.x, b.y, b.z);
      root.rotation.set(0, m.yaw, this.inclina, 'YXZ');
    }

    const sp = Math.min(1, m.speed / m.t.speed);
    // short steps when walking, long ones when running
    const stride = (mar ? 1.53 : this.nen ? 2.25 : 2.5) * (0.6 + 0.4 * sp);
    this.phase += (m.speed * dt * Math.PI * 2) / stride;
    const s = Math.sin(this.phase);
    const c = Math.cos(this.phase);
    const p = this.next;
    for (const j of JOINTS) set(p[j], 0, 0, 0);
    let lift = 0;
    let rate = 16;
    const gliding = m.floating && this.sis === 'mir';

    if (this.seat) {
      const w = -this.steer;
      set(p.legL, -1.42, 0, 0.13);
      set(p.legR, -1.42, 0, -0.13);
      p.shinL[0] = p.shinR[0] = 0.55;
      if (this.seat.genet) {
        set(p.legL, -0.72, 0, 0.5);
        set(p.legR, -0.72, 0, -0.5);
        p.shinL[0] = p.shinR[0] = 0.95;
      }
      if (this.pedal !== null) {
        const [q, r] = [Math.sin(this.pedal), Math.cos(this.pedal)];
        set(p.legL, -0.95 + q * 0.36, 0, 0.14);
        set(p.legR, -0.95 - q * 0.36, 0, -0.14);
        p.shinL[0] = 0.95 + r * 0.34;
        p.shinR[0] = 0.95 - r * 0.34;
      }
      set(p.torso, this.pedal === null ? -0.04 : 0.2, 0, w * 0.16);
      set(p.head, 0.02, w * 0.35, w * 0.08);
      if (this.cheer || this.mood === 'festa') {
        const q = Math.sin(t * 12) * 0.2;
        set(p.armL, -2.7 + q, 0, 0.4);
        set(p.armR, -2.7 - q, 0, -0.4);
      } else {
        set(p.armL, -1.05 - w * 0.22, 0, -0.1);
        set(p.armR, -1.05 + w * 0.22, 0, 0.1);
        p.foreL[0] = p.foreR[0] = -0.3;
      }
    } else if (this.jeu) {
      const br = Math.sin(t * (this.dorm ? 1.5 : 2));
      p.torso[0] = br * 0.02;
      set(p.armL, this.dorm ? -0.5 : 0.05, 0, this.dorm ? -0.3 : 0.5);
      set(p.armR, this.dorm ? -0.5 : 0.05, 0, this.dorm ? 0.3 : -0.5);
      p.foreL[0] = p.foreR[0] = this.dorm ? -1.1 : -0.1;
      p.legL[2] = 0.08;
      p.legR[2] = -0.08;
      p.head[1] = this.dorm ? 0.3 : Math.sin(t * 0.5) * 0.25;
      rate = 8;
    } else if (this.rem) {
      const { fase, costat: q } = this.rem;
      const pull = Math.sin(fase);
      p.legL[0] = p.legR[0] = -0.34;
      p.shinL[0] = p.shinR[0] = 0.62;
      p.legL[2] = 0.14;
      p.legR[2] = -0.14;
      if (this.cheer) {
        set(p.armL, -2.75, 0, 0.42);
        set(p.armR, -2.75, 0, -0.42);
      } else {
        // the hand of the side of the paddle goes low, the other one high
        const lo = -0.82 + pull * 0.34;
        const hi = -1.72 + pull * 0.2;
        const k = (q + 1) / 2;
        set(p.torso, 0.2 + pull * 0.09, -q * 0.24, -q * 0.05);
        set(p.armL, hi + (lo - hi) * k, 0, 0.28 * k - 0.32 * (1 - k));
        set(p.armR, lo + (hi - lo) * k, 0, -0.28 * (1 - k) + 0.32 * k);
        p.foreL[0] = p.foreR[0] = -0.4;
        set(p.head, -0.12, q * 0.16, 0);
      }
      const thigh = mar ? 0.17 : 0.272;
      const shin = mar ? 0.155 : 0.253;
      lift = thigh * (Math.cos(0.34) - 1) + shin * (Math.cos(0.28) - 1) + 0.01;
      rate = 14;
    } else if (this.golf) {
      const { k } = this.golf;
      const h = mar ? 0.36 : 0.32;
      p.legL[0] = p.legR[0] = -0.2;
      p.shinL[0] = p.shinR[0] = 0.4;
      p.legL[2] = 0.12;
      p.legR[2] = -0.12;
      set(p.torso, 0.34, k * 0.3, k * 0.1);
      set(p.armL, -0.78, 0, -h + k * 0.5);
      set(p.armR, -0.78, 0, h + k * 0.5);
      p.foreL[0] = p.foreR[0] = -0.25;
      set(p.head, 0.12, -k * 0.2, 0);
      const thigh = mar ? 0.17 : 0.272;
      const shin = mar ? 0.155 : 0.253;
      lift = thigh * (Math.cos(0.2) - 1) + shin * (Math.cos(0.2) - 1) + 0.005;
      rate = 16;
    } else if (this.esqui) {
      const e = this.esqui;
      const low = e.air ? 0.75 : 0.45 + 0.25 * Math.min(1, e.v / 12);
      p.legL[0] = p.legR[0] = -low * 1.15;
      p.shinL[0] = p.shinR[0] = low * 1.75;
      p.legL[2] = 0.03;
      p.legR[2] = -0.03;
      set(p.torso, 0.2 + low * 0.75, -e.lean * 0.3, -e.lean * 0.5);
      set(p.head, -0.25 - low * 0.3, 0, -e.lean * 0.4);
      if (this.cheer) {
        const q = Math.sin(t * 12) * 0.2;
        set(p.armL, -2.7 + q, 0, 0.4);
        set(p.armR, -2.7 - q, 0, -0.4);
      } else {
        const w = e.air ? 0.5 : 0;
        set(p.armL, -0.75, 0, 0.42 + w - e.lean * 0.4);
        set(p.armR, -0.75, 0, -0.42 - w - e.lean * 0.4);
        p.foreL[0] = p.foreR[0] = -0.55;
      }
      // the knees bend, the feet stay on the skis
      const thigh = mar ? 0.17 : 0.272;
      const shin = mar ? 0.155 : 0.253;
      lift = thigh * (Math.cos(low * 1.15) - 1) + shin * (Math.cos(low * 0.6) - 1) + 0.03;
      rate = 14;
    } else if (this.penja) {
      const w = Math.sin(t * 5) * 0.07;
      p.hips[0] = -0.12;
      set(p.armL, -2.3, 0, 0.3);
      set(p.armR, -2.3, 0, -0.3);
      p.foreL[0] = p.foreR[0] = 0;
      p.legL[0] = -0.75 + w;
      p.legR[0] = -0.6 - w;
      p.shinL[0] = 0.75 - w;
      p.shinR[0] = 0.6 + w;
      p.head[0] = -0.05;
    } else if (m.pounding) {
      // a turn in the air, knees to the chest, and down
      p.hips[0] = 0;
      set(p.armL, -0.5, 0, 0.9);
      set(p.armR, -0.5, 0, -0.9);
      p.legL[0] = p.legR[0] = -1.7;
      p.shinL[0] = p.shinR[0] = 1.7;
      p.torso[0] = 0.3;
      rate = 30;
    } else if (this.bus?.barra) {
      const q = Math.sin(t * 1.6) * 0.06;
      p.legL[0] = 0.06 + q;
      p.legR[0] = 0.06 - q;
      p.shinL[0] = p.shinR[0] = 0.22;
      p.head[0] = -0.95;
      set(p.armL, this.cheer ? -2.9 + q * 4 : -1.75, 0, 0.16);
      set(p.armR, this.cheer ? -2.9 - q * 4 : -1.75, 0, -0.16);
      p.foreL[0] = p.foreR[0] = this.cheer ? 0 : -0.35;
    } else if (this.bus) {
      // the legs beat from the hips, slowly; the arms help when she is not in a hurry
      const k = Math.min(1, this.bus.v / 4);
      const q = t * (3.2 + 4.2 * k);
      const f = Math.sin(q) * (0.28 + 0.22 * k);
      p.legL[0] = f - 0.08;
      p.legR[0] = -f - 0.08;
      p.shinL[0] = 0.28 + Math.cos(q) * 0.24;
      p.shinR[0] = 0.28 - Math.cos(q) * 0.24;
      p.torso[2] = Math.sin(q) * 0.05;
      p.head[0] = -this.bus.pitch * 0.62;
      const br = Math.sin(t * 1.9);
      set(p.armL, 0.35 * k - 0.5 * (1 - k) + br * 0.3 * (1 - k), 0, 0.32 + (0.55 + br * 0.3) * (1 - k));
      set(p.armR, 0.35 * k - 0.5 * (1 - k) + br * 0.3 * (1 - k), 0, -0.32 - (0.55 + br * 0.3) * (1 - k));
      p.foreL[0] = p.foreR[0] = -0.35 * (1 - k);
      if (this.cheer) {
        set(p.armL, -2.6 + br * 0.3, 0, 0.35);
        set(p.armR, -2.6 - br * 0.3, 0, -0.35);
      }
    } else if (b.swimming) {
      const k = 0.35 + sp * 0.65;
      p.hips[0] = 0.25 + 0.75 * sp;
      p.head[0] = -0.2 - 0.6 * sp;
      const q = t * (4 + 4 * sp);
      set(p.armL, -1.7 + Math.sin(q) * 1.1 * k, 0, 0.35);
      set(p.armR, -1.7 - Math.sin(q) * 1.1 * k, 0, -0.35);
      p.legL[0] = Math.sin(q * 1.6) * 0.45;
      p.legR[0] = -Math.sin(q * 1.6) * 0.45;
      p.shinL[0] = p.shinR[0] = 0.3;
      lift = Math.sin(t * 2.2) * 0.04 - 0.05;
    } else if (m.hook) {
      p.hips[0] = 0.5;
      set(p.armR, -2.7, 0, 0);
      set(p.armL, 0.4, 0, 0.5);
      p.legL[0] = 0.5;
      p.legR[0] = 0.15;
      p.shinL[0] = 0.8;
      p.shinR[0] = 0.5;
    } else if (!b.grounded || this.carried) {
      if (this.carried || (m.floating && this.sis === 'mar')) {
        const w = Math.sin(t * 5);
        p.hips[0] = 0.12;
        set(p.armL, -0.5 + w * 0.12, 0, 1.5 + w * 0.14);
        set(p.armR, -0.5 - w * 0.12, 0, -1.5 + w * 0.14);
        set(p.legL, -0.75 + w * 0.22, 0, 0.12);
        set(p.legR, -0.75 - w * 0.22, 0, -0.12);
        p.shinL[0] = p.shinR[0] = 0.95;
        p.head[0] = -0.1;
      } else if (gliding) {
        const w = Math.sin(t * 6) * 0.06;
        p.hips[0] = 0.10 + sp * 0.22;
        set(p.armL, -2.95, 0, 0.20 + w);
        set(p.armR, -2.95, 0, -0.20 + w);
        p.legL[0] = 0.25 + Math.sin(t * 3.4) * 0.2;
        p.legR[0] = 0.25 - Math.sin(t * 3.4) * 0.2;
        p.shinL[0] = p.shinR[0] = 0.45;
        p.head[0] = -0.15;
      } else if (b.vy > 0) {
        p.torso[0] = 0.05;
        set(p.armL, -2.5, 0, 0.45);
        set(p.armR, -2.5, 0, -0.45);
        p.foreL[0] = p.foreR[0] = -0.35;
        p.legL[0] = -1.15;
        p.shinL[0] = 1.35;
        p.legR[0] = 0.15;
        p.shinR[0] = 0.35;
        if (m.jumps === 2 && b.vy > 2) p.hips[0] = 0.1;
      } else {
        const w = Math.sin(t * 16) * 0.18;
        p.torso[0] = -0.06;
        set(p.armL, -0.4, 0, 1.75 + w);
        set(p.armR, -0.4, 0, -1.75 - w);
        p.legL[0] = -0.45;
        p.legR[0] = 0.1;
        p.shinL[0] = 0.6;
        p.shinR[0] = 0.4;
        p.head[0] = 0.12;
      }
      rate = 13;
    } else if (this.mood === 'abraca') {
      const w = Math.sin(t * 3.4) * 0.05;
      if (!this.nen) {
        // down on their knees, at the height of a small one
        p.torso[0] = 0.42;
        p.head[0] = 0.1;
        set(p.legL, -1.25, 0, 0.12);
        set(p.legR, -0.55, 0, -0.1);
        p.shinL[0] = 1.5;
        p.shinR[0] = 1.55;
        lift = -0.27;
        set(p.armL, -1.55, 0, -0.32 + w);
        set(p.armR, -1.4, 0, 0.32 - w);
        p.foreL[0] = p.foreR[0] = -0.35;
      } else {
        p.torso[0] = 0.12;
        p.head[0] = -0.2;
        set(p.armL, -2.0, 0, -0.18 + w);
        set(p.armR, -2.0, 0, 0.18 - w);
        p.foreL[0] = p.foreR[0] = -0.3;
      }
      p.torso[2] = w;
      rate = 9;
    } else if (this.mood === 'compta') {
      // both hands on the eyes
      p.head[0] = 0.22;
      set(p.armL, -1.75, 0, -0.28);
      set(p.armR, -1.75, 0, 0.28);
      p.foreL[0] = p.foreR[0] = -1.25;
      p.torso[2] = Math.sin(t * 4) * 0.04;
      rate = 12;
    } else if (this.mood === 'mira') {
      set(p.armL, -0.1, 0, 0.75);
      set(p.armR, -0.1, 0, -0.75);
      p.foreL[0] = p.foreR[0] = -1.4;
      p.torso[0] = 0.18;
      p.head[1] = Math.sin(t * 3.2) * 0.45;
      p.legL[2] = 0.1;
      p.legR[2] = -0.1;
      rate = 20;
    } else if (this.mood === 'riu') {
      const q = Math.sin(t * 13);
      set(p.armL, -0.55, 0, 0.12);
      set(p.armR, -0.55, 0, -0.12);
      p.foreL[0] = p.foreR[0] = -1.5;
      p.torso[0] = -0.08 + q * 0.03;
      p.head[0] = -0.2 + q * 0.04;
      lift = q * 0.006;
      rate = 14;
    } else if (this.mood === 'festa') {
      const q = t * 7;
      const h = Math.abs(Math.sin(q));
      lift = h * 0.22;
      set(p.armL, -2.7 + Math.sin(q * 2) * 0.25, 0, 0.5);
      set(p.armR, -2.7 - Math.sin(q * 2) * 0.25, 0, -0.5);
      p.legL[0] = -0.3 * h;
      p.shinL[0] = 0.7 * h;
      p.legR[0] = 0.1 * h;
      p.shinR[0] = 0.5 * h;
      p.head[2] = Math.sin(q) * 0.14;
      p.torso[1] = Math.sin(q) * 0.25;
    } else if (sp > 0.06) {
      const a = 0.35 + 0.75 * sp;
      p.legL[0] = -s * a;
      p.legR[0] = s * a;
      p.shinL[0] = 0.12 + Math.max(0, c) * 1.5 * a;
      p.shinR[0] = 0.12 + Math.max(0, -c) * 1.5 * a;
      set(p.armL, s * a * 1.05, 0, 0.16 + 0.12 * sp);
      set(p.armR, -s * a * 1.05, 0, -0.16 - 0.12 * sp);
      p.foreL[0] = p.foreR[0] = -0.35 - 0.95 * sp;
      set(p.torso, 0.05 + 0.15 * sp, s * 0.16 * a, 0);
      p.hips[1] = -s * 0.12 * a;
      set(p.head, -0.04 - 0.1 * sp, -s * 0.08, Math.sin(this.phase) * 0.03);
      lift = Math.abs(c) * 0.055 * a - 0.02;
      // walking, the weight goes from one foot to the other; running, she leans and opens the elbows
      const walk = 1 - Math.min(1, Math.max(0, (sp - 0.35) / 0.35));
      p.hips[2] = c * 0.055 * walk;
      p.torso[2] = -c * 0.05 * walk;
      p.foreL[0] -= Math.max(0, -s) * 0.35 * sp;
      p.foreR[0] -= Math.max(0, s) * 0.35 * sp;
      // uphill she pushes with her body, downhill she holds back
      p.torso[0] += Math.max(-0.16, Math.min(0.3, this.pend[0]! * 0.45));
      if (this.mood === 'empeny') {
        p.torso[0] = 0.45;
        set(p.armL, -1.75, 0, 0.1);
        set(p.armR, -1.75, 0, -0.1);
        p.foreL[0] = p.foreR[0] = -0.1;
        p.head[0] = -0.35;
      }
      rate = 22;
    } else {
      const br = Math.sin(t * 2.1);
      p.torso[0] = br * 0.018;
      set(p.armL, br * 0.03, 0, 0.13);
      set(p.armR, br * 0.03, 0, -0.13);
      p.foreL[0] = p.foreR[0] = -0.18;
      p.legL[2] = 0.045;
      p.legR[2] = -0.045;
      set(p.head, Math.sin(t * 0.7) * 0.04, Math.sin(t * 0.45) * 0.28, Math.sin(t * 0.9) * 0.035);
      p.hips[2] = Math.sin(t * 1.05) * 0.02;
      lift = br * 0.004;
      if (this.mood === 'saluda') {
        set(p.armR, -2.75, 0, -0.35 + Math.sin(t * 9) * 0.32);
        set(p.foreR, -0.2, 0, Math.sin(t * 9) * 0.3);
        p.head[1] = 0;
        p.head[2] = 0.08;
      } else if (this.mood === 'normal') lift += this.gestos(p, dt);
      rate = 10;
      // on a slope, the leg of the high side bends
      const q = Math.max(-0.8, Math.min(0.8, this.pend[1]! * 2.2));
      if (q > 0.04) { p.legL[0] -= q; p.shinL[0] += q * 1.9; } else if (q < -0.04) { p.legR[0] += q; p.shinR[0] -= q * 1.9; }
    }

    if (this.equilibri) {
      set(p.armL, -0.55, 0, 0.5);
      set(p.armR, -0.55, 0, -0.5);
      p.foreL[0] = p.foreR[0] = -0.75;
      p.torso[2] = this.inclina * 0.5;
    }
    if (this.porta && !this.seat) {
      set(p.armL, -0.95, 0, -0.12);
      set(p.armR, -0.95, 0, 0.12);
      p.foreL[0] = p.foreR[0] = -0.35;
      p.torso[0] -= 0.06;
    }
    if (this.coix && b.grounded) {
      if (this.coix === 1) {
        p.legR[0] = -0.35;
        p.shinR[0] = 1.5;
        p.hips[2] = -0.05;
      } else {
        p.legL[2] = 0.42;
        p.legR[2] = -0.42;
        lift -= 0.03;
      }
      set(p.armL, -0.2, 0, 1.15 + Math.sin(t * 7) * 0.08);
      set(p.armR, -0.2, 0, -1.15 + Math.sin(t * 7) * 0.08);
      rate = 18;
    }
    if (this.pal) {
      set(p.armR, -1.15, 0, 0.1);
      p.foreR[0] = -0.35;
    }
    if (this.corda !== null) {
      // the whole arm draws a circle
      const [q, r] = [Math.sin(this.corda), Math.cos(this.corda)];
      set(p.armR, -1.25 + r * 0.55, 0, q * 0.4 - 0.1);
      p.foreR[0] = -0.3;
      set(p.armL, 0.1, 0, 0.55);
      p.foreL[0] = -1.5;
      p.torso[1] = -q * 0.06;
      rate = 30;
    }
    if (this.llanca > 0) {
      // throwing: the right arm comes over the head
      const q = 1 - this.llanca;
      set(p.armR, -2.9 + q * 2.6, 0, -0.2);
      p.foreR[0] = -0.9 + q * 0.8;
      p.torso[1] = 0.35 - q * 0.6;
      rate = 34;
    }
    for (let i = 0; i < 2; i++) this.pend[i]! += (this.pendent[i]! - this.pend[i]!) * damp(8, dt);
    const lliure = !this.seat && !this.esqui && !this.rem && !this.golf && !this.penja && !this.bus && !this.jeu && !b.swimming && !m.pounding;
    if (lliure && b.grounded && this.cos.ajup > 0.02) {
      // the knees take the landing
      const q = this.cos.ajup;
      p.legL[0] -= q;
      p.legR[0] -= q * 0.9;
      p.shinL[0] += q * 1.9;
      p.shinR[0] += q * 1.8;
      p.torso[0] += q * 0.45;
      p.head[0] -= q * 0.3;
      p.armL[2] += q * 0.6;
      p.armR[2] -= q * 0.6;
      lift += ((mar ? 0.17 : 0.272) + (mar ? 0.155 : 0.253)) * (Math.cos(q) - 1);
    }
    this.cos.ajup *= Math.exp(-dt * 7.5);
    // the head turns to whoever is near, and the shoulders follow a little
    {
      let wy = 0;
      let wx = 0;
      if (this.mira && lliure && b.grounded && (this.mood === 'normal' || this.mood === 'saluda')) {
        const dx = this.mira[0] - b.x;
        const dz = this.mira[2] - b.z;
        const a = Math.atan2(Math.sin(Math.atan2(dx, dz) - m.yaw), Math.cos(Math.atan2(dx, dz) - m.yaw));
        if (Math.abs(a) < 2) {
          const f = 1 - 0.55 * sp;
          wy = Math.max(-1.05, Math.min(1.05, a)) * f;
          wx = Math.max(-0.45, Math.min(0.45, -Math.atan2(this.mira[1] - b.y - b.h * 0.88, Math.hypot(dx, dz)))) * f;
        }
      }
      const q = damp(6, dt);
      this.cap.y += (wy - this.cap.y) * q;
      this.cap.x += (wx - this.cap.x) * q;
      const on = Math.min(1, Math.abs(this.cap.y) * 3);
      p.head[1] = p.head[1] * (1 - on) + this.cap.y * 0.78;
      p.head[0] += this.cap.x;
      p.torso[1] += this.cap.y * 0.22;
    }
    // springs, in small steps so that they are as calm at 30 images a second as at 120
    const steps = Math.max(1, Math.ceil(dt / 0.011));
    const h = dt / steps;
    for (const j of JOINTS) {
      const q = this.pose[j];
      const w = p[j];
      const v = this.vel[j];
      const braç = j === 'armL' || j === 'armR' || j === 'foreL' || j === 'foreR' || j === 'head';
      const o = rate * (braç ? 1.25 : 1.7);
      const z = 2 * (braç ? 0.62 : 0.9) * o;
      for (let n = 0; n < steps; n++)
        for (let i = 0; i < 3; i++) {
          v[i]! += ((w[i]! - q[i]!) * o * o - v[i]! * z) * h;
          q[i]! += v[i]! * h;
        }
      this.n[j].rotation.set(q[0], q[1], q[2]);
    }
    this.decanta(m, dt, lliure && !this.equilibri ? sp : 0);
    this.body.rotation.x = m.pounding && m.pounding < 0.24 ? (m.pounding / 0.24) * Math.PI * 2 : this.cos.x;
    this.body.rotation.z = this.cos.z;
    const hp = this.rest.get(this.n.hips)!;
    this.n.hips.position.y += (hp.y + lift - this.n.hips.position.y) * damp(24, dt);

    // squash and stretch spring
    this.squashV += (-this.squash * 260 - this.squashV * 17) * dt;
    this.squash = Math.max(-0.28, Math.min(0.22, this.squash + this.squashV * dt * 0.35));
    this.body.scale.set((1 - this.squash * 0.5) * this.mida, (1 + this.squash) * this.mida, (1 - this.squash * 0.5) * this.mida);

    // hair follows with a lag
    const cy = Math.cos(m.yaw);
    const sy = Math.sin(m.yaw);
    const lx = b.vx * cy - b.vz * sy;
    const lz = b.vx * sy + b.vz * cy;
    const ax = (lx - this.lvx) / Math.max(dt, 1e-3);
    const az = (lz - this.lvz) / Math.max(dt, 1e-3);
    this.lvx = lx;
    this.lvz = lz;
    const vy = b.grounded ? 0 : b.vy;
    this.soft.forEach((h) => {
      const side = h.side;
      const tx = Math.max(-0.2, Math.min(1.0, lz * 0.07 + az * 0.004 + (side ? 0 : Math.max(0, -vy) * 0.05)));
      const tz = side * Math.max(-0.35, Math.min(1.25, -vy * 0.085)) - Math.max(-0.3, Math.min(0.3, ax * 0.004)) + (sp > 0.1 ? Math.sin(this.phase * 2) * 0.09 * side : 0);
      h.vx += ((tx - h.x) * 120 - h.vx * 10) * dt;
      h.vz += ((tz - h.z) * 120 - h.vz * 10) * dt;
      h.x += h.vx * dt;
      h.z += h.vz * dt;
      h.o.rotation.set(h.x, 0, h.z);
    });

    // the straw hat becomes a glider
    this.glide += ((gliding && !this.bus?.barra ? 1 : 0) - this.glide) * damp(11, dt);
    if (this.hat) {
      const g = this.glide;
      this.hat.position.set(this.hatPos.x, this.hatPos.y + g * 0.42, this.hatPos.z + g * 0.05);
      // with the adventure outfit or the woolly hat, the straw one only comes out of the backpack to glide
      this.hat.scale.setScalar(this.jeu ? 0 : this.bus || this.worn === 'a' || this.worn === 'n' || this.roba.cap.o ? (g > 0.03 ? g * 2.05 : 0) : 1 + g * 1.05);
      this.hat.rotation.set(-0.157 * (1 - g) + g * 0.12, g * Math.sin(t * 2) * 0.12, g * Math.sin(t * 2.6) * 0.09);
    }
    this.gorra?.scale.setScalar(this.roba.cap.o ? 0.001 : this.gorraMida);
    const darrere = this.roba.esquena;
    if (darrere.o) {
      const air = b.grounded ? 0 : 1;
      if (darrere.k === 'capa') {
        // the faster she goes, the more it flies
        this.vol += ((this.seat ? 0.1 : sp * 0.55 + air * 0.25) - this.vol) * damp(7, dt);
        darrere.o.rotation.x = this.vol + Math.sin(t * 7) * 0.05 * (sp + air);
      } else {
        this.vol += dt * (3 + (sp + air) * 9);
        darrere.o.scale.x = (mar ? 0.8 : 1) * (0.86 + Math.sin(this.vol) * 0.14);
      }
    }
    const bub = this.bubble;
    if (bub) {
    const on = this.carried || (mar && m.floating);
    this.bubbleK += ((on ? 1 : 0) - this.bubbleK) * damp(on ? 14 : 20, dt);
    bub.visible = this.bubbleK > 0.03;
    if (bub.visible) {
      const u = (bub.material as THREE.ShaderMaterial).uniforms;
      u.uK!.value = this.bubbleK;
      u.uT!.value = t;
      bub.scale.setScalar(0.7 + 0.3 * this.bubbleK);
    }
    }

    this.blink -= dt;
    if (this.blink < 0) this.blink = 1.8 + Math.random() * 3.4;
    const shut = this.dorm ? 0.1 : this.blink < 0.13 ? 0.1 : this.mood === 'abraca' || this.mood === 'compta' ? 0.12 : this.mood === 'riu' ? 0.3 : this.mood === 'festa' && Math.sin(t * 3) > 0.4 ? 0.3 : 1;
    for (const e of this.eyes) e.scale.y += (shut - e.scale.y) * damp(40, dt);
  }
}
