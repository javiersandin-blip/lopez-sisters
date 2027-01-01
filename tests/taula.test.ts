/** Table games: tiles and pairs, played by robots. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Joc, millor, NIVELL, ordena, parteix, perque, pes, punts, tipus, type Fitxa, type Nivell } from '../src/entities/fitxes.ts';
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
  assert.equal(txt(ordena(f('* a10 a9'), 4, 10)), '0 9 10');
  assert.equal(txt(ordena(f('* a12 a13'))), '0 12 13');
  assert.equal(txt(ordena(f('* a2 a1'))), '1 2 0');
});
test('l’ajuda troba la jugada que gasta més fitxes', () => {
  const m = millor(f('a1 a2 a3 b3 c3 d3 a9'), [f('a6 a7 a8')], 4, 10);
  assert.equal(m.reduce((a, j) => a + j.fitxes.length, 0), 7);
});
test('punts: l’estrella val el que representa, i a la mà pesa trenta', () => {
  assert.equal(punts(f('a9 a10 a11')), 30);
  assert.equal(punts(f('a12 b12 *')), 36);
  assert.equal(punts(f('* a12 a13')), 36);
  assert.equal(punts(f('a3 * a5')), 12);
  assert.equal(punts(f('a3 a5 a6')), 0);
  assert.equal(pes(f('a3 * b5')), 38);
});
test('una fitxa deixada al mig d’una fila llarga la parteix en dues de bones', () => {
  const l = f('a3 a4 a5 a6 a7');
  const [x] = f('a5') as [Fitxa];
  assert.deepEqual(parteix(l, x)?.map((q) => q.map((t) => t.n)), [[3, 4, 5], [5, 6, 7]]);
  assert.equal(parteix(f('a3 a4 a5 a6'), x), null);
  assert.equal(parteix(l, f('b5')[0]!), null);
});
for (const [nivell, n, N, llarg] of [['facil', 2, 120, 40], ['mitja', 2, 60, 50], ['real', 2, 10, 90], ['real', 3, 10, 90], ['real', 4, 8, 90]] as [Nivell, number, number, number][])
  test(`fitxes ${nivell}, ${n} jugadores: les partides s’acaben, no es perd cap fitxa i es pot guanyar`, () => {
    let guanyades = 0;
    let torns = 0;
    let llarga = 0;
    let buits = 0;
    for (let k = 1; k <= N; k++) {
      const j = new Joc(nivell, rnd(k * 7919), n);
      const total = () => new Set([...j.sac, ...j.mans.flat(), ...j.taula.flat()].map((q) => q.id)).size;
      const q = NIVELL[nivell];
      const tot = Math.min(q.max * q.colors * q.copies + q.estels, q.ma * n + q.sac);
      assert.equal(total(), tot);
      if (!q.obre) assert.ok(j.ajuda().length, 'la primera mà ha de poder començar');
      let t = 0;
      while (j.guanya === null && t < 800) {
        if (j.torn) j.maquina();
        else {
          // she plays everything the help shows
          const l = j.ajuda();
          const primer = !j.oberta[0];
          for (const m of l) assert.ok(j.posa(new Set(m.fitxes.map((x) => x.id)), m.a));
          t++;
          torns++;
          buits += Number(!l.length);
          if (l.length) {
            if (primer && q.obre) assert.ok(j.suma >= 30);
            assert.ok(j.fet());
          } else j.agafa();
          llarga = Math.max(llarga, t);
        }
        assert.ok(j.bo);
        assert.equal(total(), tot);
      }
      assert.notEqual(j.guanya, null);
      guanyades += Number(j.guanya === 0);
    }
    console.log(`   ${nivell} ${n}: guanya ${guanyades} de ${N}, ${(torns / N).toFixed(1)} torns de mitjana, ${llarga} com a molt, ${Math.round((buits / torns) * 100)} % de torns sense jugar`);
    assert.ok(buits / torns < 0.7);
    assert.ok(guanyades >= (N / n) * 0.5 && llarga < llarg);
  });
test('regles de la capsa: 106 fitxes, 14 per cap, i per començar trenta punts només amb la mà', () => {
  const j = new Joc('real', rnd(3));
  assert.equal(j.sac.length + j.mans.flat().length, 106);
  assert.ok(j.mans.every((m) => m.length === 14));
  j.taula = [f('a1 a2 a3')];
  j.mans[0] = f('a4 b5 b6 b7 c10 d10 a10');
  Object.assign(j, { abans: { taula: j.taula.map((q) => [...q]), ma: [...j.mans[0]!] } });
  const ma = [...j.ma];
  const ids = (...k: number[]) => new Set(k.map((i) => ma[i]!.id));
  assert.ok(!j.posa(ids(0), 0), 'abans de començar no es pot afegir res a la taula');
  assert.ok(!j.posa(new Set([j.taula[0]![0]!.id]), -1), 'ni moure’n cap');
  assert.ok(j.posa(ids(1, 2, 3), -1));
  assert.ok(j.bo && !j.fet() && Number(j.falten) === 12);
  assert.ok(j.posa(ids(4, 5, 6), -1) && Number(j.falten) === 0 && j.fet());
  // who takes a tile has ended her turn
  const n = j.ma.length;
  const qui = j.torn;
  assert.ok(j.agafa());
  assert.equal(j.mans[qui]!.length, n + 1);
  assert.notEqual(j.torn, qui);
  assert.ok(j.posa(new Set([j.ma[0]!.id]), 0), 'ara sí');
});
test('es pot tornar enrere un moviment cada cop', () => {
  const j = new Joc('mitja', rnd(5));
  const l = j.ma.slice(0, 3);
  for (const q of l) assert.ok(j.posa(new Set([q.id]), -1));
  assert.equal(j.taula.length, 3);
  assert.ok(j.enrere() && Number(j.taula.length) === 2 && j.ma.length === 8);
  assert.ok(j.enrere() && j.enrere() && !j.enrere());
  assert.equal(j.posades, 0);
});
test('refer la taula: no en el nivell fàcil, i no es pot acabar amb res a mitges', () => {
  const j = new Joc('mitja', rnd(5));
  const obre = (x: Joc) => {
    x.taula = [f('a1 a2 a3 a4')];
    x.mans[0] = f('b4 c4 d7');
    // as if the turn began now
    Object.assign(x, { abans: { taula: x.taula.map((q) => [...q]), ma: [...x.mans[0]!] } });
  };
  obre(j);
  const [m0, a4] = [j.mans[0]!, j.taula[0]![3]!];
  assert.ok(j.posa(new Set([a4.id]), -1));
  assert.ok(!j.bo && !j.fet());
  assert.ok(j.posa(new Set(m0.slice(0, 2).map((q) => q.id)), 1));
  assert.ok(j.bo);
  j.desfes();
  assert.equal(j.taula.length, 1);
  assert.equal(j.mans[0]!.length, m0.length);
  const p = new Joc('facil', rnd(5));
  obre(p);
  assert.ok(!p.posa(new Set([p.taula[0]![3]!.id]), -1));
});
test('un joc a mitges es pot anar fent, explica què falla i es pot tornar a la mà', () => {
  const j = new Joc('facil', rnd(9));
  j.mans[0] = f('a1 a2 a3 b2');
  Object.assign(j, { abans: { taula: [], ma: [...j.mans[0]!] } });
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
