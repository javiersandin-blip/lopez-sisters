/** Panels of the games corner: memory, tiles, jokes and seek-and-find. */
import type { Sis } from '../entities/control.ts';
import { Joc, perque, type Fitxa } from '../entities/fitxes.ts';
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
  /** Unfinished games: leaving the table by mistake does not lose them. */
  private readonly amitges: { mar: Joc | null; mir: Joc | null } = { mar: null, mir: null };
  private perNumero = false;

  /**
   * Tiles are dragged, or touched and then the place where they go. The panel is opened once and only what changes is painted,
   * so that nothing blinks and the focus is not lost.
   */
  fitxes(c: TaulaCfg, nova = false) {
    const { ui } = this;
    const j = (!nova && this.amitges[c.sis]) || new Joc(c.sis);
    this.amitges[c.sis] = j;
    const rival = altra(c.sis);
    const tria = new Set<number>();
    const noves = new Set<number>();
    const pista = new Set<number>();
    let diu = c.sis === 'mar' ? 'Arrossega fitxes a la taula: tres seguides del mateix color, o tres números iguals.' : 'Fes files del mateix color o grups del mateix número. També pots moure les de la taula.';
    const PERQUE = {
      poques: 'Bona! Encara en falten: n’hi ha d’haver tres o més.',
      repetida: 'N’hi ha una de repetida.',
      salt: 'Falta un número pel mig.',
      barreja: 'Han de ser del mateix color i seguides, o el mateix número.',
      massa: 'N’hi ha massa: cada color només hi pot ser un cop.',
    } as const;
    ui.open(`taula fitxes ${c.sis}`, `<div class="full gran">
      <header><h2>Les fitxes de colors</h2><p class="rival"></p><p class="sac"></p><button class="rodo" data-back aria-label="Surt del joc">${ic('tanca')}</button></header>
      <div class="taulell cos"></div><p class="diu" role="status"></p><div class="peu"><div class="faristol" role="group" aria-label="Les teves fitxes"></div><div class="ordres"></div></div></div>`, () => this.tanca(c, null));
    const full = this.els('.full')[0]!;
    const [taulell, faristol, ordres] = ['.taulell', '.faristol', '.ordres'].map((q) => this.els(q)[0]!) as [HTMLElement, HTMLElement, HTMLElement];
    const meu = () => j.torn === 0 && j.guanya === null;
    const totes = () => [...j.mans[0], ...j.taula.flat()];
    const sel = () => totes().filter((q) => tria.has(q.id));
    const f = (q: Fitxa) => `<button class="fx c${q.c < 0 ? 'e' : q.c} ${tria.has(q.id) ? 'sel' : ''} ${noves.has(q.id) ? 'nova' : ''} ${pista.has(q.id) ? 'pista' : ''} ${j.taula.length && !j.mans[0].includes(q) && j.nova(q) && meu() ? 'meva' : ''}" data-f="${q.id}" ${meu() && j.mou(q) ? '' : 'disabled'} aria-pressed="${tria.has(q.id)}" aria-label="${q.c < 0 ? 'Estrella' : `${q.n} ${['vermell', 'blau', 'verd', 'lila'][q.c]}`}">${q.c < 0 ? ic('estrella') : `<b>${q.n}</b><i></i>`}</button>`;
    const pinta = () => {
      const on = meu();
      const l = sel();
      const focus = (document.activeElement as HTMLElement | null)?.dataset;
      const clau = focus?.f ? `[data-f="${focus.f}"]` : focus?.p ? `[data-p="${focus.p}"]` : '';
      const lloc = (k: number) => {
        if (!on || !l.length || (k >= 0 && l.some((q) => j.taula[k]!.includes(q)))) return '';
        return j.val([...(k < 0 ? [] : j.taula[k]!), ...l]) ? 'aqui' : 'potser';
      };
      taulell.innerHTML = j.taula.map((s, k) => {
        const a = lloc(k);
        return `<div class="joc ${j.val(s) ? '' : 'mal'} ${a}" data-j="${k}">${s.map(f).join('')}${a ? `<button class="posa" data-p="${k}" aria-label="Posa-les aquí">${ic('mes')}</button>` : ''}</div>`;
      }).join('') + (on && l.length ? `<button class="nou ${lloc(-1)}" data-p="-1">${ic('mes')}Joc nou</button>` : j.taula.length ? '' : '<p class="buida">Arrossega aquí les fitxes</p>');
      const num = this.perNumero;
      const ma = [...j.mans[0]].sort((a, b) => {
        const ca = a.c < 0 ? 9 : a.c;
        const cb = b.c < 0 ? 9 : b.c;
        return num ? (ca === 9 || cb === 9 ? ca - cb : a.n - b.n || ca - cb) : ca - cb || a.n - b.n;
      });
      faristol.innerHTML = ma.map(f).join('');
      this.els('.diu')[0]!.textContent = diu;
      const r = this.els('.rival')[0]!;
      r.classList.toggle('juga', !!j.torn && j.guanya === null);
      r.innerHTML = `<img src="${ui.pics[rival] ?? ''}" alt="">${NOM[rival]}: ${j.mans[1].length}`;
      this.els('.sac')[0]!.textContent = `Bossa: ${j.sac.length}`;
      const llest = on && j.posades > 0 && j.bo;
      const b = (id: string, cls: string, i: Icona, t: string, pot: boolean) => `<button class="${cls}" id="${id}" aria-label="${t}" ${pot ? '' : 'disabled'}>${ic(i)}<span>${t}</span></button>`;
      ordres.innerHTML = b('ord', 'sec', 'fitxes', num ? 'Per colors' : 'Per números', on) + b('aj', 'sec', 'pregunta', 'Ajuda’m', on) + b('des', 'sec', 'refer', 'Torna enrere', on && (j.posades > 0 || !j.bo))
        + (on && (j.posades > 0 || !j.bo) ? b('fet', `pr ${llest ? 'llest' : ''}`, 'be', 'Fet!', llest) : b('ag', 'sec', 'mes', j.sac.length && !j.agafada ? 'Agafa una fitxa' : 'Passa', on));
      // the animation of the new ones is for once only
      noves.clear();
      if (clau) full.querySelector<HTMLElement>(clau)?.focus({ preventScroll: true });
    };
    const sacseja = (el: HTMLElement | null) => {
      if (!el) return;
      el.classList.remove('sacseja');
      void el.offsetWidth;
      el.classList.add('sacseja');
    };
    const neteja = () => {
      tria.clear();
      pista.clear();
    };
    /** Puts what is chosen in a set, and says how it is going. */
    const posa = (k: number) => {
      const ids = new Set(tria);
      if (!ids.size) return;
      const abans = new Set(j.taula);
      if (!j.posa(ids, k)) {
        ui.audio.play('gairebe');
        neteja();
        pinta();
        return sacseja(faristol);
      }
      for (const i of ids) noves.add(i);
      neteja();
      const on = j.taula.find((s) => !abans.has(s) && s.some((q) => ids.has(q.id))) ?? [];
      const mal = perque(on, j.colors, j.max) ?? (j.bo ? null : 'altres');
      diu = !mal ? 'Molt bé! Pots posar-ne més o prémer «Fet!».' : mal === 'altres' ? 'Aquest ja està. En queda un altre a mitges.' : PERQUE[mal];
      ui.audio.play(!mal ? 'be' : mal === 'poques' || mal === 'altres' ? 'bloc' : 'gairebe');
      pinta();
      if (mal && mal !== 'poques' && mal !== 'altres') sacseja(full.querySelector(`[data-j="${j.taula.indexOf(on)}"]`));
    };
    const recull = (ids: ReadonlySet<number>) => {
      if (!j.torna(ids)) return;
      ui.audio.play('click');
      neteja();
      diu = j.posades && !j.bo ? 'Encara hi ha algun joc a mitges.' : 'Les fitxes tornen a la teva mà.';
      pinta();
    };
    // ---- touch: a tile, and then its place
    let arrossegat = false;
    full.onclick = (e) => {
      const t = e.target as HTMLElement;
      if (arrossegat) {
        arrossegat = false;
        return;
      }
      if (!meu() || t.closest('[data-back]')) return;
      const fx = t.closest<HTMLElement>('[data-f]');
      const joc = t.closest<HTMLElement>('[data-j]');
      const lloc = t.closest<HTMLElement>('[data-p]');
      if (lloc) return posa(Number(lloc.dataset.p));
      // with tiles in the hand, touching a set is putting them there
      const fora = sel().some((q) => j.mans[0].includes(q));
      if (joc && tria.size && (fora || !fx)) return posa(Number(joc.dataset.j));
      if (fx && !(fx as HTMLButtonElement).disabled) {
        const id = Number(fx.dataset.f);
        ui.audio.play('click');
        pista.clear();
        if (!tria.delete(id)) tria.add(id);
        const l = sel();
        if (l.length > 1) {
          const m = perque(l, j.colors, j.max);
          diu = !m ? 'Fan un joc! Toca «Joc nou» o arrossega-les a la taula.' : m === 'poques' ? 'Van bé. Tria’n una altra, o posa-les amb un joc de la taula.' : PERQUE[m];
        }
        return pinta();
      }
      if (t.closest('.taulell') && tria.size) return posa(-1);
      if (t.closest('.faristol') && tria.size) return recull(new Set(tria));
      const b = t.closest<HTMLButtonElement>('.ordres button');
      if (!b || b.disabled) return;
      ui.audio.play('click');
      if (b.id === 'ord') {
        this.perNumero = !this.perNumero;
        pinta();
      } else if (b.id === 'des') {
        j.desfes();
        neteja();
        diu = 'Tornem a començar el torn.';
        pinta();
      } else if (b.id === 'aj') {
        const m = j.bo ? j.ajuda()[0] : undefined;
        neteja();
        if (m) {
          for (const q of m.fitxes) tria.add(q.id);
          if (m.a >= 0) for (const q of j.taula[m.a] ?? []) pista.add(q.id);
          diu = m.a >= 0 ? 'Mira: aquesta va bé amb les que es mouen!' : m.fitxes.some((q) => !j.mans[0].includes(q)) ? 'Mira: amb fitxes de la taula pots fer un joc nou!' : 'Mira: aquestes fan un joc nou!';
        } else diu = j.bo ? (j.posades ? 'Ja està! Prem «Fet!».' : j.sac.length && !j.agafada ? 'Ara no en pots posar cap. Agafa una fitxa!' : 'Ara no en pots posar cap. Passa!') : 'Primer arregla els jocs a mitges, o torna enrere.';
        pinta();
      } else if (b.id === 'ag') {
        const q = j.agafa();
        neteja();
        if (q) noves.add(q.id);
        diu = j.agafada ? 'Quina sort! Aquesta fitxa et serveix: la pots jugar ara.' : q ? `Fitxa nova! Ara juga la ${NOM[rival]}.` : `Passes. Ara juga la ${NOM[rival]}.`;
        if (j.agafada) {
          ui.audio.play('be');
          pinta();
        } else torn();
      } else if (b.id === 'fet' && j.fet()) {
        ui.audio.play('be');
        neteja();
        diu = `Molt bé! Ara juga la ${NOM[rival]}.`;
        torn();
      }
    };
    // ---- dragging
    let dit: { id: number; x: number; y: number; f: number; fant: HTMLElement | null } | null = null;
    const sota = (e: PointerEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const joc = el?.closest<HTMLElement>('[data-j]');
      return { joc, taula: el?.closest<HTMLElement>('.taulell'), ma: el?.closest<HTMLElement>('.peu') };
    };
    const deixa = () => {
      dit?.fant?.remove();
      dit = null;
      for (const q of full.querySelectorAll('.sobre')) q.classList.remove('sobre');
      full.classList.remove('porta');
    };
    full.onpointerdown = (e) => {
      arrossegat = false;
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-f]');
      if (!b || b.disabled || dit || !meu()) return;
      dit = { id: e.pointerId, x: e.clientX, y: e.clientY, f: Number(b.dataset.f), fant: null };
    };
    full.onpointermove = (e) => {
      if (!dit || e.pointerId !== dit.id) return;
      if (!dit.fant) {
        if (Math.hypot(e.clientX - dit.x, e.clientY - dit.y) < 9) return;
        full.setPointerCapture(e.pointerId);
        pista.clear();
        // a tile that was not chosen travels alone
        if (!tria.has(dit.f)) {
          tria.clear();
          tria.add(dit.f);
        }
        // nothing is painted again here: if the touched element went away, the finger would be lost with it
        for (const q of full.querySelectorAll<HTMLElement>('[data-f]')) {
          q.classList.toggle('sel', tria.has(Number(q.dataset.f)));
          q.classList.remove('pista');
        }
        const g = document.createElement('div');
        g.className = 'fantasma';
        for (const i of tria) {
          const o = full.querySelector(`[data-f="${i}"]`);
          if (o) g.append(o.cloneNode(true));
        }
        full.append(g);
        full.classList.add('porta');
        dit.fant = g;
      }
      const caixa = full.getBoundingClientRect();
      dit.fant.style.transform = `translate(${e.clientX - caixa.left}px, ${e.clientY - caixa.top}px) translate(-50%, -70%) rotate(-3deg)`;
      const s = sota(e);
      for (const q of full.querySelectorAll('.sobre')) q.classList.remove('sobre');
      (s.joc ?? s.taula)?.classList.add('sobre');
    };
    full.onpointerup = (e) => {
      if (!dit || e.pointerId !== dit.id) return;
      const anava = !!dit.fant;
      const s = sota(e);
      deixa();
      if (!anava) return;
      // the click that comes after the finger is lifted is not another order
      arrossegat = true;
      setTimeout(() => (arrossegat = false), 60);
      if (s.joc && sel().some((q) => !j.taula[Number(s.joc!.dataset.j)]!.includes(q))) posa(Number(s.joc.dataset.j));
      else if (s.taula && !s.joc) posa(-1);
      else {
        const ids = new Set(tria);
        neteja();
        if (s.ma && j.taula.flat().some((q) => ids.has(q.id) && j.nova(q))) recull(ids);
        else pinta();
      }
    };
    full.onpointercancel = () => {
      if (!dit?.fant) return void (dit = null);
      deixa();
      neteja();
      pinta();
    };
    const acaba = () => {
      this.amitges[c.sis] = null;
      const g = j.guanya === 0;
      this.final(c, g ? 'Has guanyat!' : j.guanya === 1 ? `Ha guanyat la ${NOM[rival]}!` : 'Empat!', g ? 'Quina partida més ben jugada!' : 'Quina partida més divertida! Voleu la revenja?', g ? 'or' : 'plata', () => this.fitxes(c, true));
    };
    /** The sister plays by herself, one thing after another, slowly enough to be followed. */
    const torn = () => {
      pinta();
      if (j.guanya !== null) return this.despres(900, full, acaba);
      this.despres(1000, full, () => {
        let l = j.pla();
        const agafa = !l.length ? j.agafa() : null;
        if (j.agafada) l = j.pla();
        const n = l.reduce((a, q) => a + q.fitxes.filter((x) => j.mans[1].includes(x)).length, 0);
        const seguent = (k: number) => {
          const q = l[k];
          if (q) {
            j.posa(new Set(q.fitxes.map((x) => x.id)), q.a);
            for (const x of q.fitxes) noves.add(x.id);
            ui.audio.play('bloc');
            pinta();
            return this.despres(950, full, () => seguent(k + 1));
          }
          if (l.length) j.fet();
          diu = j.guanya !== null ? '' : l.length ? `La ${NOM[rival]} ha posat ${n} ${n === 1 ? 'fitxa' : 'fitxes'}. Et toca!` : `La ${NOM[rival]} ${agafa ? 'agafa una fitxa' : 'passa'}. Et toca!`;
          pinta();
          if (j.guanya !== null) this.despres(1200, full, acaba);
        };
        seguent(0);
      });
    };
    // a game that was left in the middle of the sister's turn goes on from there
    if (j.torn || j.guanya !== null) torn();
    else pinta();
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
