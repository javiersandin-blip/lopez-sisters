import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Save } from '../src/engine/save.ts';
import { clau, compra, estat, model, peca, PECES, posa, posada } from '../src/entities/botiga.ts';
import { REGALS } from '../src/entities/premis.ts';
import { SECRETS } from '../src/entities/secretsdades.ts';

const nou = (coins = 0) => {
  const s = new Save(null);
  s.guanya(coins);
  return s;
};

test('botiga: cada peça té nom propi, preu i model', () => {
  assert.equal(new Set(PECES.map(clau)).size, PECES.length);
  const glb = readFileSync(new URL('../public/models/mon.glb', import.meta.url)).toString('latin1');
  for (const p of PECES) {
    assert.ok(p.regal ? p.preu === 0 && REGALS.some((r) => r.id === p.id && r.rastre) : p.preu > 0, p.id);
    if (p.lloc !== 'rastre') assert.ok(glb.includes(`"${model(p)}"`), model(p));
    if (p.secret) assert.ok(SECRETS.some((s) => s.id === p.secret));
    assert.equal(peca(clau(p)), p);
  }
});

test('botiga: comprar gasta del moneder i no del total', () => {
  const s = nou(100);
  const d = s.data;
  const llac = peca('llac')!;
  assert.ok(compra(d, llac));
  assert.equal(d.coins, 80);
  assert.equal(d.total, 100);
  assert.ok(posada(d, llac));
  assert.equal(compra(d, llac), false, 'no es paga dues vegades');
  assert.equal(d.coins, 80);
});

test('botiga: sense prou llumetes o sense el secret no es pot', () => {
  const d = nou(50).data;
  assert.equal(estat(d, peca('corona')!), 'falten');
  assert.equal(compra(d, peca('corona')!), false);
  const ric = nou(999).data;
  assert.equal(estat(ric, peca('banya')!), 'secret');
  assert.equal(compra(ric, peca('banya')!), false);
  ric.secrets.push('unicorn');
  assert.ok(compra(ric, peca('banya')!));
  assert.equal(estat(ric, peca('estrelles')!), 'regal');
  posa(ric, peca('estrelles')!);
  assert.equal(ric.rastre, '');
});

test('botiga: una peça a cada lloc, i es pot treure', () => {
  const d = nou(999).data;
  compra(d, peca('llac')!);
  compra(d, peca('pirata')!);
  compra(d, peca('u_cors')!);
  compra(d, peca('rcors')!);
  assert.deepEqual(d.posat, { cap: 'pirata', cara: 'u_cors', esquena: '' });
  assert.equal(d.rastre, 'rcors');
  posa(d, peca('llac')!);
  assert.equal(d.posat.cap, 'llac');
  posa(d, peca('llac')!);
  assert.equal(d.posat.cap, '');
});

test('botiga: la roba és només de qui la compra i es conserva en desar', () => {
  const s = nou(200);
  compra(s.data, peca('capa')!);
  assert.equal(s.de('mir').posat.esquena, '');
  const t = new Save(null);
  assert.ok(t.importa(s.exporta()));
  assert.equal(t.de('mar').posat.esquena, 'capa');
  assert.equal(t.de('mar').coins, 110);
});
