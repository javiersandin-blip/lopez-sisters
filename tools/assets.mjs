// Everything that is done to the models and the icons before publishing.
//   node tools/assets.mjs models <folder>   compress <folder>/*.glb into public/models
//   node tools/assets.mjs icons             shrink public/icons/*.png
//   node tools/assets.mjs                   report, and fail if something is over its budget
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, inspect, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const [what, from] = process.argv.slice(2);
const root = new URL('../', import.meta.url);
const models = new URL('public/models/', root);
const icons = new URL('public/icons/', root);
/** Kilobytes over the network (gzip) and thousands of triangles. */
const BUDGET = { 'mon.glb': [1900, 510], 'terres.glb': [950, 240], 'girona.glb': [830, 200], 'colla.glb': [420, 130], 'personatges.glb': [1700, 450] };
const kb = (n) => `${(n / 1024).toFixed(0)} KB`;

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

if (what === 'models') {
  for (const f of readdirSync(from).filter((n) => Object.hasOwn(BUDGET, n))) {
    const doc = await io.read(`${from}/${f}`);
    // nodes without geometry are the joints of the characters: they stay
    await doc.transform(dedup(), weld(), prune({ keepLeaves: true, keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
    writeFileSync(new URL(f, models), await io.writeBinary(doc));
  }
}
if (what === 'icons') {
  const { default: sharp } = await import('sharp');
  for (const f of readdirSync(icons).filter((n) => n.endsWith('.png'))) {
    const src = readFileSync(new URL(f, icons));
    const out = await sharp(src).png({ palette: true, quality: 92, effort: 10, dither: 0.6 }).toBuffer();
    if (out.length < src.length) writeFileSync(new URL(f, icons), out);
    console.log(f.padEnd(24), kb(src.length), '->', kb(Math.min(out.length, src.length)));
  }
}

let bad = 0;
for (const [f, [maxKb, maxTri]] of Object.entries(BUDGET)) {
  const raw = readFileSync(new URL(f, models));
  const r = inspect(await io.readBinary(raw));
  const tri = r.meshes.properties.reduce((n, m) => n + m.glPrimitives, 0);
  const zip = gzipSync(raw, { level: 9 }).length;
  const ok = zip / 1024 <= maxKb && tri / 1000 <= maxTri;
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'OVER', f.padEnd(18), `${kb(raw.length)}, ${kb(zip)} gzip (max ${maxKb}) · ${(tri / 1000).toFixed(0)}k triangles (max ${maxTri}k) · ${r.meshes.properties.length} meshes`);
  if (from === '-v' || what === '-v') for (const m of r.meshes.properties.sort((a, b) => b.glPrimitives - a.glPrimitives).slice(0, 25)) console.log('     ', m.name.padEnd(28), m.glPrimitives);
}
process.exit(bad ? 1 : 0);
