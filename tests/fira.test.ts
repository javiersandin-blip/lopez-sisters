/** The games of the west, played by simple players without any picture. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NIVELLS, Tauler } from '../src/entities/equilibri.ts';
import { Anella, Penals, Vol } from '../src/entities/fira.ts';
import { Rails, Rusa } from '../src/worlds/rusa.ts';
import { PhysicsWorld } from '../src/engine/physics.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { rawHeight, Terrain } from '../src/worlds/terrain.ts';

const DT = 1 / 60;
/** Leans towards the next cell, and back when it goes too fast. */
function juga(t: Tauler) {
  for (let i = 0; i < 60 * 240 && t.estat !== 'fi'; i++) {
    const q = t.guia();
    const k = t.sis === 'mar' ? 1.6 : 1.9;
    t.step(DT, q ? (q.x - t.x) * k - t.vx * 0.75 : 0, q ? (q.z - t.z) * k - t.vz * 0.75 : 0);
  }
}
test('la bola arriba a la meta a tots els taulers de les dues', () => {
  for (const s of ['mar', 'mir'] as const) {
    for (const n of NIVELLS[s]) {
      assert.ok(n.files.every((f) => f.length === n.files[0]!.length), `${n.nom}: files iguals`);
      assert.equal(n.files.join('').match(/S/g)?.length, 1);
      assert.equal(n.files.join('').match(/M/g)?.length, 1);
    }
    const t = new Tauler(s);
    juga(t);
    console.log(s, t.t.toFixed(1), 's', t.caigudes, 'caigudes', t.medalla);
    assert.equal(t.estat, 'fi');
    assert.equal(t.medalla, 'or');
  }
});
test('la bola cau als forats, torna al començament i no travessa les parets', () => {
  const t = new Tauler('mir');
  let caus = 0;
  t.onEvent = (e) => void (caus += Number(e === 'cau'));
  for (let i = 0; i < 60 * 60; i++) {
    t.step(DT, Math.sin(i * 0.013) * 2, Math.cos(i * 0.009) * 2);
    if (t.estat === 'rodola') assert.notEqual(t.cella(Math.floor(t.x), Math.floor(t.z)), '#');
  }
  assert.ok(caus > 0);
});
test('la muntanya russa no toca a terra ni a si mateixa, i les espurnes es poden agafar', () => {
  const r = new Rails();
  for (let s = 0; s < r.len; s += 0.5) {
    const a = r.at(s);
    assert.ok(a.y - rawHeight(a.x, a.z) > 0.7, `a ${s}`);
    for (let q = s + 12; q < s + r.len - 12; q++) {
      const b = r.at(q);
      if (Math.hypot(a.x - b.x, a.z - b.z) < 2.6) assert.ok(Math.abs(a.y - b.y) > 3.4, `es creua a ${s} i ${q}`);
    }
  }
  for (const f of [true, false]) {
    const u = new Rusa(r, f);
    while (!u.done && u.t < 90) {
      const e = u.propera;
      const ara = e && e.s - u.s < 4;
      u.step(DT, ara ? e.lloc : 0, !!ara && e.lloc === 0);
    }
    assert.ok(u.done);
    assert.equal(u.fetes, u.espurnes.length);
  }
});
test('el globus passa per totes les anelles', () => {
  const terrain = new Terrain();
  const L = buildLayout(terrain, new PhysicsWorld(terrain));
  const g = L.goals.find((q) => q.kind === 'vol')!;
  assert.ok(g.kind === 'vol');
  for (const p of g.portes) assert.ok(p.y - Math.max(0, terrain.heightAt(p.x, p.z)) > 3, `anella massa baixa ${p.x},${p.z}`);
  const v = new Vol(L.fira.globus, g.portes, (x, z) => terrain.heightAt(x, z));
  while (!v.done && v.t < 200) {
    const p = v.propera!;
    v.step(DT, p.x - v.x - v.vx * 0.6, p.z - v.z - v.vz * 0.6, v.y + v.vy * 0.6 < p.y);
  }
  console.log('globus', v.t.toFixed(1));
  assert.ok(v.done);
  assert.ok(v.t < g.or, `${v.t}`);
});
test('els penals: cap al costat on no hi ha la portera entra, i es poden parar', () => {
  for (const s of ['mar', 'mir'] as const) {
    const p = new Penals(s, 9.6, 5);
    let i = 0;
    while (p.estat !== 'fi' && p.t < 300) {
      p.aim = p.porter > 0 ? -0.78 : 0.78;
      if (p.estat === 'quieta' && p.k > 0.5 && Math.abs(p.porter) > 0.8) p.xuta(0.5 + (i++ % 3) * 0.1);
      p.step(DT);
    }
    console.log(s, p.gols, 'de', p.xuts);
    assert.equal(p.medalla, 'or');
    const q = new Penals(s, 9.6, 5);
    let para = 0;
    q.onEvent = (e) => void (para += Number(e === 'para'));
    while (q.xuts < 12 && q.estat !== 'fi' && q.t < 300) {
      q.aim = q.porter / 2.6;
      if (q.estat === 'quieta' && q.k > 0.5) q.xuta(0.4);
      q.step(DT);
    }
    assert.ok(para > 2, `${s}: ${para}`);
  }
});
test('l’anella d’or passa un cop per volta', () => {
  const a = new Anella(5, 'mar');
  let t = 0;
  while (!a.done && t < 80) {
    a.step(DT);
    t += DT;
    if (Math.abs(Math.sin(a.a)) < 0.1) a.prova();
  }
  assert.ok(a.done && t > 30 && t < 42, `${t}`);
  const b = new Anella(5, 'mar');
  for (let i = 0; i < 60 * 30; i++) b.step(DT);
  assert.equal(b.perdudes, 4);
});
