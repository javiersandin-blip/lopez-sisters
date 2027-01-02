/** What stands in the clearing for camping and at the school. Data only, as layout.ts. */
import type { Point } from '../entities/pilot.ts';
import { CAMP, ESCOLA } from './campescola.ts';
import type { Eines } from './layoutponent.ts';
import { teulada } from './layout.ts';

export function acampada({ L, H, P, wall, post, prop, coins, line }: Eines) {
  const { x, z, y } = CAMP;
  const g = (a: number, b: number): Point => P(x + a, H(x + a, z + b), z + b);
  const foc = P(x, y, z + 1);
  // ---------- tent, open to the fire
  prop('tenda', x, z - 4.4, 0, 1, y);
  for (const s of [-1, 1]) wall(x + s * 1.5, z - 4.4, y, y + 0.9, 0.16, 1.4);
  wall(x, z - 5.85, y, y + 1.9, 1.35, 0.14);
  for (const s of [-1, 1]) wall(x + s * 0.75, z - 4.4, y + 1.15, y + 1.95, 0.66, 1.5, { thin: true });
  prop('foguera', foc.x, foc.z, 0, 1, y);
  post(foc.x, foc.z, y, y + 0.75, 0.72);
  // ---------- logs to sit on
  const seients: [Point, Point] = [P(foc.x - 1.72, y, foc.z), P(foc.x + 1.72, y, foc.z)];
  for (const s of [-1, 1]) {
    prop('tronc', foc.x + s * 1.95, foc.z, Math.PI / 2, 1, y);
    wall(foc.x + s * 1.95, foc.z, y, y + 0.48, 0.24, 0.84, { thin: true });
  }
  prop('llenya', x - 3.7, z - 3.1, 0.4, 1, y);
  wall(x - 3.7, z - 3.1, y, y + 0.7, 0.75, 0.4, { yaw: 0.4, thin: true });
  const manta = P(x + 5.6, y, z + 2.6);
  prop('manta_estels', manta.x, manta.z, 0, 1, y);
  wall(manta.x, manta.z, y - 0.3, y + 0.04, 1.38, 1.18);
  for (const [a, b] of [[2.1, -3], [7.4, 1.5], [-3.5, 4.8]] as const) {
    prop('farolet', x + a, z + b, a, 1, y);
    post(x + a, z + b, y, y + 0.5, 0.16, true);
  }
  // bulbs between two posts
  {
    const [a, yaw] = [{ x: x + 5, z: z - 4.6 }, -0.55];
    prop('garlanda', a.x, a.z, yaw, 1, y);
    for (const s of [-1, 1]) post(a.x + Math.cos(yaw) * 3 * s, a.z - Math.sin(yaw) * 3 * s, y, y + 2.7, 0.1);
  }
  prop('rotol_acampada', x + 2.6, z + 8.6, 0.25);
  post(x + 2.6, z + 8.6, H(x + 2.6, z + 8.6), y + 1.6, 0.12);
  coins(P(x, y + 0.9, z - 4.2), P(x - 6.6, y + 0.7, z - 1), P(x - 6.3, y + 0.7, z + 1), P(x + 8.6, y + 0.7, z - 0.6));
  line(-214, -31, -221, -53, 5);
  line(-225.5, -63, -226, -72, 4);
  L.clar.push({ x, z, r: 13.5 }, { x: x + 1, z: z + 10, r: 5 }, { x: x - 3, z: z - 13, r: 8 }, { x: x - 11, z: z - 12, r: 7 }, { x: x + 13, z: z - 8, r: 4.5 }, { x: x + 17, z: z - 13.5, r: 4 });

  const branques = ([[-7.4, 3.4], [-6.8, -4.6], [3.4, 7.2], [8.6, 4.6], [8.2, -2.6]] as const).map(([a, b]) => g(a, b));
  L.goals.push(
    { id: 'foguera', kind: 'foguera', foc, branques, seients, nom: 'La foguera', zone: 'garrotxa', who: 'tots', pista: 'Busca branques al bosc de la Garrotxa, encén la foguera i torra núvols', at: P(foc.x, y, foc.z + 2.1), route: [] },
    { id: 'estels', kind: 'estels', manta, nom: 'El cel de nit', zone: 'garrotxa', who: 'tots', pista: 'Estira’t a la manta del campament i busca constel·lacions', at: P(manta.x, y, manta.z + 2), route: [] },
    { id: 'tenda', kind: 'tenda', tenda: P(x, y, z - 4.4), nom: 'Una nit a la tenda', zone: 'garrotxa', who: 'tots', pista: 'Dorm a la tenda del bosc fins que surti el sol', at: P(x, y, z - 2.1), route: [] },
  );
  L.tiets.push({ x: x - 4.4, y, z: z + 3, yaw: 1.7, dins: false });
  L.papis.push({ x: x - 4.2, y, z: z - 0.4, yaw: 1.4, dins: false });
}

export function escola({ L, H, P, wall, post, prop, coins, line }: Eines) {
  const { x, z, y } = ESCOLA;
  const f = y + 0.35;
  for (const a of ['escola', 'escola_tapa', 'escola_dins']) prop(a, x, z, 0, 1, y);
  wall(x, z + 0.6, y - 0.6, y + 0.27, 5.6, 4.3, { surf: 'pedra' });
  wall(x, z, y, f, 5, 3.3);
  wall(x, z - 3.3, y, y + 3.5, 5.1, 0.16, { surf: 'pedra' });
  for (const s of [-1, 1]) {
    wall(x + s * 5, z, y, y + 3.6, 0.16, 3.3, { surf: 'pedra' });
    wall(x + s * 2.95, z + 3.3, y, y + 3.5, 2.13, 0.16, { surf: 'pedra' });
    // the porch stands on two pencils
    post(x + s * 1.55, z + 4.55, y, y + 2.9, 0.2);
    post(x + s * 2.35, z + 4.55, y, y + 0.8, 0.3);
  }
  wall(x, z + 3.3, y + 2.75, y + 3.5, 5.1, 0.16, { surf: 'pedra' });
  teulada(wall, x, z, 5.5, 3.9, y + 3.6, 0.36);
  // ---------- the classroom
  wall(x + 3.1, z - 2.15, f, f + 0.78, 0.72, 0.36, { thin: true });
  for (const a of [-2.7, -0.55, 1.6]) for (const b of [-0.55, 1.35]) wall(x + a, z + b, f, f + 0.62, 0.46, 0.3, { thin: true });
  wall(x - 4.62, z - 1.75, f, f + 1.3, 0.22, 0.85, { thin: true });
  L.cases.push({ nom: 'L’escola', model: 'escola', x, z, x0: x - 4.84, x1: x + 4.84, z0: z - 3.14, z1: z + 3.2, y0: y, y1: y + 5, porta: P(x - 0.75, f, z + 3.3) });
  coins(P(x + 3.1, f + 1.4, z - 2.15), P(x - 1.6, f + 0.8, z + 0.4), P(x + 0.5, f + 0.8, z + 0.4), P(x + 3.35, f + 0.7, z + 0.6));

  // ---------- the yard: z south of the porch, up to the fence by the road
  const zt = z + 17.2;
  for (const s of [-1, 1]) {
    prop('llapis', x + s * 1.75, zt, 0);
    post(x + s * 1.75, zt, y, y + 3, 0.2);
    for (let i = 0; i < 4; i++) {
      const fx = x + s * (3.25 + i * 2.4);
      prop('tanca_llapis', fx, zt, 0);
      wall(fx, zt, H(fx, zt), H(fx, zt) + 0.95, 1.2, 0.1, { thin: true });
    }
  }
  const xa = { x: x - 7.6, z: z + 14.6 };
  prop('xarranca', xa.x, xa.z, 0, 1, H(xa.x, xa.z) + 0.02);
  // thin floors: no grass grows through them
  wall(xa.x, xa.z - 2.88, y - 0.3, H(xa.x, xa.z) + 0.04, 1.02, 3.42);
  prop('pissarra_pati', x - 4.2, z + 7, 0.5);
  wall(x - 4.2, z + 7, y, y + 1.3, 0.6, 0.16, { yaw: 0.5, thin: true });
  prop('cistella', x + 10.2, z + 11.6, -Math.PI / 2);
  post(x + 10.2, z + 11.6, y, y + 2.6, 0.14);
  const c = { x: x + 5.6, z: z + 11.4 };
  for (const [a, b, yaw] of [[-9.4, 6.4, Math.PI / 2], [9.6, 6.2, -Math.PI / 2]] as const) {
    prop('banc', x + a, z + b, yaw);
    wall(x + a, z + b, y, y + 0.5, 0.28, 0.85);
  }
  line(x, z + 15, x, z + 6.4, 4);
  L.clar.push({ x, z, r: 8 }, { x: x - 5, z: z + 11, r: 7.5 }, { x: x + 5, z: z + 11, r: 7.5 }, { x: x + 10, z: z + 9, r: 3.5 }, { x: x - 9.5, z: z + 7, r: 3 });

  const t = (a: number, b: number) => P(x + a, H(x + a, z + b), z + b);
  L.goals.push(
    {
      id: 'amagar', kind: 'amagar', compta: t(-4.6, 8.2),
      // behind the four corners, beside the porch, at the back, behind the benches, the blackboard and inside
      llocs: [t(-5.9, -2.4), t(5.9, -2.4), t(-3.4, 5.5), t(3.5, 5.5), t(-2.2, -4.5), t(2.6, -4.5), t(-10.3, 6.4), t(10.4, 6.2), P(x - 3.9, f, z - 2.6), P(x + 4.2, f, z + 2.3), t(11.2, 11.6)],
      nom: 'Fet i amagar', zone: 'placa', who: 'tots', pista: 'Juga a fet i amagar amb els amics de l’escola', at: t(-2.6, 9.4), route: [], or: 50, plata: 80,
    },
    { id: 'saltacorda', kind: 'comba', a: t(5.6 - 1.95, 11.4), b: t(5.6 + 1.95, 11.4), nom: 'Saltar a corda', zone: 'placa', who: 'tots', pista: 'Al pati de l’escola, salta la corda que fan girar els amics', at: P(c.x, y, c.z + 2), route: [] },
    {
      id: 'xarranca', kind: 'xarranca',
      files: [[0, 0], [0, 0.96], [0, 1.92], [0.48, 2.88], [0, 3.84], [0.48, 4.8], [0, 5.76]].map(([d, k]) => ({ x: xa.x, y: H(xa.x, xa.z) + 0.05, z: xa.z - k!, d: d! })),
      nom: 'La xarranca', zone: 'placa', who: 'tots', pista: 'Al pati de l’escola, salta la xarranca sense trepitjar la pedra', at: P(xa.x, y, xa.z + 1.5), route: [],
    },
  );
}
