/** Amusement park, adventure park, bicycles and the golden: rules played by robots, without a scene. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBody, PhysicsWorld } from '../src/engine/physics.ts';
import { Cavalls, RODES } from '../src/entities/cavalls.ts';
import { Mover, type Sis } from '../src/entities/control.ts';
import { Pilot } from '../src/entities/pilot.ts';
import { updateMotions } from '../src/worlds/motion.ts';
import { Golden } from '../src/entities/golden.ts';
import type { Papis } from '../src/entities/papis.ts';
import { AVIO, Corda, RINK, Tiro, Vola, Xocs } from '../src/entities/parcs.ts';
import { Cable } from '../src/worlds/cable.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { Terrain } from '../src/worlds/terrain.ts';

const DT = 1 / 60;
const rng = (a: number) => () => ((a = (a * 16807) % 2147483647) / 2147483647);
const w = new PhysicsWorld(new Terrain());
const L = buildLayout(w.terrain as Terrain, w);

test('autos de xoc: qui persegueix peta els globus i ningú no surt de la pista', () => {
  for (const s of ['mar', 'mir'] as Sis[]) for (let k = 1; k < 6; k++) {
    const x = new Xocs(s, 0, rng(k * 77));
    for (let t = 0; t < 120 && !x.done; t += DT) {
      const [a, p] = [x.cotxes[0]!, x.presa];
      x.step(DT, p ? p.x - a.x : -a.x, p ? p.z - a.z : -a.z);
      for (const c of x.cotxes) assert.ok(Math.abs(c.x) < RINK.hw + 0.6 && Math.abs(c.z) < RINK.hd + 0.6, 'inside');
    }
    assert.ok(x.done, `${s} ${k}: ${x.petats}/${x.n}`);
    assert.notEqual(x.medalla, 'bronze', `${s} ${k}: ${x.t.toFixed(1)} s`);
  }
});
test('autos de xoc: sense tocar res no es guanya', () => {
  const x = new Xocs('mir', 0, rng(5));
  for (let t = 0; t < 40; t += DT) x.step(DT, 0, 0);
  assert.equal(x.petats, 0);
});

test('avió: totes les estrelles són a l’abast de qui puja i baixa a temps', () => {
  for (const facil of [true, false]) for (let k = 1; k < 20; k++) {
    const v = new Vola(facil, rng(k * 91));
    let t = 0;
    for (; t < 60 && !v.done; t += DT) v.step(DT, !!v.propera && v.propera.h > v.h + v.vh * 0.15);
    assert.ok(v.done && Math.abs(t - 3 - (AVIO.voltes * 6.283) / AVIO.w) < 0.5);
    assert.equal(v.medalla, 'or', `${facil} ${k}: ${v.n}/${v.estrelles.length}`);
  }
  const q = new Vola(false, rng(3));
  for (let t = 0; t < 60; t += DT) q.step(DT, false);
  assert.notEqual(q.medalla, 'or', 'standing still is not enough');
});

const camins = () => [...L.cables, ...L.goals.filter((g) => g.kind === 'tirolina')].map((c) => new Cable(c));
test('tirolines: baixen sempre, no toquen res i deixen a la plataforma', () => {
  for (const [i, c] of camins().entries()) {
    assert.ok(c.a.y - c.b.y > 1.5, `cable ${i} goes down`);
    const t = new Tiro(c);
    let temps = 0;
    for (; temps < 40 && !t.done; temps += DT) t.step(DT);
    assert.ok(t.done, `cable ${i}: ${t.s.toFixed(1)}/${c.fi.toFixed(1)}`);
    for (let s = 2.9; s < c.fi - 2; s += 0.5) {
      const q = c.at(s);
      const peu = q.y - 2.3;
      const terra = w.terrain.heightAt(q.x, q.z);
      assert.ok(peu > terra + 0.15, `cable ${i} at ${s}: feet ${peu.toFixed(1)}, ground ${terra.toFixed(1)}`);
      assert.ok(!w.blocked(q.x, q.y - 1, q.z, 0.35), `cable ${i} at ${s} of ${c.fi.toFixed(1)}: something in the way (${q.x.toFixed(1)}, ${q.z.toFixed(1)})`);
    }
    const s = w.support(c.b.x, c.b.z, c.b.y + 0.4);
    assert.ok(Math.abs(s.y - c.b.y) < 0.1, `cable ${i} lands on its deck`);
  }
});
test('gran tirolina: gronxant-se a temps es toquen totes les estrelles', () => {
  const g = L.goals.find((q) => q.kind === 'tirolina')!;
  for (const facil of [true, false]) for (let k = 1; k < 12; k++) {
    const t = new Tiro(new Cable(g as never), true, facil, rng(k * 31));
    assert.ok(t.espurnes.length >= 5);
    for (let s = 0; s < 40 && !t.done; s += DT) t.step(DT, t.propera?.lloc ?? 0);
    assert.equal(t.medalla, 'or', `${facil} ${k}: ${t.n}/${t.espurnes.length}`);
  }
});

test('corda fluixa: es travessa compensant, i sense fer res es cau', () => {
  const g = L.goals.find((q) => q.kind === 'corda')! as unknown as { a: { x: number }; b: { x: number } };
  const len = Math.abs(g.b.x - g.a.x);
  for (const s of ['mar', 'mir'] as Sis[]) {
    const c = new Corda(len, s);
    let ant = 0;
    let t = 0;
    for (; t < 60 && !c.done; t += DT) {
      const d = (c.q - ant) / DT;
      ant = c.q;
      c.step(DT, -(c.q * 2 + d * 0.8), Math.abs(c.q) < 0.6);
    }
    assert.ok(c.done && c.caigudes === 0, `${s}: ${c.s.toFixed(1)} m, ${c.caigudes} falls`);
    assert.ok(t < 20, `${s}: ${t.toFixed(0)} s`);
  }
  const q = new Corda(len, 'mir');
  for (let t = 0; t < 12; t += DT) q.step(DT, 0, true);
  assert.ok(q.caigudes > 0);
});

test('bicis: esperen a l’aparcabicis, corren més que a peu i tornen', () => {
  const movers = { mar: new Mover('mar'), mir: new Mover('mir') };
  const c = new Cavalls(L.bicis, RODES, [0.62, 0.95]);
  assert.ok(L.bicis.length >= 3);
  for (const q of L.bicis) {
    c.torna();
    const me = makeBody(0.3, 1);
    Object.assign(me, { x: q.x, y: q.y, z: q.z + 3 });
    c.update(w, me, movers);
    for (const s of ['mar', 'mir'] as const) {
      assert.ok(Math.hypot(c[s].x - q.x, c[s].z - q.z) < 1.5 && Math.abs(c[s].y - q.y) < 0.6, `bici ${q.x},${q.z}`);
      movers[s].place(c[s].x, c[s].y, c[s].z, c[s].yaw);
    }
    const peu = new Mover('mir').t.speed;
    c.munta(movers);
    assert.ok(movers.mir.t.speed > peu * 1.5 && movers.mar.t.speed > peu);
    c.baixa(w, movers);
    assert.equal(movers.mir.t.speed, peu);
  }
});

test('golden: ve amb els tiets, els segueix, es deixa acariciar i marxa amb ells', () => {
  const q = L.stops.find((s) => s.id === 'parc') ?? L.stops[0]!;
  // towards the lawn: this uncle would go through the van, and the dog cannot
  const a = { body: makeBody(0.3, 1.7), yaw: -Math.PI / 2, speed: 0 };
  Object.assign(a.body, { x: q.out.x, y: q.out.y, z: q.out.z });
  const p = { aqui: false, a, b: a, estat: 'passeja' };
  const g = new Golden();
  const fets: string[] = [];
  g.onFet = (f) => fets.push(f);
  const me = makeBody(0.3, 1);
  Object.assign(me, { x: q.out.x + 1, y: q.out.y, z: q.out.z });
  const run = (s: number, each?: () => void) => { for (let t = 0; t < s; t += DT) { each?.(); g.update(DT, w, p as unknown as Papis, me); } };
  run(1);
  assert.ok(!g.aqui);
  p.aqui = true;
  run(0.1);
  assert.ok(g.aqui && fets.includes('arriba'));
  run(3);
  assert.ok(g.seu, 'it sits beside them');
  // they walk ten metres
  run(4, () => { a.speed = 2; a.body.x += Math.sin(a.yaw) * 2 * DT; a.body.z += Math.cos(a.yaw) * 2 * DT; a.body.y = w.support(a.body.x, a.body.z, a.body.y + 0.5).y; });
  assert.ok(Math.hypot(g.body.x - a.body.x, g.body.z - a.body.z) < 2.6, 'it follows');
  a.speed = 0;
  Object.assign(me, { x: g.body.x + 1, y: g.body.y, z: g.body.z });
  assert.ok(g.pot(me));
  g.acaricia();
  run(1);
  assert.equal(g.estat, 'caricia');
  run(3);
  assert.equal(g.estat, 'segueix');
  p.aqui = false;
  run(0.1);
  assert.ok(!g.aqui && fets.at(-1) === 'puf');
});

test('circuit dels arbres: es puja fins a la tirolina amb totes dues', () => {
  for (const sis of ['mar', 'mir'] as Sis[]) {
    const w = new PhysicsWorld(new Terrain());
    const L = buildLayout(w.terrain as Terrain, w);
    const c = L.goals.find((g) => g.id === 'circuit')!;
    const y = c.at.y;
    const logs = L.motions.map((q) => q.solid).filter((s) => Math.hypot(s.x + 131.3, s.z + 85.2) < 3).sort((a, b) => a.x - b.x);
    assert.equal(logs.length, 2);
    const fix = (x: number, up: number, z: number) => () => ({ x, y: y + up, z });
    const cami = [fix(-144.9, 0.8, -84.2), fix(-143.7, 1.6, -82.6), fix(-141, 2.4, -81.8), fix(-133.8, 2.4, -81.8), ...logs.map((s) => () => ({ x: s.x, y: s.y1, z: s.z })), fix(-127.6, 4, -89.4)];
    const m = new Mover(sis);
    const p = new Pilot();
    m.place(c.at.x, y + 0.1, c.at.z);
    let t = 0;
    for (const [i, f] of cami.entries()) {
      let ok = false;
      for (let k = 0; k < 9 / DT && !ok; k++) {
        updateMotions(L.motions, t, DT);
        const q = f();
        const d = p.drive(m, w, q, DT, 0.3);
        m.update(w, p.cmd, DT);
        t += DT;
        ok = d < 0.7 && m.body.grounded && Math.abs(m.body.y - q.y) < 0.4;
      }
      assert.ok(ok, `${sis}, step ${i}: ${m.body.x.toFixed(1)}, ${(m.body.y - y).toFixed(1)}, ${m.body.z.toFixed(1)}`);
    }
  }
});
