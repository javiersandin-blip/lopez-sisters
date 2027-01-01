/** What stands in the west: la Garrotxa with its bridge and its volcano, and Barcelona with the fair. Data only, as layout.ts. */
import { hyp, rng } from '../engine/math.ts';
import { makeSolid, type PhysicsWorld, type Solid } from '../engine/physics.ts';
import type { Point } from '../entities/pilot.ts';
import { ocupat, type Layout, type Look, type Sorpresa } from './layout.ts';
import { FIRA, GLOBUS, PLACA_BCN, PONT, VOLCA } from './ponent.ts';
import { Rails } from './rusa.ts';
import { nearestPath, zoneAt, type Terrain, type Zone } from './terrain.ts';

type Extra = Partial<Solid> & { yaw?: number };
interface Eines {
  L: Layout;
  w: PhysicsWorld;
  H: (x: number, z: number) => number;
  P: (x: number, y: number, z: number) => Point;
  box: (x: number, y: number, z: number, sx: number, sz: number, look: Look, o?: Extra & { th?: number; color?: string }) => Solid;
  cyl: (x: number, y: number, z: number, r: number, look: Look, o?: Partial<Solid> & { th?: number; color?: string }) => Solid;
  wall: (x: number, z: number, y0: number, y1: number, hw: number, hd: number, o?: Extra) => Solid;
  post: (x: number, z: number, y0: number, y1: number, r: number, thin?: boolean) => Solid;
  prop: (a: string, x: number, z: number, yaw?: number, s?: number, y?: number) => void;
  coins: (...p: Point[]) => void;
  line: (x0: number, z0: number, x1: number, z1: number, n: number) => void;
  mushroom: (x: number, z: number, up: number, s?: number) => Solid;
  van: (id: string, nom: string, x: number, z: number, yaw: number, y?: number, zone?: Zone) => void;
  bloc: (x: number, z: number, que: Sorpresa) => void;
  totem: (x: number, z: number) => Solid;
}

/** The cliff with the village on top: middle, height of its foot and of its streets. */
const CINGLE = { x: -134, z: -68, y: 5.2, dalt: 17.2 } as const;

export function ponent(e: Eines) {
  garrotxa(e);
  barcelona(e);
  fira(e);
  joguines(e);
  // room for the hidden surprises and for the balloon to leave
  e.L.clar.push({ x: -166, z: 58, r: 5 }, { x: -172, z: 20, r: 5.5 }, { ...GLOBUS, r: 11 });
}

/** Things to play with, in the land of always too. */
function joguines({ L, H, post }: Eines) {
  const arbre = (que: 'taronger' | 'ametller', x: number, z: number) => L.coses.push({ que, x, y: H(x, z), z, yaw: x + z, solid: post(x, z, H(x, z), H(x, z) + 2.4, 0.22) });
  const gronxador = (x: number, z: number, yaw: number) => {
    L.coses.push({ que: 'gronxador', x, y: H(x, z), z, yaw });
    for (const k of [-1, 1]) for (const d of [-1, 1]) post(x + Math.cos(yaw) * 1.45 * k + Math.sin(yaw) * 0.9 * d, z - Math.sin(yaw) * 1.45 * k + Math.cos(yaw) * 0.9 * d, H(x, z), H(x, z) + 1.5, 0.12);
  };
  gronxador(-228, 43, 1.2);
  gronxador(18, 6, -1.2);
  gronxador(30, -44, 0.3);
  gronxador(-144, -4, 0.8);
  for (const [x, z] of [[-204, 84], [-24, 30], [-222, -6]] as const) L.coses.push({ que: 'pilota', x, y: H(x, z), z, yaw: 0 });
  L.coses.push({ que: 'piano', x: -18, y: H(-18, 4), z: 4, yaw: Math.PI / 2 }, { que: 'piano', x: PLACA_BCN.x + 1, y: PLACA_BCN.y, z: PLACA_BCN.z + 10.4, yaw: 0 });
  arbre('ametller', 12, -14);
  arbre('ametller', 18, 20);
  arbre('ametller', -24, 20);
  arbre('taronger', -56, 42);
}

function garrotxa({ L, w, H, P, box, cyl, wall, post, prop, coins, line, van, bloc, totem }: Eines) {
  const g = (x: number, z: number) => P(x, H(x, z), z);
  // ---------- the bridge: a road that goes up and down, its parapets and the tower
  {
    const top = (x: number) => PONT.y + PONT.alt * (Math.cos((Math.PI * x) / PONT.half) * 0.5 + 0.5);
    prop('pont', PONT.x, PONT.z, 0, 1, PONT.y);
    const n = 34;
    for (let i = 0; i < n; i++) {
      const x = -PONT.half + (i + 0.5) * ((2 * PONT.half) / n);
      box(PONT.x + x, top(x), PONT.z, 1.02, 4.6, 'res', { th: 0.7, oneWay: false });
      if (i % 4 === 0) for (const s of [-1, 1]) wall(PONT.x + x + 1.5, PONT.z + s * 2.12, top(x) - 1, top(x + 1.5) + 0.8, 2, 0.2, { surf: 'pedra', thin: true });
    }
    for (const s of [-1, 1]) wall(PONT.x + PONT.torre, PONT.z + s * 1.98, top(PONT.torre) - 0.5, top(PONT.torre) + 4.2, 1.3, 0.49, { surf: 'pedra' });
    wall(PONT.x + PONT.torre, PONT.z, top(PONT.torre) + 4.1, top(PONT.torre) + 6.5, 1.3, 2.47, { surf: 'pedra', thin: true });
    for (let x = -14; x <= 14; x += 4) coins(P(PONT.x + x, top(x) + 0.7, PONT.z));
  }
  // ---------- village at the foot of the cliff
  van('garrotxa', 'La Garrotxa', -127, -41, 0.9);
  L.stops.at(-1)!.mira = { x: CINGLE.x, z: CINGLE.z };
  for (const [x, z, a] of [[-142.5, -43, 1.2], [-133, -28, Math.PI]] as const) {
    prop('banc', x, z, a);
    wall(x, z, H(x, z), H(x, z) + 0.5, 0.85, 0.28, { yaw: a });
  }
  for (const [x, z] of [[-122, -33.5], [-141, -30], [-147, -48]] as const) {
    prop('fanal', x, z, 0.5);
    post(x, z, H(x, z), H(x, z) + 2.2, 0.12);
  }
  // ---------- the cliff
  {
    const { x, z, y, dalt } = CINGLE;
    prop('castellfollit', x, z, 0, 1, y);
    wall(x, z, y - 3, dalt, 14.95, 3.95, { surf: 'pedra' });
    wall(x - 5.1, z - 1.65, dalt, dalt + 4.8, 8.95, 2.0, { surf: 'pedra' });
    wall(x + 5.2, z - 1.7, dalt, dalt + 7, 1.3, 1.5, { surf: 'pedra' });
    wall(x + 10.8, z - 3.45, dalt, dalt + 0.95, 3.6, 0.08, { thin: true });
    // three jets of air from ledge to ledge
    const vent = (vx: number, vy: number, vz: number, up: number) => {
      const s = w.add(makeSolid({ shape: 'cyl', x: vx, z: vz, y0: vy - 0.2, y1: vy + 0.1, hw: 0.95, hd: 0.95, bounce: up, surf: 'pedra', oneWay: true, thin: true, tag: 'vent' }));
      L.vents.push(s);
      prop('bufador', vx, vz, vx, 1, vy);
      coins(P(vx, vy + 1.6, vz), P(vx, vy + 3.1, vz));
      L.clar.push({ x: vx, z: vz, r: 2.6 });
    };
    vent(-130, y, -58.4, 5.6);
    box(-126, 9.6, -60.4, 4.6, 3.4, 'pedra', { th: 0.9, oneWay: false });
    vent(-124.9, 9.6, -60.4, 5.4);
    box(-121, 13.4, -60.8, 4.4, 3.4, 'pedra', { th: 0.9, oneWay: false });
    vent(-120.3, 13.4, -60.8, 5.2);
    L.goals.push({
      id: 'bufadors', kind: 'punt', nom: 'Dalt del cingle', zone: 'garrotxa', who: 'mir', pista: 'Posa’t als forats d’on surt l’aire i puja fins al poble',
      at: P(-122, dalt + 1, -67), route: [g(-130, -54), P(-130, y + 0.1, -58.4), P(-126.6, 9.6, -60.2), P(-124.9, 9.7, -60.4), P(-121.6, 13.4, -60.6), P(-120.3, 13.5, -60.8), P(-121, dalt, -66), P(-122, dalt, -67)],
    });
    coins(P(-118.5, dalt + 0.7, -70), P(-121, dalt + 0.7, -70.4), P(-124, dalt + 0.7, -70.4));
  }
  // ---------- basalt columns that sing, one for each note
  {
    const [cx, cz] = [-152.5, -40];
    const tiles = Array.from({ length: 8 }, (_, i) => {
      const a = -1.45 + i * 0.415;
      const [x, z] = [cx + Math.sin(a) * 6.2, cz - Math.cos(a) * 6.2];
      // over the ground also where the hill climbs under its edge
      const vora = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => H(x + Math.sin(k * 0.785), z + Math.cos(k * 0.785))));
      const y = Math.max(H(cx, cz) + 0.28 + i * 0.17, vora + 0.14);
      return w.add(makeSolid({ shape: 'cyl', x, z, y0: y - 3, y1: y, hw: 0.98, hd: 0.98, surf: 'pedra', tag: 'nota' }));
    });
    L.goals.push({ id: 'melodia', kind: 'melodia', nom: 'Les pedres que canten', zone: 'garrotxa', who: 'tots', pista: 'Trepitja les columnes de basalt que brillen i sonarà una cançó', at: P(cx, H(cx, cz), cz), tiles, route: [] });
    L.clar.push({ x: cx, z: cz, r: 8.5 });
  }
  // ---------- the volcano and its chapel
  {
    const { x, z, fons } = VOLCA;
    prop('ermita', x, z - 4, 0, 1, fons);
    wall(x, z - 4.2, fons - 1, fons + 3.1, 1.75, 2.5, { surf: 'pedra' });
    post(x, z - 6.9, fons - 1, fons + 2.3, 1.4, false);
    L.goals.push({
      id: 'volca', kind: 'punt', nom: 'Dins del volcà', zone: 'garrotxa', who: 'tots', pista: 'Puja pel camí del volcà i baixa fins a l’ermita',
      at: P(x + 4.6, fons + 1, z - 2), route: [g(-160, -18), g(-163, -28), g(-166, -37), g(-173, -40), g(-181, -41), g(-188, -43.5), g(-188.5, -48), g(-188, -57), P(x + 3.4, fons, z + 3), P(x + 4.6, fons, z - 2)],
    });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.28 + 0.4;
      const [qx, qz] = [x + Math.sin(a) * 7.4, z + Math.cos(a) * 7.4];
      coins(P(qx, H(qx, qz) + 0.7, qz));
    }
  }
  // ---------- beech wood: piles of leaves, some with a hedgehog inside
  {
    const piles = ([[-157, -12], [-163, -21.5], [-168.5, -9.5], [-172, -19.5], [-176.5, -8.5], [-181, -20], [-186, -8], [-190.5, -19.5], [-195, -11]] as const).map(([x, z]) => g(x, z));
    for (const p of piles) L.coses.push({ que: 'munt', ...p, yaw: p.x });
    L.goals.push({ id: 'fulles', kind: 'fulles', piles, n: 5, nom: 'Els eriçons de la fageda', zone: 'garrotxa', who: 'mar', pista: 'Remena els munts de fulles i troba cinc eriçons', at: g(-152, -17), route: [] });
    L.goals.push({ id: 'quizGarrotxa', kind: 'quiz', nom: 'Preguntes de volcans', zone: 'garrotxa', who: 'tots', pista: 'Parla amb el tòtem del poble', at: g(-144, -35.5), yaw: 1, route: [] });
    totem(-144, -35.5);
  }
  // ---------- balloons
  {
    const b = P(GLOBUS.x, GLOBUS.y, GLOBUS.z);
    L.fira.globus = b;
    const portes = ([[-206, 15, -40], [-196, 24, -62], [-176, 31, -74], [-152, 30, -78], [-136, 27, -56], [-128, 21, -34], [-144, 17, -14], [-166, 20, 0], [-190, 18, 2], [-208, 13, -8]] as const).map(([x, y, z]) => P(x, y, z));
    L.goals.push({ id: 'globus', kind: 'vol', portes, or: 62, plata: 85, nom: 'El vol en globus', zone: 'garrotxa', who: 'tots', pista: 'Puja al globus i passa per les anelles', at: P(b.x + 4.4, b.y, b.z + 1), route: [] });
    L.clar.push({ x: b.x, z: b.z, r: 8 });
  }
  L.friends.push({ id: 'senglar', nom: 'el Senglar', x: -212, y: H(-212, -48), z: -48, yaw: 0.9, zone: 'garrotxa', route: [g(-212, -24), g(-212, -47)] });
  bloc(-148, -27, 'llumetes');
  bloc(-201, -24, 'bombolles');
  line(-145, -26, -160, -17, 5);
  line(-170, -14.6, -198, -17, 7);
  line(-131, -12, -136, 12, 6);
  cyl(-137.5, H(-137.5, -47) + 0.5, -47, 0.9, 'pedra', { th: 1.5, oneWay: false });
}

function barcelona({ L, H, P, wall, post, prop, coins, line, van, bloc, totem }: Eines) {
  const g = (x: number, z: number) => P(x, H(x, z), z);
  const { x: cx, z: cz, y } = PLACA_BCN;
  van('barcelona', 'Barcelona', cx + 10.5, cz - 6, -0.6);
  L.stops.at(-1)!.mira = { x: -160, z: 18 };
  // the magic fountain
  L.coses.push({ que: 'font', x: cx, y, z: cz, yaw: 0 });
  post(cx, cz, y - 0.5, y + 0.5, 4.3, false);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.28;
    coins(P(cx + Math.sin(a) * 6.6, y + 0.7, cz + Math.cos(a) * 6.6));
  }
  for (const [x, z] of [[cx - 9, cz - 9], [cx + 9.5, cz + 8.5], [cx - 9, cz + 9]] as const) {
    prop('fanal', x, z, Math.atan2(cx - x, cz - z));
    post(x, z, y, y + 2.2, 0.12);
  }
  // the temple
  prop('temple', -166, 12, 0, 1, 3.55);
  wall(-166, 9.8, 2.5, 9.6, 4.85, 3.75, { surf: 'pedra' });
  wall(-166, 14.1, 2.5, 12, 5.5, 1.3, { surf: 'pedra' });
  // houses of the avenue, fronts on both sides
  for (const [m, x, z, yaw] of [['casabcn1', -157.5, 50.5, Math.PI], ['casabcn2', -164.3, 50.6, Math.PI], ['casabcn1', -171.2, 51, Math.PI], ['casabcn2', -178.2, 52, Math.PI], ['casabcn2', -180, 21.5, 0], ['casabcn1', -187, 23, 0]] as const) {
    const k = Math.min(...[-3, 3].flatMap((a) => [-2.5, 2.5].map((b) => H(x + a, z + b))));
    prop(m, x, z, yaw, 1, k);
    wall(x, z, k - 1, k + 9, 3.2, 2.5, { surf: 'pedra' });
  }
  for (const x of [-158, -170, -182]) for (const z of [30.6, 42.6]) L.coses.push({ que: 'taronger', x, y: H(x, z), z, yaw: x + z, solid: post(x, z, H(x, z), H(x, z) + 2.4, 0.22) });
  line(-155, 35, -198, 40, 11);
  // the park: the salamander and the wavy bench over the sea
  prop('drac', -126.5, 66, Math.PI, 1, 4.6);
  post(-126.5, 66, 3.5, 5.0, 1.5, false);
  post(-126.5, 66, 5, 5.8, 0.6, false);
  prop('banc_trencadis', -126.5, 73, Math.PI, 1, H(-126.5, 72));
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.34;
    const [x, z] = [-126.5 - Math.sin(a) * 3.3, 70.1 + Math.cos(a) * 3.3];
    wall(x, z, H(x, z) - 0.5, H(x, z) + 0.5, 0.6, 0.45, { yaw: -a, surf: 'pedra' });
  }
  L.friends.push({ id: 'colom', nom: 'el Colom', x: -133.5, y: H(-133.5, 74), z: 74, yaw: 2.6, zone: 'barcelona', route: [g(-137, 46), g(-131, 55), g(-131.5, 62), g(-133.5, 73)] });
  // football beside the beach
  {
    const [px, pz] = [-182, 78];
    prop('porteria', px, pz, Math.PI, 1, H(px, pz));
    for (const s of [-1, 1]) wall(px + s * 2.5, pz + 0.75, H(px, pz) - 0.5, H(px, pz) + 2.1, 0.09, 0.8, { thin: true });
    wall(px, pz + 1.6, H(px, pz) - 0.5, H(px, pz) + 1.2, 2.5, 0.12, { thin: true });
    L.goals.push({ id: 'gols', kind: 'gols', pilota: g(px, 68.4), porta: g(px, pz), n: 5, nom: 'La tanda de penals', zone: 'barcelona', who: 'tots', pista: 'Apunta, carrega el xut i marca cinc gols', at: g(px, 66.6), route: [] });
    L.clar.push({ x: px, z: 72, r: 9 });
  }
  L.goals.push({ id: 'quizBarcelona', kind: 'quiz', nom: 'Preguntes de ciutat', zone: 'barcelona', who: 'tots', pista: 'Parla amb el tòtem de la plaça de la font', at: g(-151.5, 42), yaw: 1.9, route: [] });
  totem(-151.5, 42);
  bloc(-149, 27, 'sabates');
  bloc(-174, 33, 'llumetes');
  L.clar.push({ x: cx, z: cz, r: 15 }, { x: -126.5, z: 68, r: 8 });
}

function fira({ L, w, H, P, box, wall, post, prop, coins }: Eines) {
  const { y } = FIRA;
  // the wheel
  const roda = (L.fira.roda = P(-223, y, 57));
  prop('roda', roda.x, roda.z, 0, 1, y);
  for (const a of [-1, 1]) for (const b of [-1, 1]) wall(roda.x + a * 4.3, roda.z + b * 2.55, y - 0.5, y + 1.6, 0.6, 0.5);
  box(roda.x, y + 0.56, roda.z + 0.2, 4.4, 2.6, 'res', { th: 1, oneWay: false });
  box(roda.x, y + 0.28, roda.z + 1.9, 2.6, 0.9, 'res', { th: 1, oneWay: false });
  // the merry-go-round turns by itself: its floor can be stepped on, its middle cannot
  const c = (L.fira.carrusel = P(-203, y, 55));
  w.add(makeSolid({ shape: 'cyl', x: c.x, z: c.z, y0: y - 0.5, y1: y + 0.5, hw: 4.5, hd: 4.5, surf: 'fusta' }));
  post(c.x, c.z, y, y + 4, 1.15, false);
  post(c.x + Math.cos(1.1) * 6, c.z - Math.sin(1.1) * 6, y, y + 3.6, 0.16);
  // station of the roller coaster, and the feet of its track
  prop('estacio_rus', -206, 26.5, 0, 1, y);
  box(-203.65, y + 0.7, 26.5, 2.5, 8, 'res', { th: 1, oneWay: false });
  for (let k = 0; k < 3; k++) box(-202.2 + k * 0.42, y + 0.52 - k * 0.18, 26.5, 0.5, 2.4, 'res', { th: 1, oneWay: false });
  for (const a of [-207.7, -202.7]) for (const b of [22.9, 30.1]) post(a, b, y, y + 3.9, 0.14);
  const r = new Rails();
  for (let s = 9; s < r.len - 10; s += 6) {
    const q = r.at(s);
    if (q.y - H(q.x, q.z) > 2.6) post(q.x, q.z, H(q.x, q.z), q.y - 0.4, 0.2);
  }
  for (let s = 0; s < r.len; s += 5) L.clar.push({ ...r.at(s), r: 3.6 });
  L.goals.push(
    { id: 'russa', kind: 'russa', nom: 'La muntanya russa', zone: 'barcelona', who: 'tots', pista: 'Inclina’t i aixeca els braços per agafar les espurnes', at: P(-203.4, y + 0.7, 26.5), route: [P(-199.5, H(-199.5, 26.5), 26.5), P(-203.4, y + 0.7, 26.5)] },
    { id: 'cavallets', kind: 'cavallets', n: 5, nom: 'L’anella d’or', zone: 'barcelona', who: 'mar', pista: 'Puja als cavallets i agafa l’anella quan hi passis', at: P(-197.6, y, 52.6), route: [] },
    { id: 'equilibri', kind: 'equilibri', taula: P(-193.5, H(-193.5, 47.5), 47.5), nom: 'La bola tramposa', zone: 'barcelona', who: 'tots', pista: 'Inclina el tauler i porta la bola fins a la meta sense que caigui', at: P(-193.5, H(-193.5, 45), 45), route: [] },
  );
  wall(-193.5, 47.5, y - 1, y + 0.9, 1.5, 1.1, {});
  prop('quiosc', -213.5, 47, 2.6, 1, y);
  wall(-213.5, 47, y, y + 2.6, 1.35, 0.95, { yaw: 2.6 });
  for (const [x, z] of [[-198, 44.6], [-217, 41], [-210, 62], [-196, 34]] as const) {
    prop('fanal', x, z, 1);
    post(x, z, H(x, z), H(x, z) + 2.2, 0.12);
  }
  for (let i = 0; i < 8; i++) coins(P(-200 - i * 2.4, y + 0.7, 41 + Math.sin(i) * 1.6));
  L.clar.push({ x: -210, z: 46, r: 9 }, { ...roda, r: 11 }, { ...c, r: 8 }, { x: -193.5, z: 46, r: 5 });
}

/** Beeches, orange leaves, pines over the city. Same rules as the other trees. */
export function boscPonent(L: Layout, terrain: Terrain, w: PhysicsWorld, prop: Eines['prop'], post: Eines['post']) {
  const r = rng(1714);
  const keep = ocupat(L);
  const H = (x: number, z: number) => terrain.heightAt(x, z);
  let faigs = 0;
  let n = 0;
  for (let i = 0; i < 5200 && n < 290; i++) {
    const x = -242 + r() * 132;
    const z = -112 + r() * 192;
    // half of them fall in the beech wood
    const dins = i % 2 === 0;
    const [px, pz] = dins ? [-148 - r() * 60, -30 + r() * 26] : [x, z];
    const h = H(px, pz);
    const zone = zoneAt(px, pz);
    if (h < 2.6 || hyp(H(px + 1, pz) - H(px - 1, pz), H(px, pz + 1) - H(px, pz - 1)) / 2 > 0.75) continue;
    const p = nearestPath(px, pz);
    if (p.d < p.w + 1.6 || keep.some((k) => (k.x - px) ** 2 + (k.z - pz) ** 2 < k.r * k.r)) continue;
    if (w.query(px, pz, 1.5).some((s) => (s.x - px) ** 2 + (s.z - pz) ** 2 < (Math.max(s.hw, s.hd) + (dins ? 2.3 : 2)) ** 2)) continue;
    // the crater stays a meadow
    if (hyp(px - VOLCA.x, pz - VOLCA.z) < 15) continue;
    const s = 0.8 + r() * 0.5;
    const yaw = r() * 6.28;
    const k = r();
    if (zone === 'garrotxa') {
      if (dins || k < 0.3) {
        if (faigs++ > 120) continue;
        prop('faig', px, pz, yaw, s);
        post(px, pz, h, h + 4.4 * s, 0.24 * s);
      } else if (k < 0.55) {
        prop('pi', px, pz, yaw, s);
        post(px, pz, h, h + 4 * s, 0.26 * s);
      } else if (k < 0.75) {
        prop('arbre', px, pz, yaw, s);
        post(px, pz, h, h + 3 * s, 0.24 * s);
      } else if (k < 0.9) prop('arbust', px, pz, yaw, s);
      else {
        prop('roca2', px, pz, yaw, s);
        post(px, pz, h - 1, h + 0.75 * s, 0.85 * s, false);
      }
    } else if (!dins) {
      if ((z > 64 && k < 0.7) || (z > 8 && k < 0.34)) {
        prop('palmera', px, pz, yaw, s);
        post(px, pz, h, h + 4.4 * s, 0.28 * s);
      } else if (k < (z > 8 ? 0.4 : 0.45)) {
        // stone pines only at the edge of the wood; inside the city, gardens
        prop(z > 8 ? 'ametller' : 'pi', px, pz, yaw, s);
        post(px, pz, h, h + 3.4 * s, 0.26 * s);
      } else if (k < 0.62) {
        prop('arbre', px, pz, yaw, s);
        post(px, pz, h, h + 3 * s, 0.24 * s);
      } else prop('arbust', px, pz, yaw, s);
    } else continue;
    n++;
  }
}
