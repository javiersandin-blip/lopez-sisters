/** Table games: tiles and pairs, played by robots. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Joc, millor, NIVELL, ordena, perque, tipus, type Fitxa } from '../src/entities/fitxes.ts';
import { DIBUIXOS, Memory, PARELLES } from '../src/entities/memory.ts';
import { ACUDITS } from '../src/ui/acudits.ts';

const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let id = 0;
const f = (s: string): Fitxa[] => s.split(' ').map((q) => (q === '*' ? { id: id++, n: 0, c: -1 } : { id: id++, c: 'abcd'.indexOf(q[0]!), n: Number(q.slice(1)) }));

test('files i grups: què val i què no', () => {
  for (const s of ['a1 a2 a3', 'a3 a1 a2', 'a1 * a3', 'a4 b4 c4', 'a4 b4 c4 d4', 'a4 b4 *', 'b7 * *', 'a8 a9 a10 *']) assert.ok(tipus(f(s)), s);
  for (const s of ['a1 a2', 'a1 a2 b3', 'a1 a2 a4', 'a1 a1 a2', 'a4 b4 b4', 'a4 b4 c4 d4 *', 'a1 * a4', 'a1 b2 c3']) assert.equal(tipus(f(s)), null, s);
  assert.equal(tipus(f('a4 b4 c4 *'), 3), null);
  const txt = (l: Fitxa[]) => l.map((q) => q.n).join(' ');
  assert.equal(txt(ordena(f('a5 * a3'))), '3 0 5');
  assert.equal(txt(ordena(f('* a10 a9'))), '0 9 10');
  assert.equal(txt(ordena(f('* a2 a1'))), '1 2 0');
});
test('l’ajuda troba la jugada que gasta més fitxes', () => {
  const m = millor(f('a1 a2 a3 b3 c3 d3 a9'), [f('a6 a7 a8')], 4, 10);
  assert.equal(m.reduce((a, j) => a + j.fitxes.length, 0), 7);
});
for (const sis of ['mar', 'mir'] as const)
  test(`fitxes ${sis}: les partides s’acaben, no es perd cap fitxa i es pot guanyar`, () => {
    let guanyades = 0;
    let torns = 0;
    let llarga = 0;
    let buits = 0;
    const N = 200;
    for (let k = 1; k <= N; k++) {
      const j = new Joc(sis, rnd(k * 7919));
      const total = () => new Set([...j.sac, ...j.mans[0], ...j.mans[1], ...j.taula.flat()].map((q) => q.id)).size;
      const q = NIVELL[sis];
      const tot = q.ma * 2 + q.sac;
      let t = 0;
      assert.ok(j.ajuda().length, 'la primera mà ha de poder començar');
      while (j.guanya === null && t < 200) {
        if (j.torn) j.maquina();
        else {
          // she plays everything the help shows
          let l = j.ajuda();
          if (!l.length) {
            j.agafa();
            if (j.agafada) l = j.ajuda();
          }
          for (const m of l) assert.ok(j.posa(new Set(m.fitxes.map((x) => x.id)), m.a));
          buits += Number(!l.length);
          if (l.length) assert.ok(j.fet());
        }
        assert.ok(j.bo);
        assert.equal(total(), tot);
        t++;
      }
      assert.notEqual(j.guanya, null);
      guanyades += Number(j.guanya === 0);
      torns += t / 2;
      llarga = Math.max(llarga, t / 2);
    }
    console.log(`   ${sis}: guanya ${guanyades} de ${N}, ${(torns / N).toFixed(1)} torns de mitjana, ${llarga} com a molt, ${Math.round((buits / torns) * 100)} % de torns sense jugar`);
    assert.ok(buits / torns < 0.5);
    assert.ok(guanyades > N * 0.4 && llarga < 24 && torns / N < 16);
  });
test('refer la taula: només la Mireia, i no es pot acabar amb res a mitges', () => {
  const j = new Joc('mir', rnd(5));
  const obre = (x: Joc) => {
    x.taula = [f('a1 a2 a3 a4')];
    x.mans[0] = f('b4 c4 d7');
    // as if the turn began now
    Object.assign(x, { abans: { taula: x.taula.map((q) => [...q]), ma: [...x.mans[0]] } });
  };
  obre(j);
  const [m0, a4] = [j.mans[0], j.taula[0]![3]!];
  assert.ok(j.posa(new Set([a4.id]), -1));
  assert.ok(!j.bo && !j.fet());
  assert.ok(j.posa(new Set(m0.slice(0, 2).map((q) => q.id)), 1));
  assert.ok(j.bo);
  j.desfes();
  assert.equal(j.taula.length, 1);
  assert.equal(j.mans[0].length, m0.length);
  const p = new Joc('mar', rnd(5));
  obre(p);
  assert.ok(!p.posa(new Set([p.taula[0]![3]!.id]), -1));
});
test('un joc a mitges es pot anar fent, explica què falla i es pot tornar a la mà', () => {
  const j = new Joc('mar', rnd(9));
  (j.mans as Fitxa[][])[0] = f('a1 a2 a3 b2');
  Object.assign(j, { abans: { taula: [], ma: [...j.mans[0]] } });
  const [a1, a2, a3, b2] = j.mans[0] as [Fitxa, Fitxa, Fitxa, Fitxa];
  const ids = (...l: Fitxa[]) => new Set(l.map((q) => q.id));
  assert.ok(j.posa(ids(a1), -1) && !j.bo && !j.fet());
  assert.equal(perque(j.taula[0]!, 3, 5), 'poques');
  assert.ok(j.posa(ids(a2), 0) && j.posa(ids(b2), 0));
  assert.equal(perque(j.taula[0]!, 3, 5), 'barreja');
  assert.ok(j.torna(ids(b2)) && j.ma.includes(b2));
  assert.ok(j.posa(ids(a3), 0) && j.bo && j.fet());
  assert.deepEqual(['a1 a1 a2', 'a1 a2 a4', 'a4 b4 b4', 'a1 a2', 'a1 b3', 'a1 a2 a3'].map((s) => perque(f(s))), ['repetida', 'salt', 'repetida', 'poques', 'barreja', null]);
});
test('amb la taula es poden fer jocs que amb la mà sola no', () => {
  const m = millor(f('b1 c1'), [f('a1 a2 a3 a4')], 4, 8, true);
  assert.equal(m.length, 1);
  assert.equal(m[0]!.fitxes.length, 3);
  assert.equal(millor(f('b1 c1'), [f('a1 a2 a3 a4')], 4, 8).length, 0);
});
test('memory: cada nivell es pot acabar i les parelles hi són totes', () => {
  assert.ok(DIBUIXOS.length >= Math.max(...PARELLES.mir) && new Set(DIBUIXOS).size === DIBUIXOS.length);
  for (const n of [...PARELLES.mar, ...PARELLES.mir]) {
    const m = new Memory(n, rnd(n + 3));
    const vist = new Map<string, number>();
    // perfect memory, looking at the cards in order
    for (let i = 0; i < m.cartes.length; i++) {
      const r = m.gira(i);
      if (r === null) continue;
      const altra = vist.get(m.cartes[i]!);
      if (r === 'una') {
        if (altra !== undefined && !m.fetes.has(altra)) assert.equal(m.gira(altra), 'parella');
      } else if (r === 'no') {
        m.tapa();
        if (altra !== undefined && !m.fetes.has(altra)) {
          m.gira(i);
          m.gira(altra);
        }
      }
      vist.set(m.cartes[i]!, i);
    }
    assert.ok(m.done, `${n}`);
    assert.equal(m.medalla(), 'or');
  }
});
test('acudits: n’hi ha per a totes dues i cap de repetit', () => {
  assert.ok(ACUDITS.filter((a) => a.petit).length >= 10 && ACUDITS.length >= 24);
  assert.equal(new Set(ACUDITS.map((a) => a.p)).size, ACUDITS.length);
});
