// Atlas of ground and surface details: node tools/textures.mjs <folder with the source pictures>
// Every layer tiles, has no large stains and a mean of one half, so that it multiplies the vertex colour and the palette stays.
import { statSync } from 'node:fs';
import sharp from 'sharp';
const N = 512;
const M = 640;
// name, file, side of the crop out of 2048, its corner, strength, how much of its own colour it keeps
const CAPES = [
  ['herba', 'herba3', 1100, [400, 400], 0.95, 0.35],
  ['fulles', 'fulles', 1250, [400, 400], 1, 0.9],
  ['sorra', 'sorra', 1500, [270, 270], 2, 0.2],
  ['terra', 'terra2', 1500, [60, 480], 1.9, 0.35],
  ['roca', 'roca2', 2048, [0, 0], 0.85, 0.2],
  ['neu', 'neu2', 1500, [270, 270], 2.4, 0.3],
  ['llambordes', 'llambordes', 760, [640, 640], 0.95, 0.5],
  ['fusta', 'fusta', 1400, [320, 320], 2.4, 0.35],
];
const src = process.argv[2];
const out = Buffer.alloc(N * N * CAPES.length * 3);
for (const [i, [nom, f, c, [x, y], k, color]] of CAPES.entries()) {
  const im = sharp(`${src}/${f}.img`).removeAlpha().extract({ left: x, top: y, width: c, height: c }).resize(M, M);
  const raw = await im.clone().raw().toBuffer();
  const big = await sharp(raw, { raw: { width: M, height: M, channels: 3 } }).blur(nom === 'fusta' ? 200 : 70).raw().toBuffer();
  let a = Float32Array.from(raw, (v, j) => v / Math.max(10, big[j]));
  // the border that hangs over is blended with the other side, first in one direction and then in the other
  const fold = (a, w, h) => {
    const b = h - N;
    const r = new Float32Array(w * N * 3);
    for (let q = 0; q < N; q++) {
      const t = Math.min(1, q / b);
      const s = t * t * (3 - 2 * t);
      for (let p = 0; p < w * 3; p++) r[q * w * 3 + p] = q < b ? a[q * w * 3 + p] * s + a[(q + N) * w * 3 + p] * (1 - s) : a[q * w * 3 + p];
    }
    return r;
  };
  const gira = (a, w, h) => {
    const r = new Float32Array(a.length);
    for (let q = 0; q < h; q++) for (let p = 0; p < w; p++) for (let z = 0; z < 3; z++) r[(p * h + q) * 3 + z] = a[(q * w + p) * 3 + z];
    return r;
  };
  a = gira(fold(gira(fold(a, M, M), M, N), N, M), N, N);
  const m = [0, 0, 0];
  a.forEach((v, j) => (m[j % 3] += v / (N * N)));
  let s = 0;
  for (let j = 0; j < a.length; j += 3) {
    const q = [0, 1, 2].map((z) => a[j + z] / m[z]);
    const l = (q[0] + q[1] + q[2]) / 3;
    for (let z = 0; z < 3; z++) a[j + z] = (l + (q[z] - l) * color - 1) * k;
    s += (l - 1) ** 2;
  }
  s = Math.sqrt(s / (N * N));
  const g = Math.min(1, 0.19 / (s * k));
  a.forEach((v, j) => (out[i * N * N * 3 + j] = Math.max(0, Math.min(255, 127.5 + v * g * 127.5))));
  console.log(nom, s.toFixed(3));
}
const desti = new URL('../public/textures/detalls.webp', import.meta.url).pathname.replaceAll('%20', ' ');
await sharp(out, { raw: { width: N, height: N * CAPES.length, channels: 3 } }).webp({ quality: 74, effort: 6 }).toFile(desti);
console.log(Math.round(statSync(desti).size / 1024), 'KB');
