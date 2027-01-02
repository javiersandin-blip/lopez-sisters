/** The airfield on the plain of Girona, and the platform on the mountain for the hang glider. Data only, as layout.ts. */
import type { Point } from '../entities/pilot.ts';
import type { Eines } from './layoutponent.ts';
import { AERODROM } from './riu.ts';

/** where the wing leaves from: the cliff on the top of Andorra, out of the way of the ski runs */
export const SALT = { x: 118.2, z: -110.5 } as const;
/** over each place, what they are told when they pass */
const VOLTA: readonly (readonly [number, number, number, string])[] = [
  [-314, 20, -34, 'Girona'], [-284, 21, 50, 'Bigues i Riells'], [-206, 27, 46, 'El parc d’atraccions'], [-140, 23, 32, 'Barcelona'], [-92, 18, 46, 'La costa'], [-50, 19, 20, 'L’Ametlla'], [2, 17, 42, 'Calonge'],
  [58, 21, 14, 'Les illes del cel'], [92, 28, -28, 'Les pistes d’Andorra'], [70, 51, -90, 'El cim més alt'], [8, 44, -88, 'El Pirineu'], [-56, 34, -62, 'Llívia'], [-128, 33, -62, 'La Garrotxa'], [-200, 31, -84, 'Els volcans'], [-262, 21, -101, 'La muralla de Girona'],
];
export const REPARTIMENT: readonly (readonly [number, number, string])[] = [
  [-319.5, -14.5, 'la plaça de Girona'], [-280.5, 55.5, 'la casa dels avis'], [-150.5, 32.5, 'Barcelona'], [-58, 19, 'la casa de l’Ametlla'], [21, 41, 'la platja de Calonge'], [-38, -48, 'la cabana de Llívia'], [-140, -42, 'la Garrotxa'],
];

export function aeri(e: Eines) {
  const { L, H, P, box, wall, post, prop, coins, line } = e;
  const g = (x: number, z: number): Point => P(x, H(x, z), z);
  const { x, z, y } = AERODROM;
  const top = y + 0.06;
  prop('pista_vol', x, z, 0, 1, top);
  box(x, top, z, 6, 36, 'res', { th: 0.5, surf: 'pedra', oneWay: false });
  // ---------- hangar, open to the runway
  {
    const [hx, hz] = [x - 11.4, z + 7];
    prop('hangar', hx, hz, Math.PI / 2, 1, y);
    for (const s of [-1, 1]) {
      wall(hx, hz + s * 3.54, y - 0.5, y + 2.3, 3, 0.16);
      wall(hx, hz + s * 2.9, y + 2.3, y + 3.3, 3, 0.55);
    }
    wall(hx, hz, y + 3.2, y + 3.95, 3, 2.5);
    wall(hx - 2.9, hz, y - 0.5, y + 3.3, 0.14, 3.5);
    wall(hx - 1.5, hz - 2.5, y, y + 1.1, 1.18, 0.52, { thin: true });
    for (const [a, b] of [[-1.7, 2.7], [-0.9, 2.5], [-2.35, 2.75]] as const) post(hx + a, hz + b, y, y + 1, 0.34);
    coins(P(hx, y + 0.7, hz), P(hx - 1.4, y + 0.7, hz + 0.6), P(hx - 1.4, y + 0.7, hz - 0.8));
  }
  // ---------- the pad of the helicopter
  const h = { x: x + 12, z: z - 6 };
  prop('heliport', h.x, h.z, 0, 1, top);
  e.cyl(h.x, top, h.z, 3.5, 'res', { th: 0.5, surf: 'pedra', oneWay: false });
  prop('manega', x + 6.4, z + 12, 0.5);
  post(x + 6.4, z + 12, y, y + 4, 0.14);
  prop('banc', x + 7.6, z + 5, Math.PI / 2);
  wall(x + 7.6, z + 5, y, y + 0.5, 0.28, 0.85);
  for (const s of [-1, 1]) for (const b of [-15, 0, 15]) {
    if (s < 0 && b === 0) continue;
    prop('banderola', x + s * 3.9, z + b, 0);
    post(x + s * 3.9, z + b, y, y + 1.6, 0.08);
  }
  line(x, z - 8, x, z + 14, 6);
  L.clar.push({ x, z, r: 8 }, { x, z: z - 12, r: 8 }, { x, z: z + 12, r: 8 }, { x: x - 11, z: z + 7, r: 7.5 }, { ...h, r: 7 }, { x: x + 7, z: z + 9, r: 6 });

  const llocs = (l: typeof VOLTA) => l.map(([px, py, pz, nom]) => ({ x: px, y: py, z: pz, nom }));
  L.goals.push(
    {
      id: 'avioneta', kind: 'aeri', que: 'avioneta', base: P(x, top, z - 13), yaw: 0, punts: llocs(VOLTA), termiques: [], or: 82, plata: 110,
      nom: 'La volta a Catalunya', zone: 'girona', who: 'tots', pista: 'Puja a l’avioneta de l’aeròdrom i passa per les anelles de cada lloc', at: g(x + 5.2, z - 11), route: [],
    },
    {
      id: 'helicopter', kind: 'aeri', que: 'helicopter', base: P(h.x, top, h.z), yaw: 0, punts: REPARTIMENT.map(([px, pz, nom]) => ({ ...g(px, pz), nom })), termiques: [], or: 100, plata: 150,
      nom: 'L’helicòpter missatger', zone: 'girona', who: 'tots', pista: 'Porta un paquet a cada poble i deixa’l caure al mig de la diana', at: g(h.x - 1, h.z + 5.4), route: [],
    },
  );

  // ---------- the wing, on the cliff of Andorra: its platform looks at the sea
  const s = SALT;
  const d = Math.max(H(s.x - 2, s.z - 1.6), H(s.x - 2, s.z), H(s.x - 2, s.z + 1.6)) - 0.1;
  prop('rampa', s.x, s.z, Math.PI / 2, 1, d);
  box(s.x, d + 0.3, s.z, 4, 3.4, 'res', { th: 0.8, surf: 'fusta', oneWay: false });
  prop('manega', s.x + 0.6, s.z + 6.5, 0.3);
  post(s.x + 0.6, s.z + 6.5, H(s.x + 0.6, s.z + 6.5), H(s.x + 0.6, s.z + 6.5) + 4, 0.14);
  L.clar.push({ ...s, r: 6 });
  L.goals.push({
    id: 'ala', kind: 'aeri', que: 'ala', base: P(s.x, d + 1.25, s.z), yaw: Math.PI / 2,
    punts: llocs([[120, 24, -84, ''], [98, 20, -56, ''], [74, 24, -14, ''], [36, 12, 12, ''], [4, 13, 6, ''], [-40, 9, 22, ''], [-24, 7, 46, '']]),
    termiques: [{ x: 108, z: -69 }, { x: 54, z: 2 }, { x: -18, z: 14 }, { x: 46, z: 42 }], fi: g(21, 41), or: 6, plata: 4,
    nom: 'De la neu a la platja', zone: 'andorra', who: 'tots', pista: 'Salta amb l’ala delta des del cingle d’Andorra, agafa les estrelles i aterra a la diana de la platja', at: g(s.x - 1.9, s.z + 3.4), route: [],
  });
}
