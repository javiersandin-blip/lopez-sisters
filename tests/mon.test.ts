/** A robot plays every route with the real physics and the sister it is meant for. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PhysicsWorld } from '../src/engine/physics.ts';
import { Mover, type Sis } from '../src/entities/control.ts';
import { Pilot, type Point } from '../src/entities/pilot.ts';
import { buildLayout } from '../src/worlds/layout.ts';
import { updateMotions } from '../src/worlds/motion.ts';
import { PATHS, Terrain } from '../src/worlds/terrain.ts';

const terrain = new Terrain();
import { MUNTURA, RODES } from '../src/entities/cavalls.ts';

const DT = 1 / 60;

function world() {
  const w = new PhysicsWorld(terrain);
  return { w, L: buildLayout(terrain, w) };
}

function run(sis: Sis, route: Point[], start = route[0]!, limit = 14, munta?: 'cavall' | 'bici') {
  const { w, L } = world();
  const m = new Mover(sis);
  if (munta) m.ride((munta === 'bici' ? RODES : MUNTURA)[sis]);
  const p = new Pilot();
  m.place(start.x, start.y + 0.1, start.z);
  let t = 0;
  for (let i = 0; i < route.length; i++) {
    const to = route[i]!;
    const t0 = t;
    let bounced = false;
    m.onEvent = (e) => (bounced ||= e === 'bounce');
    for (;;) {
      updateMotions(L.motions, t, DT);
      // wait for a moving platform to be close
      const d = p.drive(m, w, to, DT, 0.3);
      m.update(w, p.cmd, DT);
      t += DT;
      if (d < 0.75 && bounced && [...L.bouncers, ...L.vents].some((b) => Math.hypot(b.x - to.x, b.z - to.z) < 0.5)) break;
      if (d < 0.75 && m.body.grounded && Math.abs(m.body.y - to.y) < 1.7) break;
      if (process.env.TRACE && i === +process.env.TRACE && Math.round(t * 60) % 6 === 0) console.log(m.body.x.toFixed(2), m.body.y.toFixed(2), m.body.z.toFixed(2), 'vy', m.body.vy.toFixed(1), 'j', m.jumps, m.body.grounded);
      if (m.lost || (m.body.swimming && to.y > 0.2 && t - t0 > 4)) return { ok: false, t, at: i, why: 'water', b: m.body, to };
      if (t - t0 > limit) return { ok: false, t, at: i, why: 'time', b: m.body, to };
    }
  }
  return { ok: true, t, at: route.length, why: '', b: m.body, to: route.at(-1)! };
}
const say = (r: ReturnType<typeof run>) => `${r.why} at step ${r.at}: body (${r.b.x.toFixed(1)}, ${r.b.y.toFixed(1)}, ${r.b.z.toFixed(1)}) -> (${r.to.x.toFixed(1)}, ${r.to.y.toFixed(1)}, ${r.to.z.toFixed(1)})`;

const { L } = world();

for (const g of L.goals) {
  if (!g.route.length) continue;
  const who: Sis[] = g.who === 'tots' ? ['mar', 'mir'] : [g.who];
  for (const s of who)
    test(`${g.id} es pot fer amb ${s}`, () => {
      const r = run(s, g.route, undefined, undefined, g.kind === 'cursa' ? g.munta : undefined);
      assert.ok(r.ok, say(r));
      if (g.kind === 'cursa') {
        console.log(`   ${g.id}: ${r.t.toFixed(1)} s (or ${g.or}, plata ${g.plata})`);
        assert.ok(r.t < g.plata, `robot needs ${r.t.toFixed(1)} s, silver is ${g.plata}`);
      }
    });
}
for (const f of L.friends) {
  if (!f.route.length) continue;
  for (const s of ['mar', 'mir'] as const)
    test(`amic ${f.id} amb ${s}`, () => {
      const r = run(s, f.route);
      assert.ok(r.ok, say(r));
    });
}
for (const [i, p] of PATHS.entries())
  for (const s of ['mar', 'mir'] as const)
    test(`cami ${i} amb ${s}`, () => {
      const pts = p.pts.map(([x, z]) => ({ x, y: terrain.heightAt(x, z), z }));
      let r = run(s, pts);
      assert.ok(r.ok, say(r));
      r = run(s, pts.reverse());
      assert.ok(r.ok, 'back: ' + say(r));
    });

test('la granota: ganxos de la Mireia', () => {
  const { w, L } = world();
  const m = new Mover('mir');
  const p = new Pilot();
  m.place(57, 8.1, -31);
  for (const h of L.hooks) {
    assert.ok(Math.hypot(h.x - m.body.x, h.y - m.body.y, h.z - m.body.z) < 13, 'hook out of reach');
    m.hook = { ...h };
    for (let i = 0; i < 200 && m.hook; i++) m.update(w, { mx: 0, mz: 0, jump: false, hold: false }, DT);
    assert.equal(m.hook, null);
  }
  const to = { x: 44, y: 14, z: -42 };
  for (let i = 0; i < 400 && !m.body.grounded; i++) {
    p.drive(m, w, to, DT);
    m.update(w, p.cmd, DT);
  }
  assert.ok(m.body.grounded && Math.abs(m.body.y - 14) < 0.3, `ended at ${m.body.x.toFixed(1)},${m.body.y.toFixed(1)},${m.body.z.toFixed(1)}`);
});

test('res queda enterrat ni flotant', () => {
  const { w, L } = world();
  for (const g of L.goals) {
    const s = w.support(g.at.x, g.at.z, g.at.y + 0.6);
    assert.ok(g.at.y - s.y > -0.2 && g.at.y - s.y < 2.2, `${g.id}: y ${g.at.y.toFixed(2)}, ground ${s.y.toFixed(2)}`);
    if (g.kind === 'cursa')
      g.rings.forEach((r, i) => {
        const q = terrain.heightAt(r.x, r.z);
        assert.ok(r.y > q + 0.4, `${g.id} ring ${i} under ground`);
      });
  }
  // no tile or prop floor is buried by the ground around it
  for (const g of L.goals)
    if ('tiles' in g)
      for (const s of g.tiles)
        for (let a = 0; a < 6.28; a += 0.4) {
          const q = terrain.heightAt(s.x + Math.cos(a) * s.hw * 0.9, s.z + Math.sin(a) * s.hw * 0.9);
          assert.ok(q < s.y1 - 0.05, `${g.id}: tile at ${s.x.toFixed(1)},${s.z.toFixed(1)} is ${s.y1.toFixed(2)}, ground ${q.toFixed(2)}`);
        }
  for (const f of L.friends) {
    const s = w.support(f.x, f.z, f.y + 0.5);
    assert.ok(Math.abs(f.y - s.y) < 0.35, `${f.id}: y ${f.y.toFixed(2)}, ground ${s.y.toFixed(2)}`);
  }
  for (const c of L.coins) assert.ok(c.y > terrain.heightAt(c.x, c.z) + 0.3, `coin ${c.x},${c.z}`);
});

test('identificadors unics i repartiment', () => {
  assert.equal(new Set(L.goals.map((g) => g.id)).size, L.goals.length);
  const n = (w: string) => L.goals.filter((g) => g.who === w).length;
  console.log(`   ${L.goals.length} estrelles: Martina ${n('mar')}, Mireia ${n('mir')}, totes dues ${n('tots')}; ${L.coins.length} llumetes; ${L.friends.length} amics`);
  assert.equal(L.goals.length, 87);
  assert.equal(L.friends.length, 11);
});
test('l’escala de la catedral: el terreny no tapa cap graó', () => {
  const g = L.goals.find((q) => q.id === 'escala')!;
  assert.ok(g.kind === 'escala');
  for (const s of g.steps) for (const d of [-4.2, -2, 0, 2, 4.2]) assert.ok(terrain.heightAt(s.x + d, s.z) < s.y1 - 0.05, `graó a ${s.z.toFixed(1)}`);
});
