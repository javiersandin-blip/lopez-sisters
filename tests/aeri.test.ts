/** The plane, the helicopter and the hang glider: every route can be flown, nobody goes through a mountain and nobody gets lost. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PhysicsWorld } from '../src/engine/physics.ts';
import { Aeri, CEL, NAUS, pilota, type Nau } from '../src/entities/aeri.ts';
import { ferm } from '../src/worlds/arribada.ts';
import { buildLayout, type Goal } from '../src/worlds/layout.ts';
import { Terrain, zoneAt } from '../src/worlds/terrain.ts';

const DT = 1 / 60;
const terrain = new Terrain();
const w = new PhysicsWorld(terrain);
const L = buildLayout(terrain, w);
const sota = (x: number, z: number) => {
  const s = w.support(x, z, 200);
  return s.water ? 0 : Math.max(0, s.y);
};
const ruta = (que: Nau) => L.goals.find((g): g is Extract<Goal, { kind: 'aeri' }> => g.kind === 'aeri' && g.que === que)!;
const QUIET = { gir: 0, puja: 0, dx: 0, dz: 0, boto: false };
/** Flies it to the end. Returns how close to something solid it came. */
function vola(s: Aeri, qui: (s: Aeri) => ReturnType<typeof pilota> | typeof QUIET, max = 300) {
  let min = 99;
  while (!s.done && s.t < max) {
    const o = qui(s);
    if ('deixa' in o && o.deixa) s.deixa();
    s.step(DT, o);
    if (s.fase === 'vola' && !(s.nau === 'ala' && s.i >= s.n)) min = Math.min(min, s.alt);
  }
  return min;
}
for (const que of ['avioneta', 'helicopter', 'ala'] as const)
  test(`${que}: la ruta es pot fer sencera i amb medalla d’or`, () => {
    const g = ruta(que);
    const s = new Aeri(que, g, sota);
    const min = vola(s, pilota);
    console.log(que, s.t.toFixed(1), 's', s.fets.size, 'de', s.n, 'precisió', s.precisio.toFixed(1), 'ràfegues', s.rafegues, 'mínim', min.toFixed(1));
    assert.ok(s.done);
    assert.ok(min > 1.2, `massa a prop de terra: ${min}`);
    assert.equal(s.medalla(g.or, g.plata), 'or');
  });
test('la petita arriba sense tocar res: l’avioneta i l’ala s’hi encaminen soles', () => {
  for (const que of ['avioneta', 'ala'] as const) {
    const g = ruta(que);
    const s = new Aeri(que, g, sota, 1);
    vola(s, () => QUIET);
    console.log('sola', que, s.t.toFixed(1), s.fets.size, 'de', s.n, s.precisio.toFixed(1));
    assert.ok(s.done);
    assert.ok(s.fets.size >= s.n - 1, `${s.fets.size}`);
  }
});
test('ningú xoca ni es perd: volant de qualsevol manera, sempre dins del mapa i per damunt de tot', () => {
  for (const que of ['avioneta', 'helicopter', 'ala'] as const)
    for (let k = 0; k < 6; k++) {
      const s = new Aeri(que, ruta(que), sota, 0, true);
      const o = { ...QUIET };
      let min = 99;
      for (let i = 0; i < 60 * 120; i++) {
        const t = i * DT;
        if (i % 90 === 0) Object.assign(o, { gir: Math.sin(t * 0.7 + k * 2), puja: k % 2 ? -1 : 0, dx: Math.sin(t * 0.05 + k), dz: Math.cos(t * 0.05 + k), boto: k === 4 });
        const [x, z] = [s.x, s.z];
        s.step(DT, o);
        assert.ok(Math.hypot(s.x - x, s.z - z) < 0.5, 'fa un salt');
        if (s.fase === 'vola') min = Math.min(min, s.alt);
      }
      assert.ok(min > 1.2, `${que} ${k}: ${min.toFixed(2)}`);
      assert.ok(s.x >= CEL.x0 - 16 && s.x <= CEL.x1 + 16 && s.z >= CEL.z0 - 16 && s.z <= CEL.z1 + 16 && s.y <= CEL.sostre);
    }
});
test('qui falla una anella continua cap a la següent', () => {
  const g = ruta('avioneta');
  const s = new Aeri('avioneta', g, sota);
  vola(s, (q) => ({ ...pilota(q), puja: 1, boto: true }));
  assert.ok(s.done && s.fets.size < s.n);
  assert.equal(s.medalla(g.or, g.plata), 'bronze');
});
test('l’ala que es queda curta torna a pujar amb una ràfega', () => {
  const g = ruta('ala');
  const s = new Aeri('ala', { ...g, termiques: [] }, sota);
  // round and round, never to the target
  for (let i = 0; i < 60 * 90; i++) s.step(DT, { ...QUIET, gir: 0.6 });
  assert.ok(s.rafegues > 0 && !s.done && s.alt > 0.5);
});
test('els paquets: a la diana compten, a fora en surt un altre', () => {
  const g = ruta('helicopter');
  const s = new Aeri('helicopter', g, sota);
  const l: string[] = [];
  s.onEvent = (e) => void l.push(e);
  while (s.fase !== 'vola') s.step(DT, QUIET);
  assert.ok(s.deixa() && !s.deixa());
  for (let i = 0; i < 300; i++) s.step(DT, QUIET);
  assert.ok(l.includes('fora') && !s.paquet && s.fets.size === 0);
});
test('tots els llocs del mapa surten a la volta, i les dianes són a terra ferma i plana', () => {
  const zones = new Set(ruta('avioneta').punts.map((p) => zoneAt(p.x, p.z)));
  for (const z of ['placa', 'platja', 'pirineu', 'illes', 'andorra', 'garrotxa', 'barcelona', 'girona', 'bigues']) assert.ok(zones.has(z as never) || z === 'placa', z);
  for (const p of [...ruta('helicopter').punts, ruta('ala').fi!]) {
    assert.ok(ferm(w, p.x, p.y, p.z), `${p.x},${p.z}`);
    for (let a = 0; a < 8; a++) assert.ok(Math.abs(sota(p.x + Math.sin(a) * 3.6, p.z + Math.cos(a) * 3.6) - p.y) < 0.6, `diana inclinada a ${p.x},${p.z}`);
  }
  for (const p of ruta('avioneta').punts) assert.ok(p.y - sota(p.x, p.z) > NAUS.avioneta.clar + 2, `${p.nom}: ${(p.y - sota(p.x, p.z)).toFixed(1)}`);
});
