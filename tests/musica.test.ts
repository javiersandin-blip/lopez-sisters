/** The songs are well written: full bars, notes that fit the chord on the strong beats, a tune that little girls can sing. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cou, couPerc } from '../src/audio/banda.ts';
import { CANCONS, FORMA, llegeix, RITMES, sota, type Canco } from '../src/audio/musica.ts';

const IDS = Object.keys(CANCONS) as Canco[];
test('cada cançó té dues parts de vuit compassos plens', () => {
  for (const id of IDS) {
    const p = llegeix(id);
    for (const k of ['a', 'b'] as const) assert.equal(p.parts[k].length, 8, `${id} ${k}`);
    const r = RITMES[p.groove];
    for (const l of Object.values(r.perc)) assert.equal(l.length, p.per, `${id}: percussió`);
    for (const [t] of [...r.baix, ...r.coixi]) assert.ok(t < p.per, `${id}: ritme`);
  }
});
test('les notes llargues i els temps forts són de l’acord', () => {
  for (const id of IDS) {
    const p = llegeix(id);
    for (const k of ['a', 'b'] as const) p.parts[k].forEach((c, i) => {
      for (const [j, n] of c.notes.entries()) {
        const a = c.acords[Math.floor((n.tic / p.per) * c.acords.length)]!;
        // the seventh of a dominant chord also sounds well
        const be = [...a, (a[0] + 10) % 12].includes(n.n % 12);
        // a short note may lean on its neighbour
        const seg = c.notes[j + 1];
        const recolza = n.len === 1 && seg && Math.abs(seg.n - n.n) <= 2 && a.includes(seg.n % 12);
        if ((n.tic === 0 && !recolza) || n.len >= 3) assert.ok(be, `${id} ${k} compàs ${i + 1}: nota ${n.n} a ${n.tic} fora de l’acord ${a}`);
      }
    });
  }
});
test('la melodia es pot cantar: registre còmode i salts petits', () => {
  for (const id of IDS) {
    const p = llegeix(id);
    for (const k of ['a', 'b'] as const) {
      const l = p.parts[k].flatMap((c) => c.notes.map((n) => n.n));
      assert.ok(Math.min(...l) >= 67 && Math.max(...l) <= 88, `${id} ${k}: ${Math.min(...l)}–${Math.max(...l)}`);
      for (let i = 1; i < l.length; i++) assert.ok(Math.abs(l[i]! - l[i - 1]!) <= 12, `${id} ${k}: salt de ${l[i]! - l[i - 1]!}`);
      for (const c of p.parts[k]) for (const n of c.notes) { const q = sota(n.n, c.acords[0]!); assert.ok(q < n.n && q >= n.n - 12); }
    }
  }
});
test('una volta dura més d’un minut i totes són diferents', () => {
  const bars = FORMA.reduce((s, f) => s + f.n, 0);
  for (const id of IDS) { const p = llegeix(id); assert.ok((bars * p.per * 30) / p.bpm > 50, id); }
  assert.equal(new Set(IDS.map((id) => CANCONS[id].ma)).size, IDS.length);
});
test('els instruments sonen: sense NaN, afinats i sense petar', () => {
  for (const v of ['ukulele', 'pizzicato', 'marimba', 'campanetes', 'steel', 'xiulet', 'flauta', 'clarinet', 'acordio', 'piano', 'trompeta', 'baix', 'tuba'] as const) {
    const m = v === 'baix' || v === 'tuba' ? 45 : 70;
    const d = cou(v, m);
    assert.ok(d.every(Number.isFinite), v);
    assert.ok(Math.abs(d[0]!) < 0.05 && Math.abs(d[d.length - 1]!) < 0.05, `${v}: comença i acaba suau`);
    // pitch by autocorrelation; bells have no clear one
    if (v === 'campanetes' || v === 'steel') continue;
    const f = 440 * 2 ** ((m - 69) / 12);
    const p = 32000 / f;
    const cor = (lag: number) => { let s = 0; for (let i = 2000; i < 10000; i++) { const x = i + lag; const k = Math.floor(x); s += d[i]! * (d[k]! + (d[k + 1]! - d[k]!) * (x - k)); } return s; };
    let best = 0;
    let at = 0;
    for (let l = p * 0.9; l < p * 1.1; l += p / 400) { const q = cor(l); if (q > best) { best = q; at = l; } }
    const cents = 1200 * Math.log2(p / at);
    assert.ok(Math.abs(cents) < 14, `${v}: ${cents.toFixed(1)} cents`);
  }
  for (const v of ['bombo', 'caixa', 'maraca', 'mans', 'fusta', 'picarols', 'pandereta'] as const) assert.ok(couPerc(v).every(Number.isFinite), v);
});
