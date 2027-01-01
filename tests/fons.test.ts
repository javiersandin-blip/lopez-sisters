/** Diving without a screen: a robot swims towards what the game points at. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BROLLADORS, CERCLES, COFRE, fonsA, Immersio, Nedadora, PERLES, PROVES, RADI, ROQUES, SOSTRE, type Prova } from '../src/entities/fons.ts';

const DT = 1 / 60;
function busseja(que: Prova, facil: boolean, max = 240) {
  const s = new Immersio(que, facil);
  const q = { x: 0, y: 0, z: 0 };
  let [respira, guia] = [0, 0];
  s.onEvent = (e) => e === 'aire' && respira++;
  for (let t = 0; t < max && !s.done; t += DT) {
    s.seguent(q);
    const p = s.nedadora;
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    // a rock in the way: a little to the side
    guia = ROQUES.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < r.r + 1.1) || (p.v < 0.6 && d > 3) ? 0.9 : guia * 0.97;
    const a = Math.atan2(q.x - p.x, q.z - p.z) + guia;
    const k = que === 'fotos' && d < 3 ? 0 : Math.min(1, d);
    s.step(DT, { x: Math.sin(a) * k, z: Math.cos(a) * k, puja: p.y < q.y + (que === 'corrent' ? 0 : 0.5) });
    if (que === 'fotos' && d < 5) {
      const l = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) || 1;
      s.foto(p, { x: (q.x - p.x) / l, y: (q.y - p.y) / l, z: (q.z - p.z) / l });
    }
    assert.ok(p.y >= fonsA(p.x, p.z) + 0.7 && p.y <= SOSTRE && Math.hypot(p.x, p.z) < RADI, `fora de la badia: ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`);
  }
  return { s, respira };
}
for (const que of PROVES)
  for (const facil of [true, false])
    test(`busseig: ${que} es pot acabar (${facil ? 'Martina' : 'Mireia'})`, () => {
      const { s, respira } = busseja(que, facil);
      assert.ok(s.done, `${s.fetes.size} de ${s.n} en ${s.t.toFixed(0)} s`);
      assert.equal(s.fetes.size, s.n);
      console.log(`   ${que} ${facil ? 'Martina' : 'Mireia'}: ${s.t.toFixed(1)} s, puja a respirar ${respira} cops`);
    });
test('busseig: ningú no es queda sense aire', () => {
  const p = new Nedadora(false);
  let [min, respira] = [1, false];
  for (let t = 0; t < 200; t += DT) {
    p.step(DT, { x: 0.6, z: 0.3, puja: false });
    min = Math.min(min, p.aire);
    respira ||= p.respira;
  }
  assert.ok(respira && min === 0 && p.aire > 0);
  const b = new Nedadora(false);
  [b.x, b.z, b.aire] = [BROLLADORS[1]!.x, BROLLADORS[1]!.z, 0.2];
  for (let t = 0; t < 3; t += DT) b.step(DT, { x: 0, z: 0, puja: false });
  assert.equal(b.aire, 1);
});
test('busseig: res no queda dins d’una roca', () => {
  for (const q of [...PERLES, COFRE, ...CERCLES, ...BROLLADORS])
    for (const r of ROQUES) assert.ok(Math.hypot(q.x - r.x, q.z - r.z) > r.r + 0.4, `${q.x},${q.z}`);
  for (const c of CERCLES) assert.ok(c.y < SOSTRE - 0.3 && c.y > fonsA(c.x, c.z) + 1.5, `cercle ${c.x},${c.z} ${c.y.toFixed(1)}`);
});
