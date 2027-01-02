// Plays every star of the game inside Chrome with the real code: node tests/e2e.mjs [url of the dev server]
// Third argument: names of stars separated by commas, to play only those, or 1/3, 2/3 and 3/3 to share the work.
// Optional second argument: retos, preguntes or mon, to run only that part (they can run at the same time).
// The clock is fast-forwarded and nothing is drawn, except in the quiz and menu checks.
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://localhost:5173/?prova';
const part = process.argv[3];
const runs = (n) => !part || part === n;
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, locale: 'ca-ES' });
const p = await ctx.newPage();
const errors = [];
p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 400)));
p.on('pageerror', (e) => errors.push(e.stack?.slice(0, 600)));
await p.goto(url);
await p.waitForSelector('#juga', { timeout: 60000 });
await p.click('#juga');
await p.click('.carta.mar');
await p.waitForTimeout(300);

await p.evaluate(async () => {
  const { Pilot } = await import('/src/entities/pilot.ts');
  const { follow } = await import('/src/entities/kart.ts');
  const { guia } = await import('/src/entities/esqui.ts');
  const { tret } = await import('/src/entities/golf.ts');
  const { rumb, ANELL } = await import('/src/entities/aigua.ts');
  const { pilota } = await import('/src/entities/aeri.ts');
  const g = joc;
  const DT = 1 / 60;
  const draw = g.renderer.render;
  const bot = { target: null, act: false, power: false, pilot: new Pilot(), push: null, jump: false };
  g.control = () => {
    Object.assign(g.cmd, { mx: 0, mz: 0, jump: false, hold: false });
    if (bot.push) Object.assign(g.cmd, bot.push);
    else if (bot.target) {
      bot.pilot.drive(g.me, g.world, bot.target, DT, 0.2);
      Object.assign(g.cmd, bot.pilot.cmd);
    }
    if (bot.jump) { bot.jump = false; g.cmd.jump = g.cmd.hold = true; }
    if (bot.act) { bot.act = false; if (g.act) g.act.run(); }
    if (bot.power) { bot.power = false; g.ability(); }
  };
  const step = (n = 1) => { for (let i = 0; i < n; i++) g.frame(DT); };
  const until = (f, s = 20) => { for (let i = 0; i < s * 60; i++) { if (f()) return true; step(); } return f(); };
  const near = (q, r = 0.6) => Math.hypot(g.me.body.x - q.x, g.me.body.z - q.z) < r;
  const go = (q, s = 12, r = 0.6) => { bot.target = q; const ok = until(() => near(q, r), s); return ok; };
  const put = (q, yaw = 0) => {
    bot.target = null;
    g.finishFlights();
    const y = g.world.support(q.x, q.z, q.y + 0.6).y;
    g.me.place(q.x, y, q.z, yaw);
    g.pal.place(q.x + 0.7, g.world.support(q.x + 0.7, q.z, q.y + 0.6).y, q.z, yaw);
    g.crumbs = [];
    step(20);
  };
  const has = (id) => !!g.save.data.stars[id];
  const settle = () => until(() => !g.cine, 14);
  const begin = (c) => { put(c.g.at); bot.act = true; step(3); };
  const centre = (c) => { bot.target = c.g.at; until(() => near(c.g.at, 0.5), 5); };

  const play = {
    punt(c) {
      if (c.g.who !== 'tots' && g.active !== c.g.who) g.swap(true);
      const q = c.g.route.at(-1) ?? c.g.at;
      put(q);
      go(c.g.at, 6, 0.3);
      return until(() => has(c.g.id), 3);
    },
    baixada(c) {
      // up with the chairlift, as anybody would
      const { a } = g.layout.telecadira;
      put({ x: a.x, y: a.y, z: a.z - 2.6 });
      if (g.act?.icon !== 'telecadira') return `no ofereix el telecadira: ${g.act?.label}`;
      g.act.run();
      if (!until(() => !g.ocupada, 20) || g.me.body.y < 40) return 'el telecadira no arriba a dalt';
      put(c.g.at);
      if (!['esqui', 'trineu'].includes(g.act?.icon)) return `no ofereix la baixada: ${g.act?.label}`;
      g.act.run();
      const ok = until(() => { if (!c.sim) return true; Object.assign(g.neu.cmd, guia(c.sim)); return false; }, 60);
      if (!ok) return 'no arriba a baix';
      if (g.ocupada || g.race || g.views.mar.esqui || g.neu.trineu.visible) return 'no deixa els esquís';
      settle();
      step(12);
      return (has(c.g.id) && g.me.body.grounded && g.me.body.y < 14) || `${has(c.g.id)} ${g.me.body.grounded} ${g.me.body.x.toFixed(1)},${g.me.body.y.toFixed(1)},${g.me.body.z.toFixed(1)}`;
    },
    aigua(c) {
      begin(c);
      if (!c.running || !g.mar.ocupada) return 'no comença';
      const ok = until(() => { if (!c.sim) return true; Object.assign(g.mar.cmd, rumb(c.sim)); return false; }, 90);
      if (!ok) return `no acaba: ${c.sim.fetes} de ${c.sim.n}`;
      if (g.outfit.mar !== 'b') return 'sense armilla';
      if (g.mar.ocupada || g.race) return 'encara és a l’aigua';
      settle();
      step(60);
      return (has(c.g.id) && near(c.g.at, 3) && g.me.body.grounded && g.outfit.mar === 'e') || `${has(c.g.id)} ${g.outfit.mar} ${g.me.body.x.toFixed(1)},${g.me.body.y.toFixed(1)},${g.me.body.z.toFixed(1)}`;
    },
    melodia(c) {
      put(c.g.at);
      for (let k = 0; k < 40 && c.seguent; k++) {
        const s = c.seguent, n = c.pas;
        bot.target = { x: s.x, y: s.y1, z: s.z };
        if (!until(() => c.pas !== n || !c.seguent, 12)) return `pedra ${n}: ${g.me.body.x.toFixed(1)},${g.me.body.y.toFixed(1)},${g.me.body.z.toFixed(1)}`;
      }
      bot.target = null;
      if (!until(() => c.star, 20)) return 'no surt l’estrella';
      return go(c.g.at, 8, 0.3) && until(() => has(c.g.id), 4);
    },
    escala(c) {
      put(c.g.at);
      for (let k = 0; k < 40 && c.seguent; k++) {
        const s = c.seguent, n = c.pas;
        bot.target = { x: s.x, y: s.y1, z: s.z };
        if (!until(() => c.pas !== n || !c.seguent, 9)) return `graó ${n}: ${g.me.body.x.toFixed(1)},${g.me.body.y.toFixed(1)},${g.me.body.z.toFixed(1)}`;
      }
      bot.target = null;
      if (!until(() => c.star, 10)) return 'no surt l’estrella';
      const q = c.star.position;
      return (go({ x: q.x, y: q.y, z: q.z }, 14, 0.3) && until(() => has(c.g.id), 4)) || `no hi puja: ${g.me.body.x.toFixed(1)},${g.me.body.y.toFixed(1)},${g.me.body.z.toFixed(1)}`;
    },
    hort(c) {
      for (let k = 0; k < 60 && !c.star; k++) {
        const i = c.h.plantes.findIndex((q) => q >= 0);
        const cal = !c.h.aigua && !c.h.madura(i);
        put(cal ? { x: c.g.aigua.x + 1.4, y: c.g.aigua.y, z: c.g.aigua.z } : { x: c.g.plots[i].x + 0.9, y: c.g.plots[i].y, z: c.g.plots[i].z });
        if (!g.act) return `cap acció (${cal ? 'pou' : i})`;
        bot.act = true;
        step(4);
      }
      if (!c.star) return 'no surt l’estrella';
      put({ x: c.star.position.x + 2, y: c.star.position.y, z: c.star.position.z });
      return go(c.star.position, 8, 0.3) && until(() => has(c.g.id), 4);
    },
    gallines(c) {
      put(c.g.at);
      const k = { x: 0, y: 0, z: 0 };
      // from behind the one that is furthest from home
      if (!until(() => {
        if (c.star) return true;
        const q = c.c.l.filter((h) => h.estat !== 'dins').sort((a, b) => Math.hypot(b.x - c.g.casa.x, b.z - c.g.casa.z) - Math.hypot(a.x - c.g.casa.x, a.z - c.g.casa.z))[0];
        if (!q) return false;
        const [dx, dz] = [q.x - c.g.casa.x, q.z - c.g.casa.z];
        const l = Math.hypot(dx, dz) || 1;
        Object.assign(k, { x: q.x + (dx / l) * 1.3, y: g.me.body.y, z: q.z + (dz / l) * 1.3 });
        bot.target = k;
        return false;
      }, 200)) return `${c.c.dins} a casa`;
      bot.target = null;
      put({ x: c.star.position.x + 2, y: c.star.position.y, z: c.star.position.z });
      return go(c.star.position, 8, 0.3) && until(() => has(c.g.id), 4);
    },
    async busseig(c) {
      const mitja = () => new Promise((r) => setTimeout(r, 700));
      begin(c);
      await mitja();
      if (!c.running || !g.ocupada) return `no comença: ${g.act?.label}`;
      if (g.outfit.mar !== 'b' || g.view.group.visible) return 'no és sota l’aigua';
      const q = { x: 0, y: 0, z: 0 };
      const acaba = until(() => {
        const s = c.sim;
        if (!s || s.done) return true;
        s.seguent(q);
        const p = s.nedadora;
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        const a = Math.atan2(q.x - p.x, q.z - p.z) + (p.v < 0.7 && d > 3 ? 0.9 : 0);
        const k = c.g.que === 'fotos' && d < 3 ? 0 : Math.min(1, d);
        Object.assign(c.cmd, { x: Math.sin(a) * k, z: Math.cos(a) * k, puja: p.y < q.y + (c.g.que === 'corrent' ? 0 : 0.5) });
        if (c.g.que === 'fotos' && d < 5) { const l = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) || 1; s.foto(p, { x: (q.x - p.x) / l, y: (q.y - p.y) / l, z: (q.z - p.z) / l }); }
        return false;
      }, 120);
      if (!acaba) return `no acaba: ${c.sim.fetes.size} de ${c.sim.n}`;
      step(200);
      await mitja();
      settle();
      step(60);
      const m = g.cam;
      return (has(c.g.id) && !g.race && !g.ocupada && g.me.body.grounded && near(c.g.at, 3) && g.view.group.visible && m.cam.far === 620 && m.minim === 0.35 && g.outfit.mar === 'e' && !g.views.mar.bus) || `${has(c.g.id)} ${g.outfit.mar} ${m.cam.far} ${m.minim} ${g.me.body.x.toFixed(1)},${g.me.body.y.toFixed(1)},${g.me.body.z.toFixed(1)}`;
    },
    fulles(c) {
      if (g.active !== 'mar') g.swap(true);
      for (let k = 0; k < 12 && c.falta.length; k++) {
        const q = c.falta[0], n = c.falta.length;
        put({ x: q.x + 3, y: q.y, z: q.z });
        bot.target = q;
        if (!until(() => c.falta.length < n, 6)) return `cap eriçó a ${q.x},${q.z}`;
      }
      bot.target = null;
      return new Promise((r) => setTimeout(() => { settle(); r(has('fulles')); }, 1300));
    },
    viatge(c, s, fi, on = c.g.at) {
      begin(c);
      if (!c.running || !g.ocupada) return `no comença: ${g.act?.label}`;
      if (!until(() => { if (!c.running) return true; if (c.sim) fi(c.sim); return false; }, s)) { const s = c.sim; const d = JSON.stringify([s?.estat, s?.c, s?.n, c.encesa, g.camp.on, c.prem, c.fi]); c.abort(); return `no acaba ${d}`; }
      settle();
      step(20);
      return (has(c.g.id) && !g.race && !g.ocupada && g.me.body.grounded && near(on, 4)) || `${has(c.g.id)} ${g.me.body.grounded} ${g.me.body.x.toFixed(1)},${g.me.body.y.toFixed(1)},${g.me.body.z.toFixed(1)}`;
    },
    async aeri(c) {
      const on = c.g.que === 'ala' ? c.g.fi : c.g.at;
      const ok = play.viatge(c, 200, (v) => { const o = pilota(v); Object.assign(c.ordre, o); if (o.deixa) c.deixa(); }, on);
      if (ok !== true) return ok;
      const net = g.cam.cam.far === 620 && g.sea.position.x === 0 && g.view.sostre === 0 && !g.views.mar.bus && !c.marques.visible;
      if (!net) return 'deixa coses pel cel';
      // and a free flight, which ends on a meadow somewhere else
      c.start(true);
      until(() => c.sim.fase === 'vola', 12);
      const d = { x: c.g.que === 'ala' ? 21 : -280, z: c.g.que === 'ala' ? 41 : 55 };
      until(() => { const s = c.sim; const a = Math.atan2(d.x - s.x, d.z - s.z); const e = Math.atan2(Math.sin(a - s.yaw), Math.cos(a - s.yaw)); Object.assign(c.ordre, { gir: Math.max(-1, Math.min(1, -e * 2)), puja: -1, dx: Math.sin(a), dz: Math.cos(a), boto: false }); return Math.hypot(d.x - s.x, d.z - s.z) < 14; }, 60);
      c.surt();
      await new Promise((r) => setTimeout(r, 900));
      step(30);
      return (!c.running && g.me.body.grounded && near(d, 36) && !g.ocupada) || `no aterra: ${g.me.body.x.toFixed(0)},${g.me.body.z.toFixed(0)}`;
    },
    vol(c) { return play.viatge(c, 220, (v) => { const q = v.propera; if (q) { c.dx = q.x - v.x - v.vx * 0.6; c.dz = q.z - v.z - v.vz * 0.6; c.foc = v.y + v.vy * 0.6 < q.y; } }); },
    russa(c) { return play.viatge(c, 110, (u) => { const e = u.propera; const ara = e && e.s - u.s < 4; c.cmdX = ara ? e.lloc : 0; c.cmdUp = !!ara && e.lloc === 0; }); },
    xoc(c) { return play.viatge(c, 150, (x) => { const p = x.presa, a = x.cotxes[0]; c.cmdX = p ? p.x - a.x : 0; c.cmdZ = p ? p.z - a.z : 0; }); },
    avio(c) { return play.viatge(c, 60, (v) => { c.cmdUp = !!v.propera && v.propera.h > v.h + v.vh * 0.15; }); },
    tirolina(c) { return play.viatge(c, 60, (t) => { c.cmdX = t.propera?.lloc ?? 0; }, c.g.b); },
    corda(c) {
      let ant = 0;
      return play.viatge(c, 90, (q) => { const d = (q.q - ant) * 60; ant = q.q; c.cmdX = -(q.q * 2 + d * 0.8); c.camina = Math.abs(q.q) < 0.6; }, c.g.b);
    },
    async explora(c) {
      for (const q of c.g.llocs) {
        put(q);
        if (g.act?.icon !== 'lupa') return `${q.nom}: ${g.act?.label}`;
        bot.act = true; step(3);
      }
      if (c.vistos.size !== c.g.llocs.length) return `vistos: ${c.vistos.size}`;
      await new Promise((r) => setTimeout(r, 3800));
      settle();
      return has(c.g.id);
    },
    // the star of the merry-go-round is Martina's
    cavallets(c) { if (g.active !== 'mar') g.swap(true); return play.viatge(c, 110, (a) => { if (a.aprop) a.prova(); }); },
    // ------------------------------------------------ camping: both of them
    foguera(c) {
      const r = [];
      for (const k of ['mar', 'mir']) {
        if (g.active !== k) g.swap(true);
        step(10);
        if (!c.encesa && c.n < c.tenen.length) {
          begin(c);
          if (!c.buscant || c.running) return `no busca llenya: ${g.act?.label}`;
          for (const q of c.g.branques) put(q);
          if (c.n !== c.tenen.length) return `branques: ${c.n}`;
        }
        if (!c.encesa) {
          // blow on the embers, and leave: the fire stays lit
          begin(c);
          let i = 0;
          if (!until(() => { if (c.brases && i++ % 20 === 0) c.bufa(); return !!c.sim; }, 20)) return `no s’encén: ${c.brases?.k}`;
          c.abort();
          step(20);
        }
        r.push(play.viatge(c, 120, (t) => c.aguanta(t.estat === 'torra' && t.c < (t.punt.a + t.punt.b) / 2)));
        c.aguanta(null);
      }
      return (r.every((q) => q === true) && c.encesa) || r;
    },
    estels(c) {
      const r = [];
      for (const k of ['mar', 'mir']) {
        if (g.active !== k) g.swap(true);
        step(10);
        r.push(play.viatge(c, 120, (t) => { const i = t.objectiu(c.dir); if (i < 0) return; const d = t.centreDe(i); c.ull.p = Math.asin(d[1]); c.ull.a = Math.atan2(d[0], d[2]); }));
      }
      return (r.every((q) => q === true) && !g.views.mar.jeu && !g.views.mir.jeu) || r;
    },
    tenda(c) {
      g.acampa();
      until(() => !g.camp.q || g.camp.quieta, 8);
      const nit = g.view && g.camp.on;
      const ok = play.viatge(c, 40, () => {});
      return (ok === true && nit && !g.camp.on && !g.views.mar.jeu) || `${ok} nit ${nit} ${g.camp.on}`;
    },
    // ------------------------------------------------ the school yard: both of them
    amagar(c) {
      const r = [];
      for (const k of ['mar', 'mir']) {
        if (g.active !== k) g.swap(true);
        put(c.g.at);
        bot.act = true; step(3);
        if (!c.running || !g.ocupada) return `no comença: ${g.act?.label}`;
        if (!until(() => c.sim.estat === 'busca', 12)) return 'no acaba de comptar';
        for (const l of c.sim.lloc) put(c.g.llocs[l]);
        if (!until(() => !c.running, 6)) { r.push(`trobats: ${c.sim?.n}`); c.abort(); }
        settle();
        r.push(has(c.g.id) && !g.race && !g.ocupada);
        until(() => false, 11);
      }
      return (r.every((q) => q === true) && g.pati.l.every((u) => !u.va && Math.hypot(u.a.body.x - u.casa.x, u.a.body.z - u.casa.z) < 0.6)) || r;
    },
    comba(c) {
      const r = [];
      for (const k of ['mar', 'mir']) {
        if (g.active !== k) g.swap(true);
        step(10);
        r.push(play.viatge(c, 60, (t) => { if (t.wait <= 0 && t.aire < 0 && (1 - t.a) * t.volta < t.cfg.aire / 2) t.salta(); }));
      }
      return r.every((q) => q === true) || r;
    },
    xarranca(c) {
      const r = [];
      for (const k of ['mar', 'mir']) {
        if (g.active !== k) g.swap(true);
        step(10);
        r.push(play.viatge(c, 60, (t) => { if (t.estat === 'quieta') c.bota(t.fila + t.dir === t.pedra); }));
      }
      return r.every((q) => q === true) || r;
    },
    gols(c) { return play.viatge(c, 200, (s) => { if (s.estat !== 'quieta' || c.cursa >= 0) return; s.aim = s.porter > 0 ? -0.78 : 0.78; if (s.k > 0.5 && Math.abs(s.porter) > 0.8) c.pica(0.6); }); },
    equilibri(c) {
      const r = [];
      for (const k of ['mar', 'mir']) {
        if (g.active !== k) g.swap(true);
        step(10);
        r.push(play.viatge(c, 240, (t) => { const q = t.guia(); const v = k === 'mar' ? 1.6 : 1.9; c.dx = q ? (q.x - t.x) * v - t.vx * 0.75 : 0; c.dz = q ? (q.z - t.z) * v - t.vz * 0.75 : 0; }));
      }
      return r.every((q) => q === true) || r;
    },
    golf(c) {
      begin(c);
      if (!c.running || !g.ocupada) return 'no comença';
      for (let k = 0; k < 40 && c.sim; k++) {
        if (!until(() => !c.sim || (c.sim.estat === 'quieta' && c.arribat()), 12)) return `no arriba a la bola del forat ${c.sim.i + 1}`;
        if (!c.sim) break;
        const q = tret(c.sim, 13, 8);
        c.sim.aim = q.aim;
        const n = c.sim.cops[c.sim.i];
        c.pica(q.power);
        if (!until(() => !c.sim || (c.sim.cops[c.sim.i] !== n && c.sim.estat !== 'roda' && c.swing < 0), 30)) return 'la bola no es para';
      }
      if (c.sim) return `encara hi és: forat ${c.sim.i + 1}`;
      settle();
      step(20);
      return (has(c.g.id) && !g.race && !g.ocupada && g.me.body.grounded && !g.views.mar.golf) || 'no torna al moll';
    },
    torres(c) {
      begin(c);
      if (!c.running) return 'no comença';
      for (let i = 0; i < c.g.n; i++) {
        put(c.g.aigua);
        bot.act = true; step(2);
        if (!c.sim.plena) return `la galleda no s’omple (${i}): ${g.act?.label}`;
        const q = c.lloc(i);
        put({ x: q.x + 1.2, y: q.y, z: q.z });
        if (!until(() => Math.abs(c.sim.anell - ANELL) < 0.05, 8)) return 'l’anell no encaixa';
        bot.act = true; step(2);
        if (c.sim.torres.length !== i + 1) return `la torre ${i} no surt: ${g.act?.label}`;
      }
      settle();
      return has(c.g.id) && c.peces.every((o) => o.visible);
    },
    ninot(c) {
      begin(c);
      if (!c.running) return 'no comença';
      const ok = until(() => {
        const n = c.sim;
        if (n.fet) return true;
        const a = g.time * 0.5;
        const to = n.gran ? n.at : { x: n.at.x + Math.sin(a) * 3, z: n.at.z + Math.cos(a) * 3 };
        const [dx, dz] = [to.x - n.x, to.z - n.z];
        const l = Math.hypot(dx, dz) || 1;
        const q = { x: n.x - (dx / l) * (n.r + 0.2), z: n.z - (dz / l) * (n.r + 0.2) };
        const b = g.me.body;
        const d = Math.hypot(q.x - b.x, q.z - b.z);
        bot.push = { mx: d < 0.05 ? 0 : ((q.x - b.x) / d) * Math.min(0.55, d * 2), mz: d < 0.05 ? 0 : ((q.z - b.z) / d) * Math.min(0.55, d * 2) };
        return false;
      }, 150);
      bot.push = null;
      settle();
      return ok ? has(c.g.id) && c.cara.visible : `bola ${c.sim.i}, mida ${c.sim.r.toFixed(2)}`;
    },
    boles(c) {
      begin(c);
      if (!c.running) return 'no comença';
      const ok = until(() => {
        if (!c.sim) return true;
        const i = c.sim.dianes.findIndex((d) => d.up > 0.3 && d.k > 0.4 && d.hit <= 0);
        if (i >= 0) {
          const d = c.sim.dianes[i];
          const e = Math.atan2(d.x - g.me.body.x, d.z - g.me.body.z) - c.yaw;
          const f = Math.atan2(Math.sin(e), Math.cos(e));
          g.neu.cmd.steer = Math.max(-1, Math.min(1, -f * 6));
          if (Math.abs(f) < 0.12) c.tira();
        }
        return false;
      }, 80);
      settle();
      return ok ? has(c.g.id) && !g.ocupada : 'no acaba';
    },
    kart(c) {
      if (g.karts.driving) return 'encara condueix';
      put(c.g.at);
      step(5);
      if (g.act?.icon !== 'kart') return `no ofereix la carrera: ${g.act?.label}`;
      c.begin();
      // Mireia follows the road, Martina does not even touch the screen
      const seen = new Set();
      const ok = until(() => {
        const k = c.cursa?.me;
        if (!k) return true;
        Object.assign(g.karts.cmd, { gas: 1, hop: false, hold: false, steer: g.active === 'mar' ? 0 : follow(k.kart, c.g.road, 0) });
        if (k.item && k.roll <= 0) { seen.add(k.item); c.use(); }
        return c.over;
      }, 150);
      if (!ok) return 'no acaba la carrera';
      bot.kart = [...(bot.kart ?? []), `${c.g.id} ${c.cursa.t.toFixed(0)} s, posició ${c.cursa.me.place}, ${[...seen]}`];
      settle();
      // the way back is behind a fade that uses the real clock
      c.back = 0;
      c.leave();
      step(10);
      return has(c.g.id) && !g.karts.driving && g.me.body.grounded;
    },
    monedes(c) {
      for (const k of [...g.coins].filter((k) => Math.hypot(k.p.x, k.p.z) < 12.5)) { if (!k.got) { bot.target = k.p; until(() => k.got, 9); } if (c.star) break; }
      return go({ x: c.g.at.x, y: c.g.at.y - 1, z: c.g.at.z }, 9, 0.4), until(() => has(c.g.id), 3);
    },
    cursa(c) {
      begin(c);
      if (c.g.who !== 'tots' && g.active !== c.g.who) return 'no canvia de germana';
      if (c.g.id === 'circuit') {
        // steps, bridge, logs, zip line and beam, ring by ring
        const esgl = [[-144.9, -84.2, 0.8], [-143.7, -82.6, 1.6]].map(([x, z, y]) => ({ x, y: c.g.at.y + y, z }));
        // the two logs move: their place is read while she runs
        const troncs = g.layout.motions.map((m) => m.solid).filter((t) => Math.hypot(t.x + 131.3, t.z + 85.2) < 3).sort((a, b) => a.x - b.x).map((t) => ({ get x() { return t.x; }, get y() { return t.y1; }, get z() { return t.z; } }));
        const an = c.g.rings.map((q) => ({ ...q, y: q.y - 0.9 }));
        for (const q of [...esgl, ...an.slice(0, 3), ...troncs, ...an.slice(4)]) { if (q.y !== undefined && g.tirolines.ocupada) until(() => !g.tirolines.ocupada, 12); bot.target = q; until(() => (near(q, 0.7) && g.me.body.grounded && Math.abs(g.me.body.y - q.y) < 0.5) || g.tirolines.ocupada || !c.running, 9); if (!c.running) break; }
        bot.target = null;
        until(() => !c.running, 4);
        if (!has(c.g.id)) { const r = `anella ${c.i}: ${g.me.body.x.toFixed(1)},${g.me.body.y.toFixed(1)},${g.me.body.z.toFixed(1)}`; c.abort(); return r; }
        return true;
      }
      const rt = c.g.route;
      for (const q of rt) { bot.target = q; until(() => near(q, 0.8) || !c.running, 14); if (!c.running) break; }
      until(() => !c.running, 6);
      bot.target = null;
      if (c.g.munta) { const be = (c.g.munta === 'bici' ? g.bicis : g.cavalls).muntat; g.baixa(true); if (!be || g.muntades) return 'no munta o no baixa'; }
      return has(c.g.id);
    },
    simon(c) {
      begin(c);
      for (let k = 0; k < 14 && !c.star; k++) {
        centre(c);
        until(() => c.show < 0 && c.running, 12);
        const i = c.seq[c.pos];
        const s = c.tiles[i].s, was = c.pos, rd = c.round;
        bot.target = { x: s.x, y: s.y1, z: s.z };
        until(() => c.pos !== was || c.round !== rd || c.star, 6);
      }
      bot.target = { x: c.g.at.x, y: c.g.at.y, z: c.g.at.z + c.g.r + 1.6 };
      return until(() => has(c.g.id), 8);
    },
    formes(c) {
      begin(c);
      for (let k = 0; k < 8 && !c.star; k++) {
        centre(c);
        const w = c.want, s = c.tiles[w].s, l = c.left.length;
        bot.target = { x: s.x, y: s.y1, z: s.z };
        until(() => c.star || c.left.length !== l, 6);
      }
      centre(c);
      return until(() => has(c.g.id), 6);
    },
    ordre(c) {
      begin(c);
      for (let k = 1; k <= 5; k++) { centre(c); const s = c.tiles[c.nums.indexOf(k)].s; bot.target = { x: s.x, y: s.y1, z: s.z }; until(() => c.n > k, 6); }
      centre(c);
      return until(() => has(c.g.id), 6);
    },
    llums(c) {
      begin(c);
      let best = null;
      for (let m = 0; m < 32; m++) {
        const on = [...c.on];
        const list = [0, 1, 2, 3, 4].filter((i) => m & (1 << i));
        for (const i of list) for (const k of [i, (i + 1) % 5, (i + 4) % 5]) on[k] = !on[k];
        if (on.every(Boolean) && (!best || list.length < best.length)) best = list;
      }
      if (!best) return 'sense solució';
      for (const i of best) { centre(c); const s = c.tiles[i].s; const o = c.on[i]; bot.target = { x: s.x, y: s.y1, z: s.z }; until(() => c.on[i] !== o, 6); }
      centre(c);
      return until(() => has(c.g.id), 6);
    },
    caixes(c) {
      if (g.active !== 'mir') g.swap(true);
      const [x0, z0, x1, z1] = c.g.box;
      const k = c.g.crates[0];
      put({ x: k.x - 1.4, y: k.y0, z: k.z });
      const x = k.x;
      bot.push = { mx: 1, mz: 0 };
      step(60);
      bot.push = null;
      if (k.x < x + 0.5) return `la caixa no es mou (${(k.x - x).toFixed(2)})`;
      // take both crates to the plates with real pushes, one axis at a time
      const push = (cr, ax, to) => {
        const d = Math.sign(to - cr[ax]);
        if (Math.abs(to - cr[ax]) < 0.12) return true;
        const at = { x: cr.x, y: cr.y0, z: cr.z };
        at[ax] -= d * 1.15;
        g.me.place(at.x, cr.y0, at.z, 0);
        step(3);
        bot.push = { mx: ax === 'x' ? d : 0, mz: ax === 'z' ? d : 0 };
        until(() => (to - cr[ax]) * d < 0.04, 9);
        bot.push = null;
        step(2);
        return Math.abs(to - cr[ax]) < 0.4;
      };
      const [a, b2] = c.g.crates, [p, q] = c.g.plates;
      const near = Math.hypot(a.x - p.x, a.z - p.z) + Math.hypot(b2.x - q.x, b2.z - q.z) < Math.hypot(a.x - q.x, a.z - q.z) + Math.hypot(b2.x - p.x, b2.z - p.z);
      for (const [cr, pl] of near ? [[a, p], [b2, q]] : [[a, q], [b2, p]]) for (const ax of ['x', 'z', 'x']) if (!push(cr, ax, pl[ax])) return `caixa encallada ${ax} ${cr.x.toFixed(1)},${cr.z.toFixed(1)} -> ${pl.x.toFixed(1)},${pl.z.toFixed(1)} box ${x0},${z0},${x1},${z1}`;
      step(5);
      put(c.g.at);
      return until(() => has(c.g.id), 4);
    },
    flors(c) {
      if (g.active !== 'mar') g.swap(true);
      for (const f of c.g.flowers) { put({ x: f.x + 1.2, y: f.y, z: f.z }); step(50); bot.power = true; step(5); }
      put(c.g.at);
      return until(() => has(c.g.id), 4);
    },
    germanes(c) {
      put({ x: c.g.at.x, y: c.g.at.y, z: c.g.at.z + 4 });
      const q = c.g.plates[0];
      bot.target = q;
      if (!until(() => c.star, 16)) return `la germana no arriba: ${g.pal.body.x.toFixed(1)},${g.pal.body.z.toFixed(1)}`;
      bot.target = c.g.at;
      return until(() => has(c.g.id), 9);
    },
    arc(c) {
      put({ x: c.g.at.x, y: c.g.at.y, z: c.g.at.z + 1.8 });
      bot.act = true;
      step(5);
      return has(c.g.id);
    },
  };
  window.robot = {
    fast(on) { g.renderer.setAnimationLoop(null); g.renderer.render = on ? () => {} : draw; },
    async play(id) {
      const c = g.challenges.find((q) => q.g.id === id);
      const r = await play[c.g.kind](c);
      settle();
      bot.target = null;
      return r;
    },
    put, step, until, go, bot, settle,
    friends() {
      const out = [];
      for (const f of g.pets) { if (f.saved) continue; put({ x: f.x + 1.2, y: f.y, z: f.z }); until(() => f.saved, 2); bot.target = f.saved ? null : { x: f.x, y: f.y, z: f.z }; if (!f.saved) until(() => f.saved, 4); if (!f.saved) out.push(f.id); }
      bot.target = null;
      return out;
    },
    /** walks a long path as each sister and measures how the companion keeps up */
    company(pts, sis) {
      if (g.active !== sis) g.swap(true);
      put(pts[0]);
      let max = 0, rides = 0, was = false, blocked = 0;
      for (const q of pts) {
        bot.target = q;
        until(() => {
          const d = Math.hypot(g.pal.body.x - g.me.body.x, g.pal.body.z - g.me.body.z);
          max = Math.max(max, d);
          const f = g.flights.some((x) => x.m === g.pal);
          if (f && !was) rides++;
          was = f;
          return near(q, 0.8);
        }, 12) || blocked++;
      }
      bot.target = null;
      return { max: +max.toFixed(1), rides, blocked };
    },
  };
  robot.fast(true);
});

let bad = 0;
const check = (n, r) => { const ok = r === true; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${ok ? '' : `: ${JSON.stringify(r)}`}`); };
const ids = await p.evaluate(() => joc.challenges.filter((c) => c.g.kind !== 'quiz' && c.g.kind !== 'arc' && c.g.kind !== 'taula').map((c) => c.g.id));
// '2/3' plays the second third of the stars, so that three windows can share the work
const pick = process.argv[4];
const [turn, of] = /^\d+\/\d+$/.test(pick ?? '') ? pick.split('/').map(Number) : [0, 0];
if (runs('retos')) for (const id of ids.filter((i, k) => !pick || (of ? k % of === turn - 1 : pick.split(',').includes(i)))) check(id, await p.evaluate((i) => robot.play(i), id));
if (runs('retos')) for (const l of await p.evaluate(() => robot.bot.kart ?? [])) console.log('     ' + l);

// quizzes: real clicks on the real interface
await p.evaluate(() => { robot.fast(false); joc.renderer.setAnimationLoop(() => joc.frame(1 / 60)); });
for (const id of ['quizPlatja', 'quizPirineu', 'quizIlles', 'quizGarrotxa', 'quizBarcelona']) {
  if (!runs('preguntes') || pick) continue;
  const mar = id !== 'quizPirineu' && id !== 'quizBarcelona';
  await p.evaluate(([i, mar]) => {
    robot.settle();
    if ((joc.active === 'mar') !== mar) joc.swap(true);
    const c = joc.challenges.find((q) => q.g.id === i);
    robot.put({ x: c.g.at.x, y: c.g.at.y, z: c.g.at.z + 2 });
    robot.bot.act = true;
  }, [id, mar]);
  await p.waitForSelector('.quiz .ops button');
  for (let k = 0; k < 40 && (await p.$('.quiz .ops')); k++) {
    const btn = await p.$('.quiz .ops button:not([disabled]):not(.be)');
    if (btn && !(await p.$('.quiz .be'))) await btn.click({ timeout: 1000, force: true }).catch(() => {});
    await p.waitForTimeout(350);
  }
  check(id, await p.evaluate((i) => !!joc.save.data.stars[i], id));
  await p.waitForTimeout(100);
}
// table games, with real clicks and once with each sister
if (runs('preguntes')) for (const [id, sis] of [['memory', 'mar'], ['memory', 'mir'], ['acudits', 'mar'], ['busca', 'mir'], ['busca', 'mar'], ['fitxes', 'mar'], ['fitxes', 'mir']]) {
  if (pick && pick !== id) continue;
  await p.evaluate(([i, sis]) => {
    robot.settle();
    if (joc.active !== sis) joc.swap(true);
    delete joc.save.data.stars[i];
    const c = joc.challenges.find((q) => q.g.id === i);
    c.sync();
    robot.put(c.g.at);
    robot.bot.act = true;
  }, [id, sis]);
  await p.waitForSelector('.taula .full');
  const click = (s) => p.click(s, { timeout: 4000 });
  if (id === 'memory') {
    await click('[data-n]:last-child');
    const l = await p.$$eval('.cm img', (l) => l.map((q) => q.src));
    await p.waitForFunction(() => !document.querySelector('.cm.girada'), null, { timeout: 9000 });
    for (const [i, s] of l.entries()) {
      const j = l.indexOf(s, i + 1);
      if (j < 0) continue;
      await click(`[data-i="${i}"]`);
      await click(`[data-i="${j}"]`);
    }
  } else if (id === 'acudits') {
    for (let k = 0; k < 6; k++) await click('#resp');
    await click('[data-back]');
  } else if (id === 'busca') {
    await click(sis === 'mar' ? '[data-t="platja"]' : '[data-t="neu"]');
    await p.waitForSelector('.dibuix');
    // the hint shows where each one is
    for (let k = 0; k < 12 && (await p.$('.llista li:not(.fet)')); k++) {
      await click('#pis');
      const q = await p.$eval('.dibuix .pista:last-of-type', (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
      await p.mouse.click(...q);
      await p.waitForTimeout(60);
    }
  } else {
    await click(sis === 'mar' ? '[data-v="facil"]' : '[data-v="mitja"]');
    await click('[data-q="2"]');
    await click('#reparteix');
    for (let k = 0; k < 400 && !(await p.$('#ja')); k++) {
      if (await p.$('#aj:not([disabled])')) {
        await click('#aj');
        const on = await p.$('.aqui[data-p], .joc:has(.pista) [data-p]');
        if (on) await on.click();
        else if (await p.$('#fet:not([disabled])')) await click('#fet');
        else await click('#ag');
      } else await p.waitForTimeout(150);
    }
  }
  if (id !== 'acudits') { await p.waitForSelector('#ja', { timeout: 9000 }).catch(() => {}); await click('#ja').catch(() => {}); }
  check(`${id} ${sis}`, await p.evaluate((i) => (!!joc.save.data.stars[i] && !joc.paused && !joc.ui.menuOpen) || [joc.save.data.stars[i], joc.ui.panel.className, document.querySelectorAll('.llista .fet').length, joc.ui.panel.innerText.slice(0, 300)], id));
  await p.waitForTimeout(100);
}
await p.evaluate(() => { robot.fast(true); robot.settle(); });

if (runs('mon')) {
  check('secrets', await p.evaluate(async () => {
    const { SECRETS } = await import('/src/entities/secretsdades.ts');
    const g = joc;
    const at = (id, d) => { const q = SECRETS.find((s) => s.id === id); robot.put({ x: q.x, y: q.y, z: q.z + d }); robot.step(20); };
    at('tio', 2);
    for (let i = 0; i < 3; i++) { if (!g.act?.label) return 'tió sense botó'; g.act.run(); robot.step(20); }
    at('ampolla', 1.4); g.act.run(); document.querySelector('[data-back]').click(); robot.step(5);
    at('ieti', 3); g.act.run(); robot.step(20);
    at('bolets', 0.5); robot.step(30);
    at('campana', 1.5); for (let i = 0; i < 3; i++) { if (g.act?.label !== 'Toca la campana') return `campana: ${g.act?.label}`; g.act.run(); robot.step(30); }
    at('drac', -1.5); g.act?.run(); robot.step(30);
    at('gegants', 4); robot.step(240);
    at('castellers', 3.4); g.act?.run(); robot.step(440);
    at('minairons', 1.6); g.act?.run(); robot.step(560);
    at('unicorn', 2);
    const normal = g.cavallViews[g.active];
    if (g.act?.label !== 'Puja a l’unicorn') return g.act?.label ?? 'unicorn sense botó';
    g.act.run(); robot.step(60);
    if (!g.cavalls.muntat || g.cavallViews[g.active] === normal) return 'no hi ha pujat';
    g.baixa(true); robot.put({ x: 0, y: 4, z: 8 }); robot.step(60);
    if (g.secrets.sobre || g.cavallViews[g.active] !== normal) return 'l’unicorn no torna';
    const a = g.layout.amarres.find((q) => q.que === 'barca');
    for (const id of ['balena', 'aneguet']) { robot.put(a.at); robot.step(20); g.act.run(); robot.step(5); const q = SECRETS.find((s) => s.id === id); g.mar.nau.posa(q.x * 0.8, q.z - 8, 0); robot.step(300); g.mar.baixa?.(); robot.settle(); robot.step(30); }
    return g.save.data.secrets.length === SECRETS.length || g.save.data.secrets;
  }));
  if (part) await p.evaluate(() => { for (const c of joc.challenges) if (c.g.kind !== 'arc') { for (const s of ['mar', 'mir']) joc.save.de(s).stars[c.g.id] = 'si'; c.markDone(); } });
  check('arc', await p.evaluate(() => robot.play('arc')));
  check('amics', await p.evaluate(() => { const l = robot.friends(); return l.length ? l : true; }));
  for (const s of ['mar', 'mir']) {
    const r = await p.evaluate(async (s) => { const { PATHS } = await import('/src/worlds/terrain.ts'); const out = []; for (const q of PATHS) out.push(robot.company(q.pts.map(([x, z]) => ({ x, y: joc.terrain.heightAt(x, z), z })), s)); return out; }, s);
    console.log(`     companya de ${s}:`, JSON.stringify(r));
    check(`companya ${s}`, r.every((q) => q.max < 17 && !q.blocked) || r);
  }
  check('caiguda i bombolla', await p.evaluate(() => { robot.put({ x: 57, y: 6, z: 2 }); const m = joc.me; m.body.x = 46; m.body.z = 30; m.body.y = 3; m.body.grounded = false; robot.step(90); return robot.until(() => !joc.flights.length && m.body.grounded, 6) && Math.hypot(m.body.x - 57, m.body.z - 2) < 3; }));
  check('viatge', await p.evaluate(async () => { const s = joc.layout.stops[2]; joc.travel(s); await new Promise((r) => setTimeout(r, 700)); robot.step(5); return Math.hypot(joc.me.body.x - s.out.x, joc.me.body.z - s.out.z) < 2; }));
  // the house of Llivia: goes in through the door, the front comes off and the camera stays in front; and out again
  check('casa per dins', await p.evaluate(() => {
    const c = joc.layout.cases[0];
    robot.put({ x: -36.55, y: 9, z: -54.5 });
    robot.step(20);
    const tapa = joc.view.cases[0].tapa;
    const fora = tapa.visible;
    robot.bot.target = { x: -36.55, y: 9.35, z: -60.5 };
    const dins = robot.until(() => joc.dins === 0, 8);
    robot.step(60);
    const cam = joc.cam.cam.position;
    const net = !tapa.visible && cam.z > c.z1 && cam.x > c.x0 - 1.5 && cam.x < c.x1 + 1.5;
    robot.bot.target = { x: -36.55, y: 9, z: -53.5 };
    const surt = robot.until(() => joc.dins < 0 && tapa.visible, 8);
    robot.bot.target = null;
    return (fora && dins && net && surt) || { fora, dins, net, surt, cam: cam.toArray() };
  }));
  check('papis: visita amb joc', await p.evaluate(() => {
    const g = joc;
    g.mascota.treu(false); g.mascota.wait = 999;
    robot.put({ x: 0, y: 4, z: 12 });
    robot.step(30);
    const abans = g.save.data.papis.pap;
    g.papis.treu(false); g.papis.torn = 0; g.papis.wait = 0; g.tiets.treu(false); g.tiets.wait = 999; g.avis.treu(false); g.avis.wait = 999;
    const ve = robot.until(() => g.papis.estat === 'espera', 20);
    const boto = robot.until(() => g.act?.label === 'Abraça el papa', 5);
    robot.bot.act = true;
    const juga = robot.until(() => g.act?.label === 'Atrapa el papa', 8);
    robot.bot.act = true;
    robot.step(4);
    const t = { x: 0, y: 4, z: 0 };
    robot.bot.target = t;
    const fet = robot.until(() => { const q = g.papis.ell.body; t.x = q.x; t.y = q.y; t.z = q.z; return g.save.data.papis.pap > abans; }, 80);
    robot.bot.target = null;
    const marxa = robot.until(() => !g.papis.aqui, 20);
    return (ve && boto && juga && fet && marxa) || { ve, boto, juga, fet, marxa, e: g.papis.estat };
  }));
  check('tiets: visita amb salts i foto', await p.evaluate(() => {
    const g = joc;
    const d = g.save.data.papis;
    g.papis.treu(false); g.papis.wait = 999;
    const fes = (torn, qui) => {
      robot.put({ x: 0, y: 4, z: 12 });
      robot.step(30);
      const abans = d[qui];
      g.tiets.treu(false); g.tiets.torn = torn; g.tiets.wait = 0;
      if (!robot.until(() => g.tiets.estat === 'espera', 20)) return 'no vénen';
      if (!robot.until(() => g.act?.icon === 'cor', 5)) return 'cap abraçada';
      robot.bot.act = true;
      if (torn === 1) {
        if (!robot.until(() => g.act?.label === 'Salta amb la tieta', 8)) return 'cap joc';
        robot.bot.act = true;
      }
      const ok = robot.until(() => { if (g.tiets.estat === 'salta' && g.tiets.a.gest === 'festa' && g.me.body.grounded) robot.bot.jump = true; return d[qui] > abans; }, 60);
      return ok && robot.until(() => !g.tiets.aqui, 20) ? true : `no acaba: ${g.tiets.estat} ${g.tiets.n}`;
    };
    const r = [fes(1, 'tia'), fes(2, 'tio')];
    g.tiets.wait = 999; g.avis.treu(false); g.avis.wait = 999;
    return r.every((q) => q === true) || r;
  }));
  check('mar: passeig amb la taula i amb la barca, i baixa a terra', await p.evaluate(async () => {
    const g = joc;
    const r = {};
    for (const a of g.layout.amarres) {
      robot.put(a.at);
      r[`${a.que} ofereix`] = robot.until(() => ['rem', 'barca'].includes(g.act?.icon), 2);
      g.act?.run();
      r[`${a.que} puja`] = g.mar.ocupada;
      for (let i = 0; i < 300; i++) { g.mar.cmd.x = Math.sin(i / 40); g.mar.cmd.z = 1; robot.step(1); }
      r[`${a.que} navega`] = Math.hypot(g.me.body.x - a.nau.x, g.me.body.z - a.nau.z) > 6 && g.views.mar.rem !== undefined;
      g.mar.nau.posa(a.nau.x, a.nau.z, 0);
      g.mar.cmd.x = g.mar.cmd.z = 0;
      r[`${a.que} troba terra`] = robot.until(() => !!g.mar.terra, 2);
      g.mar.aterra(g.mar.terra, 0);
      robot.step(60);
      r[`${a.que} baixa`] = !g.mar.ocupada && g.me.body.grounded && g.me.body.y > 0 && !g.views.mar.rem;
    }
    return Object.values(r).every(Boolean) || r;
  }));
  check('roba: neu a Andorra, muntanya al Pirineu, estiu a la platja i a l’Ametlla, armilla a la piscina', await p.evaluate(() => {
    const g = joc;
    const r = {};
    const val = (n, q, o) => { robot.put(q); robot.step(120); r[n] = g.outfit.mar === o && g.outfit.mir === o || g.outfit.mar; };
    const s = (id) => g.layout.stops.find((q) => q.id === id).out;
    val('andorra', s('andorra'), 'n');
    // the woolly hat keeps the size it has in the file
    r.gorra = ['mar', 'mir'].every((k) => { const q = g.views[k].gorra.scale.x; return q > 0.05 && q < 0.5; });
    val('pirineu', s('pirineu'), 'm');
    val('platja', s('platja'), 'e');
    val('placa', s('placa'), 'a');
    val('garrotxa', s('garrotxa'), 'm');
    val('barcelona', s('barcelona'), 'a');
    val('piscina', { ...g.layout.piscines[0] }, 'b');
    val('ametlla', { x: -58, y: 9, z: 20 }, 'e');
    return Object.values(r).every((v) => v === true) || r;
  }));
  check('bicis: puja, pedala, toca el timbre i baixa', await p.evaluate(() => {
    const g = joc;
    const r = {};
    for (const [i, q] of g.layout.bicis.entries()) {
      robot.put({ x: q.x + 60, y: q.y + 20, z: q.z }); robot.step(5);
      robot.put({ x: q.x + Math.sin(q.yaw) * 2.2, y: q.y, z: q.z + Math.cos(q.yaw) * 2.2 });
      r[`${i} ofereix`] = robot.until(() => g.act?.icon === 'bici', 3) || g.act?.label;
      robot.bot.act = true; robot.step(3);
      r[`${i} munta`] = g.bicis.muntat && !g.cavalls.muntat && !!g.views.mar.seat && !!g.views.mir.seat;
      const [x, z] = [g.me.body.x, g.me.body.z];
      robot.bot.push = { mx: Math.sin(q.yaw), mz: Math.cos(q.yaw) }; robot.step(90); robot.bot.push = null;
      r[`${i} corre`] = Math.hypot(g.me.body.x - x, g.me.body.z - z) > 6 || [g.me.body.x - x, g.me.body.z - z];
      robot.bot.power = true; robot.step(20);
      r[`${i} baixa`] = robot.until(() => g.act?.label === 'Baixa de la bici', 3) || g.act?.label;
      robot.bot.act = true; robot.step(3);
      r[`${i} a peu`] = !g.bicis.muntat && !g.views.mar.seat && g.views.mar.pedal === null;
    }
    return Object.values(r).every((v) => v === true) || r;
  }));
  check('tirolines lliures: baixen i deixen a la plataforma', await p.evaluate(() => {
    const g = joc;
    const r = {};
    for (const [i, c] of g.tirolines.cables.entries()) {
      robot.put(c.a);
      r[`${i} ofereix`] = g.act?.icon === 'tirolina' || g.act?.label;
      robot.bot.act = true; robot.step(3);
      r[`${i} baixa`] = g.tirolines.ocupada && robot.until(() => !g.tirolines.ocupada, 15);
      robot.step(40);
      r[`${i} arriba`] = (Math.hypot(g.me.body.x - c.b.x, g.me.body.z - c.b.z) < 1.5 && Math.abs(g.me.body.y - c.b.y) < 0.3 && !g.views.mar.penja) || [g.me.body.x, g.me.body.y, g.me.body.z];
    }
    return Object.values(r).every((v) => v === true) || r;
  }));
  check('golden: ve amb els tiets, s’acaricia i marxa amb ells', await p.evaluate(() => {
    const g = joc;
    const r = {};
    g.papis.treu(false); g.papis.wait = 999; g.mascota.treu(false); g.mascota.wait = 999; g.tiets.treu(false);
    robot.put({ x: 0, y: 4, z: 12 }); robot.step(30);
    r.sol = !g.golden.aqui;
    g.tiets.torn = 2; g.tiets.wait = 0;
    r.ve = robot.until(() => g.tiets.aqui, 5) && (robot.step(5), g.golden.aqui && g.goldenView.group.children.some((o) => o.visible));
    robot.until(() => g.tiets.estat === 'espera' && g.golden.seu, 20);
    const q = g.golden.body;
    r.boto = false;
    for (let k = 0; k < 24 && !r.boto; k++) { const d = k % 2 ? 0.8 : 1.3; robot.put({ x: q.x + Math.sin(k * 0.8) * d, y: q.y, z: q.z + Math.cos(k * 0.8) * d }); r.boto = g.act?.label === 'Acaricia el golden'; if (!r.boto) (r.veu ??= []).push([g.act?.label, g.tiets.estat, +Math.hypot(q.x - g.me.body.x, q.z - g.me.body.z).toFixed(1), +Math.hypot(g.tiets.a.body.x - g.me.body.x, g.tiets.a.body.z - g.me.body.z).toFixed(1)]); }
    if (r.boto) delete r.veu;
    robot.bot.act = true; robot.step(5);
    r.caricia = g.golden.estat === 'caricia';
    robot.step(200);
    r.segueix = g.golden.estat === 'segueix';
    g.tiets.treu(false); robot.step(3);
    r.marxa = !g.golden.aqui;
    g.tiets.wait = 999; g.avis.treu(false); g.avis.wait = 999;
    return Object.values(r).every((v) => v === true) || r;
  }));
  check('miralls i teatrets', await p.evaluate(() => {
    const g = joc;
    const r = {};
    const l = g.layout.coses;
    for (const [i, c] of l.filter((q) => q.que === 'mirall').entries()) {
      robot.put({ x: c.x, y: c.y, z: c.z + 1.6 }); robot.step(60);
      r[`mirall ${i}`] = Math.abs(g.views[g.active].root.scale.y - 1) > 0.25;
    }
    robot.put({ x: -196, y: 11, z: 41 }); robot.step(90);
    r.torna = Math.abs(g.views.mar.root.scale.y - 1) < 0.02;
    for (const [i, c] of l.filter((q) => q.que === 'automat').entries()) {
      robot.put({ x: c.x, y: c.y, z: c.z + 1.4 });
      r[`teatret ${i}`] = g.act?.label === 'Posa-hi una moneda' || g.act?.label;
      robot.bot.act = true; robot.step(5);
      r[`balla ${i}`] = g.classic.musica;
      robot.step(460);
    }
    return Object.values(r).every((v) => v === true) || r;
  }));
  check('cavall i poni: munta, no entra a casa ni a l’aigua', await p.evaluate(() => {
    const g = joc;
    const r = {};
    g.papis.wait = g.tiets.wait = g.avis.wait = 999;
    const q = g.layout.quadres[1];
    robot.put({ x: q.x, y: q.y, z: q.z + 8 });
    robot.step(10);
    robot.put({ x: g.cavalls[g.active].x + 1.2, y: q.y, z: g.cavalls[g.active].z });
    r.puja = robot.until(() => g.act?.icon === 'cavall', 3);
    robot.bot.act = true;
    r.munta = robot.until(() => g.cavalls.muntat, 1);
    robot.bot.target = { x: -37.28, y: 9, z: -57 };
    r.porta = robot.until(() => !g.cavalls.muntat, 8);
    if (!r.porta) r.on = { qui: g.active, x: g.me.body.x, y: g.me.body.y, z: g.me.body.z, v: g.me.speed, cine: !!g.cine, race: g.race?.g.id, act: g.act?.label, cmd: { ...g.cmd }, pet: g.mascota.estat, vols: g.flights.length };
    robot.bot.target = null;
    robot.step(5);
    r.quadra = Math.hypot(g.cavalls.mir.x - q.x, g.cavalls.mir.z - q.z) < 3;
    g.munta();
    robot.put({ x: 30, y: 0.5, z: 62 });
    r.aigua = robot.until(() => !g.cavalls.muntat, 6);
    r.seca = robot.until(() => !g.flights.length && g.me.body.grounded, 12);
    g.munta();
    g.travel(g.layout.stops[0]);
    return r;
  }).then(async (r) => { await p.waitForTimeout(800); r.viatge = await p.evaluate(() => { robot.step(5); return !joc.cavalls.muntat && Math.hypot(joc.me.body.x - joc.layout.stops[0].out.x, joc.me.body.z - joc.layout.stops[0].out.z) < 2; }); return Object.values(r).every(Boolean) || r; }));
  await p.evaluate(() => { robot.fast(false); robot.settle(); });
  const marques = [];
  for (let k = 0; k < 14; k++) {
    await p.click('#bMapa');
    await p.waitForSelector('.marca');
    const ids = await p.$$eval('.marca', (l) => l.map((q) => q.dataset.p));
    if (k >= ids.length) { await p.click('.mon [data-back]'); break; }
    await p.click(`.marca[data-p="${ids[k]}"]`);
    await p.waitForTimeout(900);
    marques.push(await p.evaluate((id) => { const s = [...joc.layout.stops, ...joc.challenges.filter((c) => c.spot).map((c) => c.spot)].find((q) => q.id === id); const b = joc.me.body; return [id, Math.hypot(b.x - s.out.x, b.z - s.out.z) < 3 && !joc.paused]; }, ids[k]));
  }
  check('mapa del mon', (marques.length === 14 && marques.every((q) => q[1])) || marques);
  // the list of games: one button for everything there is to play
  const jocs = [];
  await p.click('#bMapa');
  const llista = await p.$$eval('.jocs [data-j]', (l) => l.map((q) => q.dataset.j));
  await p.click('.mon [data-back]');
  for (const id of ['castell', 'salts', 'golfes', 'kartIlles']) {
    await p.click('#bMapa');
    await p.click(`[data-j="${id}"]`);
    await p.waitForTimeout(900);
    jocs.push(await p.evaluate((id) => { const g = joc; const q = g.layout.goals.find((x) => x.id === id); const b = g.me.body; const ok = id === 'kartIlles' ? document.querySelector('.pistes [aria-pressed="true"]')?.dataset.c === id : Math.hypot(b.x - q.at.x, b.z - q.at.z) < 14 && g.tracked === id && g.cavalls.muntat === (id === 'salts'); g.race?.abort(); g.baixa(true); return [id, ok]; }, id));
  }
  // a cup from the page of options: three races, a page of results after each one and back on foot
  await p.click('[data-m="copa"]');
  await p.click('[data-v="1"]');
  await p.click('#va');
  const copa = [];
  for (let k = 0; k < 3; k++) {
    await p.waitForTimeout(900);
    copa.push(await p.evaluate(async () => { const { follow } = await import('/src/entities/kart.ts'); const g = joc; const r = g.race; if (!r) return 'no hi ha cursa'; for (let i = 0; i < 9000 && !document.querySelector('.resum'); i++) { const c = r.cursa; r.step(1 / 60, { steer: follow(c.me.kart, c.road, 0), gas: 1, hop: false, hold: false }); } return document.querySelectorAll('.podi li').length === 4 ? r.g.id : 'sense resultats'; }));
    if (k < 2) await p.click('#mes');
  }
  await p.click('#surt');
  await p.waitForTimeout(900);
  check('copa de karts', (new Set(copa).size === 3 && copa.every((q) => q.startsWith('kart')) && await p.evaluate(() => !joc.race && !joc.karts.copa && !joc.paused && Object.keys(joc.save.data.best).filter((q) => q.startsWith('volta:')).length === 3)) || copa);
  check('dreceres als jocs', (jocs.every((q) => q[1]) && await p.evaluate((l) => joc.layout.goals.every((g) => l.includes(g.id)), llista)) || jocs);
  await p.evaluate(() => robot.fast(true));
  check('partida desada', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('lopez-sisters-2')); return (new Set([...Object.keys(d.nenes.mar.stars), ...Object.keys(d.nenes.mir.stars)]).size === joc.layout.goals.length && d.comu.friends.length === 11) || d; }));
}

// each sister has her own game; the dressing room; copies. It opens the page again, so it is always the last
if (runs('partida')) {
  check('progrés separat', await p.evaluate(() => {
    const g = joc;
    const hud = () => document.querySelector('#nE').textContent + document.querySelector('#nEt').textContent;
    const n = (s) => Object.keys(g.save.de(s).stars).length;
    if (g.active !== 'mar') g.swap(true);
    const punt = g.challenges.find((c) => c.g.kind === 'punt' && c.g.who === 'tots');
    const porta = g.challenges.find((c) => c.g.kind === 'germanes');
    const guanya = (c) => { robot.put(c.g.at); robot.step(40); };
    guanya(punt);
    if (!punt.done || n('mar') !== 1 || n('mir') !== 0) return ['guanya la Martina', punt.done, n('mar'), n('mir')];
    const a = hud();
    g.swap(true); robot.step(5);
    if (punt.done || !punt.star.visible || hud()[0] !== '0') return ['la Mireia la torna a tenir per fer', punt.done, hud()];
    robot.step(120);
    if (punt.done) return 'no se l’ha guanyada: només era al costat';
    robot.put({ x: 0, y: 4, z: 8 }); robot.step(10); guanya(punt);
    if (n('mir') !== 1 || g.save.nStars !== 1) return ['guanya la Mireia', n('mir'), g.save.nStars];
    g.award(porta, 'si');
    if (n('mar') !== 2 || n('mir') !== 2) return ['la porta és de totes dues', n('mar'), n('mir')];
    g.swap(true); g.swap(true);
    return (a[0] === '1' && punt.done && porta.done) || [a, punt.done, porta.done];
  }));
  await p.evaluate(() => { robot.settle(); robot.fast(false); joc.renderer.setAnimationLoop(() => joc.frame(1 / 60)); if (joc.active !== 'mir') joc.swap(true); joc.save.guanya(200); joc.refreshHud(); });
  const coins = await p.evaluate(() => joc.save.data.coins);
  await p.click('#bVest');
  await p.click('[data-v="corona"]');
  const abans = await p.$eval('.mirall img', (i) => i.src);
  await p.click('#vf');
  await p.click('[data-v="banya"]');
  const secret = await p.$eval('#vf', (b) => b.disabled);
  await p.click('.vest [data-back]');
  check('vestidor', await p.evaluate(([coins, secret, abans]) => {
    const d = joc.save.data;
    const r = [d.coins === coins - 100, d.total >= coins, d.posat.cap === 'corona', joc.save.de('mar').posat.cap === '', secret, abans.length > 5000, !joc.paused, document.querySelector('#nL').textContent === String(d.coins)];
    return r.every(Boolean) || r;
  }, [coins, secret, abans]));
  const estat = () => p.evaluate(() => ({ mar: Object.keys(joc.save.de('mar').stars).length, mir: Object.keys(joc.save.de('mir').stars).length, cap: joc.save.de('mir').posat.cap }));
  const ple = JSON.stringify(await estat());
  const ajustos = async () => { await p.click('#bPausa'); await p.click('#aj'); };
  const torna = async () => { await p.waitForLoadState('load'); await p.waitForSelector('#juga', { timeout: 60000 }); };
  await ajustos();
  // a tablet shares the file, a computer downloads it
  await p.evaluate(() => { navigator.canShare = () => true; navigator.share = async (q) => { window.compartit = [q.files[0].name, await q.files[0].text()]; }; });
  await p.click('#desa');
  await p.waitForTimeout(200);
  check('còpia compartida', await p.evaluate(() => !matchMedia('(pointer: coarse)').matches || (/^lopez-sisters-.*txt$/.test(window.compartit?.[0]) && JSON.parse(window.compartit[1]).v === 2)));
  await p.evaluate(() => { navigator.canShare = () => false; });
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.click('#desa')]);
  const fitxer = await d.path();
  await p.click('#esb');
  await Promise.all([p.waitForEvent('framenavigated'), p.click('#ok')]);
  await torna();
  const buit = await estat();
  await p.click('#aj');
  const obre = async (f) => { const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('#obre')]); await c.setFiles(f); };
  await obre({ name: 'foto.txt', mimeType: 'text/plain', buffer: Buffer.from('això no és una partida') });
  await p.waitForFunction(() => /no és una còpia/.test(document.querySelector('.avis').textContent));
  await obre(fitxer);
  await p.waitForSelector('#ok');
  await Promise.all([p.waitForEvent('framenavigated'), p.click('#ok')]);
  await torna();
  check('còpia de la partida', (buit.mar === 0 && buit.mir === 0 && JSON.stringify(await estat()) === ple) || [ple, buit, await estat()]);
  // half a file, as if the battery had died while writing
  await p.evaluate(() => { joc.save.write = () => {}; localStorage.setItem('lopez-sisters-2', localStorage.getItem('lopez-sisters-2').slice(0, 300)); });
  await p.reload();
  await torna();
  check('partida malmesa', (JSON.stringify(await estat()) === ple && /recuperat/.test(await p.$eval('.avis', (e) => e.textContent))) || await estat());
}
check('consola neta', errors.length ? errors : true);
await b.close();
process.exit(bad ? 1 : 0);
