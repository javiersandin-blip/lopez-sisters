/** The snow of Andorra: a robot goes down the runs, builds the snowman and wins the snowball fight. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PhysicsWorld } from '../src/engine/physics.ts';
import type { Sis } from '../src/entities/control.ts';
import { Baixada, Boles, Ninot, gir, guia, recorregut, type Mando } from '../src/entities/esqui.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { ESQUI, PISTES_NEU, TRINEU } from '../src/worlds/pistes.ts';
import { Terrain, zoneAt } from '../src/worlds/terrain.ts';

const terrain = new Terrain();
const w = new PhysicsWorld(terrain);
const L = buildLayout(terrain, w);
const H = (x: number, z: number) => terrain.heightAt(x, z);
const DT = 1 / 60;

function baixa(id: string, sis: Sis, help: number, mando: (b: Baixada, t: number) => Mando) {
  const p = id === 'trineu' ? TRINEU : ESQUI;
  const b = new Baixada(p, recorregut(id, p), sis, help, H);
  let t = 0;
  let top = 0;
  let gap = 0;
  while (!b.done && t < 120) {
    b.step(DT, mando(b, t));
    t += DT;
    top = Math.max(top, b.me.v);
    if (b.pal && b.me.s > 25) gap = Math.max(gap, Math.abs(b.me.s - b.pal.s));
    assert.ok(Number.isFinite(b.me.x + b.me.y + b.me.z + b.me.yaw));
  }
  return { b, t, top, gap };
}

test('les pistes baixen sempre, amb revolts amples i sense obstacles', () => {
  for (const [k, p] of PISTES_NEU.entries()) {
    let turn = 0;
    for (let s = 2; s < p.len - 2; s++) {
      turn = Math.max(turn, Math.abs(gir(p, s)));
      const a = p.at(s);
      assert.ok(p.at(s + 1).y <= a.y + 0.03, `pista ${k} puja a ${s}`);
      assert.equal(zoneAt(a.x, a.z), 'andorra', `pista ${k}: ${s}`);
      for (const lat of [-p.half(s) + 0.5, 0, p.half(s) - 0.5]) {
        const q = p.at(s, lat);
        assert.ok(Math.abs(H(q.x, q.z) - q.y) < 1.3, `pista ${k}: terreny ${H(q.x, q.z).toFixed(2)}, pista ${q.y.toFixed(2)} a ${s}`);
        const o = w.query(q.x, q.z, 0.3).filter((z) => z.y1 > H(q.x, q.z) + 0.3 && z.y0 < H(q.x, q.z) + 1.5 && Math.hypot(z.x - q.x, z.z - q.z) < z.hw + 0.4);
        assert.equal(o.length, 0, `pista ${k}: obstacle a ${s} ${lat.toFixed(1)}`);
      }
    }
    assert.ok(turn < 0.24, `pista ${k}: radi ${(1 / turn).toFixed(1)}`);
  }
});

test('la Martina arriba a baix sense tocar res i amb flocs', () => {
  const { b, t, top, gap } = baixa('esquiMar', 'mar', 0, () => ({ steer: 0, brake: false, hop: false }));
  console.log(`   sola: ${t.toFixed(0)} s, ${b.flocs} flocs, ${top.toFixed(1)} m/s, germana a ${gap.toFixed(1)} m`);
  assert.ok(b.done && t < 45 && b.flocs >= 5);
  assert.ok(gap < 8, 'the sister stays close');
});
test('la Martina amb una mica de traça guanya l’or', () => {
  const { b, t } = baixa('esquiMar', 'mar', 0, (q) => guia(q, 0.8));
  const g = L.goals.find((q) => q.id === 'esquiMar')!;
  console.log(`   ${t.toFixed(0)} s, ${b.flocs} de ${b.r.flocs.length} flocs`);
  assert.ok(g.kind === 'baixada' && b.flocs >= g.or);
});
test('l’eslàlom: l’or demana traça i no fer res no serveix', () => {
  const g = L.goals.find((q) => q.id === 'eslalom')!;
  assert.ok(g.kind === 'baixada');
  const bo = baixa('eslalom', 'mir', 0, (q) => guia(q));
  const no = baixa('eslalom', 'mir', 0, () => ({ steer: 0, brake: false, hop: false }));
  console.log(`   bona: ${bo.b.t.toFixed(1)} s i ${bo.b.passades} portes, ${bo.top.toFixed(1)} m/s; sense girar: ${no.b.t.toFixed(1)} s i ${no.b.passades}`);
  assert.ok(bo.b.done && bo.b.passades >= 13);
  assert.ok(bo.b.t < g.or && bo.b.t > g.or - 6, `or ${g.or}`);
  assert.ok(no.b.done && no.b.t > g.plata);
});
for (const s of ['mar', 'mir'] as const)
  test(`el trineu amb ${s}`, () => {
    const g = L.goals.find((q) => q.id === 'trineu')!;
    const { b, t, top } = baixa('trineu', s, 0, (q) => guia(q));
    console.log(`   ${t.toFixed(0)} s, ${b.flocs} de ${b.r.flocs.length} flocs, ${top.toFixed(1)} m/s`);
    assert.ok(b.done && g.kind === 'baixada' && b.flocs >= g.or);
  });
test('els xocs i les vores frenen però no aturen', () => {
  for (const st of [-1, 1]) {
    const { b, t } = baixa('trineu', 'mir', 0, () => ({ steer: st, brake: false, hop: false }));
    assert.ok(b.done && t < 80, `${t}`);
  }
});

test('el ninot de neu es fa amb tres boles', () => {
  const g = L.goals.find((q) => q.id === 'ninot')!;
  assert.ok(g.kind === 'ninot');
  const n = new Ninot(g.at, g.r, g.boles);
  const p = { x: g.at.x, z: g.at.z + 3 };
  let t = 0;
  let events = '';
  while (!n.fet && t < 200) {
    // behind the ball, as seen from where it has to go: round and round until it is big, then to the circle
    const a = t * 0.5;
    const to = n.gran ? n.at : { x: g.at.x + Math.sin(a) * 3, z: g.at.z + Math.cos(a) * 3 };
    const [dx, dz] = [to.x - n.x, to.z - n.z];
    const l = Math.hypot(dx, dz) || 1;
    const q = { x: n.x - (dx / l) * (n.r + 0.2), z: n.z - (dz / l) * (n.r + 0.2) };
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    const v = Math.min(d, 3 * DT);
    if (d > 1e-3) { p.x += ((q.x - p.x) / d) * v; p.z += ((q.z - p.z) / d) * v; }
    events += n.step(p.x, p.z) || '';
    t += DT;
    assert.ok(Math.hypot(n.x - g.at.x, n.z - g.at.z) <= g.r + 0.01);
  }
  console.log(`   ${t.toFixed(0)} s, ${events}`);
  assert.ok(n.fet && t < 120);
  assert.equal(events.replaceAll('1', ''), '222');
});

for (const s of ['mar', 'mir'] as const)
  test(`la guerra de boles amb ${s}`, () => {
    const g = L.goals.find((q) => q.id === 'boles')!;
    assert.ok(g.kind === 'boles');
    const b = new Boles(g.dianes, s === 'mar');
    let yaw = g.yaw;
    let t = 0;
    while (!b.done && t < 120) {
      const out = b.dianes.findIndex((d) => d.up > 0.3 && d.k > 0.4 && d.hit <= 0 && !b.boles.some((q) => b.dianes[q.to] === d));
      if (out >= 0) {
        const d = b.dianes[out]!;
        const want = Math.atan2(d.x - g.at.x, d.z - g.at.z);
        const e = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
        yaw += Math.max(-2.6 * DT, Math.min(2.6 * DT, e));
        if (Math.abs(e) < 0.1) b.llanca(g.at.x, g.at.y + 1, g.at.z, yaw);
      }
      b.step(DT);
      t += DT;
    }
    console.log(`   ${b.t.toFixed(1)} s`);
    assert.ok(b.done && b.t < 25);
  });
