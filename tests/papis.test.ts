/** Visits of Papa and Mama, and the horse and the pony, on the real map and without a screen. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBody, PhysicsWorld } from '../src/engine/physics.ts';
import type { SaveData } from '../src/engine/save.ts';
import { Cavalls } from '../src/entities/cavalls.ts';
import { Mover } from '../src/entities/control.ts';
import { Papis, type FetPapis, type Visita } from '../src/entities/papis.ts';
import { noves } from '../src/entities/premis.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { Terrain } from '../src/worlds/terrain.ts';

const DT = 1 / 60;
function mon() {
  const t = new Terrain();
  const w = new PhysicsWorld(t);
  return { w, L: buildLayout(t, w) };
}
const QUIET = { mx: 0, mz: 0, jump: false, hold: false };

/** A girl who hugs, plays and runs as a child would: straight to them, still when Mama looks. */
function visita(w: PhysicsWorld, at: { x: number; y: number; z: number }, qui: Visita, o: { sis?: 'mar' | 'mir'; ferma?: boolean; llars?: ConstructorParameters<typeof Papis>[0] } = {}) {
  const p = new Papis(o.llars ?? []);
  const m = new Mover(o.sis ?? 'mar');
  m.place(at.x, w.support(at.x, at.z, at.y + 1).y, at.z);
  const fets: FetPapis[] = [];
  p.onFet = (f) => fets.push(f);
  p.torn = ['ell', 'ella', 'tots'].indexOf(qui);
  p.wait = 0;
  let mou = false;
  const run = (sec: number, permis: 'si' | 'no' | 'pausa' = 'si') => {
    for (let i = 0; i < sec * 60; i++) {
      const a = p.a.body;
      const d = Math.hypot(a.x - m.body.x, a.z - m.body.z);
      const go = (p.estat === 'atrapa' || (p.estat === 'paret' && (!o.ferma || !p.mirant))) && d > 0.6;
      const k = 1 / Math.max(d, 0.01);
      m.update(w, go ? { mx: (a.x - m.body.x) * k, mz: (a.z - m.body.z) * k, jump: false, hold: false } : QUIET, DT);
      mou ||= go;
      p.update(DT, w, m.body, m.yaw, permis, m.t.speed);
      const can = p.pot(m.body);
      if (can === 'abraca') p.abraca();
      else if (can === 'juga') p.juga(w, m.body, m.yaw);
    }
  };
  return { p, m, fets, run };
}

test('papis: visita sencera a cada zona, amb abraçada, joc, premi i comiat', () => {
  const { w, L } = mon();
  for (const stop of L.stops) for (const qui of ['ell', 'ella', 'tots'] as const) for (const sis of ['mar', 'mir'] as const) {
    const v = visita(w, { x: stop.out.x, y: stop.y, z: stop.out.z }, qui, { sis, ferma: true });
    for (let i = 0; i < 130 && (!i || v.p.aqui); i++) v.run(1);
    const n = (f: FetPapis) => v.fets.filter((q) => q === f).length;
    const que = `${stop.id} ${qui} ${sis}: ${v.fets.join(' ')}`;
    assert.equal(n('abraca'), 1, que);
    assert.equal(n('premi'), 1, que);
    assert.equal(n('adeu'), 1, que);
    if (qui === 'ell') assert.equal(n('pillat'), 2, que);
    if (qui === 'ella') assert.ok(n('tocada') === 1 && n('vista') === 0, que);
    assert.ok(!v.p.aqui && v.p.wait > 0, que);
  }
});

/** Same visits for the uncle and the aunt. She runs away from him in circles, and jumps when told. */
function ambTiets(at: { x: number; y: number; z: number }, qui: Visita, sis: 'mar' | 'mir', o: { quieta?: boolean; llars?: ConstructorParameters<typeof Papis>[0] } = {}) {
  const { w } = MON;
  const p = new Papis(o.llars ?? [], 'tiets');
  const m = new Mover(sis);
  m.place(at.x, w.support(at.x, at.z, at.y + 1).y, at.z);
  const fets: FetPapis[] = [];
  let ara = false;
  p.onFet = (f) => { fets.push(f); ara = f === 'ara'; };
  p.torn = ['ell', 'ella', 'tots'].indexOf(qui);
  p.wait = o.llars ? 99 : 0;
  for (let i = 0; i < 120 * 60 && (i < 120 || p.aqui); i++) {
    const a = p.a.body;
    const run = p.estat === 'empaita' && !o.quieta;
    const s = Math.atan2(m.body.x - a.x, m.body.z - a.z) + 0.8;
    m.update(w, { mx: run ? Math.sin(s) : 0, mz: run ? Math.cos(s) : 0, jump: ara && !o.quieta, hold: false }, DT);
    ara = false;
    p.update(DT, w, m.body, m.yaw, 'si', m.t.speed);
    const can = p.pot(m.body);
    if (can === 'abraca') p.abraca();
    else if (can === 'juga') p.juga(w, m.body, m.yaw);
    if (o.llars && fets.includes('premi')) break;
  }
  return { p, fets, n: (f: FetPapis) => fets.filter((q) => q === f).length };
}
const MON = mon();
test('tiets: visita sencera a cada zona, amb el seu joc', () => {
  for (const stop of MON.L.stops) for (const qui of ['ell', 'ella', 'tots'] as const) for (const sis of ['mar', 'mir'] as const) {
    const v = ambTiets({ x: stop.out.x, y: stop.y, z: stop.out.z }, qui, sis);
    const que = `${stop.id} ${qui} ${sis}: ${v.fets.join(' ')}`;
    assert.ok(v.n('abraca') === 1 && v.n('premi') === 1 && v.n('adeu') === 1 && !v.p.aqui, que);
    if (qui === 'ella') assert.equal(v.n('salt'), 5, que);
    if (qui === 'ell') assert.ok(v.n('cansat') === 1 && v.n('pessigolles') < 7, que);
  }
});
test('tiets: quieta també acaba bé, i esperen a la platja i a la neu', () => {
  assert.ok(ambTiets({ x: 0, y: 4, z: 11 }, 'ell', 'mar', { quieta: true }).fets.includes('premi'));
  assert.ok(ambTiets({ x: 0, y: 4, z: 11 }, 'ella', 'mar', { quieta: true }).fets.includes('adeu'));
  const { w, L } = MON;
  assert.equal(L.tiets.length, 2);
  for (const [i, q] of L.tiets.entries()) {
    const v = ambTiets({ x: q.x + Math.sin(q.yaw) * 1.7, y: q.y, z: q.z + Math.cos(q.yaw) * 1.7 }, 'ell', 'mir', { llars: L.tiets });
    assert.equal(v.fets[0], 'casa', `lloc ${i}`);
    assert.ok(v.fets.includes('premi'), `lloc ${i}: ${v.fets.join(' ')}`);
    for (const p of [v.p.ell, v.p.ella]) assert.ok(Math.abs(p.body.y - q.y) < 0.5 && !p.body.swimming && !w.blocked(p.body.x, p.body.y + 0.8, p.body.z, 0.15), `lloc ${i} ${p.qui} ${p.body.y}`);
  }
});

test('papis: moure’s quan la mama mira no fa perdre', () => {
  const { w } = mon();
  const v = visita(w, { x: 0, y: 4, z: 11 }, 'ella');
  v.run(60);
  assert.ok(v.fets.includes('premi'), v.fets.join(' '));
});

test('papis: ningú els fa cas i marxen; amb una cursa desapareixen', () => {
  const { w } = mon();
  const v = visita(w, { x: 0, y: 4, z: 11 }, 'ell');
  v.p.pot = () => null;
  v.run(60);
  assert.ok(v.fets.includes('adeu') && !v.fets.includes('abraca'), v.fets.join(' '));
  const u = visita(w, { x: 0, y: 4, z: 11 }, 'tots');
  u.run(2);
  assert.ok(u.p.aqui);
  u.run(0.1, 'no');
  assert.ok(!u.p.aqui);
});

test('papis: són a casa, drets i a terra, i donen berenar', () => {
  const { w, L } = mon();
  assert.equal(L.papis.length, 3);
  for (const [i, q] of L.papis.entries()) {
    const at = { x: q.x + Math.sin(q.yaw) * 1.7, y: q.y, z: q.z + Math.cos(q.yaw) * 1.7 };
    const v = visita(w, at, 'ell', { llars: L.papis });
    v.p.wait = 99;
    v.run(0.5);
    assert.equal(v.fets[0], 'casa', `llar ${i}`);
    for (const p of [v.p.ell, v.p.ella]) assert.ok(Math.abs(p.body.y - q.y) < 0.4 && !w.blocked(p.body.x, p.body.y + 0.8, p.body.z, 0.15), `llar ${i} ${p.qui}: ${p.body.x.toFixed(1)},${p.body.y.toFixed(1)},${p.body.z.toFixed(1)}`);
    v.run(12);
    assert.ok(v.fets.includes('premi'), `llar ${i}: ${v.fets.join(' ')}`);
    assert.ok(v.p.aqui, 'they stay at home');
  }
});

test('cavalls: esperen a la quadra, es munten, es baixen i tornen', () => {
  const { w, L } = mon();
  const movers = { mar: new Mover('mar'), mir: new Mover('mir') };
  const c = new Cavalls(L.quadres);
  for (const q of L.quadres) {
    c.torna();
    const me = makeBody(0.3, 1);
    Object.assign(me, { x: q.x, y: q.y, z: q.z + 3 });
    c.update(w, me, movers);
    for (const s of ['mar', 'mir'] as const) {
      const h = c[s];
      assert.ok(Math.hypot(h.x - q.x, h.z - q.z) < 2.6 && Math.abs(h.y - q.y) < 0.7, `quadra ${q.x},${q.z} ${s}`);
      assert.ok(!w.blocked(h.x, h.y + 0.6, h.z, 0.4), `quadra ${q.x},${q.z} ${s} blocked`);
      movers[s].place(h.x, h.y, h.z, h.yaw);
    }
    Object.assign(me, { x: c.mir.x + 1, y: c.mir.y, z: c.mir.z });
    assert.ok(c.prop('mir', me));
    c.munta(movers);
    assert.ok(movers.mir.t.speed > 9 && movers.mar.t.speed > 8 && !c.prop('mir', me));
    for (let i = 0; i < 90; i++) for (const s of ['mar', 'mir'] as const) movers[s].update(w, { mx: Math.sin(q.yaw), mz: Math.cos(q.yaw), jump: i === 40, hold: true }, DT);
    for (let i = 0; i < 60; i++) for (const s of ['mar', 'mir'] as const) movers[s].update(w, QUIET, DT);
    c.update(w, movers.mir.body, movers);
    const [x, z] = [c.mir.x, c.mir.z];
    c.baixa(w, movers);
    assert.equal(movers.mir.t.speed, 6.5);
    assert.ok(Math.hypot(movers.mir.body.x - x, movers.mir.body.z - z) > 0.8, 'she gets off beside it');
    assert.ok(Math.hypot(c.mir.x - x, c.mir.z - z) < 0.01, 'the horse stays');
  }
});

test('insígnies: en família i bona genet', () => {
  const d = { stars: { salts: 'si' }, friends: [], insignies: [], tocats: [], secrets: [], pops: 0, mascotes: { gatet: 0, gosset: 0 }, papis: { pap: 1, mam: 0 } } as unknown as SaveData;
  const g: never[] = [];
  assert.ok(noves(d, g).some((b) => b.id === 'genet'));
  assert.ok(!d.insignies.includes('familia'));
  d.papis.mam = 1;
  assert.ok(noves(d, g).some((b) => b.id === 'familia'));
});
