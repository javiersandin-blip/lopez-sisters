/** Turns the layout data into meshes: merged where static, instanced where repeated. */
import { mysteryBox } from './roadview.ts';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, damp, fbm, noise, rng, smooth, hyp } from '../engine/math.ts';
import { glowMaterial, paint, shared, terrainMaterial, toyMaterial } from '../engine/materials.ts';
import { Catifa, type Prat } from './catifa.ts';
import { Nits } from './nits.ts';
import { merge, type Assets } from '../engine/assets.ts';
import type { PhysicsWorld, Solid } from '../engine/physics.ts';
import type { Block, Layout, Prop } from './layout.ts';
import { andorra } from './pistes.ts';
import { PLACA_BCN, VOLCA } from './ponent.ts';
import { nearestPath, type Terrain } from './terrain.ts';

const SECTOR = 48;
const C = (h: string) => new THREE.Color(h);

interface Lod { near: THREE.Object3D; far: THREE.Object3D; c: THREE.Vector3; d: number; max?: number }

/** Buildings that are looked at from far away: they keep their detail longer. */
const GRANS = new Set(['cabana', 'casa', 'poble', 'torre', 'casarbre', 'far', 'furgoneta', 'castellfollit', 'temple', 'casabcn1', 'casabcn2', 'pont', 'ermita', 'roda', 'portalada', 'pista_xoc', 'torre_avio', 'plataforma', 'masia', 'onyar', 'pont_ferro', 'catedral', 'hangar', 'muralla', 'torre_muralla', 'piano_cua', 'escola', 'tenda']);
export class WorldView {
  readonly group = new THREE.Group();
  readonly toy = toyMaterial();
  /** Same look, but never shared between plain, instanced and skinned meshes: every change of kind makes three.js look the program up again. */
  readonly toyMany = toyMaterial({ detall: 'casa' });
  /** for big things that are built once: wood, stone */
  readonly obra = toyMaterial({ detall: 'casa' });
  /** the surprise blocks change colour one by one: with their own material no shader is swapped every frame */
  readonly toyTint = toyMaterial();
  readonly toySkin = toyMaterial();
  /** trees standing in the way: only used by the few that are, leaving out pixels is slow on an iPad */
  readonly openMat = toyMaterial({ open: true, detall: 'planta', sway: 0.012, sacseja: true });
  private readonly openers: { im: THREE.InstancedMesh; mat: THREE.Material; at: Float32Array }[] = [];
  readonly depthMany = new THREE.MeshDepthMaterial();
  readonly plant = toyMaterial({ sway: 0.012, detall: 'planta', sacseja: true });
  readonly grassMat = toyMaterial({ sway: 0.9, rim: 0.05, trepitja: true });
  readonly flowerMat = toyMaterial({ sway: 0.9, rim: 0.05, trepitja: true });
  readonly glow = glowMaterial();
  readonly glowMany = glowMaterial();
  readonly blocs: THREE.InstancedMesh;
  readonly assets: Assets;
  private readonly lods: Lod[] = [];
  /** visuals of moving solids */
  private readonly movers: { s: Solid; m: THREE.Object3D }[] = [];
  private readonly shrooms: { s: Solid; m: THREE.Object3D; k: number }[] = [];
  private readonly decor: THREE.Object3D[] = [];
  private readonly balloons: { m: THREE.Object3D; x: number; y: number; z: number; p: number }[] = [];
  private readonly clouds: THREE.InstancedMesh;
  /** how much higher the clouds go: out of the way of who flies */
  sostre = 0;
  /** houses that open: roof and front, what is inside, and the door */
  private readonly cases: { tapa: THREE.Group; lluny: THREE.Group; dins: THREE.Group; porta: THREE.Group; at: THREE.Vector3; k: number }[] = [];

  constructor(assets: Assets, layout: Layout, terrain: Terrain, w: PhysicsWorld, detail: THREE.Texture, grass: number) {
    this.assets = assets;
    this.terrain = terrain;
    this.terrainMesh(terrain, detail);
    this.plaza();
    this.blocks(layout.blocks);
    this.props(layout.props);
    for (const c of layout.cases) {
      const { x, z } = c;
      const m = c.model;
      const put = (g: THREE.Group, px: number, py: number, pz: number) => {
        g.position.set(px, py, pz);
        this.group.add(g);
        return g;
      };
      const at = new THREE.Vector3(x, c.y0 + 2, z);
      this.cases.push({ tapa: put(this.mesh(`${m}_tapa`, { obra: true }), x, c.y0, z), lluny: put(this.mesh(`${m}_tapa`, { low: true, shadow: false, obra: true }), x, c.y0, z), dins: put(this.mesh(`${m}_dins`, { obra: true }), x, c.y0, z), porta: put(this.mesh(`${m}_porta`, { obra: true }), c.porta.x, c.porta.y, c.porta.z), at, k: 0 });
    }
    for (const s of layout.bouncers) {
      const m = this.mesh('bolet');
      m.position.set(s.x, s.y0, s.z);
      m.scale.setScalar((s.y1 - s.y0) / 1.05);
      this.group.add(m);
      this.shrooms.push({ s, m, k: m.scale.x });
    }
    this.blocs = this.surprises(layout.blocs);
    this.vegetation(terrain, w, layout, grass);
    this.catifa = new Catifa(this.prat(terrain, w), grass > 3000 ? 52 : 32);
    this.group.add(this.catifa.mesh);
    this.nits = this.llums(terrain, layout, grass <= 3000);
    this.group.add(this.nits.group);
    this.clouds = this.sky();
    this.pond(detail);
    this.basin(detail, 2.3, 0, 4.67, 0, [0.42, 0.3]);
    this.basin(detail, 1.1, 0, 5.8, 0, [0.2, 0.1]);
  }

  private readonly catifa: Catifa;
  readonly nits: Nits;
  /** colour of the ground and what it is made of, for the grass */
  private sol!: { cols: Float32Array; pes: Uint8Array };
  /** Where there is meadow: not under floors or houses, nor on paths, sand or snow. */
  private prat(t: Terrain, w: PhysicsWorld): Prat {
    const r = { y: 0, k: 0 };
    return (x, z, c) => {
      const h = (r.y = t.heightAt(x, z));
      const i = Math.round((x - t.x0) / t.cell);
      const j = Math.round((z - t.z0) / t.cell);
      r.k = 0;
      if (i < 0 || j < 0 || i > t.nx || j > t.nz || h < 2.2 || hyp(x, z) < 14.2 || hyp(x - PLACA_BCN.x, z - PLACA_BCN.z) < 14.6) return r;
      const k = j * (t.nx + 1) + i;
      const { cols, pes } = this.sol;
      let altres = 0;
      for (let q = 0; q < 6; q++) altres += pes[k * 8 + q]!;
      if (altres > 140) return r;
      const p = nearestPath(x, z);
      if (p.d < p.w * 0.95) return r;
      if (w.support(x, z, h + 2.2, 0.06).y > h + 0.02) return r;
      for (const s of w.query(x, z, 0.1)) if (!s.dynamic && s.y0 < h + 0.3 && s.y1 > h && Math.abs(s.x - x) < s.hw + 0.1 && Math.abs(s.z - z) < (s.shape === 'cyl' ? s.hw : s.hd) + 0.1 && s.shape === 'cyl') return r;
      r.k = 1 - altres / 255;
      c.setRGB(cols[k * 3]!, cols[k * 3 + 1]!, cols[k * 3 + 2]!);
      return r;
    };
  }
  /** What she is standing on, when it is the ground itself. */
  terra(x: number, z: number, y: number): 'fulles' | 'sorra' | 'terra' | 'roca' | 'neu' | 'pedra' | 'herba' | null {
    const t = this.terrain;
    const i = Math.round((x - t.x0) / t.cell);
    const j = Math.round((z - t.z0) / t.cell);
    if (i < 0 || j < 0 || i > t.nx || j > t.nz || Math.abs(t.heightAt(x, z) - y) > 0.12) return null;
    const k = (j * (t.nx + 1) + i) * 8;
    for (let q = 0; q < 6; q++) if (this.sol.pes[k + q]! > 120) return (['fulles', 'sorra', 'terra', 'roca', 'neu', 'pedra'] as const)[q]!;
    return 'herba';
  }
  private readonly terrain: Terrain;
  /** Everything that shines, for the night. */
  private llums(t: Terrain, L: Layout, low: boolean) {
    const l: ConstructorParameters<typeof Nits>[0] = [];
    for (const p of L.props) {
      const g = this.assets.get(p.a).glow;
      if (!g) continue;
      g.computeBoundingSphere();
      const { center: c, radius } = g.boundingSphere!;
      if (radius > 1.6) continue;
      const [s, q] = [Math.sin(p.yaw), Math.cos(p.yaw)];
      l.push({ x: p.x + (c.x * q + c.z * s) * p.s, y: p.y + c.y * p.s, z: p.z + (c.z * q - c.x * s) * p.s, terra: Math.max(p.y, t.heightAt(p.x, p.z)), r: p.a === 'fanal' ? 1.15 : 0.7 });
    }
    return new Nits(l, low);
  }

  /** Surprise blocks: gold when there is something inside. */
  private surprises(l: Layout['blocs']) {
    const m = new THREE.InstancedMesh(mysteryBox(1, '#ffb62e', '#ff8a1f'), this.toyTint, Math.max(1, l.length));
    m.customDepthMaterial = new THREE.MeshDepthMaterial();
    m.castShadow = m.receiveShadow = true;
    m.count = l.length;
    m.frustumCulled = false;
    this.group.add(m);
    return m;
  }

  /** Stand-alone copy of an asset. */
  mesh(name: string, opts: { shadow?: boolean; low?: boolean; obra?: boolean } = {}): THREE.Group {
    const a = this.assets.get(name);
    const g = new THREE.Group();
    const m = new THREE.Mesh(opts.low ? a.low : a.toy, opts.obra ? this.obra : this.toy);
    m.castShadow = opts.shadow !== false;
    m.receiveShadow = true;
    g.add(m);
    if (a.glow) g.add(new THREE.Mesh(a.glow, this.glow));
    return g;
  }

  // ------------------------------------------------------------------ ground
  private terrainMesh(t: Terrain, detail: THREE.Texture) {
    const mat = terrainMaterial(detail);
    const sand = C('#f3d59a');
    const wet = C('#cfa872');
    const g0 = C('#7ccb4e');
    const g1 = C('#4fa845');
    const g2 = C('#a4cf5a');
    const alp = C('#6fae4c');
    const rock = C('#a99f9c');
    const rock2 = C('#857d80');
    const snow = C('#f4f9ff');
    const shade = C('#d3e4f6');
    const path = C('#dbe4ee');
    const dirt = C('#d9ac74');
    const stone = C('#e3d4bd');
    const deep = C('#c9b98c');
    const col = new THREE.Color();
    const tmp = new THREE.Color();
    const n = t.nx + 1;
    const nor = new Float32Array(t.h.length * 3);
    const cols = new Float32Array(t.h.length * 3);
    /** what each point is made of: leaves, sand, earth, rock, and snow, stones; what is missing is grass */
    const pes = new Uint8Array(t.h.length * 8);
    const w = [0, 0, 0, 0, 0, 0];
    /** covers what was there before */
    const cobreix = (i: number, k: number) => {
      const q = Math.max(0, Math.min(1, k));
      for (let j = 0; j < 6; j++) w[j]! *= 1 - q;
      if (i >= 0) w[i]! += q;
    };
    const at = (i: number, j: number) => t.h[Math.max(0, Math.min(t.nz, j)) * n + Math.max(0, Math.min(t.nx, i))]!;
    for (let j = 0; j <= t.nz; j++)
      for (let i = 0; i < n; i++) {
        const k = (j * n + i) * 3;
        const nx = at(i - 1, j) - at(i + 1, j);
        const nz = at(i, j - 1) - at(i, j + 1);
        const l = hyp(nx, 2 * t.cell, nz);
        nor[k] = nx / l;
        nor[k + 1] = (2 * t.cell) / l;
        nor[k + 2] = nz / l;
        const x = i * t.cell + t.x0;
        const z = j * t.cell + t.z0;
        const h = at(i, j);
        const steep = 1 - nor[k + 1]!;
        const f = fbm(x * 0.05, z * 0.05);
        const f2 = noise(x * 0.35, z * 0.35);
        w.fill(0);
        col.copy(g0).lerp(g1, smooth(0.35, 0.7, f)).lerp(g2, 0.35 * f2);
        const north = smooth(-22, -44, z);
        col.lerp(tmp.copy(alp).lerp(C('#c9a94e'), 0.35 * f2 * smooth(40, 70, -z)), north * 0.75);
        const west = x < -101;
        if (west && z < 4) {
          // under the beeches the ground is full of leaves, and the earth of the volcano is dark red
          const fk = smooth(15, 8, Math.abs(z + 17 - 3 * Math.sin(x * 0.1))) * smooth(-146, -152, x) * smooth(-206, -198, x);
          const vk = smooth(12, 17, h) * smooth(0.10, 0.2, steep) * smooth(44, 36, hyp(x - VOLCA.x, z - VOLCA.z));
          col.lerp(tmp.set('#d98a3a').lerp(C('#e8b64a'), f2), 0.75 * fk);
          cobreix(0, fk);
          col.lerp(tmp.set('#9a5a44'), vk);
          cobreix(2, vk);
        }
        const beach = Math.max(smooth(3.1, 2.1, h + (f - 0.5) * 1.6), west ? 0 : smooth(27, 36, z + (f2 - 0.5) * 5) * smooth(4.2, 2.9, h));
        col.lerp(sand, beach);
        cobreix(1, beach);
        col.lerp(rock, smooth(0.12, 0.26, steep) * (1 - beach * 0.6));
        cobreix(3, smooth(0.12, 0.26, steep) * (1 - beach * 0.6));
        col.lerp(rock2, smooth(0.3, 0.55, steep) * f2);
        if (!west) {
          const sk = smooth(20.5, 25.5, h + (f - 0.5) * 7) * smooth(0.5, 0.22, steep);
          col.lerp(snow, sk);
          cobreix(4, sk);
        }
        const neu = z < -36 && x > 40 ? andorra(x, z) : null;
        if (neu) {
          // groomed runs show the lines of the machine, the rest is deep snow with rocks where it is steep
          const sk = smooth(0.15, 0.6, neu.k) * smooth(0.42, 0.26, steep * (1 - neu.pista)) * smooth(0, 1.5, h);
          col.lerp(tmp.copy(snow).lerp(shade, neu.pista * (0.35 + 0.3 * f2)), sk);
          cobreix(4, sk);
        }
        const p = nearestPath(x, z);
        const pk = 1 - smooth(p.w * 0.75, p.w * 1.25, p.d + (f2 - 0.5) * 0.9);
        if (pk > 0 && h < 22) cobreix({ sorra: 1, pedra: 5, neu: 4, terra: 2 }[p.kind], pk);
        if (pk > 0 && h < 22) col.lerp(p.kind === 'sorra' ? tmp.copy(sand).lerp(dirt, 0.25) : p.kind === 'pedra' ? stone : p.kind === 'neu' ? path : dirt, pk * (p.kind === 'sorra' && beach > 0.8 ? 0.2 : 0.92));
        col.lerp(wet, smooth(0.5, 0.05, h) * smooth(-1, 0, h) * 0.8);
        col.lerp(deep, smooth(0, -2.5, h));
        const pb = hyp(x - PLACA_BCN.x, z - PLACA_BCN.z);
        if (pb < 14) {
          col.lerp(tmp.set('#dfcfb4'), smooth(14, 13, pb));
          cobreix(5, smooth(14, 13, pb));
        }
        const pr = hyp(x, z);
        if (pr < 13.6) col.lerp(tmp.set('#cdb48e'), smooth(13.6, 12.9, pr));
        // soft occlusion in hollows
        const lap = (at(i - 2, j) + at(i + 2, j) + at(i, j - 2) + at(i, j + 2)) / 4 - h;
        const ao = 1 - Math.max(0, Math.min(0.32, lap * 0.16));
        cols[k] = col.r * ao;
        cols[k + 1] = col.g * ao;
        cols[k + 2] = col.b * ao;
        for (let q = 0; q < 6; q++) pes[(j * n + i) * 8 + q] = Math.round(w[q]! * 255);
      }
    const q = 20;
    for (let cj = 0; cj < t.nz; cj += q)
      for (let ci = 0; ci < t.nx; ci += q) {
        const v = (q + 1) * (q + 1);
        const pos = new Float32Array(v * 3);
        const no = new Float32Array(v * 3);
        this.sol = { cols, pes };
        const co = new Float32Array(v * 3);
        const pa = new Uint8Array(v * 4);
        const pb = new Uint8Array(v * 4);
        let top = -99;
        for (let j = 0; j <= q; j++)
          for (let i = 0; i <= q; i++) {
            const a = (j * (q + 1) + i) * 3;
            const b = ((cj + j) * n + ci + i) * 3;
            pos[a] = (ci + i) * t.cell + t.x0;
            pos[a + 1] = t.h[b / 3]!;
            pos[a + 2] = (cj + j) * t.cell + t.z0;
            // the paving stones lie on a bed a little lower than the walking height
            if (hyp(pos[a]!, pos[a + 2]!) < 12.3) pos[a + 1]! -= 0.12;
            top = Math.max(top, pos[a + 1]!);
            for (let c = 0; c < 3; c++) {
              no[a + c] = nor[b + c]!;
              co[a + c] = cols[b + c]!;
            }
            for (let c = 0; c < 4; c++) {
              pa[(a / 3) * 4 + c] = pes[(b / 3) * 8 + c]!;
              pb[(a / 3) * 4 + c] = pes[(b / 3) * 8 + 4 + c]!;
            }
          }
        if (top < -5.2) continue;
        const idx: number[] = [];
        for (let j = 0; j < q; j++)
          for (let i = 0; i < q; i++) {
            const a = j * (q + 1) + i;
            idx.push(a, a + q + 1, a + 1, a + 1, a + q + 1, a + q + 2);
          }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(no, 3));
        g.setAttribute('color', new THREE.BufferAttribute(co, 3));
        g.setAttribute('pesA', new THREE.BufferAttribute(pa, 4, true));
        g.setAttribute('pesB', new THREE.BufferAttribute(pb, 4, true));
        g.setIndex(idx);
        const m = new THREE.Mesh(g, mat);
        m.receiveShadow = true;
        m.castShadow = top > 12;
        m.matrixAutoUpdate = false;
        this.group.add(m);
      }
  }

  /** Paved square with a compass rose of coloured stones. */
  private plaza() {
    const list: THREE.BufferGeometry[] = [];
    const r = rng(5);
    const warm = ['#e6d3b3', '#dcc6a0', '#ecdcc0', '#d6bd95'];
    const pop = ['#ff8fb8', '#ffd35c', '#6fd0e2', '#a78be8', '#8fd98a'];
    for (let ring = 0; ring < 8; ring++) {
      const r0 = 2.9 + ring * 1.25;
      const n = Math.round((r0 * 6.28) / 1.5);
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2 + ring * 0.2;
        const w = (Math.PI * 2) / n;
        const s = new THREE.Shape();
        const gap = 0.05;
        s.absarc(0, 0, r0 + 1.25 - gap, a0 + gap / r0, a0 + w - gap / r0, false);
        s.absarc(0, 0, r0 + gap, a0 + w - gap / r0, a0 + gap / r0, true);
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 5 });
        g.rotateX(-Math.PI / 2);
        const c = ring === 2 || ring === 6 ? pop[i % 5]! : warm[Math.floor(r() * 4)]!;
        list.push(paint(g, c, ring === 2 || ring === 6 ? 0.4 : 0.7));
      }
    }
    const g = merge(list);
    g.translate(0, 3.925, 0);
    const m = new THREE.Mesh(g, this.obra);
    m.receiveShadow = true;
    this.group.add(m);
  }

  // ------------------------------------------------------------------ platforms
  private blockGeometry(b: Block): THREE.BufferGeometry {
    const s = b.solid;
    const th = s.y1 - s.y0;
    const r = rng(Math.round(s.x * 31 + s.z * 17 + 999));
    const list: THREE.BufferGeometry[] = [];
    if (b.look === 'fusta') {
      const cs = ['#d09a5e', '#c18a4e', '#dcab70', '#b97f45'];
      const along = s.hw >= s.hd;
      const len = along ? s.hw * 2 : s.hd * 2;
      const wid = along ? s.hd * 2 : s.hw * 2;
      const n = Math.max(2, Math.round(len / 0.62));
      for (let i = 0; i < n; i++) {
        const w = len / n;
        const g = new RoundedBoxGeometry(along ? w * 0.95 : wid * (0.97 + r() * 0.05), 0.14, along ? wid * (0.97 + r() * 0.05) : w * 0.95, 2, 0.045);
        const o = -len / 2 + w * (i + 0.5);
        g.translate(along ? o : 0, -0.07, along ? 0 : o);
        list.push(paint(g, cs[Math.floor(r() * 4)]!, 0.72));
      }
      if (th > 0.2)
        for (const k of [-1, 1]) {
          const g = new RoundedBoxGeometry(along ? len * 0.98 : 0.18, 0.2, along ? 0.18 : len * 0.98, 1, 0.04);
          g.translate(along ? 0 : k * wid * 0.32, -0.22, along ? k * wid * 0.32 : 0);
          list.push(paint(g, '#8f5e34', 0.8));
        }
    } else if (s.shape === 'box') {
      const g = new RoundedBoxGeometry(s.hw * 2, th, s.hd * 2, 3, Math.min(0.16, th * 0.45));
      g.translate(0, -th / 2, 0);
      if (b.look === 'pedra') {
        const a = C('#b9aeb0');
        const c = C('#e0d6cf');
        const t = new THREE.Color();
        const cold = s.y1 > 21 ? C('#f4f9ff') : C('#9fc46a');
        list.push(paint(g, (x, y, z) => t.copy(a).lerp(c, noise(x * 2 + s.x * 3, z * 2 + y * 2)).lerp(cold, y > -0.05 ? 0.75 : 0), 0.85));
      } else if (b.look === 'grao') {
        const a = C('#d8c39b');
        const c = C('#f0e0bd');
        const t = new THREE.Color();
        list.push(paint(g, (x, y, z) => t.copy(a).lerp(c, noise(x * 1.3 + s.x * 3, z * 2 + y * 2 + s.z)).multiplyScalar(y > -0.05 ? 1 : 0.86), 0.8));
      } else {
        list.push(paint(g, b.color, 0.32));
        const t = new RoundedBoxGeometry(s.hw * 2 - 0.35, 0.06, s.hd * 2 - 0.35, 2, 0.03);
        t.translate(0, 0.005, 0);
        list.push(paint(t, '#fffaf2', 0.4));
      }
    } else if (b.look === 'illa') {
      const R = s.hw;
      const seg = 48;
      const grass = new THREE.LatheGeometry([[0, 0], [R * 0.6, 0.0], [R - 0.25, 0], [R + 0.05, -0.08], [R + 0.18, -0.32], [R + 0.05, -0.62], [R - 0.2, -0.75]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), seg);
      const p = grass.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        if (y < -0.3) {
          const a = Math.atan2(p.getZ(i), p.getX(i));
          p.setY(i, y - 0.22 * (0.5 + 0.5 * Math.sin(a * 13 + s.x)) - 0.12 * Math.sin(a * 5));
        }
      }
      grass.computeVertexNormals();
      const ga = C('#6cc24a');
      const gb = C('#a6dc62');
      const t = new THREE.Color();
      list.push(paint(grass, (x, y, z) => t.copy(ga).lerp(gb, noise(x * 0.5 + 9, z * 0.5) * 0.8).multiplyScalar(y < -0.3 ? 0.82 : 1), 0.8));
      const depth = R * 0.95;
      const prof: THREE.Vector2[] = [];
      for (let i = 0; i <= 9; i++) {
        const u = i / 9;
        prof.push(new THREE.Vector2(Math.max(0.01, (R - 0.12) * Math.pow(1 - u, 0.62) * (1 - 0.1 * Math.sin(u * 9))), -0.4 - depth * u));
      }
      const rockG = new THREE.LatheGeometry(prof.reverse(), 26);
      const q = rockG.getAttribute('position');
      for (let i = 0; i < q.count; i++) {
        const a = Math.atan2(q.getZ(i), q.getX(i));
        const y = q.getY(i);
        const k = 1 + 0.16 * (noise(Math.cos(a) * 3 + s.x, y * 0.7 + Math.sin(a) * 3 + s.z) - 0.5) * (y < -0.6 ? 2 : 0);
        q.setXYZ(i, q.getX(i) * k, y, q.getZ(i) * k);
      }
      const flat = rockG.toNonIndexed();
      flat.computeVertexNormals();
      const ra = C('#a07f8c');
      const rb = C('#dcb9a6');
      const rk = paint(flat, (x, y, z) => t.copy(rb).lerp(ra, Math.min(1, -y / depth + noise(x, y * 2 + z) * 0.3)), 0.85);
      rk.setIndex(Array.from({ length: rk.getAttribute('position').count }, (_, i) => i));
      list.push(rk);
    } else if (b.look === 'nuvol') {
      const g = this.assets.get('nuvol').toy.clone();
      g.scale(1.15, 0.62, 1.75);
      g.translate(0, -0.52, 0);
      list.push(g);
    } else if (b.look === 'engranatge') {
      list.push(this.assets.get('engranatge').toy.clone());
    } else if (b.look === 'pedra') {
      // tall column with rings
      const n = Math.max(1, Math.round(th / 2.6));
      const cs = ['#d9c8e8', '#c7b2de', '#eadff5'];
      for (let i = 0; i < n; i++) {
        const h = th / n;
        const g = new THREE.LatheGeometry([[0.01, 0], [s.hw * 0.92, 0], [s.hw, 0.12], [s.hw, h - 0.12], [s.hw * 0.92, h], [0.01, h]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
        g.translate(0, -th + h * i, 0);
        list.push(paint(g, cs[i % 3]!, 0.6));
      }
    } else {
      const R = s.hw;
      const pr = [[0.01, -th], [R * 0.72, -th], [R * 0.92, -th * 0.78], [R, -th * 0.35], [R - 0.02, -0.08], [R - 0.12, 0]].map(([x, y]) => new THREE.Vector2(x, y));
      list.push(paint(new THREE.LatheGeometry(pr, 36), b.color, 0.3));
      const top = new THREE.LatheGeometry([[R - 0.12, 0], [R - 0.28, 0.025], [0.01, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
      list.push(paint(top, '#fffaf2', 0.4));
    }
    for (const g of list) if (!g.getIndex()) g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i));
    return merge(list);
  }

  private blocks(blocks: Block[]) {
    const sectors = new Map<string, THREE.BufferGeometry[]>();
    const m4 = new THREE.Matrix4();
    for (const b of blocks) {
      if (b.look === 'res') continue;
      const g = this.blockGeometry(b);
      const s = b.solid;
      if (s.dynamic) {
        const m = new THREE.Mesh(g, this.obra);
        m.castShadow = m.receiveShadow = true;
        m.position.set(s.x, s.y1, s.z);
        m.rotation.y = b.yaw;
        this.group.add(m);
        this.movers.push({ s, m });
        continue;
      }
      g.applyMatrix4(m4.makeRotationY(b.yaw).setPosition(s.x, s.y1, s.z));
      const k = `${Math.floor(s.x / SECTOR)},${Math.floor(s.z / SECTOR)}`;
      const l = sectors.get(k);
      if (l) l.push(g);
      else sectors.set(k, [g]);
    }
    for (const l of sectors.values()) {
      const m = new THREE.Mesh(merge(l), this.obra);
      m.castShadow = m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      this.group.add(m);
    }
  }

  // ------------------------------------------------------------------ props
  private readonly pairs = new Map<string, { g: THREE.BufferGeometry; near: number; far: number }>();
  /** Detailed and simple version in one buffer: the shadow pass draws only the simple one. */
  private pair(name: string) {
    let p = this.pairs.get(name);
    if (!p) {
      const a = this.assets.get(name);
      const g = merge([a.toy, a.low]);
      p = { g, near: a.toy.getIndex()!.count, far: a.low.getIndex()!.count };
      g.setDrawRange(0, p.near);
      this.pairs.set(name, p);
    }
    return p;
  }

  /** things too small to be told apart from far away are not drawn: the bigger, the farther */
  private readonly petits: { l: THREE.Object3D[]; c: THREE.Vector3; d: number }[] = [];

  private props(list: Prop[]) {
    const groups = new Map<string, Prop[]>();
    for (const p of list) {
      if (/^(cabana|masia|escola)_(tapa|dins)$/.test(p.a)) continue; // these ones come off: see cases
      const k = `${p.a}|${Math.floor(p.x / SECTOR)}|${Math.floor(p.z / SECTOR)}`;
      const g = groups.get(k);
      if (g) g.push(p);
      else groups.set(k, [p]);
    }
    const o = new THREE.Object3D();
    const sway = new Set(['pi', 'arbre', 'palmera', 'pineu', 'faig']);
    for (const [k, ps] of groups) {
      const name = k.split('|')[0]!;
      const a = this.assets.get(name);
      const mat = sway.has(name) ? this.plant : this.toyMany;
      const make = (g: THREE.BufferGeometry, m: THREE.Material, shadow: boolean) => {
        const im = new THREE.InstancedMesh(g, m, ps.length);
        ps.forEach((p, i) => {
          o.position.set(p.x, p.y, p.z);
          o.rotation.set(0, p.yaw, 0);
          o.scale.setScalar(p.s);
          o.updateMatrix();
          im.setMatrixAt(i, o.matrix);
        });
        im.castShadow = shadow;
        im.customDepthMaterial = this.depthMany;
        im.receiveShadow = true;
        im.computeBoundingSphere();
        im.matrixAutoUpdate = false;
        return im;
      };
      const two = a.low !== a.toy ? this.pair(name) : null;
      const near = make(two?.g ?? a.toy, mat, true);
      if (two) {
        near.onBeforeShadow = () => two.g.setDrawRange(two.near, two.far);
        near.onAfterShadow = () => two.g.setDrawRange(0, two.near);
      }
      this.group.add(near);
      if (name === 'arbre' || name === 'pi' || name === 'arbust' || name === 'palmera') {
        const at = new Float32Array(near.count * 4);
        const m4 = new THREE.Matrix4();
        for (let i = 0; i < near.count; i++) {
          near.getMatrixAt(i, m4);
          const s = hyp(m4.elements[0]!, m4.elements[1]!, m4.elements[2]!);
          at.set([m4.elements[12]!, m4.elements[13]!, m4.elements[14]!, s], i * 4);
        }
        this.openers.push({ im: near, mat, at });
      }
      if (a.low !== a.toy) {
        // same buffers, only the simple half of the index
        const lowG = new THREE.BufferGeometry();
        for (const [n, t] of Object.entries(two!.g.attributes)) lowG.setAttribute(n, t);
        lowG.setIndex(two!.g.index);
        lowG.setDrawRange(two!.near, two!.far);
        const far = make(lowG, mat, false);
        far.instanceMatrix = near.instanceMatrix;
        far.visible = false;
        this.group.add(far);
        const big = GRANS.has(name);
        this.lods.push({ near, far, c: near.boundingSphere!.center.clone(), d: (big ? 32 : 22) + near.boundingSphere!.radius * 0.8 });
      }
      const glow = a.glow ? make(a.glow, this.glowMany, false) : null;
      if (glow) this.group.add(glow);
      const s = near.boundingSphere!;
      a.toy.computeBoundingSphere();
      const reach = clamp(60 + a.toy.boundingSphere!.radius * 42, 85, 260);
      const l: THREE.Object3D[] = glow ? [glow] : [];
      if (two) this.lods.at(-1)!.max = reach + s.radius;
      else l.push(near);
      if (l.length) this.petits.push({ l, c: s.center.clone(), d: reach + s.radius });
    }
  }

  private vegetation(t: Terrain, w: PhysicsWorld, L: Layout, amount: number) {
    if (!amount) return;
    const r = rng(77);
    const tufts = new Map<string, THREE.Matrix4[]>();
    const flowers = new Map<string, { m: THREE.Matrix4; c: THREE.Color }[]>();
    const o = new THREE.Object3D();
    const cs = ['#ffffff', '#ffd1e3', '#ffe59a', '#d9c8ff', '#ffb0a0'].map(C);
    const isles = L.blocks.filter((b) => b.look === 'illa').map((b) => b.solid);
    const put = (x: number, y: number, z: number, flower: boolean) => {
      o.position.set(x, y - 0.02, z);
      o.rotation.set(0, r() * 6.28, 0);
      const s = flower ? 0.75 + r() * 0.5 : 0.9 + r() * 0.9;
      o.scale.set(s, s, s);
      o.updateMatrix();
      const k = `${Math.floor(x / 32)},${Math.floor(z / 32)}`;
      if (flower) {
        const l = flowers.get(k) ?? [];
        l.push({ m: o.matrix.clone(), c: cs[Math.floor(noise(x * 0.12, z * 0.12) * 4.99)]! });
        flowers.set(k, l);
      } else {
        const l = tufts.get(k) ?? [];
        l.push(o.matrix.clone());
        tufts.set(k, l);
      }
    };
    // the first part is the land of always, as it was; the rest goes to the west
    for (let i = 0; i < amount * 1.55; i++) {
      const x = i < amount ? (r() - 0.5) * 190 : (i % 3 ? -238 : -345) + r() * (i % 3 ? 134 : 104);
      const z = (r() - 0.5) * 200 - 22;
      const h = t.heightAt(x, z);
      if (h < 2.7 || h > 19 || hyp(x, z) < 13.4 || hyp(x - PLACA_BCN.x, z - PLACA_BCN.z) < 14.5) continue;
      if (Math.abs(t.heightAt(x + 0.7, z) - h) + Math.abs(t.heightAt(x, z + 0.7) - h) > 0.7) continue;
      const p = nearestPath(x, z);
      if (p.d < p.w * 1.15) continue;
      if (z < -36 && x > 40 && (andorra(x, z)?.k ?? 0) > 0.12) continue;
      if (noise(x * 0.1 + 5, z * 0.1) < 0.36) continue;
      if (w.query(x, z, 0.3).some((s) => hyp(s.x - x, s.z - z) < s.hw + 0.3 && s.y0 < h + 1)) continue;
      put(x, h, z, i % 9 === 0);
    }
    for (const s of isles)
      for (let i = 0; i < s.hw * s.hw * 1.3 * (amount / 6000); i++) {
        const a = r() * 6.28;
        const d = Math.sqrt(r()) * (s.hw - 0.4);
        const x = s.x + Math.cos(a) * d;
        const z = s.z + Math.sin(a) * d;
        if (w.query(x, z, 0.2).some((q) => q !== s && hyp(q.x - x, q.z - z) < q.hw + 0.4)) continue;
        put(x, s.y1, z, i % 6 === 0);
      }
    const tuft = this.assets.get('herba').toy;
    const flor = this.assets.get('flor').low;
    for (const l of tufts.values()) {
      const m = new THREE.InstancedMesh(tuft, this.grassMat, l.length);
      l.forEach((x, i) => m.setMatrixAt(i, x));
      this.finish(m);
    }
    for (const l of flowers.values()) {
      const m = new THREE.InstancedMesh(flor, this.flowerMat, l.length);
      l.forEach((x, i) => {
        m.setMatrixAt(i, x.m);
        m.setColorAt(i, x.c);
      });
      this.finish(m);
    }
  }

  private finish(m: THREE.InstancedMesh) {
    m.receiveShadow = true;
    m.computeBoundingSphere();
    m.matrixAutoUpdate = false;
    this.group.add(m);
    this.decor.push(m);
  }

  private sky(): THREE.InstancedMesh {
    const r = rng(12);
    const im = new THREE.InstancedMesh(this.assets.get('nuvol').low, this.toyMany, 26);
    const o = new THREE.Object3D();
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.28;
      const d = 70 + r() * 150;
      o.position.set(Math.cos(a) * d, 44 + r() * 40, Math.sin(a) * d);
      o.rotation.y = r() * 6.28;
      const s = 4 + r() * 6;
      o.scale.set(s * 1.2, s * 0.7, s);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    }
    im.frustumCulled = false;
    this.group.add(im);
    for (const [x, y, z, p] of [[24, 24, 40, 0], [-34, 27, 8, 2], [84, 32, -58, 4], [-10, 46, -64, 1]] as const) {
      const m = this.mesh('globus', { shadow: false });
      m.scale.setScalar(1.3);
      this.group.add(m);
      this.balloons.push({ m, x, y, z, p });
    }
    return im;
  }

  /** Still water in a round basin; fall = where a jet lands, in local units of the radius. */
  private basin(detail: THREE.Texture, r: number, x: number, y: number, z: number, fall: [number, number]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { uTime: shared.uTime, uDetail: { value: detail }, uR: { value: r }, uFall: { value: new THREE.Vector2(...fall) } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec2 vP; uniform float uTime; uniform sampler2D uDetail; uniform float uR; uniform vec2 uFall; void main(){
        float a = texture2D(uDetail, vP * .06 + uTime * vec2(.010, .016)).r, b = texture2D(uDetail, vP * .09 - uTime * vec2(.014, -.009) + .4).r;
        float r = length(vP) / uR;
        vec3 c = mix(vec3(.05,.50,.68), vec3(.20,.78,.80), smoothstep(.3, 1., r));
        c += vec3(.8,1.,.95) * pow(max(1. - abs(a + b - 1.) * 9., 0.), 3.) * .35;
        float foam = smoothstep(.95, 1., r + (a - .5) * .25) + smoothstep(.56, .17, length((vP / uR - uFall) * vec2(.6, 1.)) + (b - .5) * .55);
        gl_FragColor = vec4(mix(c, vec3(1.), clamp(foam, 0., 1.) * .85), .9);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }));
    m.position.set(x, y, z);
    this.group.add(m);
  }

  private pond(detail: THREE.Texture) {
    this.basin(detail, 4.6, 33.6, 10.07, -56.2, [-0.35, -0.74]);
    const ring: THREE.BufferGeometry[] = [];
    const rock = this.assets.get('roca1').low;
    for (let i = 0; i < 15; i++) {
      const a = 0.35 + (i / 15) * 6.28;
      if (Math.sin(a) < -0.35) continue; // open towards the waterfall
      const q = rock.clone();
      const s = 0.32 + 0.16 * Math.sin(i * 7);
      q.scale(s, s, s);
      q.rotateY(i);
      q.translate(33.6 + Math.cos(a) * 4.7, 10, -56.2 + Math.sin(a) * 4.7);
      ring.push(q);
    }
    const r = new THREE.Mesh(merge(ring), this.toy);
    r.castShadow = r.receiveShadow = true;
    this.group.add(r);
  }

  /** Trees between the camera and the sister (or around the camera) use the material with a hole. */
  clear(c: THREE.Vector3, x: number, y: number, z: number) {
    for (const o of this.openers) {
      let hit = false;
      if (o.im.visible && o.im.boundingSphere!.center.distanceTo(c) < o.im.boundingSphere!.radius + 9)
        for (let i = 0; i < o.at.length && !hit; i += 4) {
          const s = o.at[i + 3]!;
          const dx = x - c.x;
          const dz = z - c.z;
          const l = dx * dx + dz * dz || 1;
          const k = Math.max(0, Math.min(1, ((o.at[i]! - c.x) * dx + (o.at[i + 2]! - c.z) * dz) / l));
          const py = c.y + (y - c.y) * k - o.at[i + 1]!;
          hit = hyp(o.at[i]! - c.x - dx * k, o.at[i + 2]! - c.z - dz * k) < 2.6 * s + 0.8 && py > -1 && py < 8 * s;
        }
      o.im.material = hit ? this.openMat : o.mat;
    }
  }
  /** Opens the house where the player is (i, or -1) and the doors she comes close to. */
  house(i: number, x: number, z: number, cam: THREE.Vector3, dt: number) {
    this.cases.forEach((c, k) => {
      const d = c.at.distanceTo(cam);
      const near = d < 40;
      c.tapa.visible = near && k !== i;
      c.lluny.visible = !near;
      c.dins.visible = d < 34;
      c.porta.visible = near && k !== i;
      const open = hyp(c.porta.position.x + 0.73 - x, c.porta.position.z - z) < 3.2 ? 1 : 0;
      c.k += (open - c.k) * damp(6, dt);
      c.porta.rotation.y = c.k * 1.62;
    });
  }
  update(t: number, dt: number, cam: THREE.Vector3, detailDist: number, x: number, z: number) {
    this.catifa.update(x, z);
    for (const l of this.lods) {
      const d = l.c.distanceTo(cam);
      l.near.visible = d < l.d;
      l.far.visible = d >= l.d && d < (l.max ?? Infinity);
    }
    for (const q of this.petits) {
      const on = q.c.distanceTo(cam) < q.d;
      for (const o of q.l) o.visible = on;
    }
    for (const d of this.decor) {
      const b = (d as THREE.InstancedMesh).boundingSphere!;
      d.visible = b.center.distanceTo(cam) - b.radius < detailDist;
    }
    for (const { s, m } of this.movers) {
      m.position.set(s.x, s.y1, s.z);
      m.rotation.y += s.dyaw;
    }
    for (const b of this.shrooms) {
      b.s.hit += dt;
      const h = b.s.hit;
      const w = h < 1 ? Math.sin(h * 22) * Math.exp(-h * 5) * 0.32 : 0;
      b.m.scale.set(b.k * (1 + w), b.k * (1 - w), b.k * (1 + w));
    }
    for (const b of this.balloons) {
      b.m.position.set(b.x + Math.sin(t * 0.05 + b.p) * 12, b.y + Math.sin(t * 0.3 + b.p) * 1.5, b.z + Math.cos(t * 0.04 + b.p) * 9);
      b.m.rotation.y = t * 0.05 + b.p;
    }
    this.clouds.rotation.y = t * 0.0016;
    this.clouds.position.y += (this.sostre - this.clouds.position.y) * damp(0.8, dt);
  }
}
