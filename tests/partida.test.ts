import assert from 'node:assert/strict';
import test from 'node:test';
import { ABANS, ANTIGA, COPIA, KEY, llegeix, MALMESA, nova, Save, type Calaix } from '../src/engine/save.ts';

const calaix = (ini: Record<string, string> = {}) => {
  const m = new Map(Object.entries(ini));
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } satisfies Calaix & { m: Map<string, string> };
};
const V1 = JSON.stringify({
  v: 1, stars: { salts: 'si', karts1: 'or' }, friends: ['guineu'], coins: 87, best: { cursa: 12.3 }, cursa: { mar: { mode: 'copa', nivell: 2, voltes: 5, model: 'estel' } },
  copes: 1, sis: 'mir', seen: ['inici'], insignies: ['primera'], regals: ['estrelles'], secrets: ['unicorn'], rastre: 'estrelles', pops: 4, mascotes: { gatet: 2, gosset: 1 }, papis: { pap: 1, mam: 0 }, lloc: 'platja', set: { volum: 0.3, musica: false },
});

test('partida: cada germana té les seves estrelles i llumetes', () => {
  const s = new Save(calaix());
  s.data.stars.a = 'si';
  s.guanya(10);
  s.data.sis = 'mir';
  assert.deepEqual(s.data.stars, {});
  assert.equal(s.data.coins, 0);
  s.data.stars.a = 'or';
  s.data.stars.b = 'si';
  assert.equal(s.nStars, 2, 'les mateixes estrelles no compten dues vegades');
  assert.equal(s.de('mar').coins, 10);
  assert.equal(s.de('mar').sis, 'mar');
  s.data.friends.push('guineu');
  assert.deepEqual(s.de('mar').friends, ['guineu'], 'els amics són de totes dues');
});

test('partida: es desa i es torna a llegir igual', () => {
  const c = calaix();
  const s = new Save(c);
  s.data.sis = 'mir';
  s.guanya(33);
  s.data.stars.a = 'plata';
  s.data.set.volum = 0.2;
  s.write();
  const t = new Save(c);
  assert.equal(t.data.sis, 'mir');
  assert.equal(t.data.coins, 33);
  assert.equal(t.data.total, 33);
  assert.equal(t.data.stars.a, 'plata');
  assert.equal(t.data.set.volum, 0.2);
  assert.equal(t.recuperada, false);
});

test('partida: la versió antiga es reparteix sencera i no es toca', () => {
  const c = calaix({ [ANTIGA]: V1 });
  const s = new Save(c);
  for (const q of ['mar', 'mir'] as const) {
    const d = s.de(q);
    assert.deepEqual(d.stars, { salts: 'si', karts1: 'or' });
    assert.equal(d.coins, 87);
    assert.equal(d.total, 87);
    assert.deepEqual(d.secrets, ['unicorn']);
    assert.equal(d.papis.tio, 0);
  }
  assert.equal(s.data.sis, 'mir');
  assert.equal(s.data.set.musica, false);
  assert.equal(s.data.cursa.mar.voltes, 5);
  assert.equal(s.data.cursa.mir.voltes, 3);
  s.data.stars.nova = 'si';
  assert.equal(s.de('mar').stars.nova, undefined, 'no comparteixen el mateix objecte');
  s.write();
  assert.equal(c.m.get(ANTIGA), V1);
});

test('partida: un fitxer malmès recupera la còpia i guarda el que no s’entén', () => {
  const c = calaix();
  const s = new Save(c);
  s.data.stars.a = 'si';
  s.write();
  new Save(c); // opening it leaves the copy
  c.m.set(KEY, c.m.get(KEY)!.slice(0, 60));
  const t = new Save(c);
  assert.equal(t.recuperada, true);
  assert.equal(t.data.stars.a, 'si');
  assert.equal(c.m.get(MALMESA)!.length, 60);
});

test('partida: qualsevol camp estrany s’arregla sense perdre la resta', () => {
  const bona = JSON.parse(new Save(calaix()).exporta());
  bona.nenes.mar.stars = { a: 'si' };
  const dolents = [null, 7, 'x', [], {}, -1, true];
  const camins: [string[], unknown][] = [];
  const walk = (o: Record<string, unknown>, p: string[]) => {
    for (const k of Object.keys(o)) for (const d of dolents) {
      camins.push([[...p, k], d]);
      if (d === null && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) walk(o[k] as Record<string, unknown>, [...p, k]);
    }
  };
  walk(bona, []);
  assert.ok(camins.length > 200);
  for (const [p, v] of camins) {
    const q = structuredClone(bona);
    let o = q;
    for (const k of p.slice(0, -1)) o = o[k];
    o[p.at(-1)!] = v;
    const c = calaix({ [KEY]: JSON.stringify(q) });
    const s = new Save(c);
    for (const sis of ['mar', 'mir'] as const) {
      const d = s.de(sis);
      assert.ok(Number.isInteger(d.coins) && d.coins >= 0 && d.total >= d.coins, p.join('.'));
      for (const k of ['seen', 'insignies', 'regals', 'secrets', 'compres', 'friends'] as const) assert.ok(Array.isArray(d[k]), `${p.join('.')} ${k}`);
      assert.ok(d.stars && d.best && d.mascotes.gatet >= 0 && d.papis.tia >= 0 && d.cursa[sis].voltes > 0 && typeof d.posat.cap === 'string');
    }
    assert.ok(s.data.set.volum >= 0 && s.data.set.volum <= 1);
    // what is not touched stays
    if (!['joc', 'v', 'nenes'].includes(p[0]!)) assert.equal(s.de('mar').stars.a, 'si', p.join('.'));
  }
});

test('partida: exportar, esborrar, importar i desfer', () => {
  const c = calaix();
  const s = new Save(c);
  s.data.stars.a = 'or';
  s.guanya(50);
  s.data.set.volum = 0.1;
  const copia = s.exporta();
  s.reset();
  assert.equal(s.nStars, 0);
  assert.equal(s.data.set.volum, 0.1, 'els ajustos es queden');
  s.reset(); // erasing an empty game does not lose the way back
  assert.equal(s.abans!.estrelles.mar, 1);
  assert.ok(s.desfes());
  assert.equal(s.data.coins, 50);
  s.data.stars.b = 'si';
  assert.ok(s.importa(copia));
  assert.equal(s.data.stars.b, undefined);
  assert.equal(s.abans!.estrelles.mar, 2);
  assert.equal(new Save(c).data.stars.a, 'or', 'queda desada');
  for (const x of ['', 'hola', '{}', '[]', 'null', '{"v":3}', '{"v":2}', '{"v":1}']) assert.equal(s.importa(x), false, x);
  assert.equal(s.data.stars.a, 'or');
});

test('partida: la còpia no porta res més que la partida', () => {
  assert.deepEqual(Object.keys(JSON.parse(new Save(calaix()).exporta())).sort(), Object.keys(nova()).sort());
});

test('partida: sense lloc per desar es pot jugar i s’avisa una vegada', () => {
  const s = new Save({ getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } });
  let n = 0;
  s.onFalla = () => n++;
  s.guanya(3);
  s.write();
  s.write();
  assert.equal(n, 1);
  assert.equal(s.data.coins, 3);
  assert.equal(new Save(null).data.coins, 0);
});

test('partida: una versió més nova no s’esborra', () => {
  const raw = '{"v":9,"nenes":{}}';
  const c = calaix({ [KEY]: raw });
  const s = new Save(c);
  s.write();
  assert.equal(c.m.get(MALMESA), raw);
  assert.equal(llegeix(raw), null);
  assert.ok(c.m.has(KEY) && !c.m.has(ABANS) && !c.m.has(COPIA));
});
