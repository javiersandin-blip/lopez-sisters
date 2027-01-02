/** What stands on both sides of the Onyar, and the house of the grandparents in Bigues i Riells. Data only, as layoutponent.ts. */
import { hyp, rng } from '../engine/math.ts';
import { makeSolid, type PhysicsWorld, type Solid } from '../engine/physics.ts';
import { ocupat, teulada, type Layout } from './layout.ts';
import { aeri } from './layoutaeri.ts';
import type { Eines } from './layoutponent.ts';
import { CARRER, CATEDRAL, ESCALA, LLEVANT, MASIA, MURALLA, PLACA_GIRONA, PONT_FERRO } from './riu.ts';
import { nearestPath, zoneAt, type Terrain } from './terrain.ts';

export function llunyPonent(e: Eines) {
  girona(e);
  bigues(e);
  aeri(e);
}

function girona({ L, w, H, P, box, cyl, wall, post, prop, coins, line, van, bloc, totem }: Eines) {
  const g = (x: number, z: number) => P(x, H(x, z), z);
  // ---------- the coloured houses, with their feet in the river
  for (const [x, yaw] of [[-282, -Math.PI / 2], [-298, Math.PI / 2]] as const)
    for (const z of [-31, -50.4]) {
      prop('onyar', x, z, yaw, 1, CARRER);
      wall(x, z, -4, CARRER + 8.4, 9.4, 2.5, { yaw, surf: 'pedra' });
    }
  // ---------- the red iron bridge
  {
    const { x, z, half, y } = PONT_FERRO;
    prop('pont_ferro', x, z, 0, 1, y);
    box(x, y, z, half * 2 + 0.6, 2.7, 'res', { th: 0.4, surf: 'fusta', oneWay: false });
    for (const s of [-1, 1]) wall(x, z + s * 1.45, y - 0.4, y + 1.55, half, 0.1, { thin: true, surf: 'metall' });
    for (let i = -3; i <= 3; i++) coins(P(x + i * 2.3, y + 0.7, z));
  }
  // ---------- the cathedral on top of its stairs: every two steps, a note
  {
    const { x, z, y } = CATEDRAL;
    prop('catedral', x, z, 0, 1, y);
    wall(x, z - 1, y - 3, y + 12.8, 5.5, 3.8, { surf: 'pedra' });
    wall(x, z + 3, y - 1, y + 13, 5.8, 0.5, { surf: 'pedra' });
    post(x - 7.6, z - 1.2, y - 4, y + 17, 2.4, false);
    const steps = Array.from({ length: ESCALA.n }, (_, i) => {
      const top = CARRER + (i + 1) * ESCALA.puja;
      return box(x, top, ESCALA.z - (i + 0.5) * ESCALA.pas, ESCALA.hw * 2, ESCALA.pas + 0.04, 'grao', { th: 1.5, oneWay: false, tag: 'grao' });
    });
    for (const s of [-1, 1]) {
      const z1 = ESCALA.z - ESCALA.n * ESCALA.pas;
      const mid = (ESCALA.z + z1) / 2;
      const up = ESCALA.n * ESCALA.puja;
      // a parapet that climbs with the stairs
      w.add(makeSolid({ x: x + s * (ESCALA.hw + 0.25), z: mid, y0: CARRER - 1, y1: CARRER + up / 2 + 0.75, hw: 0.25, hd: (ESCALA.z - z1) / 2, sz: -up / (ESCALA.z - z1), surf: 'pedra', thin: true }));
      prop('fanal', x + s * 5.6, ESCALA.z + 0.8, 0, 1, H(x + s * 5.6, ESCALA.z + 0.8));
      prop('testos', x + s * 5.2, z + 6.2, s, 1, y);
      post(x + s * 5.2, z + 6.2, y, y + 0.6, 0.5);
    }
    L.goals.push({
      id: 'escala', kind: 'escala', steps, nom: 'L’escala que canta', zone: 'girona', who: 'tots', pista: 'Cada graó de la catedral és una nota: salta als que brillen', at: P(x + 3, CARRER, ESCALA.z + 2.6), route: [],
    });
    line(x, ESCALA.z - 1, x, ESCALA.z - 14, 6);
    coins(P(x - 6, y + 0.7, z + 7), P(x + 6, y + 0.7, z + 7));
  }
  // ---------- a walk on top of the old wall
  {
    const { y, a, b, c } = MURALLA;
    for (const [x, z] of [a, b, c]) {
      prop('torre_muralla', x, z, 0.3, 1, y);
      w.add(makeSolid({ shape: 'cyl', x, z, y0: y - 7, y1: y, hw: 2.45, hd: 2.45, surf: 'pedra' }));
    }
    const tram = (x: number, z: number, yaw: number) => {
      prop('muralla', x, z, yaw, 1, y);
      wall(x, z, y - 6, y + 0.06, 4.02, 1.15, { yaw, surf: 'pedra' });
      for (const s of [-1, 1]) wall(x + Math.sin(yaw) * 1.06 * s, z + Math.cos(yaw) * 1.06 * s, y - 1, y + 0.55, 4.02, 0.15, { yaw, surf: 'pedra', thin: true });
    };
    for (let i = 0; i < 5; i++) tram(a[0], a[1] - 6 - i * 8, Math.PI / 2);
    for (let i = 0; i < 4; i++) tram(b[0] - 6 - i * 8, b[1], 0);
    // stairs up, from the side of the old town
    const n = 15;
    const [x0, x1] = [-251.3, a[0] - 2.1];
    for (let i = 0; i < n; i++) {
      const top = H(x0, a[1]) + ((i + 1) * (y - H(x0, a[1]))) / n;
      box(x0 + ((i + 0.5) * (x1 - x0)) / n, top, a[1], (x1 - x0) / n + 0.04, 2.3, 'grao', { th: 2.2, oneWay: false });
    }
    const dalt: [number, number][] = [[-240, -34], [-240, -44], [-240, -54], [-240, -64], [-243.5, -70], [-252, -70], [-261, -70], [-270, -70]];
    L.goals.push({
      id: 'muralla', kind: 'cursa', nom: 'El passeig de la muralla', zone: 'girona', who: 'tots', pista: 'Corre per dalt de la muralla fins a l’última torre', at: P(a[0], y, a[1] + 0.6), yaw: Math.PI,
      rings: [...dalt, [-275.6, -70] as [number, number]].map(([x, z]) => P(x, y + 1.3, z)), or: 15, plata: 24,
      route: [P(x0 - 1.4, H(x0 - 1.4, a[1]), a[1]), P(x0 + 4, y - 2.4, a[1]), P(a[0] - 0.4, y, a[1]), P(a[0], y, a[1] - 1.4), ...dalt.slice(0, 4).map(([x, z]) => P(x, y, z)), P(-240, y, -69.6), ...dalt.slice(4).map(([x, z]) => P(x, y, z)), P(-275.6, y, -70)],
    });
    for (let i = 0; i < 8; i++) coins(P(-240, y + 0.75, -32 - i * 4.6));
  }
  // ---------- old town
  van('girona', 'Girona', -268, 2.5, Math.PI / 2 + 0.3);
  L.stops.at(-1)!.mira = { x: -284, z: -22 };
  prop('lleona', -264.5, -13.2, Math.PI * 0.25);
  post(-264.5, -13.2, H(-264.5, -13.2), H(-264.5, -13.2) + 3.1, 0.55, false);
  L.coses.push({ que: 'lleona', x: -264.5, y: H(-264.5, -13.2), z: -13.2, yaw: Math.PI * 0.25 });
  for (const [x, z] of [[-271, -14], [-271, -40], [-271, -56], [-279, -2], [-264, -22], [-301.5, -4], [-301.5, -12.4]] as const) {
    prop('fanal', x, z, 0.5);
    post(x, z, H(x, z), H(x, z) + 2.2, 0.12);
  }
  for (const [x, z, a] of [[-277.9, -20.4, 1.57], [-277.9, -60.6, 1.57], [-302.2, -20.4, -1.57], [-270.8, -28, -1.57], [-270.8, -48, -1.57]] as const) {
    prop('testos', x, z, a);
    post(x, z, H(x, z), H(x, z) + 0.6, 0.5);
  }
  for (const [x, z, a] of [[-262, -38, 1.57], [-271.6, -3.4, 0.2]] as const) {
    prop('banc', x, z, a);
    wall(x, z, H(x, z), H(x, z) + 0.5, 0.85, 0.28, { yaw: a });
  }
  L.goals.push({ id: 'quizGirona', kind: 'quiz', nom: 'Preguntes de Girona', zone: 'girona', who: 'tots', pista: 'Parla amb el tòtem del barri vell', at: g(-258, 1), yaw: -0.5, route: [] });
  totem(-258, 1);
  // ---------- the square of the musicians, on the other bank
  {
    const { x, z, y } = PLACA_GIRONA;
    prop('piano_cua', x, z - 3.4, 0, 1, y);
    wall(x, z - 3.2, y, y + 1.02, 1, 0.26);
    wall(x - 0.3, z - 4.9, y, y + 1.15, 0.72, 1.4);
    L.goals.push(
      { id: 'piano', kind: 'taula', que: 'piano', nom: 'El piano de la plaça', zone: 'girona', who: 'tots', pista: 'Asseu-te al piano de cua i toca una cançó', at: P(x, y, z - 1.55), r: 1.7, coses: [], route: [] },
      { id: 'ritmes', kind: 'taula', que: 'ritmes', nom: 'La taula de ritmes', zone: 'girona', who: 'tots', pista: 'Encén botons de colors i fes la teva música', at: P(x - 6.6, y, z + 4), r: 1.9, coses: [['ritmes', x - 7.6, y, z + 2.8, 0.7, 1]], route: [] },
    );
    wall(x - 7.6, z + 2.8, y, y + 0.9, 1.25, 0.55, { yaw: 0.7, thin: true });
    for (let i = 0; i < 9; i++) {
      const a = -2.2 + i * 0.55;
      if (i === 2 || i === 6) {
        prop('fanal', x + Math.sin(a) * 11, z - Math.cos(a) * 11, a);
        post(x + Math.sin(a) * 11, z - Math.cos(a) * 11, y, y + 2.2, 0.12);
      } else coins(P(x + Math.sin(a) * 7.5, y + 0.7, z - Math.cos(a) * 7.5));
    }
    for (const a of [-0.9, 0.9]) {
      const [px, pz] = [x + Math.sin(a) * 6, z + Math.cos(a) * 6];
      prop('banc', px, pz, a + Math.PI);
      wall(px, pz, y, y + 0.5, 0.85, 0.28, { yaw: a });
    }
    L.clar.push({ x, z, r: 13 });
  }
  bloc(-266.5, -30, 'llumetes');
  bloc(-306, -26, 'sabates');
  line(-226, -19.5, -258, -9, 6);
  line(-274.5, -20, -274.5, -56, 6);
  L.coses.push({ que: 'pilota', x: -322, y: H(-322, -40), z: -40, yaw: 0 });
  L.clar.push({ x: CATEDRAL.x, z: -54, r: 13 }, { x: CATEDRAL.x, z: -36, r: 8 }, { x: -247, z: MURALLA.a[1], r: 5 }, { x: -268, z: -6, r: 9 });
  cyl(-279.4, CARRER + 0.55, -11.6, 0.8, 'pedra', { th: 1.2, oneWay: false });
}

/** An old farmhouse with a garden: pictures on the walls, a telescope, an easel, vegetables and hens. */
function bigues({ L, w, H, P, wall, post, prop, coins, line, van, bloc, mushroom }: Eines) {
  const { x, z, y } = MASIA;
  const f = y + 0.35;
  for (const a of ['masia', 'masia_tapa', 'masia_dins']) prop(a, x, z, 0, 1, y);
  wall(x, z - 0.2, y - 0.6, y + 0.27, 4.8, 4.7, { surf: 'pedra' });
  wall(x, z - 0.72, y, f, 4, 2.85);
  wall(x, z - 3.45, y, y + 3.5, 4.25, 0.16, { surf: 'pedra' });
  for (const s of [-1, 1]) wall(x + s * 4.1, z - 0.85, y, y + 3.7, 0.16, 2.75, { surf: 'pedra' });
  wall(x - 2.86, z + 2, y, y + 3.5, 1.39, 0.16, { surf: 'pedra' });
  wall(x + 2.31, z + 2, y, y + 3.5, 1.94, 0.16, { surf: 'pedra' });
  wall(x, z + 2, y + 2.8, y + 3.5, 4.25, 0.16, { surf: 'pedra' });
  teulada(wall, x, z + 0.35, 4.85, 4.35, y + 3.6, 0.33);
  wall(x - 2.7, z - 2.2, y + 3.6, y + 6.3, 0.5, 0.5, { surf: 'pedra' });
  // the porch: three pillars, a low wall with its railing, and the plants of the front
  for (const a of [-4.1, 0.45, 4.1]) wall(x + a, z + 4.25, y, y + 3.4, 0.22, 0.22, { surf: 'pedra' });
  wall(x + 2.28, z + 4.25, y, y + 1.56, 1.63, 0.14, { thin: true });
  for (const [a, b, r, h] of [[-3.1, 6, 0.17, 5.1], [-2.72, 6.25, 0.17, 4.2], [-4.2, 5.7, 0.45, 0.85], [1.2, 5.65, 0.42, 0.8], [2.1, 5.75, 0.3, 0.9], [4.8, 4.75, 0.35, 2.6]] as const) post(x + a, z + b, y, y + h, r);
  // inside
  wall(x - 2.7, z - 3.02, f, f + 1.46, 1.02, 0.36, { thin: true });
  wall(x + 1.55, z - 0.75, f, f + 0.76, 0.95, 0.53, { thin: true });
  for (const a of [-1, 1]) for (const b of [-1, 1]) wall(x + 1.55 + a * 0.48, z - 0.75 + b * 0.86, f, f + 0.46, 0.22, 0.21, { thin: true });
  wall(x + 3.6, z - 2.3, f, f + 2.1, 0.32, 0.76, { thin: true });
  w.add(makeSolid({ x: x - 3.25, z: z - 1.35, y0: f, y1: f + 0.6, hw: 0.4, hd: 0.4, bounce: 0.9, surf: 'nuvol', oneWay: true, thin: true, tag: 'llit' }));
  L.cases.push({ nom: 'La casa dels avis', model: 'masia', x, z, x0: x - 3.94, x1: x + 3.94, z0: z - 3.3, z1: z + 1.9, y0: y, y1: y + 5, porta: P(x - 1.3, f, z + 2) });
  L.avis.push({ x: x - 1.5, y: f, z: z - 0.1, yaw: 0.5, dins: true }, { x: x + 3.2, y, z: z + 11, yaw: 0.3, dins: false });
  coins(P(x - 2.7, f + 2.1, z - 2.9), P(x + 1.55, f + 1.5, z - 0.75), P(x - 3.25, f + 1.6, z - 1.35));
  // bench and wood at its sides
  wall(x + 2.55, z + 2.62, y, y + 0.66, 0.95, 0.23, { thin: true });
  wall(x - 4.7, z - 0.9, y, y + 0.95, 0.35, 0.85, { thin: true });

  // ---------- garden
  const g = (px: number, pz: number) => P(px, H(px, pz), pz);
  van('bigues', 'Bigues i Riells', x + 15.5, z + 2.5, -2.2);
  L.stops.at(-1)!.mira = { x, z };
  prop('pou', x + 7.6, z + 7.4, 0.5, 1, y);
  post(x + 7.6, z + 7.4, y, y + 0.92, 0.9, false);
  const plots = [0, 1, 2].flatMap((i) => [0, 1].map((j) => g(x + 9.6 + i * 2.3, z + 13 + j * 2.5)));
  L.goals.push({ id: 'hort', kind: 'hort', plots, aigua: g(x + 6.3, z + 8.7), nom: 'L’hort dels avis', zone: 'bigues', who: 'tots', pista: 'Agafa aigua del pou i rega les plantes fins que creixin', at: g(x + 7.4, z + 11.3), route: [] });
  L.clar.push({ x: x + 12, z: z + 14, r: 7 });
  for (let i = 0; i < 4; i++) {
    const px = x + 8.7 + i * 2.25;
    prop('tanca', px, z + 17.6, 0);
    wall(px, z + 17.6, H(px, z + 17.6), H(px, z + 17.6) + 0.95, 1.1, 0.1, { thin: true });
  }
  prop('telescopi', x + 0.5, z + 15.5, 0.3);
  post(x + 0.5, z + 15.5, H(x, z + 15.5), H(x, z + 15.5) + 1.6, 0.35);
  prop('pintor', x - 4.6, z + 9, 0.5);
  wall(x - 4.6, z + 9, y, y + 1.7, 0.56, 0.16, { yaw: 0.5, thin: true });
  L.goals.push(
    { id: 'estrelles', kind: 'taula', que: 'estrelles', nom: 'El telescopi dels avis', zone: 'bigues', who: 'tots', pista: 'Mira pel telescopi i uneix les estrelles', at: g(x + 0.5, z + 14.2), r: 1.7, coses: [], route: [] },
    { id: 'pintura', kind: 'taula', que: 'pintura', nom: 'El quadre per als avis', zone: 'bigues', who: 'tots', pista: 'Pinta un quadre i el penjaran a casa', at: P(x - 3.9, y, z + 10.4), r: 1.7, coses: [], route: [] },
  );
  // the hens, and their red house
  const casa = P(x - 11.5, H(x - 11.5, z + 6), z + 6);
  prop('galliner', casa.x, casa.z, 1.2, 1, casa.y);
  wall(casa.x, casa.z, casa.y, casa.y + 1.9, 0.9, 0.6, { yaw: 1.2 });
  L.goals.push({
    id: 'gallines', kind: 'gallines', casa: g(casa.x + 1.55, casa.z + 0.6), hens: [[-9, 12], [-6, 14.5], [-12.5, 13], [-8.5, 17], [-3.5, 12.6]].map(([a, b]) => g(x + a!, z + b!)), r: 10.5, mig: g(x - 7.5, z + 11.4),
    nom: 'Les gallines entremaliades', zone: 'bigues', who: 'tots', pista: 'Corre darrere les gallines i porta-les al galliner', at: g(x - 7, z + 8.4), route: [],
  });
  L.clar.push({ x: x - 7.5, z: z + 11.4, r: 9 }, { x, z: z + 1, r: 9 }, { x: x + 3, z: z + 10, r: 8 }, { x: x + 15, z: z + 3, r: 5 });
  L.coses.push({ que: 'gronxador', x: x + 1.5, y: H(x + 1.5, z + 21), z: z + 21, yaw: Math.PI });
  for (const k of [-1, 1]) for (const d of [-1, 1]) post(x + 1.5 + 1.45 * k, z + 21 + 0.9 * d, y - 0.3, y + 1.5, 0.12);
  for (const [px, pz] of [[x + 21, z + 9], [x + 19.5, z + 15]] as const) L.coses.push({ que: 'taronger', x: px, y: H(px, pz), z: pz, yaw: px, solid: post(px, pz, H(px, pz), H(px, pz) + 2.4, 0.22) });
  mushroom(x + 8.8, z - 1.5, 5.2, 1);
  // the pool in the shape of a bean, and the white wall with its hedge
  {
    const [px, pz] = [x - 9.5, z - 4];
    prop('piscina_avis', px, pz, 0, 1, y);
    const vora = (a: number) => {
      const q = 3 * Math.cos(a);
      return [px + q, pz - (1.7 * Math.sin(a) + 0.11 * q * q - 0.4)] as const;
    };
    for (let i = 0; i < 18; i++) {
      const [a, b] = [vora((i / 18) * Math.PI * 2), vora(((i + 1) / 18) * Math.PI * 2)];
      wall((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, y - 0.2, y + 0.48, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + 0.04, 0.2, { yaw: Math.atan2(a[1] - b[1], b[0] - a[0]), thin: true });
    }
    L.piscines.push({ x: px, y: y + 0.36, z: pz, hw: 2.7, hd: 1.6 });
    coins(P(px - 1.3, y + 0.9, pz), P(px, y + 0.9, pz + 0.3), P(px + 1.3, y + 0.9, pz));
    for (let i = 0; i < 9; i++) {
      const qx = x - 14 + i * 3;
      const h = Math.min(H(qx - 1.4, z - 8), H(qx + 1.4, z - 8));
      prop('mur_blanc', qx, z - 8, 0, 1, h);
      wall(qx, z - 8, h - 0.3, h + 1.36, 1.5, 0.22, { surf: 'herba' });
    }
    L.clar.push({ x: px, z: pz, r: 6 }, { x: x + 3, z: z - 6, r: 6 });
  }
  bloc(x + 11.5, z - 4.5, 'llumetes');
  line(-261, 8, -266, 34, 6);
  line(-270, 41, -279, 54, 4);
}

/** Trees of both places. Same rules as the other woods, with their own dice. */
export function boscGirona(L: Layout, terrain: Terrain, w: PhysicsWorld, prop: Eines['prop'], post: Eines['post']) {
  const r = rng(1950);
  const keep = ocupat(L);
  const H = (x: number, z: number) => terrain.heightAt(x, z);
  let n = 0;
  for (let i = 0; i < 2600 && n < 130; i++) {
    const x = -336 + r() * (336 + LLEVANT);
    const z = -112 + r() * 192;
    const [k, yaw, s] = [r(), r() * 6.28, 0.8 + r() * 0.5];
    const h = H(x, z);
    if (h < 2.6 || hyp(H(x + 1, z) - H(x - 1, z), H(x, z + 1) - H(x, z - 1)) / 2 > 0.6) continue;
    const p = nearestPath(x, z);
    if (p.d < p.w + 1.8 || keep.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < q.r * q.r)) continue;
    if (w.query(x, z, 1.6).some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (Math.max(q.hw, q.hd) + 2.2) ** 2)) continue;
    const arbre = (a: string, up: number, c: number) => {
      prop(a, x, z, yaw, s);
      post(x, z, h, h + up * s, c * s);
    };
    if (k < 0.4) arbre(zoneAt(x, z) === 'bigues' ? 'pi' : 'arbre', zoneAt(x, z) === 'bigues' ? 4 : 3, 0.25);
    else if (k < 0.58) arbre(zoneAt(x, z) === 'bigues' ? 'ametller' : 'faig', 3.2, 0.24);
    else if (k < 0.72) arbre('arbre', 3, 0.24);
    else if (k < 0.9) prop('arbust', x, z, yaw, s);
    else {
      prop('roca1', x, z, yaw, s);
      post(x, z, h - 1, h + 0.75 * s, 0.85 * s, false);
    }
    n++;
  }
}
export type { Solid };
