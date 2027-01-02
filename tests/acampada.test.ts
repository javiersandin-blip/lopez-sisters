/** Camping: marshmallows, embers, the sky and the night that comes and goes. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { angle, Brases, CEL, centre, Cerca, NUVOLS, Torrat } from '../src/entities/acampada.ts';
import { moment, NitCamp } from '../src/worlds/llum.ts';

const DT = 1 / 60;
const torra = (sis: 'mar' | 'mir', prem: (t: Torrat) => boolean, s = 90) => {
  const t = new Torrat(sis);
  for (let i = 0; i < s * 60 && t.estat !== 'fi'; i++) t.step(DT, prem(t));
  return t;
};
test('núvols: traient-los rossos és or, i cremant-los també s’acaba', () => {
  for (const sis of ['mar', 'mir'] as const) {
    const be = torra(sis, (t) => t.c < (t.punt.a + t.punt.b) / 2);
    assert.equal(be.estat, 'fi');
    assert.equal(be.rossos, NUVOLS);
    assert.equal(be.medalla, 'or');
    const mai = torra(sis, (t) => t.cremats < 2 || t.c < (t.punt.a + t.punt.b) / 2);
    assert.equal(mai.estat, 'fi', 'qui en crema dos també acaba');
    assert.ok(mai.cremats === 2 && mai.medalla !== 'or');
  }
  assert.notEqual(torra('mir', () => false, 20).estat, 'fi', 'sense posar-lo al foc no passa res');
});
test('brases: bufant s’encenen; la petita n’ha de fer menys', () => {
  const cops = (sis: 'mar' | 'mir') => {
    const b = new Brases(sis);
    let n = 0;
    while (!b.enceses && n < 40) { b.bufa(); n++; for (let i = 0; i < 20; i++) b.step(DT); }
    return n;
  };
  assert.ok(cops('mar') < cops('mir') && cops('mir') <= 12, `${cops('mar')} ${cops('mir')}`);
});
test('cel: totes les constel·lacions són sobre l’horitzó i no es confonen', () => {
  for (const [i, c] of CEL.entries()) {
    assert.ok(centre(c)[1] > 0.25, `${c.id} massa baixa`);
    assert.ok(c.nom && c.diu.length > 10);
    for (const t of c.tracos) for (const k of t) assert.ok(c.estels[k], `${c.id}: estel ${k}`);
    for (const d of CEL.slice(i + 1)) assert.ok(angle(centre(c), centre(d)) > 0.2, `${c.id} i ${d.id} massa juntes`);
  }
});
test('cel: mirant cada una es troben totes; mirant a terra, cap', () => {
  for (const sis of ['mar', 'mir'] as const) {
    const c = new Cerca(sis);
    let s = 0;
    while (!c.done && s < 120) { const i = c.objectiu([0, 1, 0]); c.step(DT, c.centreDe(i)); s += DT; }
    assert.ok(c.done && c.fetes.length === c.n, `${sis} ${c.fetes}`);
    const no = new Cerca(sis);
    for (let i = 0; i < 1200; i++) no.step(DT, [0, -1, 0]);
    assert.equal(no.fetes.length, 0);
  }
});
test('nit: de qualsevol hora arriba a la nit, s’hi queda i torna a fer-se de dia', () => {
  for (const ara of [moment(0, 'dia'), moment(0, 'nit'), moment(0, 'auto'), moment(400, 'auto')]) {
    const n = new NitCamp();
    n.comenca(ara);
    for (let i = 0; i < 1200; i++) n.step(DT);
    assert.ok(n.on && n.quieta);
    const q = n.q;
    for (let i = 0; i < 600; i++) assert.equal(n.step(DT), false);
    assert.equal(n.q, q, 'no es mou');
    n.alba();
    let fi = 0;
    for (let i = 0; i < 900; i++) fi += Number(n.step(DT));
    assert.equal(fi, 1, 'es fa de dia una sola vegada');
    n.para();
    assert.equal(n.on, false);
  }
});
