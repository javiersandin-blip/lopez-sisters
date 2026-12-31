/** The minigolf: a good robot, a clumsy one and a wild one go round the five holes. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOLA, COBERTA, FORATS, MAX, parets, Partida, tret } from '../src/entities/golf.ts';

const juga = (p: Partida, cop: (p: Partida) => { aim: number; power: number }, mira = (_: Partida) => {}) => {
  for (let k = 0; k < 60 && p.estat !== 'fi'; k++) {
    if (p.estat === 'dins') { p.segueix(); continue; }
    const c = cop(p);
    p.aim = c.aim;
    p.tira(c.power);
    let i = 0;
    for (; i < 60 * 25 && p.estat === 'roda'; i++) { p.step(1 / 60); mira(p); }
    assert.ok(p.estat !== 'roda', `la bola no es para mai al forat ${p.i + 1}`);
  }
  return p.cops;
};
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('els forats són dins de la coberta', () => {
  for (const f of FORATS) for (const v of f.vora) assert.ok(Math.abs(v.x - COBERTA.x) < COBERTA.w / 2 - 0.5 && Math.abs(v.z - COBERTA.z) < COBERTA.d / 2 - 0.5, f.nom);
});
for (const sis of ['mar', 'mir'] as const) {
  test(`${sis}: jugant bé, tots els forats surten al par o per sota`, () => {
    const cops = juga(new Partida(FORATS, sis), (p) => tret(p));
    console.log(`   ${sis}: ${cops.join(' ')}`);
    cops.forEach((c, i) => assert.ok(c <= FORATS[i]!.par, `${FORATS[i]!.nom}: ${c}`));
  });
  test(`${sis}: apuntant recte i amb la força a ull també s’acaba`, () => {
    let tot = 0;
    for (let k = 0; k < 12; k++) {
      const cops = juga(new Partida(FORATS, sis), (p) => ({ aim: p.aim + (rnd() - 0.5) * 0.16, power: Math.min(1, Math.sqrt(p.resta()) * 0.2 * (0.8 + rnd() * 0.5)) }));
      tot += cops.reduce((a, b) => a + b, 0);
      assert.ok(cops.length === FORATS.length && cops.every((c) => c <= MAX));
    }
    console.log(`   ${sis} a ull: ${(tot / 12).toFixed(1)} cops de mitjana`);
  });
}
test('a cops de boig, la bola no surt mai del verd', () => {
  const dins = (p: Partida) => {
    const { vora } = p.forat;
    let n = false;
    vora.forEach((a, i) => { const b = vora[(i + 1) % vora.length]!; if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) n = !n; });
    assert.ok(n, `fora del verd al forat ${p.i + 1}: ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
  };
  for (let k = 0; k < 40; k++) juga(new Partida(FORATS, k % 2 ? 'mar' : 'mir'), () => ({ aim: rnd() * 6.3, power: rnd() }), dins);
  assert.ok(parets(FORATS[1]!).length > 4 && BOLA < 0.2);
});
