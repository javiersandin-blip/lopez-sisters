/** The school yard: its games, and that every hiding place can be reached on foot. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overlaps, PhysicsWorld } from '../src/engine/physics.ts';
import { Amagar, Comba, FILES, Xarranca } from '../src/entities/pati.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { Terrain } from '../src/worlds/terrain.ts';
import { CAMP, ESCOLA } from '../src/worlds/campescola.ts';

const DT = 1 / 60;
const terrain = new Terrain();
const w = new PhysicsWorld(terrain);
const L = buildLayout(terrain, w);
/** Half a metre at a time, without jumping, from a point. */
function aPeu(x0: number, z0: number, y0: number, r: number) {
  const k = (a: number, b: number) => `${Math.round(a * 2)},${Math.round(b * 2)}`;
  const seen = new Map<string, number>([[k(x0, z0), w.support(x0, z0, y0 + 1).y]]);
  const q: [number, number][] = [[x0, z0]];
  while (q.length) {
    const [x, z] = q.shift()!;
    const y = seen.get(k(x, z))!;
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]] as const) {
      const [a, b] = [x + dx, z + dz];
      if (seen.has(k(a, b)) || Math.hypot(a - x0, b - z0) > r) continue;
      const s = w.support(a, b, y + 0.45);
      if (s.water || Math.abs(s.y - y) > 0.45) continue;
      if (w.query(a, b, 0.26).some((o) => o.y1 > s.y + 0.45 && o.y0 < s.y + 1.3 && overlaps(o, a, b, 0.26))) continue;
      seen.set(k(a, b), s.y);
      q.push([a, b]);
    }
  }
  return (p: { x: number; y: number; z: number }) => [...seen].some(([c, y]) => { const [a, b] = c.split(',').map((v) => Number(v) / 2) as [number, number]; return Math.hypot(a - p.x, b - p.z) < 1.1 && Math.abs(y - p.y) < 0.8; });
}
test('escola: a tots els amagatalls s’hi arriba caminant des del camí', () => {
  const g = L.goals.find((q) => q.id === 'amagar')!;
  assert.ok(g.kind === 'amagar');
  const hi = aPeu(ESCOLA.x, 0, 4, 42);
  for (const [i, q] of g.llocs.entries()) assert.ok(hi(q), `amagatall ${i}: ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`);
  for (const id of ['amagar', 'saltacorda', 'xarranca']) assert.ok(hi(L.goals.find((q) => q.id === id)!.at), id);
});
test('campament: del camí s’arriba a la foguera, la manta, la tenda i totes les branques', () => {
  const hi = aPeu(CAMP.x, CAMP.z + 9.5, CAMP.y, 34);
  const f = L.goals.find((q) => q.kind === 'foguera')!;
  assert.ok(f.kind === 'foguera');
  for (const [i, q] of f.branques.entries()) assert.ok(hi(q), `branca ${i}: ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`);
  for (const k of ['foguera', 'estels', 'tenda']) assert.ok(hi(L.goals.find((q) => q.kind === k)!.at), k);
});
test('fet i amagar: cadascú al seu lloc, es troben acostant-s’hi i mai a través d’una paret', () => {
  const llocs = Array.from({ length: 11 }, (_, i) => ({ x: i * 5, y: 0, z: 0 }));
  for (const sis of ['mar', 'mir'] as const) {
    const a = new Amagar(sis, 5, llocs.length);
    assert.equal(new Set(a.lloc).size, 5);
    let riures = 0;
    a.onEvent = (e) => { if (e === 'riu') riures++; };
    const lluny = { x: -50, y: 0, z: 0 };
    for (let i = 0; i < 60 * 9; i++) a.step(DT, lluny, llocs);
    assert.equal(a.estat, 'busca');
    for (let i = 0; i < 60 * 14; i++) a.step(DT, lluny, llocs);
    assert.ok(riures >= 1, 'algú riu');
    a.step(DT, llocs[a.lloc[0]!]!, llocs, () => false);
    assert.equal(a.n, 0, 'hi ha una paret');
    for (const l of a.lloc) a.step(DT, llocs[l]!, llocs);
    assert.ok(a.done);
    assert.equal(a.medalla(50, 80), 'or');
  }
});
test('corda: saltant a temps és or; sense saltar, s’entrebanca i continua', () => {
  for (const sis of ['mar', 'mir'] as const) {
    const juga = (bo: boolean, s = 90) => {
      const c = new Comba(sis);
      for (let i = 0; i < s * 60 && c.estat !== 'fi'; i++) {
        if (bo && c.aire < 0 && (1 - c.a) * c.volta < c.cfg.aire / 2) c.salta();
        c.step(DT);
      }
      return c;
    };
    const c = juga(true);
    assert.equal(c.estat, 'fi');
    assert.equal(c.medalla, 'or');
    const d = juga(false, 20);
    assert.ok(d.n === 0 && d.caigudes > 2, `${d.n} ${d.caigudes}`);
    // jumping without looking is not enough for gold
    const e = new Comba(sis);
    for (let i = 0; i < 60 * 60 && e.estat !== 'fi'; i++) { e.salta(); e.step(DT); }
    assert.ok(e.caigudes > 0, 'prémer sense parar no és or');
  }
});
test('xarranca: bé és or; trepitjar la pedra no, però s’acaba igualment', () => {
  for (const sis of ['mar', 'mir'] as const)
    for (let n = 0; n < 20; n++) {
      const x = new Xarranca(sis);
      const y = new Xarranca(sis);
      let pedra = 0;
      y.onEvent = (e) => { if (e === 'pedra') pedra++; };
      for (let i = 0; i < 60 * 90; i++) {
        x.salta(x.fila + x.dir === x.pedra);
        // steps on the stone the first time
        y.salta(pedra > 0 && y.fila + y.dir === y.pedra);
        x.step(DT);
        y.step(DT);
        assert.ok(x.fila >= -1 && x.fila < FILES);
      }
      assert.equal(x.estat, 'fi');
      assert.equal(x.medalla, 'or');
      assert.equal(y.estat, 'fi');
      assert.equal(y.medalla, 'plata');
    }
});
