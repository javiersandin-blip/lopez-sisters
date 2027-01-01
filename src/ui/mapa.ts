/** The map of the world, seen from above and drawn from the real ground: heights, beach, paths, trees, houses and circuits. */
import { Rails } from '../worlds/rusa.ts';
import { clamp, hyp, smooth } from '../engine/math.ts';
import type { PhysicsWorld } from '../engine/physics.ts';
import type { Layout } from '../worlds/layout.ts';
import { andorra, PISTES_NEU } from '../worlds/pistes.ts';
import { PATHS, type Terrain } from '../worlds/terrain.ts';

/** what the picture shows, in metres */
export const VISTA = { x: -250, z: -125, w: 375, h: 250 };
export const aMapa = (x: number, z: number) => ({ x: ((x - VISTA.x) / VISTA.w) * 100, y: ((z - VISTA.z) / VISTA.h) * 100 });
type C = readonly [number, number, number];
const mix = (a: C, b: C, k: number): C => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const MAR: C = [92, 196, 226];
const FONS: C = [38, 128, 192];
const SORRA: C = [250, 224, 164];
const HERBA: C = [134, 205, 96];
const PRAT: C = [96, 172, 84];
const ROCA: C = [170, 158, 156];
const NEU: C = [250, 252, 255];

/** Colour of one point of the ground, with the sun from the north-west. */
export function color(h: number, nx: number, nz: number, z: number, neu = 0): C {
  if (h < 0.05) return mix(MAR, FONS, clamp(-h / 5));
  const steep = hyp(nx, nz);
  let c = mix(SORRA, HERBA, smooth(2.2, 3.1, h));
  c = mix(c, PRAT, smooth(6, 14, h));
  c = mix(c, ROCA, Math.max(smooth(0.55, 1.1, steep), smooth(20, 30, h) * 0.6));
  c = mix(c, NEU, smooth(25, 34, h) * smooth(-60, -80, z));
  c = mix(c, NEU, neu * smooth(1.6, 0.9, steep));
  const k = 1 + clamp((nx + nz) * 0.34, -0.32, 0.22);
  return [c[0] * k, c[1] * k, c[2] * k];
}

const ARBRES: Record<string, string> = { arbre: '#4f9a45', pi: '#3f8a4a', pineu: '#2f7650', palmera: '#6cb84c', ametller: '#ffd3e1', faig: '#e2902f' };
const CASES: Record<string, [number, number, string]> = { cabana: [9.4, 9, '#4a525c'], casa: [9.4, 6, '#d2703f'], poble: [12.4, 4.6, '#e9a878'], casarbre: [5, 5, '#b3683a'], refugi: [6, 5, '#b3683a'],
  ermita: [4, 6, '#d2703f'], casabcn1: [6.8, 5.4, '#e58fb4'], casabcn2: [6.8, 5.4, '#7fb7c9'], temple: [9, 12, '#c9a06a'], estacio_rus: [5, 7, '#f0484e'], quiosc: [2.6, 2.2, '#ff7fb2'], roda: [18, 1.6, '#f0484e'], portalada: [8, 1.8, '#ffc933'], pista_xoc: [15.6, 10.4, '#3fa7e8'], plataforma: [3.2, 3.2, '#b3683a'], arc_av: [4.6, 1, '#b3683a'] };
/** round things, seen from above: radius, colour and how many slices */
const RODONES: Record<string, [number, string, string]> = { carrusel: [5, '#ff8fb8', '#fff7ef'], drac: [1.6, '#3fa7e8', '#ffb62e'], globus: [3.4, '#8d6be0', '#ffd83d'], torre_avio: [4.9, '#f0484e', '#fff7ef'] };

export function pinta(t: Terrain, w: PhysicsWorld, L: Layout, size = 1500): HTMLCanvasElement {
  const n = 660;
  const m = Math.round((n * VISTA.h) / VISTA.w);
  const px = new ImageData(n, m);
  const step = VISTA.w / n;
  const hs = new Float32Array(n * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) hs[j * n + i] = t.heightAt(VISTA.x + i * step, VISTA.z + j * step);
  const at = (i: number, j: number) => hs[clamp(j, 0, m - 1) * n + clamp(i, 0, n - 1)]!;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const c = color(at(i, j), (at(i + 1, j) - at(i - 1, j)) / (2 * step), (at(i, j + 1) - at(i, j - 1)) / (2 * step), VISTA.z + j * step, andorra(VISTA.x + i * step, VISTA.z + j * step)?.k ?? 0);
      px.data.set([c[0], c[1], c[2], 255], (j * n + i) * 4);
    }
  const small = document.createElement('canvas');
  small.width = n;
  small.height = m;
  small.getContext('2d')!.putImageData(px, 0, 0);
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = Math.round((size * VISTA.h) / VISTA.w);
  const g = cv.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(small, 0, 0, cv.width, cv.height);
  const k = size / VISTA.w;
  const X = (x: number) => (x - VISTA.x) * k;
  const Z = (z: number) => (z - VISTA.z) * k;
  const line = (pts: { x: number; z: number }[], width: number, style: string, close = false) => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z))));
    if (close) g.closePath();
    g.lineWidth = width * k;
    g.strokeStyle = style;
    g.stroke();
  };
  g.lineJoin = g.lineCap = 'round';
  // foam along the coast is already in the colours; now the islands of the sky: big round tops over the sea
  for (const s of w.solids) {
    if (s.x < 43 || s.dynamic || s.y1 < 1 || t.heightAt(s.x, s.z) > 0) continue;
    const top = s.surf === 'herba' ? '#8fd268' : s.surf === 'nuvol' ? '#ffffff' : s.surf === 'fusta' ? '#d9a066' : '#d8d2dc';
    if (s.shape === 'cyl') {
      g.fillStyle = 'rgb(20 60 110 / 0.28)';
      g.beginPath();
      g.arc(X(s.x + 1.2), Z(s.z + 1.8), s.hw * k, 0, 7);
      g.fill();
      g.fillStyle = top;
      g.beginPath();
      g.arc(X(s.x), Z(s.z), s.hw * k, 0, 7);
      g.fill();
    }
  }
  for (const p of PATHS) line(p.pts.map(([x, , ], i) => ({ x, z: p.pts[i]![1] })), p.w * 1.5, p.kind === 'pedra' ? '#eadcc4' : p.kind === 'neu' ? '#cfdcec' : '#e6bd84');
  PISTES_NEU.forEach((p, i) => {
    const pts = Array.from({ length: Math.ceil(p.len / 3) }, (_, k) => p.at(k * 3));
    line(pts, 6.5, i ? '#f3a6c4' : '#8fc4ee');
    line(pts, 4.4, '#ffffff');
  });
  for (const r of L.roads) {
    const pts = Array.from({ length: Math.ceil(r.len / 3) }, (_, i) => r.at(i * 3, 0));
    line(pts, r.hw * 2 + 2.4, '#ffffff', true);
    line(pts, r.hw * 2, '#6d7390', true);
  }
  for (const s of w.solids) {
    if (s.shape === 'cyl' || s.surf !== 'fusta' || s.y1 > 9 || s.hw * s.hd < 3 || s.dynamic) continue;
    g.save(); // piers and bridges
    g.translate(X(s.x), Z(s.z));
    g.rotate(-Math.atan2(s.sin, s.cos));
    g.fillStyle = '#c98f56';
    g.fillRect(-s.hw * k, -s.hd * k, 2 * s.hw * k, 2 * s.hd * k);
    g.restore();
  }
  const { carrusel: cr, roda: rd, globus: gl } = L.fira;
  const via = new Rails();
  g.strokeStyle = '#f0484e';
  g.lineWidth = 1.1 * k;
  g.beginPath();
  for (let s = 0; s <= via.len; s += 2) { const q = via.at(s); g.lineTo(X(q.x), Z(q.z)); }
  g.closePath();
  g.stroke();
  const fira = [{ a: 'carrusel', ...cr }, { a: 'roda', ...rd }, { a: 'globus', ...gl }].map((q) => ({ ...q, yaw: 0, s: 1 }));
  for (const p of [...L.props, ...fira].sort((a, b) => a.z - b.z)) {
    const c = ARBRES[p.a];
    if (c) {
      g.fillStyle = 'rgb(20 50 40 / 0.28)';
      g.beginPath();
      g.arc(X(p.x + 0.7), Z(p.z + 0.9), 1.5 * p.s * k, 0, 7);
      g.fill();
      g.fillStyle = c;
      g.beginPath();
      g.arc(X(p.x), Z(p.z), 1.5 * p.s * k, 0, 7);
      g.fill();
    }
    const r = RODONES[p.a];
    if (r)
      for (let i = 0; i < 12; i++) {
        g.fillStyle = r[i % 2 ? 1 : 2];
        g.beginPath();
        g.moveTo(X(p.x), Z(p.z));
        g.arc(X(p.x), Z(p.z), r[0] * k, (i / 12) * 6.284, ((i + 1.05) / 12) * 6.284);
        g.fill();
      }
    const h = CASES[p.a];
    if (!h) continue;
    g.save();
    g.translate(X(p.x), Z(p.z));
    g.rotate(-p.yaw);
    g.fillStyle = 'rgb(20 30 50 / 0.3)';
    g.fillRect((-h[0] / 2 + 0.8) * k, (-h[1] / 2 + 1) * k, h[0] * k, h[1] * k);
    g.fillStyle = h[2];
    g.fillRect((-h[0] / 2) * k, (-h[1] / 2) * k, h[0] * k, h[1] * k);
    g.strokeStyle = 'rgb(255 255 255 / 0.55)';
    g.lineWidth = 0.35 * k;
    g.beginPath();
    g.moveTo(p.a === 'cabana' ? 0 : (-h[0] / 2) * k, p.a === 'cabana' ? (-h[1] / 2) * k : 0);
    g.lineTo(p.a === 'cabana' ? 0 : (h[0] / 2) * k, p.a === 'cabana' ? (h[1] / 2) * k : 0);
    g.stroke();
    g.restore();
  }
  // zip lines
  g.strokeStyle = '#3b3f4c';
  g.lineWidth = Math.max(1, 0.4 * k);
  for (const c of [...L.cables, ...L.goals.filter((q) => q.kind === 'tirolina')]) {
    g.beginPath();
    g.moveTo(X(c.a.x), Z(c.a.z));
    g.lineTo(X(c.b.x), Z(c.b.z));
    g.stroke();
  }
  // the fountain of the square
  for (const [r, c] of [[5, '#efe3d0'], [3, '#8fdcf0'], [1, '#ffffff']] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(X(0), Z(0), r * k, 0, 7);
    g.fill();
  }
  return cv;
}
