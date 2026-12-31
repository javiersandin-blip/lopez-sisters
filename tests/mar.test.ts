/** The sea of Calonge: a robot takes out the boards and the boat, and builds the sand castle. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overlaps, PhysicsWorld, topAt } from '../src/engine/physics.ts';
import { ANELL, Castell, MAR, Nau, navegable, PAS_BOIA, Prova, rumb, segueix, type Aigua } from '../src/entities/aigua.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { Terrain, zoneAt } from '../src/worlds/terrain.ts';

const terrain = new Terrain();
const w = new PhysicsWorld(terrain);
const L = buildLayout(terrain, w);
const DT = 1 / 60;
const aigua: Aigua = {
  heightAt: (x, z) => terrain.heightAt(x, z),
  xoca: (x, z, r) => w.query(x, z, r).some((s) => s.y0 < 1.6 && topAt(s, x, z) > -0.3 && overlaps(s, x, z, r)),
};
const mars = L.goals.flatMap((g) => (g.kind === 'aigua' ? [g] : []));

test('les barques i les taules surten d’aigua fonda i s’hi arriba a peu', () => {
  for (const a of [...L.amarres, ...mars.map((g) => g.amarra)]) {
    assert.ok(navegable(aigua, a.que, a.nau.x, a.nau.z), `${a.que} ${a.nau.x},${a.nau.z}`);
    const s = w.support(a.at.x, a.at.z, a.at.y + 0.5);
    assert.ok(!s.water && Math.abs(s.y - a.at.y) < 0.3, `${a.que} a terra: ${s.y}`);
    assert.ok(Math.hypot(a.nau.x - a.at.x, a.nau.z - a.at.z) < 9);
  }
});
for (const g of mars)
  test(`${g.nom}: es pot fer, i l’or demana traça`, () => {
    for (const p of g.punts) assert.ok(navegable(aigua, g.amarra.que, p.x, p.z), `${p.x},${p.z}`);
    const n = new Nau(g.amarra.que, aigua);
    n.posa(g.amarra.nau.x, g.amarra.nau.z, g.amarra.nau.yaw);
    const pal = new Nau('taula', aigua);
    pal.posa(n.x - 2, n.z - 1.2, n.yaw);
    const p = new Prova(g.que, g.punts, g.amarra.nau, n);
    if (g.que === 'portes') for (const q of p.portes) for (const k of [-1, 1]) assert.ok(navegable(aigua, 'taula', q.x + Math.cos(q.yaw) * PAS_BOIA * k, q.z - Math.sin(q.yaw) * PAS_BOIA * k));
    let xocs = 0;
    n.onEvent = (e) => (xocs += Number(e === 'xoc'));
    let t = 0;
    let gap = 0;
    while (!p.done && t < 150) {
      const r = rumb(p);
      p.step(DT, r.x, r.z);
      segueix(pal, n, DT);
      if (t > 6) gap = Math.max(gap, Math.hypot(pal.x - n.x, pal.z - n.z));
      t += DT;
      assert.ok(navegable(aigua, g.amarra.que, n.x, n.z), `fora de l’aigua ${n.x.toFixed(1)},${n.z.toFixed(1)}`);
      assert.equal(zoneAt(n.x, n.z), 'platja');
    }
    console.log(`   ${p.t.toFixed(1)} s, ${p.fetes} de ${p.n}, ${xocs} xocs, germana a ${gap.toFixed(1)} m; acaba a ${n.x.toFixed(0)},${n.z.toFixed(0)}`);
    assert.ok(p.done, `s’atura a ${p.i} ${n.x.toFixed(1)},${n.z.toFixed(1)}`);
    if (g.or) assert.ok(p.t < g.or && p.t > g.or - 9, `or ${g.or}: ${p.t}`);
    if (g.amarra.que === 'taula') assert.ok(gap < 16);
  });
test('empenyent cap a qualsevol lloc no surten mai de l’aigua ni queden encallades', () => {
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const que of ['taula', 'barca'] as const) {
    const a = L.amarres.find((q) => q.que === que)!;
    const n = new Nau(que, aigua);
    n.posa(a.nau.x, a.nau.z, a.nau.yaw);
    let quieta = 0;
    let pitjor = 0;
    let on = '';
    let alliberada = 0;
    let far = 0;
    let dir = 0;
    for (let i = 0; i < 60 * 400; i++) {
      if (i % 150 === 0) dir = r() * Math.PI * 2;
      if (r() < 0.004) n.impuls();
      if (r() < 0.004) n.salta();
      n.step(DT, Math.sin(dir), Math.cos(dir));
      quieta = n.v < 0.3 ? quieta + DT : 0;
      if (quieta > pitjor) [pitjor, on] = [quieta, `${n.x.toFixed(0)},${n.z.toFixed(0)}`];
      // stopped against something: some direction must set it free soon
      if (quieta >= 1 && quieta < 1 + DT) {
        let millor = 99;
        for (let k = 0; k < 8; k++) {
          const c = Object.assign(new Nau(que, aigua), n, { onEvent: () => {} });
          let t = 0;
          while (t < 6 && Math.hypot(c.x - n.x, c.z - n.z) < 1.5) {
            c.step(DT, Math.sin((k * Math.PI) / 4), Math.cos((k * Math.PI) / 4));
            t += DT;
          }
          millor = Math.min(millor, t);
        }
        alliberada = Math.max(alliberada, millor);
      }
      far = Math.max(far, Math.hypot(n.x, n.z - 60));
      assert.ok(navegable(aigua, que, n.x, n.z) && n.x >= MAR.x0 && n.x <= MAR.x1);
    }
    console.log(`   ${que}: parada com a molt ${pitjor.toFixed(1)} s a ${on} (se’n surt en ${alliberada.toFixed(1)} s), lluny ${far.toFixed(0)} m`);
    assert.ok(alliberada < 2.5, `costa ${alliberada.toFixed(1)} s de treure`);
  }
});
test('el castell: la Martina té més marge i esperar l’anell sempre dona una torre perfecta', () => {
  const g = L.goals.find((q) => q.id === 'castellSorra')!;
  assert.ok(g.kind === 'torres');
  assert.ok(terrain.heightAt(g.aigua.x, g.aigua.z) > -0.5 && Math.hypot(g.aigua.x - g.at.x, g.aigua.z - g.at.z) < 7);
  for (const s of ['mar', 'mir'] as const) {
    const c = new Castell(g.n, s);
    let finestra = 0;
    while (!c.done) {
      c.omple();
      let dins = 0;
      for (let i = 0; i < 60 * 8; i++) {
        c.step(DT);
        if (Math.abs(c.anell - ANELL) < c.marge(0)) dins += DT;
      }
      finestra = dins / 8;
      while (Math.abs(c.anell - ANELL) > 0.05) c.step(DT);
      assert.equal(c.posa(), 2);
      assert.equal(c.plena, false);
    }
    console.log(`   ${s}: l’anell és bo el ${(finestra * 100).toFixed(0)} % del temps`);
    assert.equal(c.perfectes, g.n);
    assert.ok(s === 'mar' ? finestra > 0.2 : finestra > 0.1 && finestra < 0.25);
  }
  const c = new Castell(1, 'mir');
  c.omple();
  assert.equal(c.posa(), 0, 'pressing at once is not perfect');
});
