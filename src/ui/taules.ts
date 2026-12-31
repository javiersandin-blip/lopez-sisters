/** Panels of the games corner: memory, tiles, jokes and seek-and-find. */
import type { Sis } from '../entities/control.ts';
import { Joc, type Fitxa } from '../entities/fitxes.ts';
import { Memory, PARELLES } from '../entities/memory.ts';
import { ACUDITS } from './acudits.ts';
import { ICONES, type Icona } from './icones.ts';
import type { UI } from './ui.ts';

export type Medalla = 'or' | 'plata' | 'bronze' | 'si';
/** done(null): she left before the end */
export interface TaulaCfg { sis: Sis; done: (m: Medalla | null) => void }
/** A plate to look at: the picture, and where each thing to find can be seen (0..1). */
export interface Lamina { img: string; ratio: number; /** how much can be seen of the most hidden one, 0..1 */ vist: number; coses: { nom: string; pic: string; x: number; y: number; w: number; h: number }[] }
export interface Tema { id: string; nom: string; pic: string }

const ic = (n: Icona) => `<i class="ic">${ICONES[n]}</i>`;
const NOM = { mar: 'Martina', mir: 'Mireia' } as const;
const altra = (s: Sis): Sis => (s === 'mar' ? 'mir' : 'mar');
const cap = (h: string, extra = '') => `<header><h2>${h}</h2>${extra}<button class="rodo" data-back aria-label="Surt del joc">${ic('tanca')}</button></header>`;

export class Taules {
  private readonly ui: UI;
  /** page of the book of jokes, so that they do not come back too soon */
  private pagina = { mar: 0, mir: 0 };
  constructor(ui: UI) {
    this.ui = ui;
  }
  private els(s: string) {
    return [...this.ui.panel.querySelectorAll<HTMLElement>(s)];
  }
  /** Later, only if the same panel is still open. */
  private despres(ms: number, el: HTMLElement, f: () => void) {
    setTimeout(() => {
      if (!this.ui.panel.hidden && this.ui.panel.contains(el)) f();
    }, ms);
  }
  private tanca(c: TaulaCfg, m: Medalla | null) {
    this.ui.close();
    c.done(m);
  }
  /** Big end card: play again or finish with the star. */
  private final(c: TaulaCfg, titol: string, text: string, m: Medalla, again: () => void) {
    this.ui.audio.play('festa');
    this.ui.open(`taula fi ${c.sis}`, `<div class="full"><img class="qui-guanya" src="${this.ui.pics[`${c.sis}Cos`] ?? ''}" alt=""><h2>${titol}</h2><p class="nota">${text}</p>
      <div class="menu"><button class="pr" id="ja" data-focus>${ic('estrella')}Molt bé!</button><button class="sec" id="mes">${ic('refer')}Una altra</button></div></div>`, () => this.tanca(c, m));
    this.ui.confetti(this.els('h2')[0]!, c.sis);
    this.ui.on('#ja', () => this.tanca(c, m));
    this.ui.on('#mes', again);
  }

  // ------------------------------------------------------------------ memory
  memory(c: TaulaCfg) {
    const t = PARELLES[c.sis];
    this.ui.open(`taula tria-nivell ${c.sis}`, `<div class="full">${cap('El memory')}<p class="nota">Quantes parelles vols buscar?</p>
      <div class="nivells">${t.map((n, i) => `<button data-n="${n}" ${i ? '' : 'data-focus'}><b>${n}</b><span>${['Fàcil', 'Mitjà', 'Difícil'][i]}</span></button>`).join('')}</div></div>`, () => this.tanca(c, null));
    this.ui.on('[data-n]', (b) => this.partidaMemory(c, Number(b.dataset.n)));
  }
  private partidaMemory(c: TaulaCfg, n: number) {
    const { ui } = this;
    const m = new Memory(n);
    // columns that leave the cards as big as possible
    const ample = innerWidth - 60;
    const alt = innerHeight - 130;
    let cols = 2;
    let mida = 0;
    for (let k = 2; k <= n; k++) {
      const s = Math.min(ample / k, alt / Math.ceil((n * 2) / k));
      if (s > mida) [mida, cols] = [s, k];
    }
    mida = Math.floor(Math.min(mida, 190)) - 10;
    ui.open(`taula memory ${c.sis}`, `<div class="full ample">${cap('El memory', '<p class="comptador" role="status"></p>')}
      <div class="cartes-memory" style="grid-template-columns:repeat(${cols}, ${mida}px)">${m.cartes.map((k, i) => `<button class="cm" data-i="${i}" style="height:${mida}px" aria-label="Carta ${i + 1}"><span class="dors">${ic('estrella')}</span><span class="cara"><img src="${ui.pics[k] ?? ''}" alt="" draggable="false"></span></button>`).join('')}</div></div>`, () => this.tanca(c, null));
    const l = this.els('.cm');
    const compta = () => (this.els('.comptador')[0]!.textContent = `${m.fetes.size / 2} de ${n} parelles`);
    compta();
    let quiet = false;
    // Martina sees them all for a moment before beginning
    if (c.sis === 'mar') {
      quiet = true;
      for (const b of l) b.classList.add('girada');
      this.despres(1500 + n * 250, l[0]!, () => {
        for (const b of l) b.classList.remove('girada');
        quiet = false;
      });
    }
    for (const b of l)
      b.onclick = () => {
        if (quiet) return;
        const i = Number(b.dataset.i);
        const r = m.gira(i);
        if (!r) return;
        ui.audio.unlock();
        b.classList.add('girada');
        if (r === 'una') ui.audio.play('click');
        else if (r === 'parella') {
          compta();
          ui.audio.play('be');
          for (const q of l) if (m.fetes.has(Number(q.dataset.i))) q.classList.add('feta');
          if (m.done) this.despres(1000, b, () => this.final(c, 'Totes les parelles!', `Les ${n} parelles en ${m.intents} intents.`, m.medalla(), () => this.memory(c)));
        } else {
          quiet = true;
          ui.audio.play('gairebe');
          const dues = l.filter((q) => m.girades.includes(Number(q.dataset.i)));
          this.despres(c.sis === 'mar' ? 1500 : 950, b, () => {
            m.tapa();
            for (const q of dues) q.classList.remove('girada');
            quiet = false;
          });
        }
      };
  }

  // ------------------------------------------------------------------ tiles
  fitxes(c: TaulaCfg) {
    const { ui } = this;
    const j = new Joc(c.sis);
    const rival = altra(c.sis);
    const tria = new Set<number>();
    let noves = new Set<number>();
    let pista = new Set<number>();
    let diu = c.sis === 'mar' ? 'Tres del mateix color seguides, o tres números iguals.' : 'Fes files del mateix color o grups del mateix número. També pots refer la taula.';
    const f = (q: Fitxa, on: boolean) => `<button class="fx c${q.c < 0 ? 'e' : q.c} ${tria.has(q.id) ? 'sel' : ''} ${noves.has(q.id) ? 'nova' : ''} ${pista.has(q.id) ? 'pista' : ''}" data-f="${q.id}" ${on ? '' : 'disabled'} aria-label="${q.c < 0 ? 'Estrella' : `${q.n} ${['vermell', 'blau', 'verd', 'lila'][q.c]}`}"><b>${q.c < 0 ? ic('estrella') : q.n}</b><i></i></button>`;
    const pinta = () => {
      const meu = j.torn === 0 && j.guanya === null;
      const l = [...j.mans[0], ...j.taula.flat()].filter((q) => tria.has(q.id));
      const pot = (k: number) => {
        if (!meu || !l.length) return false;
        const s = k < 0 ? [] : j.taula[k]!;
        if (s.some((q) => tria.has(q.id))) return false;
        return j.refer ? k >= 0 || l.length > 0 : !!j.val([...s, ...l]);
      };
      const be = (k: number) => !!j.val([...(k < 0 ? [] : j.taula[k]!), ...l]);
      const ma = [...j.mans[0]].sort((a, b) => (a.c < 0 ? 9 : a.c) - (b.c < 0 ? 9 : b.c) || a.n - b.n);
      const scroll = this.els('.taulell')[0]?.scrollTop ?? 0;
      ui.open(`taula fitxes ${c.sis}`, `<div class="full gran">
        <header><h2>Les fitxes de colors</h2><p class="rival ${j.torn && j.guanya === null ? 'juga' : ''}"><img src="${ui.pics[rival] ?? ''}" alt="">${NOM[rival]}: ${j.mans[1].length}</p><p class="sac">Bossa: ${j.sac.length}</p><button class="rodo" data-back aria-label="Surt del joc">${ic('tanca')}</button></header>
        <div class="taulell cos">${j.taula.map((s, k) => `<div class="joc ${j.val(s) ? '' : 'mal'} ${pot(k) ? (be(k) ? 'aqui' : 'potser') : ''}" data-j="${k}">${s.map((q) => f(q, meu && j.refer)).join('')}${pot(k) ? `<button class="posa" data-p="${k}" aria-label="Posa-les aquí">${ic('mes')}</button>` : ''}</div>`).join('')}
          ${pot(-1) ? `<button class="nou ${be(-1) ? 'aqui' : 'potser'}" data-p="-1">${ic('mes')}Joc nou</button>` : j.taula.length ? '' : '<p class="buida">Aquí a sobre anirem posant els jocs</p>'}</div>
        <p class="diu" role="status">${diu}</p>
        <div class="faristol">${ma.map((q) => f(q, meu)).join('')}</div>
        <div class="ordres"><button class="sec" id="aj" ${meu ? '' : 'disabled'}>${ic('pregunta')}Ajuda’m</button><button class="sec" id="des" ${meu && (j.posades || !j.bo) ? '' : 'disabled'}>${ic('refer')}Torna enrere</button>
          ${j.posades && j.bo ? `<button class="pr" id="fet">${ic('be')}Fet!</button>` : `<button class="sec" id="ag" ${meu && !j.posades && j.bo ? '' : 'disabled'}>${ic('mes')}${j.sac.length ? 'Agafa una fitxa' : 'Passa'}</button>`}</div></div>`, () => this.tanca(c, null));
      this.els('.taulell')[0]!.scrollTop = scroll;
      if (!meu) return;
      for (const b of this.els('[data-f]'))
        b.onclick = () => {
          ui.audio.unlock();
          ui.audio.play('click');
          const id = Number(b.dataset.f);
          if (!tria.delete(id)) tria.add(id);
          pista = new Set();
          pinta();
        };
      ui.on('[data-p]', (b) => {
        const k = Number(b.dataset.p);
        if (!j.posa(tria, k)) return;
        noves = new Set(tria);
        tria.clear();
        pista = new Set();
        diu = j.bo ? 'Molt bé! Pots posar-ne més o prémer «Fet!».' : 'Encara hi ha algun joc a mitges.';
        if (j.bo) ui.audio.play('be');
        pinta();
      });
      ui.on('#des', () => {
        j.desfes();
        tria.clear();
        diu = 'Tornem a començar el torn.';
        pinta();
      });
      ui.on('#aj', () => {
        const m = j.bo ? j.ajuda()[0] : undefined;
        tria.clear();
        pista = new Set();
        if (m) {
          for (const q of m.fitxes) tria.add(q.id);
          if (m.a >= 0) for (const q of j.taula[m.a] ?? []) pista.add(q.id);
          diu = m.a < 0 ? 'Mira: aquestes fan un joc nou!' : 'Mira: aquesta va bé amb les que es mouen!';
        } else diu = j.bo ? (j.posades ? 'Ja està! Prem «Fet!».' : 'Ara no en pots posar cap. Agafa una fitxa!') : 'Primer arregla els jocs a mitges, o torna enrere.';
        pinta();
      });
      ui.on('#ag', () => {
        const q = j.agafa();
        tria.clear();
        noves = new Set(q ? [q.id] : []);
        diu = q ? 'Fitxa nova! Ara juga la teva germana.' : 'Passes. Ara juga la teva germana.';
        torn();
      });
      ui.on('#fet', () => {
        if (!j.fet()) return;
        ui.audio.play('be');
        tria.clear();
        noves = new Set();
        diu = `Molt bé! Ara juga la ${NOM[rival]}.`;
        torn();
      });
    };
    const acaba = () => {
      const g = j.guanya === 0;
      this.final(c, g ? 'Has guanyat!' : j.guanya === 1 ? `Ha guanyat la ${NOM[rival]}!` : 'Empat!', g ? 'Quina partida més ben jugada!' : 'Quina partida més divertida! Voleu la revenja?', g ? 'or' : 'plata', () => this.fitxes(c));
    };
    /** The sister plays by herself, slowly enough to be followed. */
    const torn = () => {
      pista = new Set();
      pinta();
      const el = () => this.els('.taulell')[0]!;
      if (j.guanya !== null) return this.despres(900, el(), acaba);
      this.despres(1500, el(), () => {
        const l = j.maquina();
        noves = new Set(l.map((q) => q.id));
        diu = l.length ? `La ${NOM[rival]} ha posat ${l.length} ${l.length === 1 ? 'fitxa' : 'fitxes'}. Et toca!` : `La ${NOM[rival]} ${j.sac.length || j.guanya === null ? 'no en pot posar cap' : 'passa'}. Et toca!`;
        ui.audio.play(l.length ? 'bloc' : 'click');
        pinta();
        if (j.guanya !== null) this.despres(1300, el(), acaba);
      });
    };
    pinta();
  }

  // ------------------------------------------------------------------ jokes
  acudits(c: TaulaCfg) {
    const { ui } = this;
    const l = c.sis === 'mar' ? ACUDITS.filter((a) => a.petit) : [...ACUDITS].reverse();
    let llegits = 0;
    const obre = () => {
      const i = this.pagina[c.sis] % l.length;
      const a = l[i]!;
      ui.open(`taula acudits ${c.sis}`, `<div class="full llibre">${cap('El llibre d’acudits', `<p>${i + 1} de ${l.length}</p>`)}
        <div class="pagina"><img src="${ui.pics[c.sis] ?? ''}" alt=""><p class="p">${a.p}</p><p class="r" hidden>${a.r}</p></div>
        <div class="ordres"><button class="pr" id="resp" data-focus>${ic('riu')}I la resposta?</button></div></div>`, () => this.tanca(c, llegits >= 3 ? 'si' : null));
      ui.on('#resp', (b) => {
        const r = this.els('.r')[0]!;
        if (r.hidden) {
          r.hidden = false;
          llegits++;
          this.els('.pagina')[0]!.classList.add('riu');
          ui.audio.play('be');
          ui.confetti(r, c.sis);
          b.innerHTML = `${ic('enrere')}Un altre!`;
          b.classList.add('segueix');
          return;
        }
        this.pagina[c.sis]++;
        obre();
      });
    };
    obre();
  }

  // ------------------------------------------------------------------ seek and find
  busca(c: TaulaCfg, temes: readonly Tema[], fes: (id: string) => Lamina) {
    this.ui.open(`taula tria-nivell ${c.sis}`, `<div class="full">${cap('El llibre de buscar')}<p class="nota">Quina làmina vols mirar? Cada vegada és diferent!</p>
      <div class="nivells lamines">${temes.map((t, i) => `<button data-t="${t.id}" ${i ? '' : 'data-focus'}><img src="${this.ui.pics[t.pic] ?? ''}" alt=""><span>${t.nom}</span></button>`).join('')}</div></div>`, () => this.tanca(c, null));
    this.ui.on('[data-t]', (b) => {
      b.classList.add('espera');
      // one frame so that the button answers before the drawing
      requestAnimationFrame(() => setTimeout(() => this.lamina(c, fes(b.dataset.t!), () => this.busca(c, temes, fes)), 0));
    });
  }
  private lamina(c: TaulaCfg, l: Lamina, again: () => void) {
    const { ui } = this;
    const falta = new Set(l.coses.map((_, i) => i));
    ui.open(`taula busca ${c.sis}`, `<div class="full lam"><header><ul class="llista">${l.coses.map((q, i) => `<li data-l="${i}"><img src="${ui.pics[q.pic] ?? ''}" alt=""><span>${q.nom}</span></li>`).join('')}</ul>
      <button class="rodo" id="pis" aria-label="Dona’m una pista">${ic('pregunta')}</button><button class="rodo" data-back aria-label="Surt del joc">${ic('tanca')}</button></header>
      <div class="dibuix" style="--k:${l.ratio}"><img src="${l.img}" alt="Làmina plena de coses per buscar" draggable="false"></div></div>`, () => this.tanca(c, null));
    const d = this.els('.dibuix')[0]!;
    let errades = 0;
    const marca = (i: number, cls: string) => {
      const q = l.coses[i]!;
      const m = document.createElement('i');
      m.className = cls;
      const r = d.getBoundingClientRect();
      const s = Math.max(q.w * r.width, q.h * r.height, 34) * 1.25;
      m.style.cssText = `left:${(q.x + q.w / 2) * 100}%;top:${(q.y + q.h / 2) * 100}%;width:${s}px;height:${s}px`;
      d.append(m);
      return m;
    };
    const pista = () => {
      const [i] = falta;
      if (i === undefined) return;
      const m = marca(i, 'pista');
      setTimeout(() => m.remove(), 2600);
    };
    ui.on('#pis', pista);
    d.onclick = (e) => {
      const r = d.getBoundingClientRect();
      const [x, y] = [(e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height];
      // a finger is wider than the small things
      const [mx, my] = [16 / r.width, 16 / r.height];
      const i = [...falta].find((k) => {
        const q = l.coses[k]!;
        return x > q.x - mx && x < q.x + q.w + mx && y > q.y - my && y < q.y + q.h + my;
      });
      ui.audio.unlock();
      if (i === undefined) {
        ui.audio.play('gairebe');
        if (++errades % (c.sis === 'mar' ? 4 : 8) === 0) pista();
        return;
      }
      falta.delete(i);
      const m = marca(i, 'trobat');
      this.els(`[data-l="${i}"]`)[0]!.classList.add('fet');
      ui.audio.play('be');
      if (!falta.size) {
        ui.confetti(m, c.sis);
        this.despres(1500, d, () => this.final(c, 'Ho has trobat tot!', 'Quins ulls més fins!', 'si', again));
      }
    };
  }
}
