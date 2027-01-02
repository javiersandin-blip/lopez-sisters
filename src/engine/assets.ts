import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { capes } from './materials.ts';

export interface Asset { toy: THREE.BufferGeometry; low: THREE.BufferGeometry; glow: THREE.BufferGeometry | null }

/** Undo quantization: float position/normal and RGBA colour in the coordinates of the mesh parent. */
export function plain(mesh: THREE.Mesh, matrix: THREE.Matrix4): THREE.BufferGeometry {
  const src = mesh.geometry;
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 4]] as const) {
    const a = src.getAttribute(name);
    const f = new Float32Array(a.count * size);
    for (let i = 0; i < a.count; i++)
      for (let k = 0; k < size; k++) f[i * size + k] = k < a.itemSize ? a.getComponent(i, k) : 1;
    out.setAttribute(name, new THREE.BufferAttribute(f, size));
  }
  const idx = src.getIndex();
  if (idx) out.setIndex(Array.from(idx.array));
  else out.setIndex(Array.from({ length: src.getAttribute('position').count }, (_, i) => i));
  out.applyMatrix4(matrix);
  return out;
}

export const merge = (list: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const g = mergeGeometries(list, false);
  if (!g) throw new Error('geometries do not match');
  return g;
};

/**
 * Last step before the GPU: colour and normal from 32 to 16 bits (a vertex goes from 40 to 28 bytes) and
 * the copy in JavaScript memory is dropped once uploaded. After this a geometry cannot be merged or edited.
 */
export function pack(root: THREE.Object3D, list: THREE.BufferGeometry[], spare: THREE.BufferGeometry[]) {
  const done = new Map<THREE.BufferAttribute, THREE.BufferAttribute>();
  const seen = new Set<THREE.BufferGeometry>();
  let bytes = 0;
  const free = function (this: { array: unknown }) {
    this.array = null;
  };
  const small = (a: THREE.BufferAttribute, signed: boolean) => {
    const old = done.get(a);
    if (old) return old;
    const k = signed ? 32767 : 65535;
    const out = signed ? new Int16Array(a.count * 4) : new Uint16Array(a.count * 4);
    for (let i = 0; i < a.count; i++)
      for (let c = 0; c < 4; c++) {
        const v = c < a.itemSize ? a.getComponent(i, c) : signed ? 0 : 1;
        out[i * 4 + c] = Math.round(Math.max(signed ? -1 : 0, Math.min(1, v)) * k);
      }
    const n = new THREE.BufferAttribute(out, 4, true);
    done.set(a, n);
    return n;
  };
  const one = (g: THREE.BufferGeometry) => {
    if (seen.has(g)) return;
    seen.add(g);
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (!g.boundingBox) g.computeBoundingBox();
    for (const [name, signed] of [['color', false], ['normal', true]] as const) {
      const a = g.getAttribute(name) as THREE.BufferAttribute | undefined;
      if (a?.array instanceof Float32Array) g.setAttribute(name, small(a, signed));
    }
    for (const a of [...Object.values(g.attributes), g.index])
      if (a instanceof THREE.BufferAttribute && a.usage === THREE.StaticDrawUsage && a.onUploadCallback !== free) {
        bytes += a.array.byteLength;
        a.onUpload(free);
      }
  };
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) one(o.geometry);
  });
  for (const g of list) one(g);
  const used = bytes;
  for (const g of spare) one(g); // may be drawn later, not on the GPU yet
  return used;
}

/** Models that travel inside the script when the game is opened from disk (vite.local.config.ts). */
const inside = (globalThis as { LOPEZ_MODELS?: Record<string, string> }).LOPEZ_MODELS;

export class Assets {
  readonly map = new Map<string, Asset>();
  people!: THREE.Group;

  async load(base: string, onProgress: (k: number) => void) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    let done = 0;
    const get = async (f: string) => {
      const b64 = inside?.[f];
      const g = b64
        ? await loader.parseAsync(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer, '')
        : await loader.loadAsync(`${base}models/${f}.glb`);
      onProgress(++done / 5);
      return g.scene;
    };
    const [people, ...mons] = await Promise.all([get('personatges'), get('mon'), get('terres'), get('girona'), get('colla'), MeshoptSimplifier.ready, capes(inside?.detalls ? `data:image/webp;base64,${inside.detalls}` : `${base}textures/detalls.webp`)]);
    this.people = people;
    const mapes = mons.slice(0, 4) as THREE.Group[];
    for (const m of mapes) m.updateMatrixWorld(true);
    for (const root of mapes.flatMap((m) => m.children)) {
      const parts: Record<string, THREE.BufferGeometry> = {};
      const inv = root.matrixWorld.clone().invert();
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          const tag = /__([a-z])/.exec(o.name) ?? /__([a-z])/.exec(o.parent?.name ?? '');
          parts[tag?.[1] ?? 't'] = plain(o, inv.clone().multiply(o.matrixWorld));
        }
      });
      if (!parts.t) continue;
      this.map.set(root.name, { toy: parts.t, low: parts.b ?? parts.t, glow: parts.l ?? null });
    }
  }

  get(name: string): Asset {
    const a = this.map.get(name);
    if (!a) throw new Error(`missing model: ${name}`);
    return a;
  }
}
