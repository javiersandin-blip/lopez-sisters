/** Panels of the games corner: memory, tiles, jokes and seek-and-find. */
import type { Sis } from '../entities/control.ts';
import { Joc, perque, pes, type Fitxa, type Nivell } from '../entities/fitxes.ts';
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
const JUGA = { mar: 'la Martina', mir: 'la Mireia', mam: 'la mama', pap: 'el papa' } as const;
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
  /** Level and players, or going on with the game that was left. */
  fitxes(c: TaulaCfg, regles = false) {
    const { ui } = this;
    const mig = this.amitges[c.sis];
    const q = this.comFitxes[c.sis];
    const NIV: [Nivell, string, string][] = [['facil', 'Fàcil', 'Números de l’1 al 6 i tres colors'], ['mitja', 'Mitjà', 'De l’1 al 9. Pots refer la taula'], ['real', 'De veritat', 'De l’1 al 13, 14 fitxes i 30 punts per començar']];
    ui.open(`taula tria-fitxes ${c.sis}`, `<div class="full">${cap('Les fitxes de colors')}
      ${regles ? `<ul class="regles"><li><b>L’objectiu:</b> quedar-te sense fitxes abans que ningú.</li><li><b>Fila:</b> tres o més números seguits del mateix color.</li><li><b>Grup:</b> tres o quatre números iguals de colors diferents.</li><li><b>Estrella:</b> fa de la fitxa que et falti.</li><li><b>Per començar</b> (de veritat): baixa 30 punts o més, només amb la teva mà.</li><li><b>Després</b> pots afegir fitxes i refer els jocs de la taula, si al final tots queden bé.</li><li><b>Si no pots jugar,</b> agafa una fitxa i passa el torn.</li></ul><div class="ordres"><button class="pr" id="entes" data-focus>${ic('be')}Entesos</button></div>`
        : `<div class="nivells files" role="group" aria-label="Nivell">${NIV.map(([k, n, d]) => `<button data-v="${k}" aria-pressed="${q.nivell === k}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>
      <p class="nota">Quantes persones jugareu?</p><div class="seg" role="group" aria-label="Jugadores">${[2, 3, 4].map((n) => `<button data-q="${n}" aria-pressed="${q.n === n}">${n}</button>`).join('')}</div>
      <div class="ordres"><button class="sec" id="com">${ic('pregunta')}Com s’hi juga?</button>${mig ? `<button class="sec" id="segueix">${ic('joc')}Continua la partida</button>` : ''}<button class="pr" id="reparteix" data-focus>${ic('fitxes')}Reparteix</button></div>`}</div>`, () => this.tanca(c, null));
    ui.on('#entes', () => this.fitxes(c));
    ui.on('#com', () => this.fitxes(c, true));
    ui.on('#segueix', () => this.partidaFitxes(c));
    ui.on('#reparteix', () => this.partidaFitxes(c, true));
    for (const k of ['v', 'q'] as const)
      ui.on(`[data-${k}]`, (b) => {
        if (k === 'v') q.nivell = b.dataset.v as Nivell;
        else q.n = Number(b.dataset.q);
        for (const o of this.els(`[data-${k}]`)) o.setAttribute('aria-pressed', String(o === b));
      });
  }
  private readonly comFitxes: Record<Sis, { nivell: Nivell; n: number }> = { mar: { nivell: 'facil', n: 2 }, mir: { nivell: 'real', n: 3 } };
  private partidaFitxes(c: TaulaCfg, nova = false) {
    const { ui } = this;
    const com = this.comFitxes[c.sis];
    const j = (!nova && this.amitges[c.sis]) || new Joc(com.nivell, Math.random, com.n);
    this.amitges[c.sis] = j;
    /** who sits at the table: her, her sister, and then the parents */
    const qui = [c.sis, altra(c.sis), 'mam', 'pap'].slice(0, j.mans.length) as (keyof typeof JUGA)[];
    const nom = (k: number) => JUGA[qui[k]!];
    const Nom = (k: number) => nom(k).replace(/^./, (q) => q.toUpperCase());
    const tria = new Set<number>();
    const noves = new Set<number>();
    const pista = new Set<number>();
    let diu = j.minim && !j.oberta[0] ? `Per començar, fes jocs que sumin ${j.minim} punts o més. Si no pots, agafa una fitxa.` : 'Arrossega fitxes a la taula: números seguits del mateix color, o el mateix número en colors diferents.';
    const PERQUE = {
      poques: 'Bona! Encara en falten: n’hi ha d’haver tres o més.',
      repetida: 'N’hi ha una de repetida.',
      salt: 'Falta un número pel mig.',
      barreja: 'Han de ser del mateix color i seguides, o el mateix número.',
      massa: 'N’hi ha massa: cada color només hi pot ser un cop.',
    } as const;
    ui.open(`taula fitxes ${c.sis}`, `<div class="full gran">
      <header><h2>Les fitxes de colors</h2><div class="rivals"></div><p class="sac"></p><button class="rodo" data-back aria-label="Surt del joc">${ic('tanca')}</button></header>
      <div class="taulell cos"></div><p class="diu" role="status"></p><div class="peu"><div class="faristol" role="group" aria-label="Les teves fitxes"></div><div class="ordres"></div></div></div>`, () => this.tanca(c, null));
    const full = this.els('.full')[0]!;
    const [taulell, faristol, ordres] = ['.taulell', '.faristol', '.ordres'].map((q) => this.els(q)[0]!) as [HTMLElement, HTMLElement, HTMLElement];
    const meu = () => j.torn === 0 && j.guanya === null;
    const totes = () => [...j.mans[0]!, ...j.taula.flat()];
    const sel = () => totes().filter((q) => tria.has(q.id));
    const f = (q: Fitxa) => `<button class="fx c${q.c < 0 ? 'e' : q.c} ${tria.has(q.id) ? 'sel' : ''} ${noves.has(q.id) ? 'nova' : ''} ${pista.has(q.id) ? 'pista' : ''} ${j.taula.length && !j.mans[0]!.includes(q) && j.nova(q) && meu() ? 'meva' : ''}" data-f="${q.id}" ${meu() && j.mou(q) ? '' : 'disabled'} aria-pressed="${tria.has(q.id)}" aria-label="${q.c < 0 ? 'Estrella' : `${q.n} ${['vermell', 'blau', 'verd', 'lila'][q.c]}`}">${q.c < 0 ? ic('estrella') : `<b>${q.n}</b><i></i>`}</button>`;
    const pinta = () => {
      const on = meu();
      const l = sel();
      const focus = (document.activeElement as HTMLElement | null)?.dataset;
      const clau = focus?.f ? `[data-f="${focus.f}"]` : focus?.p ? `[data-p="${focus.p}"]` : '';
      const lloc = (k: number) => {
        if (!on || !l.length || (k >= 0 && (!j.obert(k) || l.some((q) => j.taula[k]!.includes(q))))) return '';
        return j.val([...(k < 0 ? [] : j.taula[k]!), ...l]) ? 'aqui' : 'potser';
      };
      const n = j.taula.flat().length;
      full.classList.toggle('dens', n > 26);
      full.classList.toggle('molt-dens', n > 52);
      full.classList.toggle('ma-plena', j.mans[0]!.length > 15);
      taulell.innerHTML = j.taula.map((s, k) => {
        const a = lloc(k);
        return `<div class="joc ${j.val(s) ? '' : 'mal'} ${a}" data-j="${k}">${s.map(f).join('')}${a ? `<button class="posa" data-p="${k}" aria-label="Posa-les aquí">${ic('mes')}</button>` : ''}</div>`;
      }).join('') + (on && l.length ? `<button class="nou ${lloc(-1)}" data-p="-1">${ic('mes')}Joc nou</button>` : j.taula.length ? '' : '<p class="buida">Arrossega aquí les fitxes</p>');
      const num = this.perNumero;
      const ma = [...j.mans[0]!].sort((a, b) => {
        const ca = a.c < 0 ? 9 : a.c;
        const cb = b.c < 0 ? 9 : b.c;
        return num ? (ca === 9 || cb === 9 ? ca - cb : a.n - b.n || ca - cb) : ca - cb || a.n - b.n;
      });
      faristol.innerHTML = ma.map(f).join('');
      this.els('.diu')[0]!.textContent = diu;
      this.els('.rivals')[0]!.innerHTML = j.mans.map((m, k) => (k ? `<p class="rival ${j.torn === k && j.guanya === null ? 'juga' : ''}"><img src="${ui.pics[qui[k]!] ?? ''}" alt="${nom(k)}"><b>${m.length}</b></p>` : '')).join('');
      this.els('.sac')[0]!.textContent = `Bossa: ${j.sac.length}`;
      const llest = on && j.llest;
      const mogut = on && j.moguts > 0;
      const b = (id: string, cls: string, i: Icona, t: string, pot: boolean) => `<button class="${cls}" id="${id}" aria-label="${t}" ${pot ? '' : 'disabled'}>${ic(i)}<span>${t}</span></button>`;
      ordres.innerHTML = b('ord', 'sec', 'fitxes', num ? 'Per colors' : 'Per números', on) + b('aj', 'sec', 'pregunta', 'Ajuda’m', on) + b('des', 'sec', 'refer', 'Un pas enrere', mogut)
        + (mogut && (j.posades > 0 || !j.bo) ? b('fet', `pr ${llest ? 'llest' : ''}`, 'be', 'Fet!', llest) : b('ag', 'sec', 'mes', j.sac.length ? 'Agafa una fitxa' : 'Passa', on));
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
      const jocs = j.taula.length;
      if (!j.posa(ids, k)) {
        ui.audio.play('gairebe');
        diu = j.falten ? `Primer has de baixar ${j.minim} punts amb jocs de la teva mà.` : 'Aquestes fitxes no es poden moure.';
        neteja();
        pinta();
        return sacseja(faristol);
      }
      for (const i of ids) noves.add(i);
      neteja();
      const on = j.taula.find((s) => !abans.has(s) && s.some((q) => ids.has(q.id))) ?? [];
      const mal = perque(on, j.colors, j.max) ?? (j.bo ? null : 'altres');
      const partida = k >= 0 && j.taula.length > jocs;
      diu = !mal && j.falten ? `Ja sumes ${j.suma} punts. Te’n falten ${j.falten} per començar.` : !mal ? (partida ? 'He partit la fila en dues. Molt bé!' : 'Molt bé! Pots posar-ne més o prémer «Fet!».') : mal === 'altres' ? 'Aquest ja està. En queda un altre a mitges.' : PERQUE[mal];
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
      const fora = sel().some((q) => j.mans[0]!.includes(q));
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
        j.enrere();
        neteja();
        diu = j.moguts ? 'Un pas enrere.' : 'Tornes a ser al començament del torn.';
        pinta();
      } else if (b.id === 'aj') {
        const m = j.bo ? j.ajuda()[0] : undefined;
        neteja();
        if (m) {
          for (const q of m.fitxes) tria.add(q.id);
          if (m.a >= 0) for (const q of j.taula[m.a] ?? []) pista.add(q.id);
          diu = m.a >= 0 ? 'Mira: aquesta va bé amb les que es mouen!' : m.fitxes.some((q) => !j.mans[0]!.includes(q)) ? 'Mira: amb fitxes de la taula pots fer un joc nou!' : 'Mira: aquestes fan un joc nou!';
        } else diu = j.bo ? (j.llest ? 'Ja està! Prem «Fet!».' : j.falten ? `Encara no arribes a ${j.minim} punts. ${j.posades ? 'Torna enrere i agafa una fitxa.' : 'Agafa una fitxa!'}` : j.sac.length ? 'Ara no en pots posar cap. Agafa una fitxa!' : 'Ara no en pots posar cap. Passa!') : 'Primer arregla els jocs a mitges, o torna enrere.';
        pinta();
      } else if (b.id === 'ag') {
        const q = j.agafa();
        neteja();
        if (q) noves.add(q.id);
        diu = q ? `Fitxa nova! Ara juga ${nom(j.torn)}.` : `Passes. Ara juga ${nom(j.torn)}.`;
        torn();
      } else if (b.id === 'fet' && j.fet()) {
        ui.audio.play('be');
        neteja();
        diu = `Molt bé! Ara juga ${nom(j.torn)}.`;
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
      const g = j.guanya!;
      const files = j.mans.map((m, k) => ({ k, n: m.length, p: pes(m) })).sort((a, b) => a.p - b.p);
      const llista = `<ol class="podi fitxes-fi">${files.map((q, i) => `<li class="${q.k ? '' : 'jo'}"><b class="n" data-p="${i + 1}">${i + 1}</b><img src="${ui.pics[qui[q.k]!] ?? ''}" alt=""><span>${q.k ? Nom(q.k) : 'Tu'}</span><b>${q.n ? `${q.n} ${q.n === 1 ? 'fitxa' : 'fitxes'}, ${q.p} punts` : 'Sense fitxes'}</b></li>`).join('')}</ol>`;
      this.final(c, g === 0 ? 'Has guanyat!' : g > 0 ? `Ha guanyat ${nom(g)}!` : 'Empat!', `${g === 0 ? 'Quina partida més ben jugada!' : 'Quina partida més divertida! Voleu la revenja?'}</p>${llista}<p hidden>`, g === 0 ? 'or' : 'plata', () => this.fitxes(c));
    };
    /** The others play by themselves, one thing after another, slowly enough to be followed. */
    const torn = () => {
      pinta();
      if (j.guanya !== null) return this.despres(900, full, acaba);
      if (!j.torn) return;
      const k = j.torn;
      this.despres(j.mans.length > 2 ? 750 : 1000, full, () => {
        const l = j.pla();
        const agafa = !l.length ? j.agafa() : null;
        const n = l.reduce((a, q) => a + q.fitxes.filter((x) => j.mans[k]!.includes(x)).length, 0);
        const seguent = (i: number) => {
          const q = l[i];
          if (q) {
            j.posa(new Set(q.fitxes.map((x) => x.id)), q.a);
            for (const x of q.fitxes) noves.add(x.id);
            ui.audio.play('bloc');
            pinta();
            return this.despres(j.mans.length > 2 ? 700 : 950, full, () => seguent(i + 1));
          }
          if (l.length) j.fet();
          diu = j.guanya !== null ? '' : `${Nom(k)} ${l.length ? `ha posat ${n} ${n === 1 ? 'fitxa' : 'fitxes'}` : agafa ? 'agafa una fitxa' : 'passa'}.${j.torn ? '' : j.falten ? ` Et toca! Per començar et calen ${j.minim} punts.` : ' Et toca!'}`;
          torn();
        };
        seguent(0);
      });
    };
    // a game that was left in the middle of the sister's turn goes on from there
    torn();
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
