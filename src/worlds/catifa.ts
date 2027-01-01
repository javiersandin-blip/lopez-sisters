/**
 * Carpet of short grass around the player. It is one mesh that is always the same size: the tufts left behind
 * come back in front of her, always in the same place of the meadow, so nobody sees it move.
 */
import * as THREE from 'three';
import { shared, toyMaterial } from '../engine/materials.ts';

const PAS = 0.46;
const hash = (i: number, j: number, k: number) => {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export interface Prat {
  /** height of the meadow there and how much grass it has (0..1); fills in the colour */
  (x: number, z: number, c: THREE.Color): { y: number; k: number };
}

export class Catifa {
  readonly mesh: THREE.InstancedMesh;
  private readonly n: number;
  private ci = 1e6;
  private cj = 1e6;
  private readonly o = new THREE.Object3D();
  private readonly c = new THREE.Color();
  private readonly prat: Prat;
  private readonly cells: Int32Array;

  constructor(prat: Prat, n: number) {
    this.prat = prat;
    this.n = n;
    this.cells = new Int32Array(n * n * 2).fill(1e6);
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    for (let b = 0; b < 5; b++) {
      const a = (b / 5) * 6.28 + b;
      const r = 0.05 + 0.10 * hash(b, 1, 1);
      const x = Math.cos(a * 1.7) * r;
      const z = Math.sin(a * 1.7) * r;
      const h = 0.13 + 0.12 * hash(b, 2, 2);
      const w = 0.017;
      const [dx, dz] = [Math.cos(a) * w, Math.sin(a) * w];
      const [lx, lz] = [-Math.sin(a) * h * 0.5, Math.cos(a) * h * 0.5];
      const i = pos.length / 3;
      pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x - dx * 0.8 + lx * 0.3, h * 0.6, z - dz * 0.8 + lz * 0.3, x + dx * 0.8 + lx * 0.3, h * 0.6, z + dz * 0.8 + lz * 0.3, x + lx, h, z + lz);
      for (const k of [0.60, 0.60, 0.82, 0.82, 1]) col.push(k, k, k, 0.9);
      for (const [p, q, s] of [[0, 1, 3], [0, 3, 2], [2, 3, 4]] as const) idx.push(i + p, i + q, i + s, i + p, i + s, i + q);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    // the light of the ground, so that it is one with the meadow
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    g.setIndex(idx);
    const m = (this.mesh = new THREE.InstancedMesh(g, toyMaterial({ sway: 0.5, rim: 0.04, trepitja: true, vora: n * PAS * 0.5 }), n * n));
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * n * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
  }

  update(x: number, z: number) {
    const ci = Math.round(x / PAS);
    const cj = Math.round(z / PAS);
    shared.uCentre.value.set(x, z);
    if (ci === this.ci && cj === this.cj) return;
    this.ci = ci;
    this.cj = cj;
    const { n, o, c } = this;
    const h = n >> 1;
    let canvi = false;
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++) {
        // the cell of the world that falls to this tuft
        const i = ci - h + (((a - ci + h) % n) + n) % n;
        const j = cj - h + (((b - cj + h) % n) + n) % n;
        const k = a * n + b;
        if (this.cells[k * 2] === i && this.cells[k * 2 + 1] === j) continue;
        this.cells[k * 2] = i;
        this.cells[k * 2 + 1] = j;
        canvi = true;
        const px = (i + hash(i, j, 3) - 0.5) * PAS;
        const pz = (j + hash(i, j, 4) - 0.5) * PAS;
        const q = this.prat(px, pz, c);
        const s = q.k > 0.35 + 0.4 * hash(i, j, 5) ? (0.7 + 0.75 * hash(i, j, 6)) * (0.6 + 0.4 * q.k) : 0;
        o.position.set(px, q.y - 0.01, pz);
        o.rotation.y = hash(i, j, 7) * 6.28;
        o.scale.setScalar(s);
        o.updateMatrix();
        this.mesh.setMatrixAt(k, o.matrix);
        this.mesh.setColorAt(k, c.multiplyScalar(1.12 + 0.3 * hash(i, j, 8)));
      }
    if (!canvi) return;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
}
