/** What a circuit looks like: pavement, kerbs, ramps, turbos and the finish line, a few meshes in all. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { merge } from '../engine/assets.ts';
import { paint } from '../engine/materials.ts';
import { rng } from '../engine/math.ts';
import { VORA, type Road } from './roads.ts';
import type { Terrain } from './terrain.ts';

const LOOK = {
  sorra: { pav: ['#e9b877', '#dfa965'], kerb: ['#ff6fa8', '#fffaf2'], side: '#6fd3dc', wall: '#c98a4b', rough: 0.75 },
  neu: { pav: ['#bcd9ef', '#b2d1ea'], kerb: ['#ef4b52', '#ffffff'], side: '#fbfdff', wall: '#8fa9c4', rough: 0.4 },
  nuvol: { pav: ['#ff8f9e', '#ffb46b', '#ffe06a', '#86d992', '#74c3f0', '#ae92ee'], kerb: ['#ffffff', '#ffc933'], side: '#fffaf2', wall: '#d9e6f7', rough: 0.45 },
} as const;

/** RoundedBox and friends come without index: give them one so that everything can be merged. */
export function part(g: THREE.BufferGeometry, color: string, rough = 0.45): THREE.BufferGeometry {
  if (!g.getIndex()) g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i));
  return paint(g, color, rough);
}
export const rbox = (w: number, h: number, d: number, r: number, color: string, rough = 0.45) => part(new RoundedBoxGeometry(w, h, d, 2, r), color, rough);

/** White question mark standing on z = d, about 0.6 high. */
function question(d: number): THREE.BufferGeometry[] {
  const w = '#ffffff';
  return [
    part(new THREE.TorusGeometry(0.14, 0.05, 6, 14, Math.PI * 1.25).rotateZ(-Math.PI * 0.28).translate(0, 0.13, d), w, 0.35),
    part(new THREE.CylinderGeometry(0.05, 0.05, 0.13, 8).translate(0, -0.08, d), w, 0.35),
    part(new THREE.SphereGeometry(0.066, 8, 6).translate(0, -0.23, d), w, 0.35),
  ];
}
/** Cube with a question mark on its four sides. */
export function mysteryBox(size: number, body: string, edge: string): THREE.BufferGeometry {
  const l = [rbox(0.94, 0.94, 0.94, 0.12, body, 0.35)];
  for (const y of [-0.44, 0.44]) l.push(rbox(1, 0.12, 1, 0.05, edge, 0.4).translate(0, y, 0));
  for (let i = 0; i < 4; i++) for (const g of question(0.475)) l.push(g.rotateY((i * Math.PI) / 2));
  return merge(l).scale(size, size, size);
}

/** What crosses the road: a beach ball, a snowman and a cloud that is half asleep. */
export function noseGeometry(tema: Road['def']['tema']): THREE.BufferGeometry {
  const ball = (r: number, x: number, y: number, z: number, c: string, rough = 0.6) => part(new THREE.SphereGeometry(r, 16, 11).translate(x, y, z), c, rough);
  const dark = '#26355f';
  if (tema === 'sorra') {
    const cols = ['#ff6fa8', '#fffaf2', '#ffd83d', '#fffaf2', '#49c3dc', '#fffaf2'];
    const l = cols.map((c, i) => part(new THREE.SphereGeometry(0.85, 4, 12, (i * Math.PI) / 3, Math.PI / 3), c, 0.35));
    for (const y of [-0.83, 0.83]) l.push(ball(0.13, 0, y, 0, '#fffaf2', 0.4));
    return merge(l.map((g) => g.rotateX(Math.PI / 2)));
  }
  if (tema === 'neu') {
    const w = '#fbfdff';
    const l = [ball(0.66, 0, 0.56, 0, w, 0.9), ball(0.46, 0, 1.36, 0, w, 0.9), part(new THREE.TorusGeometry(0.38, 0.11, 7, 16).rotateX(Math.PI / 2).translate(0, 1.04, 0), '#ef4b52', 0.8), part(new THREE.ConeGeometry(0.09, 0.42, 8).rotateX(Math.PI / 2).translate(0, 1.36, 0.6), '#ff9a2e', 0.6)];
    for (const s of [-1, 1]) l.push(ball(0.065, s * 0.17, 1.5, 0.41, dark, 0.3), part(new THREE.CylinderGeometry(0.035, 0.05, 0.7, 6).rotateZ(-s * 1.1).translate(s * 0.85, 0.95, 0), '#8a5a35', 0.8));
    for (const y of [0.5, 0.78]) l.push(ball(0.06, 0, y, y > 0.6 ? 0.63 : 0.67, dark, 0.3));
    l.push(part(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 14).translate(0, 1.72, 0), dark, 0.6), part(new THREE.CylinderGeometry(0.26, 0.28, 0.4, 14).translate(0, 1.93, 0), dark, 0.6), part(new THREE.CylinderGeometry(0.285, 0.29, 0.1, 14).translate(0, 1.8, 0), '#ffc933', 0.6));
    return merge(l);
  }
  const w = '#e9e2fb';
  const l = [ball(0.62, 0, 0, 0, w, 0.95), ball(0.46, -0.62, -0.1, 0, w, 0.95), ball(0.46, 0.62, -0.1, 0, w, 0.95), ball(0.42, -0.28, 0.4, -0.05, w, 0.95), ball(0.36, 0.34, 0.36, -0.05, w, 0.95)];
  for (const s of [-1, 1]) l.push(ball(0.075, s * 0.2, 0.08, 0.58, dark, 0.3), ball(0.09, s * 0.36, -0.1, 0.5, '#ff9ec0', 0.9));
  l.push(part(new THREE.TorusGeometry(0.1, 0.028, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, -0.05, 0.62), dark, 0.4));
  return merge(l);
}

class Strip {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  private readonly r: Road;
  private readonly c = new THREE.Color();
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  constructor(r: Road) {
    this.r = r;
  }
  /** Like quad, but the sides are given from the kerb of each side (-1, 1) so that they follow a road that changes its width. */
  vora(s0: number, s1: number, e0: number, o0: number, d0: number, e1: number, o1: number, d1: number, color: string, rough: number) {
    const [a, b] = [this.r.half(s0), this.r.half(s1)];
    this.quad(s0, s1, e0 * a + o0, d0, e1 * a + o1, d1, color, rough, 0, e0 * b + o0, e1 * b + o1);
  }
  /** Quad between two distances of the lap and two sides, each with its own height over the road. */
  quad(s0: number, s1: number, l0: number, d0: number, l1: number, d1: number, color: string, rough: number, slant = 0, m0 = l0, m1 = l1) {
    const [p, q, u, v] = [this.r.at(s0, l0), this.r.at(s0 + slant, l1), this.r.at(s1, m0), this.r.at(s1 + slant, m1)];
    const n = this.pos.length / 3;
    this.pos.push(p.x, p.y + d0, p.z, q.x, q.y + d1, q.z, u.x, u.y + d0, u.z, v.x, v.y + d1, v.z);
    const m = this.a.set(q.x - p.x, q.y + d1 - p.y - d0, q.z - p.z).cross(this.b.set(u.x - p.x, u.y - p.y, u.z - p.z)).normalize();
    this.c.set(color);
    for (let i = 0; i < 4; i++) {
      this.nor.push(m.x, m.y, m.z);
      this.col.push(this.c.r, this.c.g, this.c.b, rough);
    }
    this.idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 4));
    g.setIndex(this.idx);
    return g;
  }
}

const PARTS = 8;
export function roadView(r: Road, terrain: Terrain, toy: THREE.Material, glow: THREE.Material): THREE.Group {
  const k = LOOK[r.def.tema];
  const group = new THREE.Group();
  const strips = Array.from({ length: PARTS }, () => new Strip(r));
  const extra: THREE.BufferGeometry[][] = Array.from({ length: PARTS }, () => []);
  const at = (s: number) => Math.min(PARTS - 1, Math.floor((((s % r.len) + r.len) % r.len) / (r.len / PARTS)));
  /** puts a part made around the origin on the road */
  const put = (g: THREE.BufferGeometry, s: number, lat: number, dy = 0) => {
    const p = r.at(s, lat);
    extra[at(s)]!.push(g.rotateY(p.yaw).translate(p.x, p.y + dy, p.z));
  };

  const inner = r.hw - 0.5;
  for (let i = 0; i < r.n; i++) {
    const [a, b] = [i * r.step, (i + 1) * r.step];
    const t = strips[at(a)]!;
    const n = r.def.tema === 'nuvol' ? 6 : 1;
    for (let j = 0; j < n; j++) {
      const [e0, e1] = [-1 + (2 * j) / n, -1 + (2 * (j + 1)) / n];
      t.vora(a, b, e0, -e0 * 0.5, 0, e1, -e1 * 0.5, 0, n > 1 ? k.pav[j]! : k.pav[i % 2]!, k.rough);
    }
    const kc = k.kerb[Math.floor(i / 2) % 2]!;
    t.vora(a, b, -1, 0, 0.09, -1, 0.5, 0.01, kc, 0.4);
    t.vora(a, b, 1, -0.5, 0.01, 1, 0, 0.09, kc, 0.4);
    t.vora(a, b, -1, -VORA, 0.05, -1, 0, 0.09, k.side, 0.7);
    t.vora(a, b, 1, 0, 0.09, 1, VORA, 0.05, k.side, 0.7);
    t.vora(a, b, 1, VORA, 0.05, 1, VORA, -0.55, k.wall, 0.7);
    t.vora(a, b, -1, -VORA, -0.55, -1, -VORA, 0.05, k.wall, 0.7);
    t.vora(a, b, 1, VORA, -0.55, -1, -VORA, -0.55, k.wall, 0.8);
    if (r.def.tema !== 'nuvol' && i % 5 < 2) t.quad(a, b, -0.09, 0.014, 0.09, 0.014, '#ffffff', 0.5);
  }
  // finish line
  const cells = Math.round(inner * 2);
  for (let row = 0; row < 3; row++) for (let c = 0; c < cells; c++) strips[0]!.quad(row * 0.55, (row + 1) * 0.55, -inner + (c * inner * 2) / cells, 0.016, -inner + ((c + 1) * inner * 2) / cells, 0.016, (row + c) % 2 ? '#ffffff' : '#26355f', 0.5);
  const beam = r.hw + 1.1;
  for (const s of [-1, 1]) {
    put(part(new THREE.CylinderGeometry(0.16, 0.2, 5, 12).translate(0, 2.5, 0), k.kerb[0], 0.4), 0.8, s * beam);
    put(part(new THREE.SphereGeometry(0.32, 14, 10).translate(0, 5.1, 0), '#ffc933', 0.35), 0.8, s * beam);
  }
  const n = 16;
  for (let row = 0; row < 2; row++) for (let c = 0; c < n; c++) put(part(new THREE.BoxGeometry((beam * 2) / n, 0.42, 0.16).translate(-beam + ((c + 0.5) * beam * 2) / n, 4.1 + row * 0.42, 0), (row + c) % 2 ? '#ffffff' : '#26355f', 0.5), 0.8, 0);
  for (const y of [3.82, 4.8]) put(rbox(beam * 2, 0.14, 0.26, 0.05, k.kerb[0]).translate(0, y, 0), 0.8, 0);

  // ramps, one slab of each colour
  for (const [f, lat] of r.def.rampes) {
    const s = f * r.len;
    const sl = r.slope(s);
    for (let i = 0; i < 6; i++) {
      const g = new THREE.BoxGeometry(4.2, 1, 0.5);
      const p = g.getAttribute('position');
      for (let v = 0; v < p.count; v++) {
        const z = p.getZ(v) - 1.25 + i * 0.5;
        p.setXYZ(v, p.getX(v), p.getY(v) > 0 ? 0.47 + (0.3 + sl) * z : sl * z - 0.1, z);
      }
      g.computeVertexNormals();
      put(part(g, i % 2 ? '#ffffff' : '#ff9a2e', 0.45), s, lat);
    }
  }
  // turbos: arrows that shine
  const shine = new Strip(r);
  for (const [f, lat] of r.def.turbos) {
    const s = f * r.len;
    for (let i = 0; i < 6; i++) strips[at(s)]!.quad(s - 1.5 + i * 0.5, s - 1 + i * 0.5, lat - 1.5, 0.022, lat + 1.5, 0.022, '#ff7a1f', 0.4);
    for (let i = 0; i < 3; i++) {
      // two slanted halves that meet in the middle
      const a = s - 1.25 + i * 0.85;
      shine.quad(a, a + 0.36, lat - 1.1, 0.05, lat, 0.05, '#ffe94a', 1, 0.6);
      shine.quad(a + 0.6, a + 0.96, lat, 0.05, lat + 1.1, 0.05, '#ffe94a', 1, -0.6);
    }
  }

  // what holds it up
  const rand = rng(77);
  if (r.def.tema === 'nuvol') {
    for (let s = 0; s < r.len; s += 5.5)
      for (const side of [-1, 1]) {
        const q = 1.7 + rand() * 1.1;
        put(part(new THREE.SphereGeometry(q, 10, 7).scale(1.25, 0.62, 1.1), '#ffffff', 0.9), s + rand() * 2, side * (r.half(s) + VORA - 0.4), -0.7 - q * 0.62 - rand() * 0.3);
      }
  } else {
    const wood = r.def.tema === 'sorra';
    for (let s = 4; s < r.len - 3; s += wood ? 9 : 7)
      for (const side of [-1, 1]) {
        const p = r.at(s, side * (r.half(s) + 0.7));
        const low = Math.max(-7, terrain.heightAt(p.x, p.z)) - 0.4;
        const h = p.y - 0.4 - low;
        if (h < 0.9) continue;
        put(part(new THREE.CylinderGeometry(wood ? 0.24 : 0.42, wood ? 0.28 : 0.6, h, wood ? 9 : 7).translate(0, -h / 2 - 0.4, 0), wood ? '#b97a42' : '#9aa7b8', 0.8), s, side * (r.half(s) + 0.7));
        if (wood) put(part(new THREE.CylinderGeometry(0.31, 0.31, 0.3, 9).translate(0, -1.1, 0), '#fffaf2', 0.6), s, side * (r.half(s) + 0.7));
      }
  }
  for (let i = 0; i < PARTS; i++) {
    const m = new THREE.Mesh(merge([strips[i]!.geometry(), ...extra[i]!]), toy);
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    group.add(m);
  }
  const g = new THREE.Mesh(shine.geometry(), glow);
  g.matrixAutoUpdate = false;
  group.add(g);
  return group;
}
