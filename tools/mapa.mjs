// Top view of the map with its solids, roads, goals and stops: node tools/mapa.mjs <file.png>
import sharp from 'sharp';
import { PhysicsWorld } from '../src/engine/physics.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { Terrain } from '../src/worlds/terrain.ts';
const K = 6;
const S = 256 * K;
const t = new Terrain();
const w = new PhysicsWorld(t);
const L = buildLayout(t, w);
const px = Buffer.alloc(S * S * 3);
for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
  const x = i / K - 128, z = j / K - 128, h = t.heightAt(x, z);
  const s = Math.hypot(t.heightAt(x + 1, z) - h, t.heightAt(x, z + 1) - h);
  const band = Math.floor(h) % 2 ? 12 : 0;
  const c = h < 0 ? [60, 120 + h * 6, 200 + h * 6] : h < 2.4 ? [235, 215, 160] : [110 + h * 4 - s * 60, 170 + h * 2 - s * 90, 90 + h * 4 - s * 60];
  for (let k = 0; k < 3; k++) px[(j * S + i) * 3 + k] = Math.max(0, Math.min(255, c[k] - band));
}
const X = (x) => ((x + 128) * K).toFixed(1);
const esc = (s) => s.replace(/&/g, '&amp;');
let g = '';
for (let v = -120; v <= 120; v += 20) g += `<path d="M${X(v)} 0V${S}M0 ${X(v)}H${S}" stroke="#0003"/><text x="${X(v)}" y="12" font-size="13">${v}</text><text x="2" y="${X(v)}" font-size="13">${v}</text>`;
for (const s of w.solids) if (s.active) g += s.shape === 'cyl' ? `<circle cx="${X(s.x)}" cy="${X(s.z)}" r="${s.hw * K}" fill="#0005"/>` : `<rect x="${-s.hw * K}" y="${-s.hd * K}" width="${2 * s.hw * K}" height="${2 * s.hd * K}" transform="translate(${X(s.x)} ${X(s.z)}) rotate(${(-Math.atan2(s.sin, s.cos) * 180) / Math.PI})" fill="#8408"/>`;
for (const r of L.roads) { let d = ''; for (let k = 0; k < r.len; k += 2) { const p = r.at(k, 0); d += `${k ? 'L' : 'M'}${X(p.x)} ${X(p.z)}`; } g += `<path d="${d}Z" fill="none" stroke="#e33a" stroke-width="${r.hw * 2 * K}"/>`; }
for (const q of L.goals) g += `<circle cx="${X(q.at.x)}" cy="${X(q.at.z)}" r="6" fill="#fd0" stroke="#000"/><text x="${+X(q.at.x) + 8}" y="${X(q.at.z)}" font-size="14" font-weight="bold">${esc(q.id)}</text>`;
for (const q of L.stops) g += `<rect x="${+X(q.x) - 6}" y="${+X(q.z) - 6}" width="12" height="12" fill="#f0f"/><text x="${+X(q.x) + 8}" y="${+X(q.z) + 14}" font-size="14" fill="#c0c">${esc(q.nom)}</text>`;
await sharp(px, { raw: { width: S, height: S, channels: 3 } }).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" font-family="Arial">${g}</svg>`) }]).png().toFile(process.argv[2]);
