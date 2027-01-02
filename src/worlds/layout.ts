/**
 * The whole map as data: solids, props, coins, friends and challenges.
 * No rendering here, so that the tests can load it in Node.
 */
import { rng, hyp } from '../engine/math.ts';
import { makeSolid, type PhysicsWorld, type Solid, type Surface } from '../engine/physics.ts';
import type { Sis } from '../entities/control.ts';
import type { Point } from '../entities/pilot.ts';
import { PISTES, Road, type PistaDef } from './roads.ts';
import type { Estil } from '../entities/esqui.ts';
import { andorra, ESQUI, PISTES_NEU, TRINEU, type Pista } from './pistes.ts';
import type { Regata } from '../entities/aigua.ts';
import type { Nau } from '../entities/aeri.ts';
import type { Dolc } from '../entities/caramels.ts';
import type { Prova } from '../entities/fons.ts';
import { dolcos } from './dolcos.ts';
import type { Amarra } from '../entities/mar.ts';
import { COBERTA, FORATS, type Forat } from '../entities/golf.ts';
import { SECRETS } from '../entities/secretsdades.ts';
import type { Tram } from './cable.ts';
import { SALT } from './layoutaeri.ts';
import { acampada, escola } from './layoutacampada.ts';
import { boscGirona, llunyPonent } from './layoutgirona.ts';
import { boscPonent, ponent } from './layoutponent.ts';
import { nearestPath, zoneAt, type Terrain, type Zone } from './terrain.ts';

export type Look = 'fusta' | 'illa' | 'nuvol' | 'pedra' | 'joc' | 'sorra' | 'engranatge' | 'grao' | 'res';
export interface Block { solid: Solid; look: Look; yaw: number; color: string }
export interface Prop { a: string; x: number; y: number; z: number; yaw: number; s: number }
export interface Motion {
  solid: Solid;
  kind: 'bob' | 'line' | 'spin';
  a: Point;
  b: Point;
  period: number;
  phase: number;
}
export type Who = Sis | 'tots';
interface GoalBase { id: string; nom: string; zone: Zone; who: Who; pista: string; at: Point; route: Point[] }
export type Goal = GoalBase &
  (
    | { kind: 'punt' }
    | { kind: 'monedes'; n: number }
    /** munta: on horseback or by bike */
    | { kind: 'cursa'; yaw: number; rings: Point[]; or: number; plata: number; munta?: 'cavall' | 'bici' }
    | { kind: 'simon' | 'formes' | 'ordre' | 'llums'; tiles: Solid[]; r: number }
    | { kind: 'caixes'; crates: Solid[]; plates: Point[]; box: [number, number, number, number]; reset: Point }
    | { kind: 'flors'; flowers: Point[] }
    | { kind: 'germanes'; plates: [Point, Point] }
    | { kind: 'quiz'; yaw: number }
    | { kind: 'arc'; need: number }
    /** down the snow */
    | { kind: 'baixada'; estil: Estil; baixa: Pista; or: number; plata: number }
    /** a snowman out of three balls that wait at these points */
    | { kind: 'ninot'; r: number; boles: Point[] }
    /** snowballs at the faces behind the walls */
    | { kind: 'boles'; yaw: number; dianes: Point[] }
    /** on the water, with a board or with the boat */
    | { kind: 'aigua'; que: Regata; amarra: Amarra; punts: { x: number; z: number }[]; or: number; plata: number }
    /** a sand castle of n towers; aigua: where the bucket is filled */
    | { kind: 'torres'; n: number; aigua: Point }
    /** minigolf: or and plata are strokes */
    | { kind: 'golf'; forats: Forat[]; or: number; plata: number }
    /** a panel with a table game: things that are seen (model, x, y, z, yaw, scale) and how close to be */
    | { kind: 'taula'; que: 'memory' | 'fitxes' | 'acudits' | 'busca' | 'piano' | 'ritmes' | 'estrelles' | 'pintura'; coses: [string, number, number, number, number, number][]; r: number }
    /** columns that sing: step on them in the order of the tune */
    | { kind: 'melodia'; tiles: Solid[] }
    /** the same on stairs: two steps for each note */
    | { kind: 'escala'; steps: Solid[] }
    /** vegetables that drink water from the well */
    | { kind: 'hort'; plots: Point[]; aigua: Point }
    /** hens that run away: to their house, inside a circle */
    | { kind: 'gallines'; hens: Point[]; casa: Point; mig: Point; r: number }
    /** under the sea */
    | { kind: 'busseig'; que: Prova; or: number; plata: number }
    /** hedgehogs under some of the piles of leaves */
    | { kind: 'fulles'; piles: Point[]; n: number }
    /** in the balloon, through the hoops */
    | { kind: 'vol'; portes: Point[]; or: number; plata: number }
    /** roller coaster and merry-go-round of the fair */
    | { kind: 'russa' }
    | { kind: 'cavallets'; n: number }
    /** shots at goal, with somebody who stops them */
    | { kind: 'gols'; pilota: Point; porta: Point; n: number }
    /** a ball on a board that tilts */
    | { kind: 'equilibri'; taula: Point }
    /** the amusement park: bumper cars on their floor, and the plane around its tower */
    | { kind: 'xoc'; terra: Point }
    | { kind: 'avio'; torre: Point }
    /** the adventure park: a long zip line with stars, and a rope to cross without falling */
    | { kind: 'tirolina'; a: Point; b: Point }
    | { kind: 'corda'; a: Point; b: Point }
    /** signs with something to look at closely */
    | { kind: 'explora'; llocs: (Point & { nom: string; text: string })[] }
    /** flying: hoops for the plane, parcels for the helicopter, stars and a target for the wing. or and plata: seconds, or stars */
    | { kind: 'aeri'; que: Nau; base: Point; yaw: number; punts: (Point & { nom: string })[]; termiques: { x: number; z: number }[]; fi?: Point; or: number; plata: number }
    /** camping: wood for the fire and marshmallows, the sky of summer, and a night in the tent */
    | { kind: 'foguera'; foc: Point; branques: Point[]; seients: [Point, Point] }
    | { kind: 'estels'; manta: Point }
    | { kind: 'tenda'; tenda: Point }
    /** at school with the friends: hide and seek, the long rope and hopscotch. files: its rows, d: half the distance between the two squares of a double one */
    | { kind: 'amagar'; compta: Point; llocs: Point[]; or: number; plata: number }
    | { kind: 'comba'; a: Point; b: Point }
    | { kind: 'xarranca'; files: (Point & { d: number })[] }
    | { kind: 'kart'; road: Road; def: PistaDef }
  );
export interface Friend { id: string; nom: string; x: number; y: number; z: number; yaw: number; zone: Zone; route: Point[] }
/** Somewhere to appear: beside a van or beside a circuit. */
export interface Parada { id: string; nom: string; x: number; y: number; z: number; yaw: number; out: Point }
/** mira: what should be in sight on arrival */
export interface Stop extends Parada { zone: Zone; mira?: { x: number; z: number } }
/** House that can be entered: seen from the front, without its roof, while somebody is in. */
export interface Casa { nom: string; /** its pieces: name, name_tapa, name_dins, name_porta; and where they stand */ model: string; x: number; z: number; x0: number; x1: number; z0: number; z1: number; y0: number; y1: number; porta: Point }
/** Things to play with that are not a challenge: swings, piles of leaves, trees to shake… */
/** Roof with four slopes, in strips: its eaves at y, falling s metres every metre from the ridge. */
export function teulada(wall: (x: number, z: number, y0: number, y1: number, hw: number, hd: number, o?: { sx?: number; sz?: number; surf?: 'pedra' }) => unknown, x: number, z: number, hx: number, hz: number, y: number, s: number, n = 5) {
  const k = Math.min(hx, hz);
  const [rx, rz] = [hx - k, hz - k];
  const d = k / n;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * d;
    const y1 = y + s * (k - u);
    for (const q of [-1, 1]) {
      wall(x + q * (rx + u), z, y1 - 0.5, y1, d / 2 + 0.01, rz + u, { sx: -q * s, surf: 'pedra' });
      wall(x, z + q * (rz + u), y1 - 0.5, y1, rx + u, d / 2 + 0.01, { sz: -q * s, surf: 'pedra' });
    }
  }
}
export interface Cosa { que: 'gronxador' | 'munt' | 'pilota' | 'piano' | 'taronger' | 'ametller' | 'font' | 'mirall' | 'automat' | 'lleona'; x: number; y: number; z: number; yaw: number; solid?: Solid }
export type Sorpresa = 'llumetes' | 'bombolles' | 'sabates';
export interface Layout {
  blocks: Block[];
  props: Prop[];
  motions: Motion[];
  coins: Point[];
  /** sweets that give a power */
  dolcos: Dolc[];
  goals: Goal[];
  friends: Friend[];
  stops: Stop[];
  cases: Casa[];
  /** where to ask for an ice cream */
  gelats: Point;
  /** pool to paddle in: middle, half sizes and height of the water */
  /** pools to paddle in: the water is at y */
  piscines: (Point & { hw: number; hd: number })[];
  /** open ground that trees must leave free */
  clar: { x: number; z: number; r?: number }[];
  /** places where the parents like to be found */
  papis: (Point & { yaw: number; dins: boolean })[];
  tiets: (Point & { yaw: number; dins: boolean })[];
  avis: (Point & { yaw: number; dins: boolean })[];
  /** rails where the horse and the pony wait */
  quadres: (Point & { yaw: number })[];
  /** rails with the two bicycles */
  bicis: (Point & { yaw: number })[];
  /** zip lines that are always open: from deck to deck */
  cables: Tram[];
  /** chairlift: from the village to the top */
  telecadira: { a: Point; b: Point; pilones: Point[] };
  /** boards and boat to go around */
  amarres: Amarra[];
  hooks: Point[];
  bouncers: Solid[];
  /** surprise blocks: hit them from below or dive onto them */
  blocs: { solid: Solid; que: Sorpresa }[];
  /** holes in the rock where the air comes out */
  vents: Solid[];
  coses: Cosa[];
  /** where the rides of the fair stand, and the field where the balloon lands */
  fira: { roda: Point; carrusel: Point; globus: Point };
  roads: Road[];
  /** karts parked for driving around */
  karts: (Point & { yaw: number })[];
  spawn: Point;
}

const P = (x: number, y: number, z: number): Point => ({ x, y, z });

export function buildLayout(terrain: Terrain, w: PhysicsWorld): Layout {
  const L: Layout = { blocks: [], props: [], motions: [], coins: [], dolcos: [], goals: [], friends: [], stops: [], cases: [], gelats: P(0, 0, 0), piscines: [], clar: [], papis: [], tiets: [], avis: [], quadres: [], bicis: [], cables: [], telecadira: { a: P(0, 0, 0), b: P(0, 0, 0), pilones: [] }, amarres: [], hooks: [], bouncers: [], vents: [], coses: [], fira: { roda: P(0, 0, 0), carrusel: P(0, 0, 0), globus: P(0, 0, 0) }, blocs: [], roads: [], karts: [], spawn: P(0, 4, 8.5) };
  const H = (x: number, z: number) => terrain.heightAt(x, z);

  // ---------- helpers
  const box = (x: number, y: number, z: number, sx: number, sz: number, look: Look, o: Partial<Solid> & { yaw?: number; th?: number; color?: string } = {}) => {
    const { yaw = 0, th = 0.5, color = '#ffffff', ...rest } = o;
    const surf: Surface = look === 'fusta' ? 'fusta' : look === 'nuvol' ? 'nuvol' : look === 'sorra' ? 'sorra' : 'pedra';
    const solid = w.add(makeSolid({ x, z, y1: y, y0: y - th, hw: sx / 2, hd: sz / 2, surf, oneWay: th <= 0.7, thin: th <= 0.7, ...rest }, yaw));
    L.blocks.push({ solid, look, yaw, color });
    return solid;
  };
  const cyl = (x: number, y: number, z: number, r: number, look: Look, o: Partial<Solid> & { th?: number; color?: string } = {}) => {
    const { th = 0.6, color = '#ffffff', ...rest } = o;
    const surf: Surface = look === 'nuvol' ? 'nuvol' : look === 'illa' ? 'herba' : look === 'engranatge' ? 'metall' : 'pedra';
    const solid = w.add(makeSolid({ shape: 'cyl', x, z, y1: y, y0: y - th, hw: r, hd: r, surf, oneWay: th <= 0.7, thin: th <= 0.7, ...rest }));
    L.blocks.push({ solid, look, yaw: 0, color });
    return solid;
  };
  const wall = (x: number, z: number, y0: number, y1: number, hw: number, hd: number, o: Partial<Solid> & { yaw?: number } = {}) => {
    const { yaw = 0, ...rest } = o;
    return w.add(makeSolid({ x, z, y0, y1, hw, hd, surf: 'fusta', ...rest }, yaw));
  };
  const post = (x: number, z: number, y0: number, y1: number, r: number, thin = true) => w.add(makeSolid({ shape: 'cyl', x, z, y0, y1, hw: r, hd: r, thin }));
  const prop = (a: string, x: number, z: number, yaw = 0, s = 1, y = H(x, z)) => L.props.push({ a, x, y, z, yaw, s });
  const coins = (...pts: Point[]) => L.coins.push(...pts);
  const line = (x0: number, z0: number, x1: number, z1: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1);
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      coins(P(x, w.support(x, z, 99).y + 0.7, z));
    }
  };
  const mushroom = (x: number, z: number, up: number, s = 1, y = H(x, z)) => {
    const solid = w.add(makeSolid({ shape: 'cyl', x, z, y0: y, y1: y + 1.05 * s, hw: 0.95 * s, hd: 0.95 * s, bounce: up, surf: 'nuvol', oneWay: true, thin: true, tag: 'bolet' }));
    L.bouncers.push(solid);
    return solid;
  };
  const van = (id: string, nom: string, x: number, z: number, yaw: number, y = H(x, z), zone = zoneAt(x, z)) => {
    wall(x, z, y, y + 1.95, 0.86, 1.98, { yaw, surf: 'metall' });
    const out = P(x + Math.sin(yaw + Math.PI / 2) * 2.4, y, z + Math.cos(yaw + Math.PI / 2) * 2.4);
    L.stops.push({ id, nom, x, y, z, yaw, out, zone });
    prop('furgoneta', x, z, yaw, 1, y);
  };
  const ringTiles = (cx: number, cz: number, y: number, n: number, r: number, tag: string, start = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = start + (Math.PI * 2 * i) / n;
      return w.add(makeSolid({ shape: 'cyl', x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r, y0: y - 0.3, y1: y + 0.16, hw: 1.05, hd: 1.05, tag }));
    });
  /** Cube with a question mark, high enough to walk under it and to hit it with a jump. */
  const bloc = (x: number, z: number, que: Sorpresa, up = 2.15, y = w.support(x, z, 99).y) => {
    L.blocs.push({ solid: w.add(makeSolid({ x, z, y0: y + up, y1: y + up + 1, hw: 0.5, hd: 0.5, thin: true, tag: 'bloc', surf: 'fusta' })), que });
  };
  const totem = (x: number, z: number, y = H(x, z)) => post(x, z, y, y + 2.6, 0.75);

  // =============================================================== PLAÇA
  w.add(makeSolid({ shape: 'cyl', x: 0, z: 0, y0: 4, y1: 4.72, hw: 2.7, hd: 2.7 }));
  post(0, 0, 4, 6.4, 0.5);
  post(0, 0, 5.4, 5.86, 1.2, false);
  prop('font', 0, 0, 0, 1, 4);
  van('placa', 'La plaça', 9.5, 6, -0.9);
  for (const [x, z, a] of [[-7, -7, 0.8], [7.5, -6.5, -0.8], [-11, -2, 1.57]] as const) {
    prop('banc', x, z, a);
    wall(x, z, 4, 4.5, 0.85, 0.28, { yaw: a });
  }
  for (const [x, z] of [[-5.5, 11], [5.5, 11], [-5, -11.5], [5, -11.5], [12.5, -4], [12.5, 4]] as const) {
    prop('fanal', x, z, Math.atan2(-x, -z));
    post(x, z, 4, 6.2, 0.12);
  }
  prop('cartell', 3.4, 13, 0.4);
  prop('cartell', -3.4, -13, 2.8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    if (i % 3 !== 0) coins(P(Math.sin(a) * 5, 4.7, Math.cos(a) * 5));
  }
  for (const [x, z] of [[-9, -6], [10, -8], [-6, 8], [7, 9]] as const) coins(P(x, 4.7, z));
  L.goals.push({
    id: 'benvinguda', kind: 'monedes', n: 10, nom: 'Benvingudes!', zone: 'placa', who: 'tots',
    pista: 'Recull 10 llumetes a la plaça', at: P(0, 5.6, 3.9), route: [],
  });
  L.goals.push({
    id: 'germanes', kind: 'germanes', nom: 'La porta de les germanes', zone: 'placa', who: 'tots',
    pista: 'Puja a una rajola i la teva germana pujarà a l’altra', at: P(-9.5, 4, 7.5),
    plates: [P(-12, 4, 5), P(-7, 4, 5)], route: [],
  });
  L.goals.push({
    id: 'arc', kind: 'arc', need: 15, nom: 'El gran arc', zone: 'placa', who: 'tots',
    pista: 'Aconseguiu 15 estrelles entre les dues i obriu la gran festa', at: P(0, 4, -8.5), route: [],
  });

  // surprise blocks, and a way through the air with a short cut for double jumps
  bloc(-3.6, 9.6, 'llumetes');
  bloc(-2.6, 9.6, 'bombolles');
  bloc(8.6, -2, 'llumetes');
  {
    const y0 = H(18, 13);
    const sky = { th: 0.6 };
    box(18, y0 + 1.3, 13, 2.8, 2.8, 'joc', { ...sky, color: '#FFD83D' });
    box(21.6, y0 + 2.5, 15.4, 2.8, 2.8, 'joc', { ...sky, color: '#49C3DC' });
    const lift = box(25, y0 + 2.7, 17.8, 3, 3, 'joc', { ...sky, color: '#FF7FB2', dynamic: true });
    L.motions.push({ solid: lift, kind: 'line', a: P(25, y0 + 0.35, 17.8), b: P(25, y0 + 6.2, 17.8), period: 9, phase: 0 });
    box(28.8, y0 + 6.2, 19.4, 3.2, 3.2, 'joc', { ...sky, color: '#8D6BE0' });
    const raft = box(29, y0 + 6.2, 23.2, 3, 3, 'joc', { ...sky, color: '#52C46A', dynamic: true });
    L.motions.push({ solid: raft, kind: 'line', a: P(29, y0 + 6.2, 23), b: P(29, y0 + 6.2, 27.6), period: 7, phase: 0.2 });
    cyl(29, y0 + 6.6, 31.8, 2.4, 'nuvol', { th: 0.6 });
    // short cut
    cyl(23.4, y0 + 4.6, 12.4, 0.95, 'nuvol', { th: 0.5 });
    cyl(26.9, y0 + 6.4, 14.4, 0.95, 'nuvol', { th: 0.5 });
    coins(P(18, y0 + 2, 13), P(21.6, y0 + 3.2, 15.4), P(23.4, y0 + 5.3, 12.4), P(26.9, y0 + 7.1, 14.4), P(28.8, y0 + 6.9, 19.4));
    bloc(28.8, 19.4, 'sabates', 2.2, y0 + 6.2);
    L.goals.push({
      id: 'cel', kind: 'punt', nom: 'El camí del cel', zone: 'placa', who: 'tots', pista: 'Puja per les plataformes que es mouen, a l’est de la plaça',
      at: P(29, y0 + 7.6, 32), route: [P(15.6, H(15.6, 11), 11), P(18, y0 + 1.3, 13), P(21.6, y0 + 2.5, 15.4), P(25, y0 + 2.4, 17.8), P(25, y0 + 6.9, 17.8), P(28.8, y0 + 6.2, 19.4), P(29, y0 + 6.2, 24.8), P(29, y0 + 6.6, 31.8)],
    });
  }

  // =============================================================== PLATJA
  line(0, 16, 0, 40, 9);
  van('platja', 'Platja de Calonge', 7, 37, -1.2);
  L.stops.at(-1)!.mira = { x: -24, z: 40 };
  // pier
  for (let i = 0; i < 9; i++) box(0, 1.05, 50 + i * 4, 3.2, 4.02, 'fusta', { th: 0.35 });
  box(0, 1.05, 87.5, 9, 7, 'fusta', { th: 0.35 });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) prop('pal', s * 1.5, 52 + i * 4, 0, 1, 1.05);
  prop('fanal', -4, 90.2, 2.4, 1, 1.05);
  prop('barca', 7.6, 84, 0.2, 1, -0.12);
  wall(7.6, 84, -1, 0.42, 0.85, 2.1, { yaw: 0.2 });
  prop('barca', -14, 66, 1.1, 1, -0.12);
  wall(-14, 66, -1, 0.42, 0.85, 2.1, { yaw: 1.1 });
  line(0, 56, 0, 82, 7);
  // treasure islet
  prop('palmera', -31.5, 93, 0.5, 1.05);
  post(-31.5, 93, 0, 5, 0.3);
  prop('roca1', -27, 95, 1, 0.8);
  const step1 = cyl(-10, 0.35, 88, 1.4, 'joc', { th: 0.5, color: '#FF7FB2', dynamic: true });
  const step2 = cyl(-16, 0.35, 90, 1.4, 'joc', { th: 0.5, color: '#FFD83D', dynamic: true });
  const step3 = cyl(-22, 0.35, 91, 1.4, 'joc', { th: 0.5, color: '#49C3DC', dynamic: true });
  [step1, step2, step3].forEach((s, i) => L.motions.push({ solid: s, kind: 'bob', a: P(s.x, 0.35, s.z), b: P(0, 0.12, 0), period: 3, phase: i * 0.3 }));
  L.goals.push({
    id: 'tresor', kind: 'punt', nom: 'L’illa del tresor', zone: 'platja', who: 'tots', pista: 'Salta pels flotadors o ves-hi nedant',
    at: P(-29, H(-29, 90) + 1, 90), route: [P(0, 1.05, 56), P(0, 1.05, 86), P(-3.8, 1.05, 87.5), P(-10, 0.35, 88), P(-16, 0.35, 90), P(-22, 0.35, 91), P(-29, H(-29, 90), 90)],
  });
  // buoy race
  const buoys: [number, number][] = [[7, 90], [12.5, 91.5], [18, 90], [23.5, 92], [29, 89.5], [34, 85.5], [36, 79.5], [33.5, 73.5], [30, 68]];
  const cols = ['#FF7FB2', '#FFD83D', '#49C3DC', '#8D6BE0', '#52C46A'];
  buoys.forEach(([x, z], i) => {
    const s = cyl(x, 0.45, z, 1.45, 'joc', { th: 0.5, color: cols[i % 5]!, dynamic: true });
    L.motions.push({ solid: s, kind: 'bob', a: P(x, 0.45, z), b: P(0, 0.14, 0), period: 2.6, phase: i * 0.21 });
  });
  L.goals.push({
    id: 'boies', kind: 'cursa', nom: 'La cursa de les boies', zone: 'platja', who: 'mir', pista: 'Al final del moll, salta de boia en boia',
    at: P(2.6, 1.05, 87.5), yaw: Math.PI / 2, rings: [...buoys.map(([x, z]) => P(x, 1.75, z)), P(28, 1.6, 57)], or: 17, plata: 26,
    route: [P(2.6, 1.05, 87.5), P(4.2, 1.05, 89), ...buoys.map(([x, z]) => P(x, 0.45, z)), P(28, H(28, 57), 57)],
  });
  const sandRings: [number, number][] = [[-14, 50], [-24, 53], [-34, 50], [-37, 42], [-30, 33], [-18, 34], [-9, 40]];
  L.goals.push({
    id: 'sorra', kind: 'cursa', nom: 'La cursa de la sorra', zone: 'platja', who: 'mar', pista: 'Segueix les anelles per la platja',
    at: P(-6, H(-6, 47), 47), yaw: -Math.PI / 2, rings: [...sandRings.map(([x, z]) => P(x, H(x, z) + 1.3, z)), P(-3, H(-3, 45) + 1.3, 45)], or: 21, plata: 32,
    route: [[-6, 47] as [number, number], ...sandRings, [-3, 45] as [number, number]].map(([x, z]) => P(x, H(x, z), z)),
  });
  // sand castle sequence and shapes
  prop('castell', -26, 43, 0, 1.25, 1.6);
  post(-26, 43, 1.6, 4, 1.45, false);
  L.goals.push({
    id: 'castell', kind: 'simon', nom: 'La música del castell', zone: 'platja', who: 'mar', pista: 'Mira els colors i repeteix-los trepitjant',
    at: P(-26, 1.6, 43), r: 4.6, tiles: ringTiles(-26, 43, 1.6, 4, 4.6, 'simon', Math.PI / 4), route: [],
  });
  L.goals.push({
    id: 'formes', kind: 'formes', nom: 'Les formes de la sorra', zone: 'platja', who: 'mar', pista: 'Trepitja la forma que surt al cartell',
    at: P(25, 1.6, 43), r: 4.4, tiles: ringTiles(25, 43, 1.6, 5, 4.4, 'formes'), route: [],
  });
  L.goals.push({ id: 'quizPlatja', kind: 'quiz', nom: 'Preguntes de mar', zone: 'platja', who: 'tots', pista: 'Parla amb el tòtem de la platja', at: P(11, H(11, 45), 45), yaw: 0.3, route: [] });
  totem(11, 45);
  // paddle boards and the boat
  const riba = (x: number, z: number) => P(x, H(x, z), z);
  L.amarres.push({ que: 'taula', at: riba(-5.5, 53.4), nau: { x: -7, z: 60.5, yaw: 0 } }, { que: 'barca', at: P(1, 1.05, 70), nau: { x: 3.7, z: 70, yaw: 0 } });
  L.goals.push(
    { id: 'aneguets', kind: 'aigua', que: 'anecs', nom: 'Els aneguets perduts', zone: 'platja', who: 'mar', pista: 'Amb la taula de rem, troba els sis aneguets', at: riba(-13, 53), amarra: { que: 'taula', at: riba(-13, 53), nau: { x: -13, z: 60.5, yaw: 0 } },
      punts: [[-20, 65], [-32, 67], [-39, 75], [-28, 79], [-17, 76], [-8, 71]].map(([x, z]) => ({ x: x!, z: z! })), or: 0, plata: 0, route: [] },
    { id: 'rem', kind: 'aigua', que: 'portes', nom: 'L’eslàlom de les boies', zone: 'platja', who: 'mir', pista: 'Amb la taula de rem, passa per totes les portes', at: riba(23, 53), amarra: { que: 'taula', at: riba(23, 53), nau: { x: 20, z: 60.5, yaw: 0 } },
      punts: [[19, 67], [12, 72], [18, 77.5], [13, 83.5], [21, 85], [27, 79.5], [21, 73.5], [24, 65.5], [15, 62.5], [7.5, 67], [11, 75.5], [19.5, 70.5], [22, 63]].map(([x, z]) => ({ x: x!, z: z! })), or: 30, plata: 42, route: [] },
    { id: 'dofins', kind: 'aigua', que: 'dofi', nom: 'Darrere el dofí', zone: 'platja', who: 'tots', pista: 'Puja a la barca al final del moll i segueix el dofí', at: P(-2.4, 1.05, 89.8), amarra: { que: 'barca', at: P(-2.4, 1.05, 89.8), nau: { x: -2.4, z: 92.9, yaw: -Math.PI / 2 } },
      punts: [[-13, 98], [-26, 103], [-40, 99], [-48, 108], [-40, 119], [-25, 125], [-10, 129], [4, 124], [1, 112], [-14, 111], [-27, 113], [-16, 104], [-4, 102]].map(([x, z]) => ({ x: x!, z: z! })), or: 26, plata: 38, route: [P(0, 1.05, 56), P(0, 1.05, 80), P(-2.4, 1.05, 89.8)] },
    { id: 'castellSorra', kind: 'torres', n: 6, nom: 'El castell de sorra', zone: 'platja', who: 'tots', pista: 'Omple la galleda i fes sis torres', at: riba(8.4, 49.8), aigua: riba(8.4, 55.2), route: [] },
  );
  // the diving school: the bay itself is far away, see fons.ts
  L.goals.push(
    { id: 'perles', kind: 'busseig', que: 'perles', nom: 'Les perles del fons', zone: 'platja', who: 'mar', pista: 'Posa’t les ulleres i les aletes i busca les cloïsses', at: riba(27, 53), or: 0, plata: 0, route: [] },
    { id: 'fotosub', kind: 'busseig', que: 'fotos', nom: 'Fotos sota l’aigua', zone: 'platja', who: 'tots', pista: 'Busseja i fes una foto de cada animal', at: riba(30, 53), or: 0, plata: 0, route: [] },
    { id: 'peixDaurat', kind: 'busseig', que: 'corrent', nom: 'Darrere el peix daurat', zone: 'platja', who: 'mir', pista: 'Busseja pels cercles de bombolles, darrere el peix daurat', at: riba(33, 53), or: 40, plata: 60, route: [] },
  );
  prop('sub_penjador', 30, 49.6, 0, 1, H(30, 49.6));
  w.add(makeSolid({ x: 30, z: 49.6, y0: H(30, 49.6) - 0.2, y1: H(30, 49.6) + 1.72, hw: 1.5, hd: 0.42, surf: 'fusta', thin: true }));
  L.clar.push({ x: 30, z: 51, r: 5 });
  L.clar.push({ x: 8.4, z: 49.8, r: 4 });
  // lighthouse
  const fx = -62;
  const fz = 60;
  prop('far', fx, fz, 0.9, 1, 3);
  post(fx, fz, 3, 3.6, 2.9, false);
  post(fx, fz, 3, 15.6, 2.2, false);
  post(fx, fz, 15.5, 16.28, 2.6, false);
  post(fx, fz, 16.2, 19.5, 1.2, false);
  const farRoute: Point[] = [P(-54, H(-54, 57), 57)];
  for (let i = 0; i < 8; i++) {
    const a = 1.75 + i * 1.02;
    const x = fx + Math.sin(a) * 3.75;
    const z = fz + Math.cos(a) * 3.75;
    const y = 4.4 + i * 1.5;
    box(x, y, z, 2.0, 1.7, 'fusta', { yaw: a, th: 0.3 });
    farRoute.push(P(x, y, z));
    coins(P(x, y + 0.7, z));
  }
  const fa = 1.75 + 7.75 * 1.02;
  farRoute.push(P(fx + Math.sin(fa) * 1.95, 16.28, fz + Math.cos(fa) * 1.95));
  L.goals.push({ id: 'far', kind: 'punt', nom: 'Dalt del far', zone: 'platja', who: 'mir', pista: 'Puja per la passarel·la del far', at: P(fx + Math.sin(fa + 0.9) * 1.95, 17.2, fz + Math.cos(fa + 0.9) * 1.95), route: farRoute });
  // minigolf over the sea, joined to the end of the pier
  box(6.1, 1.04, 95, 2.8, 11.4, 'fusta', { th: 0.35, yaw: 0.56 });
  {
    const { x, z, y, w: ww, d } = COBERTA;
    box(x, y, z, ww, d, 'fusta', { th: 0.35 });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]] as const) {
      prop('pal', x + a * (ww / 2 - 0.4), z + b * (d / 2 - 0.4), 0, 1, y);
      if (a && a + b > -2) prop('fanal', x + a * (ww / 2 - 0.7), z + b * (d / 2 - 0.7), a > 0 ? -1.57 : 1.57, 1, y);
    }
    prop('banc', 14, 119, Math.PI, 1, y);
    prop('parasol', 20.4, 117.6, 0, 1, y);
    const m = FORATS.find((f) => f.moli)!.moli!;
    wall(m.x, m.z, y, y + 3.2, 1.1, 0.65);
    for (const b of FORATS.flatMap((f) => f.bolets)) post(b.x, b.z, y, y + 0.5, 0.4);
    L.goals.push({ id: 'minigolf', kind: 'golf', forats: FORATS, nom: 'El minigolf del mar', zone: 'platja', who: 'tots', pista: 'Al final del moll, cinc forats per jugar amb el pal i la bola', at: P(9.2, 1.05, 100.4), route: [P(0, 1.05, 56), P(0, 1.05, 78), P(3, 1.05, 89.8), P(9.2, 1.05, 100.4)], or: 11, plata: 16 });
  }
  // beach decoration
  for (const [x, z, a, s] of [[-12, 40, 0, 1], [15, 53, 1, 0.95], [-42, 46, 2, 1.1], [38, 45, 3, 1], [44, 38, 1.4, 1.05], [-6, 33, 4, 0.9], [18, 34, 2, 1], [-50, 48, 5, 1]] as const) {
    prop('palmera', x, z, a, s);
    post(x, z, H(x, z), H(x, z) + 4.5, 0.28);
  }
  for (const [x, z, a] of [[-16, 45, 0.3], [18, 48, -0.4], [34, 51, 0.8], [-40, 52, -0.2]] as const) {
    prop('parasol', x, z, a);
    post(x, z, H(x, z), H(x, z) + 1.6, 0.06);
    prop('tovallola', x + 1.2, z + 0.4, a + 0.2);
  }
  prop('pilota', 14, 49, 0);
  prop('pilota', -19, 51, 1);
  for (const [x, z, s] of [[-46, 50, 1.1], [-44, 48.5, 0.7], [42, 52, 1], [47, 44, 1.2]] as const) {
    prop('roca2', x, z, x, s);
    post(x, z, H(x, z) - 1, H(x, z) + 1.1 * s, 1.0 * s, false);
  }
  L.friends.push(
    { id: 'cranc', nom: 'el Cranc', x: -47.5, z: 47, y: H(-47.5, 47), yaw: 0.5, zone: 'platja', route: [] },
    { id: 'tortuga', nom: 'la Tortuga', x: 40, z: 49.5, y: H(40, 49.5), yaw: -0.8, zone: 'platja', route: [] },
    { id: 'gavina', nom: 'la Gavina', x: 38.6, z: 87, y: 0.62, yaw: -2, zone: 'platja', route: [P(34, 0.45, 85.5), P(38.6, 0.62, 87)] },
  );
  bloc(-3, 37, 'llumetes');
  bloc(3.2, 41, 'bombolles');
  bloc(0.9, 78, 'sabates');
  const nest = cyl(38.6, 0.62, 87, 1.5, 'joc', { th: 0.6, color: '#FFFAF2', dynamic: true });
  L.motions.push({ solid: nest, kind: 'bob', a: P(38.6, 0.62, 87), b: P(0, 0.1, 0), period: 3.4, phase: 0 });

  // the sea front of Calonge: flat roofs to climb, a watchtower and an ice cream shop
  {
    const vx = -36;
    const vz = 27;
    const y = 2.6;
    prop('poble', vx, vz, 0, 1, y);
    [2.5, 3.7, 4.9].forEach((h, i) => wall(vx - 6 + i * 4, vz, y - 0.3, y + h, 2, 2.22, { surf: 'pedra' }));
    box(vx + 3.5, y + 2.67, vz + 2.6, 3, 0.85, 'res', { th: 0.1 });
    prop('torre', vx + 6.05, vz, 0.35, 1, y);
    post(vx + 6.05, vz, y - 0.3, y + 6.1, 1.95, false);
    box(vx - 9, y + 1.25, vz, 1.9, 2.4, 'joc', { th: 1.5, oneWay: false, color: '#FFD9A8' });
    box(vx - 1, y + 0.08, vz + 3.55, 20, 2.5, 'joc', { th: 0.4, color: '#E8CFA6' });
    for (const x of [vx - 8.5, vx + 7]) {
      prop('fanal', x, vz + 4.4, Math.PI, 1, y);
      post(x, vz + 4.4, y, y + 2.2, 0.12);
    }
    for (const [x, z, a] of [[-46, 36.6, 0.5], [-43, 37.4, 0.25]] as const) {
      prop('barca', x, z, a, 0.8, H(x, z) + 0.1);
      wall(x, z, H(x, z) - 0.5, H(x, z) + 0.6, 0.68, 1.65, { yaw: a });
    }
    L.gelats = P(vx - 6, y + 0.08, vz + 3.5);
    const at = (x: number, up: number, z = vz) => P(x, y + up, z);
    coins(at(vx - 9, 1.95), at(vx - 6.8, 3.2), at(vx - 5.2, 3.2), at(vx - 2, 4.4), at(vx + 2, 5.6));
    L.goals.push({
      id: 'terrats', kind: 'punt', nom: 'Els terrats de Calonge', zone: 'platja', who: 'tots', pista: 'Salta de terrat en terrat fins a dalt de la torre',
      at: at(vx + 6.05, 7.1), route: [P(-38, H(-38, 41), 41), P(vx - 6, y + 0.08, vz + 4), P(vx - 9, y + 0.08, vz + 3.6), at(vx - 9, 1.25), at(vx - 6, 2.5), at(vx - 2, 3.7), at(vx + 2, 4.9), at(vx + 6.05, 6.1)],
    });
    L.clar.push({ x: vx, z: vz + 5, r: 13 });
    L.papis.push({ x: -20, y: H(-20, 38), z: 38, yaw: 0.3, dins: false });
    L.tiets.push({ x: 10, y: H(10, 50), z: 50, yaw: 2.9, dins: false });
  }

  // =============================================================== L'AMETLLA
  {
    const hx = -60;
    const hz = 8;
    const y = 4.4;
    prop('casa', hx, hz, 0, 1, y);
    const at = (a: number, b: number) => [hx + a, hz + b] as const;
    wall(hx, hz, y - 0.3, y + 0.16, 5.2, 4, { surf: 'pedra' });
    // the brick part at the back, under its sloping roof
    wall(hx, hz - 1.95, y, y + 3.6, 4.5, 1.55, { surf: 'pedra' });
    wall(hx - 2.25, hz - 1.95, y, y + 4.5, 2.25, 1.55, { surf: 'pedra' });
    wall(hx + 0.1, hz - 1.95, y + 4.5, y + 5.06, 4.85, 1.9, { sx: -0.24, surf: 'pedra' });
    // the orange front, with the terrace on top
    wall(hx - 1.4, hz + 0.6, y, y + 4.1, 3.1, 1.03, { surf: 'pedra' });
    wall(hx - 1.4, hz + 1.56, y + 4, y + 4.5, 3.1, 0.08, { thin: true });
    wall(hx - 4.43, hz + 0.6, y + 4, y + 4.5, 0.08, 1, { thin: true });
    // the living room
    wall(hx + 3.3, hz + 1.05, y, y + 3.42, 1.6, 1.55, { surf: 'pedra' });
    teulada(wall, hx + 3.3, hz + 1.1, 1.95, 1.85, y + 3.5, 0.52);
    post(...at(3.8, 0.6), y + 3.4, y + 4.9, 0.24);
    post(...at(1.9, -1), y + 4, y + 5.3, 0.24);
    // the stairs to the door
    wall(hx + 1.02, hz + 2.08, y, y + 1.62, 0.62, 0.48, { surf: 'pedra' });
    for (let k = 0; k < 4; k++) wall(hx + 1.02, hz + 2.74 + k * 0.36, y, y + 1.395 - k * 0.32, 0.62, 0.2, { surf: 'pedra' });
    // awning and loungers by the pool, and the sail over the table at the side
    box(hx + 3.3, y + 2.62, hz + 4.2, 3, 2.7, 'res', { th: 0.12 });
    for (const a of [2, 4.6]) post(hx + a, hz + 5.35, y, y + 2.45, 0.08);
    for (const s of [-1, 1]) wall(hx + 3.3 + s * 0.68, hz + 4.1, y, y + 0.42, 0.36, 0.85, { thin: true });
    wall(hx + 6.15, hz - 1.6, y, y + 0.79, 0.43, 0.85, { thin: true });
    for (const s of [-1, 1]) post(hx + 7.5, hz - 1.6 + s * 1.5, y, y + 2.3, 0.07);
    L.coses.push({ que: 'gronxador', x: -61, y: H(-61, 21.5), z: 21.5, yaw: Math.PI });
    for (const k of [-1, 1]) for (const d of [-1, 1]) post(-61 + 1.45 * k, 21.5 + 0.9 * d, y - 0.3, y + 1.5, 0.12);
    // pool to paddle in
    const [px, pz] = [-51, 13];
    prop('piscina', px, pz, 0, 1, y);
    for (const s of [-1, 1]) {
      wall(px, pz + s * 1.4, y - 0.2, y + 0.48, 2.6, 0.2, { thin: true });
      wall(px + s * 2.4, pz, y - 0.2, y + 0.48, 0.2, 1.6, { thin: true });
    }
    L.piscines.push({ x: px, y: y + 0.36, z: pz, hw: 2.2, hd: 1.2 });
    // trampoline, almond trees in bloom and the hedge
    prop('trampoli', -65, 16.6, 0, 1, y);
    w.add(makeSolid({ shape: 'cyl', x: -65, z: 16.6, y0: y + 0.5, y1: y + 0.74, hw: 1.5, hd: 1.5, bounce: 4.4, surf: 'nuvol', oneWay: true, thin: true, tag: 'llit' }));
    coins(P(-65, y + 3.2, 16.6), P(-65, y + 4.2, 16.6), P(-65, y + 5.2, 16.6));
    for (const [x, z, s] of [[-48.6, 5.6, 1.1], [-49.5, 24, 1], [-69, 20.5, 0.95], [-43.5, 10.5, 1]] as const) {
      prop('ametller', x, z, x * 3, s, H(x, z));
      post(x, z, H(x, z), H(x, z) + 2 * s, 0.24 * s);
    }
    const hedge = (x: number, z: number, a: number) => {
      prop('bardissa', x, z, a, 1, H(x, z) - 0.05);
      wall(x, z, H(x, z) - 0.3, H(x, z) + 1.15, 1.5, 0.31, { yaw: a, surf: 'herba' });
    };
    for (let i = 0; i < 6; i++) hedge(-68.3 + i * 3, 0.4, 0);
    for (let i = 0; i < 5; i++) hedge(-70.4, 2 + i * 3, Math.PI / 2);
    van('ametlla', 'Casa a l’Ametlla', -45, 18.6, -2.2);
    L.stops.at(-1)!.mira = { x: hx, z: hz };
    coins(P(px - 1.2, y + 0.9, pz), P(px, y + 0.9, pz), P(px + 1.2, y + 0.9, pz), P(hx - 2.6, y + 4.9, hz + 0.7), P(hx - 1, y + 4.9, hz + 0.7));
    line(-16, 9, -40, 15, 6);
    const volta: [number, number][] = [[-61, 14.5], [-67.6, 11.5], [-67.6, 5], [-62, 2.5], [-51.6, 3], [-51.8, 8.4], [-54.5, 11.4], [-55.5, 16]];
    L.goals.push({
      id: 'jardi', kind: 'cursa', nom: 'La volta al jardí', zone: 'placa', who: 'mar', pista: 'Una volta al voltant de la casa de l’Ametlla',
      at: P(-53.5, y, 18), yaw: -Math.PI / 2, rings: volta.map(([x, z]) => P(x, y + 1.3, z)), or: 14, plata: 22,
      route: [[-53.5, 18] as [number, number], ...volta].map(([x, z]) => P(x, y, z)),
    });
    L.clar.push({ x: -58, z: 11, r: 16 });
    L.papis.push({ x: -61.2, y: H(-61.2, 12.8), z: 12.8, yaw: 0, dins: false });
  }

  // hidden surprises: room around them, and the big ones cannot be walked through
  for (const s of SECRETS) {
    L.clar.push({ x: s.x, z: s.z, r: s.id === 'unicorn' ? 6 : s.id === 'bolets' ? 4 : 2.6 });
    if (s.id === 'tio' || s.id === 'ieti') post(s.x, s.z, s.y, s.y + (s.id === 'tio' ? 0.9 : 2.4), s.id === 'tio' ? 0.6 : 0.65);
  }
  // =============================================================== PIRINEU
  line(-1, -16, -20, -40, 8);
  const cx = -36;
  const cz = -60;
  // the house of Llívia: open door, two floors joined by wooden stairs, and a roof to climb
  {
    const f = 9.35;
    const up = 11.55;
    for (const a of ['cabana', 'cabana_tapa', 'cabana_dins']) prop(a, cx, cz, 0, 1, 9);
    wall(cx, cz - 0.7, 8.6, f, 4.2, 2.95);
    wall(cx, cz + 3.2, 8.6, 9.34, 4.7, 1.25);
    wall(cx, cz - 3.4, 9, 14.9, 4.35, 0.14);
    for (const s of [-1, 1]) wall(cx + s * 4.1, cz - 0.7, 9, 12.8, 0.14, 2.95);
    wall(cx - 2.86, cz + 2, 9, 12.8, 1.49, 0.14);
    wall(cx + 2.27, cz + 2, 9, 12.8, 2.08, 0.14);
    wall(cx, cz + 2, 11.65, 14.9, 4.35, 0.14);
    // the roof in strips, so that it is also a ceiling that follows the slope
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const x = 0.433 + i * 0.867;
        const y1 = 15.45 - 0.495 * x;
        wall(cx + s * x, cz + 0.65, y1 - 0.56, y1, 0.434, 4.68, { sx: -s * 0.495, surf: 'pedra' });
      }
    for (const s of [-1, 1]) {
      wall(cx + s * 4.1, cz + 3.15, 9.3, 10.4, 0.12, 1.05);
      wall(cx + s * 3.75, cz + 4.15, 9.3, 10.4, 0.48, 0.12);
    }
    for (const x of [-4.1, 0.6, 4.1]) post(cx + x, cz + 4.15, 9, 12.9, 0.14);
    wall(cx + 2.6, cz - 1.6, 13.6, 15.8, 0.45, 0.45);
    // inside: stairs, upper floor with its rope, kitchen, stove, table, and beds and a sofa that bounce
    w.add(makeSolid({ x: cx + 2.2, z: cz - 0.1, y0: f, y1: (f + up) / 2, hw: 0.53, hd: 1.15, sz: -(up - f) / 2.3, surf: 'fusta', thin: true }));
    w.add(makeSolid({ x: cx, z: cz - 2.26, y0: up - 0.15, y1: up, hw: 3.96, hd: 1.01, surf: 'fusta', oneWay: true, thin: true }));
    wall(cx - 1.27, cz - 1.31, up, up + 0.95, 2.7, 0.06, { thin: true });
    wall(cx + 3.47, cz - 1.31, up, up + 0.95, 0.49, 0.06, { thin: true });
    wall(cx - 2.73, cz - 2.95, f, f + 0.92, 1.11, 0.33, { thin: true });
    wall(cx + 0.15, cz - 2.86, f, f + 0.98, 0.45, 0.34, { thin: true });
    wall(cx - 2.75, cz, f, f + 0.74, 0.67, 0.42, { thin: true });
    const soft = (x: number, z: number, y: number, hw: number, hd: number, bounce: number) => w.add(makeSolid({ x: cx + x, z: cz + z, y0: y - 0.3, y1: y, hw, hd, bounce, surf: 'nuvol', oneWay: true, thin: true, tag: 'llit' }));
    soft(3.3, -2.35, f + 0.52, 0.48, 0.8, 0.8);
    soft(-3.15, -2.42, up + 0.42, 0.5, 0.76, 0.85);
    soft(-1.55, -2.42, up + 0.42, 0.5, 0.76, 0.85);
    L.cases.push({ nom: 'La casa de Llívia', model: 'cabana', x: cx, z: cz, x0: cx - 3.96, x1: cx + 3.96, z0: cz - 3.26, z1: cz + 1.9, y0: 9, y1: 14.8, porta: P(cx - 1.28, 9.35, cz + 2) });
    coins(P(cx - 3.15, up + 1.5, cz - 2.42), P(cx - 1.55, up + 1.5, cz - 2.42), P(cx - 0.6, f + 0.7, cz), P(cx + 3.3, f + 1.5, cz - 2.3));
    L.goals.push({
      id: 'golfes', kind: 'punt', nom: 'Les golfes de Llívia', zone: 'pirineu', who: 'tots', pista: 'Entra a la casa i puja per l’escala de fusta',
      at: P(cx + 0.35, up + 1, cz - 2.25), route: [P(cx - 0.55, 9, cz + 5.6), P(cx - 0.55, 9.34, cz + 3.4), P(cx - 0.55, f, cz + 2), P(cx - 0.4, f, cz + 1.4), P(cx + 2.2, f, cz + 1.35), P(cx + 2.2, up, cz - 1.7), P(cx + 0.35, up, cz - 2.25)],
    });
    // the games corner: two books, cards on the floor and tiles in the garden
    {
      const jocs = (id: 'memory' | 'fitxes' | 'acudits' | 'busca', nom: string, pista: string, at: Point, r: number, coses: [string, number, number, number, number, number][], route: Point[]) =>
        L.goals.push({ id, kind: 'taula', que: id, nom, zone: 'pirineu', who: 'tots', pista, at, r, coses, route });
      const entra = [P(cx - 0.55, 9, cz + 5.6), P(cx - 0.55, 9.34, cz + 3.4), P(cx - 0.55, f, cz + 1.5)];
      jocs('acudits', 'El llibre d’acudits', 'A la prestatgeria de la casa de Llívia, per riure una estona', P(cx - 2.75, f, cz + 1.4), 1,
        [['prestatge', cx - 3.72, f, cz + 1.3, Math.PI / 2, 0.8], ['llibre_acudits', cx - 3.1, f, cz + 0.72, 0.5, 0.95]], [...entra, P(cx - 2.75, f, cz + 1.4)]);
      wall(cx - 3.75, cz + 1.3, f, f + 0.93, 0.18, 0.47, { thin: true });
      jocs('busca', 'El llibre de buscar', 'Al costat de l’escala de la casa de Llívia: qui hi ha amagat?', P(cx + 2.95, f, cz + 1.4), 1,
        [['llibre_busca', cx + 3.45, f, cz + 0.85, -0.5, 1.1]], [...entra, P(cx + 2.95, f, cz + 1.4)]);
      post(cx + 3.45, cz + 0.85, f, f + 0.75, 0.24);
      post(cx - 3.1, cz + 0.72, f, f + 0.7, 0.22);
      jocs('memory', 'El memory', 'A terra, a la casa de Llívia: troba les parelles', P(cx + 0.75, f, cz + 0.75), 1.05,
        [], [...entra, P(cx + 0.75, f, cz + 0.75)]);
      jocs('fitxes', 'Les fitxes de colors', 'A la taula rodona del jardí de Llívia', P(cx + 7.4, 9, cz + 10.1), 2.1,
        [['taula_fitxes', cx + 7.4, 9, cz + 9, 0, 1]], [P(cx - 0.55, 9, cz + 7.4), P(cx + 7.4, 9, cz + 10.1)]);
      post(cx + 7.4, cz + 9, 9, 9.78, 0.72);
      for (const s of [-1, 1]) post(cx + 7.4 + s * 1.12, cz + 9, 9, 9.47, 0.24);
    }
    L.clar.push({ x: cx, z: cz + 7, r: 6 }, { x: cx + 7.4, z: cz + 9.2, r: 3 });
    L.papis.push({ x: cx - 1.7, y: f, z: cz + 0.95, yaw: 0.7, dins: true });
  }
  van('pirineu', 'Llívia', -21, -52, -2.0);
  L.stops.at(-1)!.mira = { x: cx, z: cz };
  mushroom(cx + 7.6, cz + 1.5, 5.2, 1);
  L.friends.push({ id: 'gat', nom: 'el Gat', x: cx + 0.9, z: cz + 3, y: 15, yaw: 0.2, zone: 'pirineu', route: [P(cx + 7.6, 10, cz + 1.5), P(cx + 3.4, 13.77, cz + 1.5), P(cx + 0.9, 15, cz + 3)] });
  L.goals.push({ id: 'quizPirineu', kind: 'quiz', nom: 'Preguntes de muntanya', zone: 'pirineu', who: 'tots', pista: 'Parla amb el tòtem de la cabana', at: P(-27, 9, -57), yaw: 0.4, route: [] });
  totem(-27, -57);
  const meadow: [number, number][] = [[-29, -42.5], [-37, -42.5], [-43.5, -47.5], [-40, -52], [-32, -49.5], [-26, -47]];
  L.goals.push({
    id: 'prat', kind: 'cursa', nom: 'La cursa del prat', zone: 'pirineu', who: 'mar', pista: 'Una volta pel prat de la cabana',
    at: P(-22, 9, -44), yaw: -Math.PI / 2, rings: [...meadow, [-21, -46.5] as [number, number]].map(([x, z]) => P(x, 10.3, z)), or: 14, plata: 22,
    route: [[-22, -44] as [number, number], ...meadow, [-21, -46.5] as [number, number]].map(([x, z]) => P(x, 9, z)),
  });
  for (const [x, z, a] of [[-46, -44, 0.6], [-47.3, -48, 1.4], [-34, -39.5, 0], [-37, -39.6, 0.05]] as const) {
    prop('tanca', x, z, a);
    wall(x, z, H(x, z), H(x, z) + 0.95, 1.1, 0.1, { yaw: a, thin: true });
  }
  // crates
  const crate = (x: number, z: number) => w.add(makeSolid({ x, z, y0: 10, y1: 11.3, hw: 0.65, hd: 0.65, dynamic: true, surf: 'fusta', tag: 'caixa' }));
  for (const [x, z, a] of [[1.2, -57.5, 0.5], [4.6, -59.6, 0.2], [11.4, -59.6, -0.2], [14.8, -57.5, -0.5]] as const) {
    prop('tanca', x, z, a, 1, 10);
    wall(x, z, 10, 10.95, 1.1, 0.1, { yaw: a, thin: true });
  }
  L.goals.push({
    id: 'caixes', kind: 'caixes', nom: 'Les caixes que pesen', zone: 'pirineu', who: 'mir', pista: 'Empeny les caixes fins a les rajoles',
    at: P(8, 10, -56.5), crates: [crate(5, -47.5), crate(11.5, -50.5)], plates: [P(4, 10, -53), P(12, 10, -53)], box: [1.5, -55, 14.5, -45], reset: P(14.5, 10, -43.5), route: [],
  });
  // waterfall ledge
  box(27.6, 11.5, -57.6, 2.4, 2.0, 'pedra', { th: 1.6, oneWay: false });
  box(28.0, 13.0, -60.6, 2.4, 2.0, 'pedra', { th: 3.2, oneWay: false });
  box(32, 14.4, -61.9, 4.2, 2.2, 'pedra', { th: 5, oneWay: false });
  L.goals.push({
    id: 'cascada', kind: 'punt', nom: 'Darrere la cascada', zone: 'pirineu', who: 'tots', pista: 'Hi ha alguna cosa que brilla darrere l’aigua',
    at: P(32, 15.4, -61.9), route: [P(27, 10, -53), P(27.6, 11.5, -57.6), P(28.0, 13.0, -60.6), P(32, 14.4, -61.9)],
  });
  line(40, -51, 53, -60, 5);
  line(54, -67, 42, -76, 5);
  // hanging bridge
  const bA = P(24.4, 20, -74.6);
  const bB = P(4.2, 20, -79.2);
  const bn = 16;
  const byaw = Math.atan2(-(bB.z - bA.z), bB.x - bA.x);
  const bridge: Point[] = [];
  for (let i = 0; i <= bn; i++) {
    const t = i / bn;
    const y = 20.05 - 1.25 * Math.sin(Math.PI * t);
    const x = bA.x + (bB.x - bA.x) * t;
    const z = bA.z + (bB.z - bA.z) * t;
    bridge.push(P(x, y, z));
    box(x, y, z, 1.34, 2.4, 'fusta', { yaw: byaw, th: 0.16, tag: 'pont' });
    if (i % 3 === 1) coins(P(x, y + 0.7, z));
  }
  L.friends.push({ id: 'marmota', nom: 'la Marmota', x: 15.5, z: -82, y: H(15.5, -82), yaw: 0.2, zone: 'pirineu', route: [] });
  L.goals.push({
    id: 'muntanya', kind: 'cursa', nom: 'La contrarellotge del Pirineu', zone: 'pirineu', who: 'mir', pista: 'De la bassa fins a l’altra banda del pont penjant',
    at: P(24, 10, -47.5), yaw: Math.PI / 2,
    rings: [P(32, 11.3, -48), P(41, H(41, -51) + 1.3, -51), P(50.5, H(50.5, -56) + 1.3, -56), P(54, H(54, -66) + 1.3, -66), P(47, H(47, -75.5) + 1.3, -75.5), P(35, 21.3, -75.5), bridge[4]!, bridge[11]!, P(-1, 21.3, -80)].map((p, i) => (i === 6 || i === 7 ? P(p.x, p.y + 1.3, p.z) : p)),
    or: 19, plata: 28,
    route: [P(24, 10, -47.5), P(32, 10, -48), P(41, H(41, -51), -51), P(50.5, H(50.5, -56), -56), P(54, H(54, -66), -66), P(47, H(47, -75.5), -75.5), P(35, 20, -75.5), P(25, 20, -74.6), bridge[8]!, P(3.4, 20, -79.4), P(-1, 20, -80)],
  });
  // summit
  const climb: [number, number, number][] = [[-4, 21.7, -88.5], [-8.2, 23.7, -91], [-12.4, 25.7, -93.4], [-8.6, 27.6, -96], [-12.6, 29.5, -98.4]];
  climb.forEach(([x, y, z]) => {
    box(x, y, z, 2.7, 2.5, 'pedra', { th: 0.65 });
    coins(P(x, y + 0.7, z));
  });
  L.goals.push({
    id: 'cim', kind: 'punt', nom: 'El cim nevat', zone: 'pirineu', who: 'mir', pista: 'Creua el pont penjant i escala fins al cim',
    at: P(-14, 32, -109), route: [P(-3, 20, -81), P(-3.4, 20, -86), ...climb.map(([x, y, z]) => P(x, y, z)), P(-13.6, 31, -103), P(-14, 31, -109)],
  });
  prop('banderola', -11, -110, -0.6, 1.1, 31);
  L.friends.push({ id: 'isard', nom: 'l’Isard', x: -18.5, z: -106, y: 31, yaw: 0.9, zone: 'pirineu', route: [] });
  bloc(-25.6, -48.6, 'llumetes');
  bloc(-24.6, -48.6, 'sabates');
  bloc(0.8, -85, 'llumetes');
  bloc(-44, -10, 'bombolles');
  // forest
  line(-16, -1, -48, -13, 8);
  const flowers = Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    const x = -58 + Math.sin(a) * 6.6;
    const z = -20 + Math.cos(a) * 6.6;
    return P(x, H(x, z), z);
  });
  L.goals.push({
    id: 'flors', kind: 'flors', nom: 'El bosc de les flors de llum', zone: 'pirineu', who: 'mar', pista: 'Encén les cinc flors amb la llum de la Martina',
    at: P(-58, 7.6, -20), flowers, route: [],
  });
  // the tree house of the concept art, between the square and the forest
  {
    const [tx, tz, yaw] = [-25, -14, 1.06];
    const y = H(tx, tz);
    const at = (r: number, f: number) => [tx + Math.cos(yaw) * r + Math.sin(yaw) * f, tz - Math.sin(yaw) * r + Math.cos(yaw) * f] as const;
    prop('casarbre', tx, tz, yaw, 1, y);
    post(tx, tz, y - 0.4, y + 3, 0.8, false);
    const deck = at(0, 0.1);
    w.add(makeSolid({ x: deck[0], z: deck[1], y0: y + 2.85, y1: y + 3.2, hw: 2.6, hd: 2.35, surf: 'fusta', oneWay: true, thin: true }, yaw));
    const house = at(0, -0.55);
    wall(house[0], house[1], y + 3.2, y + 6.1, 1.55, 1.2, { yaw });
    for (const [r, f, up] of [[4.6, 4.6, 0.75], [4.4, 2.9, 1.55], [3.5, 1.7, 2.4]] as const) {
      const [x, z] = at(r, f);
      box(x, y + up, z, 1.5, 1.5, 'fusta', { yaw, th: 0.3 });
      coins(P(x, y + up + 0.7, z));
    }
    for (const [r, f] of [[1.9, 1.7], [0.6, 1.75], [-0.8, 1.75], [-2, 1.6], [-2, -0.6], [2, -0.6]] as const) {
      const [x, z] = at(r, f);
      coins(P(x, y + 3.9, z));
    }
  }
  mushroom(-64, -28, 5.4, 1);
  mushroom(-50, -29, 3.6, 0.8);
  box(-69, 11.2, -31, 4, 4, 'fusta', { th: 0.4 });
  L.friends.push({ id: 'mussol', nom: 'el Mussol', x: -69.6, z: -31.6, y: 11.2, yaw: 0.8, zone: 'pirineu', route: [P(-62, H(-62, -25), -25), P(-64, H(-64, -28) + 1, -28), P(-69, 11.2, -31)] });

  // =============================================================== ILLES
  for (let i = 0; i < 9; i++) box(36.6 + i * 2.02, 4.1 + i * 0.235, 0, 2.04, 3.0, 'fusta', { th: 0.35 });
  line(18, 0, 50, 0, 8);
  const island = (x: number, y: number, z: number, r: number) => cyl(x, y, z, r, 'illa', { th: 3.2 });
  island(62, 6, 0, 9);
  van('illes', 'Les illes', 66, -4.6, -0.7, 6);
  L.goals.push({ id: 'quizIlles', kind: 'quiz', nom: 'Preguntes de viatge', zone: 'illes', who: 'tots', pista: 'Parla amb el tòtem de les illes', at: P(57, 6, -4.5), yaw: 0.5, route: [] });
  totem(57, -4.5, 6);
  // B: numbers
  cyl(62, 6.2, 11.4, 1.5, 'joc', { color: '#FFD83D' });
  cyl(62, 6.4, 15.8, 1.5, 'joc', { color: '#49C3DC' });
  coins(P(62, 6.9, 11.4), P(62, 7.1, 15.8));
  island(62, 6.6, 26, 7.2);
  L.goals.push({
    id: 'nombres', kind: 'ordre', nom: 'Compta i salta', zone: 'illes', who: 'mar', pista: 'Trepitja els nombres en ordre, de l’1 al 5',
    at: P(62, 6.6, 26), r: 4.5, tiles: ringTiles(62, 26, 6.6, 5, 4.5, 'ordre'), route: [P(62, 6, 4), P(62, 6, 8), P(62, 6.2, 11.4), P(62, 6.4, 15.8), P(62, 6.6, 21)],
  });
  const clouds: [number, number, number][] = [[72.2, 7.2, 27.6], [77.4, 7.9, 29.6], [82.6, 8.6, 31.6]];
  clouds.forEach(([x, y, z]) => {
    cyl(x, y, z, 2.0, 'nuvol', { th: 0.6 });
    coins(P(x, y + 0.7, z));
  });
  island(92, 9.4, 34, 6.2);
  L.goals.push({ id: 'nuvols', kind: 'punt', nom: 'El camí dels núvols', zone: 'illes', who: 'mar', pista: 'Mantén premut el salt per flotar entre els núvols', at: P(94, 10.4, 36), route: [P(67, 6.6, 27), P(68.6, 6.6, 27.2), ...clouds.map(([x, y, z]) => P(x, y, z)), P(88.5, 9.4, 33), P(94, 9.4, 36)] });
  L.friends.push({ id: 'lloro', nom: 'el Lloro', x: 91, z: 38, y: 9.4, yaw: 2.6, zone: 'illes', route: [] });
  L.goals.push({
    id: 'cursaNuvols', kind: 'cursa', nom: 'La cursa dels núvols', zone: 'illes', who: 'mar', pista: 'Passa per les anelles de núvol en núvol',
    at: P(66.4, 6.6, 23.4), yaw: 1.2, rings: [...clouds.map(([x, y, z]) => P(x, y + 1.5, z)), P(89.5, 10.7, 33)], or: 9, plata: 16,
    route: [P(66.4, 6.6, 23.4), P(68.4, 6.6, 27), ...clouds.map(([x, y, z]) => P(x, y, z)), P(89.5, 9.4, 33)],
  });
  // A -> D: gears
  const gears: [number, number, number][] = [[74.8, 6.4, 0], [81.8, 7.3, -1], [88.8, 8.2, 0]];
  gears.forEach(([x, y, z], i) => {
    const s = cyl(x, y, z, 2.95, 'engranatge', { th: 0.6, dynamic: true });
    L.motions.push({ solid: s, kind: 'spin', a: P(x, y, z), b: P(0, i % 2 ? -0.45 : 0.45, 0), period: 1, phase: 0 });
    coins(P(x, y + 0.7, z));
  });
  island(99, 8.9, 0, 6.4);
  L.goals.push({ id: 'engranatges', kind: 'punt', nom: 'El pont dels engranatges', zone: 'illes', who: 'tots', pista: 'Creua els engranatges que giren', at: P(101, 9.9, 1), route: [P(68, 6, 0), P(70.4, 6, 0), ...gears.map(([x, y, z]) => P(x, y, z)), P(94.4, 8.9, 0), P(101, 8.9, 1)] });
  // D -> C
  for (const [x, y, z, c] of [[98.4, 9.1, 9.6, '#FF7FB2'], [97.2, 9.3, 15.2, '#8D6BE0'], [95.2, 9.4, 20.8, '#FFD83D'], [93.6, 9.4, 25.4, '#49C3DC']] as const) {
    cyl(x, y, z, 1.6, 'joc', { color: c });
    coins(P(x, y + 0.7, z));
  }
  // D -> E: moving platforms
  const m1 = box(99, 9.2, -11, 3.2, 3.2, 'joc', { th: 0.6, color: '#49C3DC', dynamic: true });
  L.motions.push({ solid: m1, kind: 'line', a: P(99, 9.2, -9.2), b: P(99, 9.6, -13), period: 6, phase: 0 });
  const m2 = box(99, 10, -18.4, 3.2, 3.2, 'joc', { th: 0.6, color: '#FF7FB2', dynamic: true });
  L.motions.push({ solid: m2, kind: 'line', a: P(99, 9.4, -18.2), b: P(99, 12.2, -18.2), period: 7, phase: 0.25 });
  island(99, 12, -30, 7.4);
  L.goals.push({
    id: 'llums', kind: 'llums', nom: 'Els llums del temple', zone: 'illes', who: 'mir', pista: 'Encén-los tots: cada rajola canvia també les del costat',
    at: P(99, 12, -30), r: 4.5, tiles: ringTiles(99, -30, 12, 5, 4.5, 'llums'), route: [P(99, 8.9, -4), P(99, 8.9, -5.8), P(99, 9.4, -11), P(99, 11, -18.2), P(99, 12, -24)],
  });
  // A -> F: tower
  cyl(62, 6.6, -12.2, 1.6, 'joc', { color: '#8D6BE0' });
  cyl(62, 7.2, -17, 1.6, 'joc', { color: '#FF7FB2' });
  coins(P(62, 7.3, -12.2), P(62, 7.9, -17));
  island(62, 8, -28, 7.2);
  cyl(62, 23.6, -28, 1.7, 'pedra', { th: 15.6, oneWay: false, color: '#D9C8E8' });
  const tower: Point[] = [P(62, 6, -6), P(62, 6, -7.8), P(62, 6.6, -12.2), P(62, 7.2, -17), P(62, 8, -23)];
  for (let i = 0; i < 6; i++) {
    const a = 0.5 + i * 1.12;
    const x = 62 + Math.sin(a) * 3.3;
    const z = -28 + Math.cos(a) * 3.3;
    const y = 10.4 + i * 2.35;
    box(x, y, z, 2.3, 2.0, 'joc', { yaw: a, th: 0.45, color: cols[i % 5]! });
    tower.push(P(x, y, z));
    coins(P(x, y + 0.7, z));
  }
  cyl(62, 24.2, -28, 3.0, 'joc', { th: 0.6, color: '#FFFAF2' });
  tower.push(P(62 + Math.sin(0.5 + 5.9 * 1.12) * 1.8, 24.2, -28 + Math.cos(0.5 + 5.9 * 1.12) * 1.8));
  L.goals.push({ id: 'torre', kind: 'punt', nom: 'La torre del vent', zone: 'illes', who: 'mir', pista: 'Puja la torre amb el salt doble de la Mireia', at: P(60.6, 25.2, -29.2), route: tower });
  const wind = [P(62, 24.0, -19), P(62, 20.6, -10), P(62, 17.2, -1), P(62, 13.8, 8), P(62, 10.6, 16.5), P(62, 7.9, 22.6)];
  L.goals.push({
    id: 'vent', kind: 'cursa', nom: 'La cursa del vent', zone: 'illes', who: 'mir', pista: 'Des de dalt de la torre, planeja amb el barret',
    at: P(62.6, 24.2, -26.4), yaw: 0, rings: wind, or: 9, plata: 14, route: [P(62.6, 24.2, -26.4), P(62, 6.6, 22.6)],
  });
  // hooks to the frog nest
  L.hooks.push(P(54.5, 13.5, -33.5), P(48.5, 16, -37.5));
  cyl(44, 14, -42, 2.6, 'illa', { th: 2.2 });
  L.friends.push({ id: 'granota', nom: 'la Granota', x: 43.6, z: -42.6, y: 14, yaw: 0.8, zone: 'illes', route: [] });

  bloc(60, 3.5, 'llumetes');
  bloc(99, -3.4, 'sabates');

  // =============================================================== KARTS
  box(88.6, 9.62, 43, 3, 7, 'fusta', { th: 0.35 });
  for (const def of PISTES) {
    const road = new Road(def);
    road.build(w);
    L.roads.push(road);
    L.goals.push({ id: def.id, kind: 'kart', nom: def.nom, zone: def.zone, who: 'tots', pista: def.pista, at: def.at, route: def.route, road, def });
    // lamps, palms or snowy pines along the pavement, never on the side of the start
    const what = { sorra: ['palmera', 'fanal'], neu: ['pineu', 'fanal'], nuvol: ['fanal', 'flor'] }[def.tema];
    for (let k = 1; k * 13 < road.len - 8; k++) {
      const side = k % 2 ? 1 : -1;
      const p = road.at(k * 13, side * (road.half(k * 13) + 1.05));
      const a = what[(k >> 1) % 2]!;
      prop(a, p.x, p.z, p.yaw - (side * Math.PI) / 2, a === 'pineu' ? 0.5 : a === 'palmera' ? 0.72 : a === 'flor' ? 2.4 : 1, p.y);
    }
  }
  for (const [x, z, yaw] of [[12.2, 9.2, -2.2], [-9, 38, 0.4], [-25.5, -40, 2.6]] as const) L.karts.push({ x, y: H(x, z), z, yaw });

  // rails with hay for the horse and the pony, and the jumping contest beside the square
  for (const [x, z, yaw] of [[-17, 23, Math.PI / 2], [-43, -50, 0], [-62.5, 21.5, 0], [-10, 33, 0]] as const) {
    const y = H(x, z);
    prop('quadra', x, z, yaw, 1, y);
    wall(x, z, y - 0.3, y + 1, 1.95, 0.14, { yaw, thin: true });
    L.quadres.push({ x, y, z, yaw });
    L.clar.push({ x: x + Math.sin(yaw) * 1.5, z: z + Math.cos(yaw) * 1.5, r: 5 });
  }
  {
    const salts = [[-5.5, 16.5], [5, 16.5], [5, 25.5], [-5.5, 25.5]] as const;
    for (const [x, z] of salts) {
      prop('salt', x, z, Math.PI / 2, 1, H(x, z) - 0.02);
      wall(x, z, H(x, z) - 0.3, H(x, z) + 0.84, 1.62, 0.13, { yaw: Math.PI / 2, thin: true, tag: 'salt' });
    }
    const volta = [[-5.5, 16.5, 2.1], [5, 16.5, 2.1], [10.5, 21, 1.5], [5, 25.5, 2.1], [-5.5, 25.5, 2.1], [-11, 21.5, 1.5]] as const;
    const g = (x: number, z: number) => P(x, H(x, z), z);
    L.goals.push({
      id: 'salts', kind: 'cursa', munta: 'cavall', nom: 'El concurs de salts', zone: 'placa', who: 'tots', pista: 'Munta el cavall o el poni i salta les quatre tanques',
      at: g(-11, 16.5), yaw: Math.PI / 2, rings: volta.map(([x, z, up]) => P(x, H(x, z) + up, z)), or: 12, plata: 20,
      route: [g(-11, 16.5), g(-2.5, 16.5), g(8, 17), g(10.5, 21), g(8, 25.2), g(2, 25.5), g(-8.4, 25.5), g(-11, 21.5)],
    });
  }

  // =============================================================== ANDORRA
  {
    const g = (x: number, z: number) => P(x, H(x, z), z);
    van('andorra', 'Andorra', 80, -46.6, Math.PI / 2, 12, 'andorra');
    L.stops.at(-1)!.mira = { x: 92, z: -62 };
    prop('refugi', 98.5, -46, -Math.PI / 2 - 0.35, 1, 12);
    L.tiets.push({ x: 93.6, y: 12, z: -50.4, yaw: -1.2, dins: false });
    wall(98.5, -46, 11, 16.4, 2.7, 2.2, { yaw: -Math.PI / 2 - 0.35 });
    // the chairlift and its pylons
    const a = P(87.5, 12, -45.6);
    const b = P(83, 45, -116.4);
    const between = (t: number) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    prop('estacio', a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), 1, a.y);
    prop('estacio', b.x, b.z, Math.atan2(b.x - a.x, b.z - a.z) + Math.PI, 1, b.y);
    L.telecadira = { a, b, pilones: [0.13, 0.33, 0.52, 0.71, 0.89].map((t) => { const q = between(t); return P(q.x, H(q.x, q.z), q.z); }) };
    const f = Math.atan2(b.x - a.x, b.z - a.z);
    for (const p of L.telecadira.pilones) {
      prop('pilona', p.x, p.z, f, 1, p.y);
      post(p.x, p.z, p.y - 1, p.y + 7, 0.45);
    }
    for (const [q, s] of [[a, -1], [b, 1]] as const) wall(q.x + Math.sin(f) * s, q.z + Math.cos(f) * s, q.y - 1, q.y + 3.3, 0.85, 0.25, { yaw: f, thin: true });
    // a fence where the snow ends over the sea
    for (let x = 77; x < 117.6; x += 1.27) {
      prop('tanca', x, -43.3, 0, 0.62, H(x, -43.3) - 0.03);
      wall(x, -43.3, H(x, -43.3) - 1, H(x, -43.3) + 2.2, 1.03, 0.12, { thin: true });
    }
    for (let z = -44; z > -64; z -= 1.27) {
      prop('tanca', 118, z, Math.PI / 2, 0.62, H(118, z) - 0.03);
      wall(118, z, H(118, z) - 1, H(118, z) + 2.2, 1.03, 0.12, { yaw: Math.PI / 2, thin: true });
    }
    const puja = (p: Pista, end: Point) => {
      const l: Point[] = [];
      for (let s = p.len - 6; s > 4; s -= 8) { const q = p.at(s); l.push(g(q.x, q.z)); }
      return [...l, end];
    };
    const cim = [g(87.5, -115.3), g(88, -110.6), g(77.6, -112)] as const;
    L.goals.push(
      { id: 'esquiMar', kind: 'baixada', estil: 'esqui', baixa: ESQUI, nom: 'Els flocs de l’esquiadora', zone: 'andorra', who: 'mar', pista: 'Puja amb el telecadira i baixa esquiant', at: cim[0], or: 20, plata: 12, route: puja(ESQUI, cim[0]) },
      { id: 'eslalom', kind: 'baixada', estil: 'esqui', baixa: ESQUI, nom: 'L’eslàlom d’Andorra', zone: 'andorra', who: 'mir', pista: 'Passa entre les portes tan de pressa com puguis', at: cim[1], or: 23.5, plata: 30, route: puja(ESQUI, cim[1]) },
      { id: 'trineu', kind: 'baixada', estil: 'trineu', baixa: TRINEU, nom: 'La baixada en trineu', zone: 'andorra', who: 'tots', pista: 'Totes dues al trineu, muntanya avall', at: cim[2], or: 19, plata: 11, route: puja(TRINEU, cim[2]) },
      { id: 'ninot', kind: 'ninot', r: 4.4, boles: [P(106.6, 12, -46.6), P(112.6, 12, -47), P(107.4, 12, -51.6)], nom: 'El ninot de neu', zone: 'andorra', who: 'mar', pista: 'Fes rodolar tres boles de neu fins al cercle', at: P(110, 12, -49), route: [] },
      { id: 'boles', kind: 'boles', yaw: Math.PI, dianes: [-4.6, -2.3, 0, 2.3, 4.6].map((x, i) => P(109 + x, 12, -62 - (i % 2) * 0.9)), nom: 'La guerra de boles de neu', zone: 'andorra', who: 'tots', pista: 'Llança boles a les cares que treuen el cap', at: P(109, 12, -54.6), route: [] },
    );
    for (const x of [-4.4, 0, 4.4]) {
      prop('mur_neu', 109 + x, -61, 0, 1, 12);
      wall(109 + x, -61, 11, 13.1, 1.6, 0.3);
    }
    L.karts.push({ x: 75, y: H(75, -48.4), z: -48.4, yaw: -1.4 });
    L.clar.push({ x: 109, z: -58, r: 8 }, { x: 98.5, z: -46, r: 5 }, { x: 92, z: -52, r: 9 }, { x: 83, z: -112.5, r: 6.5 }, { ...SALT, r: 9 }, a, b);
    // forest along both runs, so that the way down can be seen from far
    const r = rng(77);
    for (const [k, p] of PISTES_NEU.entries())
      for (let s = 9; s < p.len - 8; s += 5.6)
        for (const side of [-1, 1]) {
          const q = p.at(s + r() * 3, side * (p.half(s) + 2.6 + r() * 1.8));
          const m = andorra(q.x, q.z);
          if (!m || m.pista > 0.02 || L.clar.some((c) => hyp(c.x - q.x, c.z - q.z) < (c.r ?? 3) + 0.6) || w.query(q.x, q.z, 1.4).length || H(q.x, q.z) < 5) continue;
          const size = 0.62 + r() * 0.4;
          prop('pineu', q.x, q.z, r() * 6.28 + k, size);
          post(q.x, q.z, H(q.x, q.z), H(q.x, q.z) + 4 * size, 0.26 * size);
        }
  }

  const eines = { L, w, H, P, box, cyl, wall, post, prop, coins, line, mushroom, van, bloc, totem };
  ponent(eines);
  llunyPonent(eines);
  acampada(eines);
  escola(eines);
  scatter(L, terrain, w, prop, post);
  boscPonent(L, terrain, w, prop, post);
  boscGirona(L, terrain, w, prop, post);
  L.dolcos = dolcos(L, w);
  return L;
}

/** Places that trees leave free. */
export function ocupat(L: Layout): { x: number; z: number; r: number }[] {
  const keep: { x: number; z: number; r: number }[] = [];
  for (const g of L.goals) {
    keep.push({ x: g.at.x, z: g.at.z, r: g.kind === 'punt' ? 3 : 6.5 });
    if (g.kind === 'cursa') for (const p of g.rings) keep.push({ x: p.x, z: p.z, r: 3 });
    for (const p of g.route) keep.push({ x: p.x, z: p.z, r: 2 });
  }
  for (const f of L.friends) keep.push({ x: f.x, z: f.z, r: 2.2 });
  for (const s of L.stops) keep.push({ x: s.x, z: s.z, r: 5 });
  for (const k of L.karts) keep.push({ x: k.x, z: k.z, r: 4 });
  for (const c of L.clar) keep.push({ x: c.x, z: c.z, r: c.r ?? 3 });
  for (const c of L.coins) keep.push({ x: c.x, z: c.z, r: 1.5 });
  // the toys of the old land stand where no tree ever grew: nothing there changes its place
  for (const c of L.coses) if (c.x < -101) keep.push({ x: c.x, z: c.z, r: 3 });
  return keep;
}
/** Trees, rocks, bushes. Everything keeps away from paths, solids and goals. */
function scatter(L: Layout, terrain: Terrain, w: PhysicsWorld, prop: (a: string, x: number, z: number, yaw?: number, s?: number) => void, post: (x: number, z: number, y0: number, y1: number, r: number, thin?: boolean) => Solid) {
  const r = rng(2026);
  const keep = ocupat(L);
  const slope = (x: number, z: number) => hyp(terrain.heightAt(x + 1, z) - terrain.heightAt(x - 1, z), terrain.heightAt(x, z + 1) - terrain.heightAt(x, z - 1)) / 2;
  let placed = 0;
  for (let i = 0; i < 5200 && placed < 430; i++) {
    const x = (r() - 0.5) * 210;
    const z = (r() - 0.5) * 226 - 4;
    const h = terrain.heightAt(x, z);
    const zone = zoneAt(x, z);
    if (h < 2.4 || zone === 'illes' || hyp(x, z) < 17) continue;
    if (slope(x, z) > 0.75) continue;
    if (x > 30 && z < -42 && (andorra(x, z)?.pista ?? 0) > 0.001) continue;
    const p = nearestPath(x, z);
    if (p.d < p.w + 1.8) continue;
    if (keep.some((k) => (k.x - x) ** 2 + (k.z - z) ** 2 < k.r * k.r)) continue;
    if (L.roads.some((q) => { const l = q.find(x, z); return !!l && l.d < l.hw + 4; })) continue;
    if (w.query(x, z, 1.6).some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < (Math.max(s.hw, s.hd) + 1.9) ** 2)) continue;
    const pick = r();
    const yaw = r() * 6.28;
    const s = 0.8 + r() * 0.5;
    placed++;
    if (zone === 'andorra') {
      if (pick < 0.8) {
        prop('pineu', x, z, yaw, s);
        post(x, z, h, h + 4 * s, 0.26 * s);
      } else {
        prop('roca2', x, z, yaw, s);
        post(x, z, h - 1, h + 0.75 * s, 0.85 * s, false);
      }
    } else if (zone === 'pirineu') {
      if (pick < 0.62) {
        prop(h > 21 ? 'pineu' : 'pi', x, z, yaw, s * 1.05);
        post(x, z, h, h + 4 * s, 0.26 * s);
      } else if (pick < 0.75 && h < 14) {
        prop('arbre', x, z, yaw, s);
        post(x, z, h, h + 3 * s, 0.24 * s);
      } else if (pick < 0.86) {
        prop(pick < 0.8 ? 'roca1' : 'roca2', x, z, yaw, s);
        post(x, z, h - 1, h + 0.75 * s, 0.85 * s, false);
      } else if (h < 20) prop('arbust', x, z, yaw, s);
    } else if (pick < 0.35) {
      prop('arbre', x, z, yaw, s);
      post(x, z, h, h + 3 * s, 0.24 * s);
    } else if (pick < 0.6) {
      prop('pi', x, z, yaw, s);
      post(x, z, h, h + 4 * s, 0.26 * s);
    } else if (pick < 0.85) prop('arbust', x, z, yaw, s);
    else {
      prop('roca1', x, z, yaw, s);
      post(x, z, h - 1, h + 0.75 * s, 0.85 * s, false);
    }
  }
}
