/** All the 2D interface: title, HUD, album, settings, quizzes. Plain DOM, in Catalan. */
import { shuffle, hyp } from '../engine/math.ts';
import type { Input } from '../engine/input.ts';
import type { Save, Settings } from '../engine/save.ts';
import type { Audio } from '../audio/audio.ts';
import { INSIGNIES, REGALS, seves } from '../entities/premis.ts';
import { PECES, posa } from '../entities/botiga.ts';
import { desaCopia, diu, obreCopia } from './copies.ts';
import { vestidor, type VestidorHooks } from './vestidor.ts';
import { MODELS, type Model, type Opcions } from '../entities/kart.ts';
import type { Goal, Parada } from '../worlds/layout.ts';
import { projecta, type Estels } from './estels.ts';
import { GRUPS, type Grup } from '../worlds/arribada.ts';
import type { Zone } from '../worlds/terrain.ts';
import { ICONES, type Icona } from './icones.ts';
import { SECRETS } from '../entities/secretsdades.ts';
import type { Opcio, Pregunta } from './preguntes.ts';

type Sis = 'mar' | 'mir';
type Medal = 'or' | 'plata' | 'bronze' | 'si';
export interface Hooks extends VestidorHooks {
  start(s: Sis): void;
  pause(on: boolean): void;
  home(): void;
  track(id: string, sis: Sis): void;
  cancelRace(): void;
  setting(k: keyof Settings): void;
  reset(): void;
  /** start again with the game that has just been opened */
  reload(): void;
  races(): void;
  map(): void;
}
/** Place on the map, in per cent of the picture. */
export interface Marca { id: string; nom: string; x: number; y: number; /** the town */ px: number; py: number; petit: boolean; /** stars done, and how many there are */ fetes: [number, number] }
/** One button of the list of games beside the map. */
export interface Joc { id: string; nom: string; grup: Grup; icona: Icona; who: Goal['who']; feta: boolean }
export interface Mapa { jocs: Joc[]; img: string; ratio: number; marques: Marca[]; jo: { x: number; y: number; sis: Sis } }
export interface CursaCfg {
  sis: Sis; o: Opcions; tria: string;
  pistes: { id: string; nom: string; feta: boolean; volta: number; len: number; x: Float32Array; z: Float32Array }[];
  crono(id: string, voltes: number): number;
}
export interface Resultats { titol: string; files: { who: string; punts: number; mes: number; jo: boolean }[]; copa: boolean; win: boolean; t: number; volta: number; rec: boolean; millor: number; seguent: string }
/** Outline of a circuit as an SVG path that fits a square. */
const tracat = (x: Float32Array, z: Float32Array) => {
  const [x0, x1, z0, z1] = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)];
  const k = 84 / Math.max(x1 - x0, z1 - z0);
  let d = '';
  for (let i = 0; i < x.length; i += 4) d += `${i ? 'L' : 'M'}${(50 + (x[i]! - (x0 + x1) / 2) * k).toFixed(1)} ${(50 + (z[i]! - (z0 + z1) / 2) * k).toFixed(1)}`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}Z"/><path class="dins" d="${d}Z"/></svg>`;
};
export interface QuizCfg { sis: Sis; bank: Pregunta[]; n: number; done: (ok: boolean) => void }

export const ZONA: Record<Zone, string> = { placa: 'La plaça', platja: 'Platja de Calonge', pirineu: 'El Pirineu', andorra: 'La neu d’Andorra', illes: 'Les illes de viatge', garrotxa: 'La Garrotxa', barcelona: 'Barcelona', girona: 'Girona', bigues: 'Bigues i Riells' };
const QUI = { mar: 'Martina', mir: 'Mireia', tots: 'Totes dues' } as const;
const COLOR = { mar: 'var(--mar)', mir: 'var(--mir)', tots: 'var(--sol)' } as const;
const FORMA: Record<string, [string, string]> = {
  cercle: ['#f0484e', '<circle cx="50" cy="50" r="36"/>'],
  quadrat: ['#3fa7e8', '<rect x="17" y="17" width="66" height="66" rx="8"/>'],
  triangle: ['#52c46a', '<path d="M50 14l40 70H10z" stroke="#52c46a" stroke-width="8" stroke-linejoin="round"/>'],
  estrella: ['#ffb02e', '<path d="M50 10l12 25 28 4-20 19 5 28-25-13-25 13 5-28-20-19 28-4z" stroke="#ffb02e" stroke-width="7" stroke-linejoin="round"/>'],
  cor: ['#ff7fb2', '<path d="M50 86C6 56 14 20 34 20c8 0 13 5 16 11 3-6 8-11 16-11 20 0 28 36-16 66z"/>'],
};
export const temps = (t: number) => `${Math.floor(t / 60) ? `${Math.floor(t / 60)}:` : ''}${(t % 60).toFixed(1).padStart(t >= 60 ? 4 : 1, '0').replace('.', ',')}`;
const ic = (n: Icona) => `<i class="ic">${ICONES[n]}</i>`;

export class UI {
  hooks!: Hooks;
  goals: readonly Goal[] = [];
  friends: readonly { id: string; nom: string }[] = [];
  pics: Record<string, string> = {};
  readonly stick: HTMLElement;
  readonly jump: HTMLElement;
  readonly act: HTMLElement;
  readonly swap: HTMLElement;

  private readonly root: HTMLElement;
  private readonly save: Save;
  readonly audio: Audio;
  private readonly hud: HTMLElement;
  readonly panel: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly center: HTMLElement;
  private readonly trackEl: HTMLElement;
  private readonly timerEl: HTMLElement;
  private readonly iris: HTMLElement;
  private toastT = 0;
  private centerT = 0;
  private lastAct = '';
  private lastTrack = '';
  /** what to do when the open panel is dismissed */
  private back: (() => void) | null = null;
  private inGame = false;
  private navOn = false;

  constructor(root: HTMLElement, save: Save, audio: Audio) {
    this.root = root;
    this.save = save;
    this.audio = audio;
    root.innerHTML = `
      <div id="hud" hidden>
        <div class="comptes" aria-live="off">
          <span class="pill" title="Estrelles">${ic('estrella')}<b id="nE">0</b><small id="nEt"></small></span>
          <button class="pill" id="bVest" aria-label="Llumetes: obre el vestidor">${ic('llumeta')}<b id="nL">0</b></button>
          <span class="pill" title="Amics">${ic('amic')}<b id="nA">0</b><small id="nAt"></small></span>
        </div>
        <div class="guia" hidden></div>
        <div class="crono" hidden></div>
        <div class="poder" hidden>${ic('caramel')}<span></span><b></b></div>
        <div class="aire" role="meter" aria-label="Aire de l’ampolla" aria-valuemin="0" aria-valuemax="100" hidden>${ic('bombolla')}<b></b></div>
        <div class="figura" aria-hidden="true" hidden></div>
        <svg class="mapa" hidden aria-hidden="true"></svg>
        <div class="dalt">
          <button class="rodo" id="bMapa" aria-label="Mapa del món">${ic('mapa')}</button>
          <button class="rodo" id="bAlbum" aria-label="Àlbum d’estrelles">${ic('album')}</button>
          <button class="rodo" id="bPausa" aria-label="Pausa">${ic('pausa')}</button>
        </div>
        <div class="stick" aria-hidden="true"><span></span></div>
        <div class="botons">
          <button class="bt canvia" aria-label="Canvia de germana"><img alt="" draggable="false"><i class="ic surt">${ICONES.baixa}</i><kbd>Q</kbd><em>Canvia</em></button>
          <button class="bt accio" aria-label="Acció"><span></span><kbd>E</kbd><em></em></button>
          <button class="bt salta" aria-label="Salta"><span>${ic('salta')}</span><kbd>Espai</kbd></button>
        </div>
      </div>
      <div class="centre" aria-live="polite"></div>
      <div class="avis" role="status" aria-live="polite"></div>
      <div class="panel" hidden></div>
      <div class="iris"></div>
      <div class="gira"><div>${ic('refer')}<p>Gira la tauleta per jugar millor</p></div></div>`;
    const q = (s: string) => root.querySelector(s) as HTMLElement;
    this.hud = q('#hud');
    this.panel = q('.panel');
    this.toastEl = q('.avis');
    this.center = q('.centre');
    this.trackEl = q('.guia');
    this.timerEl = q('.crono');
    this.iris = q('.iris');
    this.stick = q('.stick');
    this.jump = q('.salta');
    this.act = q('.accio');
    this.swap = q('.canvia');
    q('#bPausa').onclick = () => this.togglePause();
    q('#bMapa').onclick = () => this.openMap();
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyM' && !e.repeat && !e.metaKey && !e.ctrlKey) this.openMap();
    });
    q('#bVest').onclick = () => {
      this.click();
      this.hooks.pause(true);
      this.vestidor(() => this.resume());
    };
    q('#bAlbum').onclick = () => {
      this.click();
      this.hooks.pause(true);
      this.album(() => this.resume());
    };
    this.applySettings();
  }

  // ------------------------------------------------------------------ helpers
  private click() {
    this.audio.unlock();
    this.audio.play('click');
  }
  open(cls: string, html: string, back: (() => void) | null) {
    this.panel.className = `panel ${cls}`;
    this.panel.innerHTML = html;
    this.panel.hidden = false;
    this.panel.scrollTop = 0;
    this.back = back;
    for (const b of this.panel.querySelectorAll<HTMLElement>('[data-back]')) b.onclick = () => { this.click(); back?.(); };
    if (document.body.dataset.mode !== 'touch') (this.panel.querySelector('[data-focus]') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  on(sel: string, fn: (el: HTMLElement) => void) {
    for (const el of this.panel.querySelectorAll<HTMLElement>(sel)) el.onclick = () => { this.click(); fn(el); };
  }
  close() {
    this.panel.hidden = true;
    this.panel.innerHTML = '';
    this.back = null;
    (document.activeElement as HTMLElement | null)?.blur();
  }
  private resume() {
    this.close();
    this.hooks.pause(false);
  }
  get menuOpen() {
    return !this.panel.hidden;
  }

  /** Gamepad or arrow keys inside menus. */
  nav(input: Input) {
    if (!this.menuOpen) return;
    const x = input.rawX;
    const y = input.rawY;
    // reading the layout is slow: only when there is something to do
    if (!input.waiting && hyp(x, y) <= 0.55) {
      this.navOn = false;
      return;
    }
    const btns = [...this.panel.querySelectorAll<HTMLElement>('button:not([disabled]), input')].filter((b) => b.offsetParent);
    const cur = document.activeElement as HTMLElement | null;
    if (input.menuPress() && input.mode === 'pad') {
      if (cur && btns.includes(cur)) cur.click();
      else btns[0]?.focus();
    }
    const push = hyp(x, y) > 0.55;
    if (push && !this.navOn && btns.length) {
      if (!cur || !btns.includes(cur)) btns[0]!.focus();
      else {
        const a = cur.getBoundingClientRect();
        let best: HTMLElement | null = null;
        let bs = 1e9;
        for (const b of btns) {
          if (b === cur) continue;
          const r = b.getBoundingClientRect();
          const dx = r.x + r.width / 2 - a.x - a.width / 2;
          const dy = r.y + r.height / 2 - a.y - a.height / 2;
          const along = dx * x - dy * y;
          const side = Math.abs(dx * y + dy * x);
          if (along > 6 && along + side * 2 < bs) {
            bs = along + side * 2;
            best = b;
          }
        }
        best?.focus();
      }
    }
    this.navOn = push;
  }

  applySettings() {
    const s = this.save.data.set;
    document.body.classList.toggle('esquerrana', s.esquerrana);
    document.body.classList.toggle('tranquil', s.tranquil);
  }

  // ------------------------------------------------------------------ HUD, called by the game
  mode(m: 'touch' | 'keys' | 'pad') {
    document.body.dataset.mode = m;
  }
  counts(stars: number, nStars: number, coins: number, friends: number, nFriends: number) {
    const set = (id: string, v: string) => {
      const el = this.root.querySelector(`#${id}`)!;
      if (el.textContent === v) return;
      el.textContent = v;
      const p = el.parentElement!;
      p.classList.remove('pop');
      void p.offsetWidth;
      p.classList.add('pop');
    };
    set('nE', String(stars));
    set('nL', String(coins));
    set('nA', String(friends));
    this.root.querySelector('#nEt')!.textContent = `/${nStars}`;
    this.root.querySelector('#nAt')!.textContent = `/${nFriends}`;
  }
  /** The face on the button that changes sister. */
  cares() {
    const o = this.save.data.sis === 'mar' ? 'mir' : 'mar';
    if (this.pics[o]) this.swap.querySelector('img')!.src = this.pics[o]!;
  }
  sister(s: Sis) {
    document.body.dataset.sis = s;
    const o = s === 'mar' ? 'mir' : 'mar';
    this.cares();
    this.swap.setAttribute('aria-label', `Canvia a la ${QUI[o]}`);
    if (this.inGame) this.toast(`Ara ets la ${QUI[s]}`, 1300);
  }
  action(a: { icon: Icona; label: string }) {
    const k = a.icon + a.label;
    if (k === this.lastAct) return;
    this.lastAct = k;
    this.act.querySelector('span')!.innerHTML = ic(a.icon);
    this.act.querySelector('em')!.textContent = a.label;
    this.act.classList.toggle('viu', !!a.label);
    this.act.setAttribute('aria-label', a.label || (a.icon === 'llum' ? 'Llum màgica' : 'Escàner'));
  }
  track(t: { nom: string; d: number; ang: number; color: string; up: number } | null) {
    this.trackEl.hidden = !t;
    if (!t) return;
    const k = t.nom + t.color;
    if (k !== this.lastTrack) {
      this.lastTrack = k;
      this.trackEl.innerHTML = `<i class="ic fl">${ICONES.fletxa}</i><b>${t.nom}</b><small></small>`;
      this.trackEl.style.setProperty('--c', t.color);
      this.trackEl.classList.toggle('sol', !t.nom);
    }
    (this.trackEl.firstElementChild as HTMLElement).style.transform = `rotate(${t.ang}rad)`;
    this.trackEl.lastElementChild!.textContent = `${Math.round(t.d)} m${t.up > 0 ? ' amunt' : t.up < 0 ? ' avall' : ''}`;
  }
  timer(t: number | null, i = 0, n = 0, que = 'anelles') {
    this.timerEl.hidden = t === null;
    if (t === null) {
      this.timerEl.innerHTML = '';
      this.timerEl.classList.remove('lloc');
      return;
    }
    if (!this.timerEl.firstChild) {
      this.timerEl.innerHTML = `<b></b><small></small><button class="mini" aria-label="Deixa la cursa">${ic('tanca')}</button>`;
      this.timerEl.querySelector('button')!.onclick = () => { this.click(); this.hooks.cancelRace(); };
    }
    this.timerEl.children[0]!.textContent = temps(t);
    this.timerEl.children[1]!.textContent = `${i} de ${n} ${que}`;
  }
  /** The same sign with words instead of a clock. */
  retol(b: string, small: string) {
    this.timer(0);
    this.timerEl.children[0]!.textContent = b;
    this.timerEl.children[1]!.textContent = small;
  }
  private poderNom = '';
  /** The power of a sweet and what is left of it, from 1 to 0. */
  poder(nom: string | null, color = '', k = 0) {
    const el = this.root.querySelector('.poder') as HTMLElement;
    if (nom !== this.poderNom) {
      this.poderNom = nom ?? '';
      el.hidden = nom === null;
      el.querySelector('span')!.textContent = nom;
      el.style.setProperty('--c', color);
    }
    if (nom) {
      el.style.setProperty('--k', `${Math.round(k * 100)}%`);
      el.classList.toggle('poc', k < 0.2);
    }
  }
  private figuraId = '';
  /** The drawing of a constellation, to look for it in the sky. */
  figura(c: Estels | null) {
    if ((c?.id ?? '') === this.figuraId) return;
    this.figuraId = c?.id ?? '';
    const el = this.root.querySelector('.figura') as HTMLElement;
    el.hidden = !c;
    if (!c) return;
    const p = projecta(c);
    el.innerHTML = `<svg viewBox="0 0 100 62">${c.tracos.map((t) => `<polyline points="${t.map((i) => `${p[i]!.x.toFixed(1)},${p[i]!.y.toFixed(1)}`).join(' ')}"/>`).join('')}${p.map((q, i) => `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${Math.max(1.6, 4.4 - c.estels[i]![2] * 0.6).toFixed(1)}"/>`).join('')}</svg>`;
  }
  private aireK = -1;
  /** Air of the diving bottle, from 0 to 1. */
  ampolla(k: number | null, respira = false) {
    const el = this.root.querySelector('.aire') as HTMLElement;
    el.hidden = k === null;
    if (k === null) return;
    const v = Math.round(k * 50) * 2;
    el.classList.toggle('poc', k < 0.25 || respira);
    if (v === this.aireK) return;
    this.aireK = v;
    el.style.setProperty('--k', `${v}%`);
    el.setAttribute('aria-valuenow', String(v));
  }
  /** Buttons change with the kart: drift instead of jump, get off instead of swapping. */
  drive(k: '' | 'lliure' | 'cursa' | 'golf', icona: Icona = 'golf', diu = 'Mantén premut per donar força') {
    if (k === 'golf') {
      document.body.dataset.kart = 'cursa';
      this.jump.querySelector('span')!.innerHTML = ic(icona);
      this.jump.setAttribute('aria-label', diu);
      return;
    }
    document.body.dataset.kart = k;
    this.jump.querySelector('span')!.innerHTML = ic(k ? 'derrapa' : 'salta');
    this.jump.setAttribute('aria-label', k ? 'Derrapa' : 'Salta');
    this.swap.querySelector('em')!.textContent = k ? 'Baixa' : 'Canvia';
    this.swap.setAttribute('aria-label', k ? 'Baixa del kart' : 'Canvia de germana');
  }
  placing(place: number, lap: number, laps: number, t = 0) {
    if (this.timerEl.hidden || !this.timerEl.firstChild) {
      this.timer(0);
      this.timerEl.classList.add('lloc');
    }
    const text = place ? `${place}a` : temps(t);
    const el = this.timerEl.children[0] as HTMLElement;
    if (!place) {
      el.textContent = text;
      delete el.dataset.p;
    } else if (el.textContent !== text) {
      el.textContent = text;
      el.dataset.p = String(place);
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    }
    this.timerEl.children[1]!.textContent = `Volta ${lap} de ${laps}`;
  }
  /** Small map of the circuit. */
  map(x: Float32Array | null, z: Float32Array | null, _c: unknown) {
    const m = this.root.querySelector('.mapa') as SVGElement;
    m.toggleAttribute('hidden', !x);
    m.innerHTML = '';
    if (!x || !z) return;
    let [x0, x1, z0, z1] = [1e9, -1e9, 1e9, -1e9];
    let d = '';
    for (let i = 0; i < x.length; i += 3) {
      d += `${i ? 'L' : 'M'}${x[i]!.toFixed(1)} ${z[i]!.toFixed(1)}`;
      x0 = Math.min(x0, x[i]!);
      x1 = Math.max(x1, x[i]!);
      z0 = Math.min(z0, z[i]!);
      z1 = Math.max(z1, z[i]!);
    }
    m.setAttribute('viewBox', `${x0 - 6} ${z0 - 6} ${x1 - x0 + 12} ${z1 - z0 + 12}`);
    m.innerHTML = `<path d="${d}Z"/><path class="dins" d="${d}Z"/>${'<circle r="3.6"/>'.repeat(4)}`;
  }
  dots(l: { x: number; z: number }[], colors: string[]) {
    const c = this.root.querySelectorAll<SVGCircleElement>('.mapa circle');
    // the player is drawn last, on top
    l.forEach((p, i) => {
      const o = c[l.length - 1 - i];
      if (!o) return;
      o.setAttribute('cx', p.x.toFixed(1));
      o.setAttribute('cy', p.z.toFixed(1));
      o.style.fill = colors[i]!;
      if (!i) o.setAttribute('r', '5');
    });
  }
  toast(text: string, ms = 2400) {
    clearTimeout(this.toastT);
    this.toastEl.textContent = text;
    this.toastEl.classList.remove('on');
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('on');
    this.toastT = window.setTimeout(() => this.toastEl.classList.remove('on'), ms);
  }
  private show(html: string, cls: string, ms: number) {
    clearTimeout(this.centerT);
    this.center.innerHTML = html;
    this.center.className = 'centre';
    void this.center.offsetWidth;
    this.center.className = `centre on ${cls}`;
    this.centerT = window.setTimeout(() => this.center.classList.remove('on'), ms);
  }
  /** The flash of a camera: soft, once, and not at all for whoever asked for less motion. */
  flaix() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const e = document.createElement('div');
    e.className = 'flaix';
    e.onanimationend = () => e.remove();
    document.body.append(e);
  }
  count(t: string) {
    this.show(`<b class="num">${t}</b>`, 'compte', 800);
  }
  zone(nom: string) {
    this.show(`<b class="zona">${nom}</b>`, 'zones', 2300);
  }
  star(nom: string, medal: Medal, first: boolean, race?: { t: number; rec: boolean }) {
    const m = { or: 'Medalla d’or', plata: 'Medalla de plata', bronze: 'Medalla de bronze', si: first ? 'Estrella nova' : 'Molt bé' }[medal];
    this.show(
      `<div class="premi ${medal}">${ic('estrella')}<p>${m}</p><b>${nom}</b>${race ? `<small>${temps(race.t)} segons${race.rec ? ' · Rècord nou!' : ''}</small>` : ''}</div>`,
      'estrella', 2700,
    );
  }
  badge(nom: string, color: string) {
    this.show(`<div class="premi insig" style="--c:${color}"><span>${ic('estrella')}</span><p>Insígnia nova</p><b>${nom}</b></div>`, 'estrella', 2500);
  }
  /** Something took the picture away; the game is saved and comes back by itself. */
  lost() {
    this.show('<div class="premi"><p>Un moment…</p><b>Tornem de seguida</b></div>', 'estrella', 60000);
  }
  big(t: string, sub: string) {
    this.show(`<div class="premi gran"><b>${t}</b><small>${sub}</small></div>`, 'estrella', 9500);
  }
  fade(mid: () => void) {
    this.iris.classList.add('on');
    setTimeout(() => {
      mid();
      setTimeout(() => this.iris.classList.remove('on'), 160);
    }, 380);
  }

  // ------------------------------------------------------------------ screens
  title() {
    this.inGame = false;
    this.hud.hidden = true;
    document.body.classList.add('portada');
    const cont = this.save.comencada;
    const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as { standalone?: boolean }).standalone;
    this.open(
      'titol',
      `<div class="logo"><h1 aria-label="Lopez Sisters">${["LOPEZ", "SISTERS"].map((w, i) => `<span class="l${i + 1}" aria-hidden="true">${[...w].map((c) => `<i data-c="${c}">${c}</i>`).join("")}</span>`).join("")}</h1><p>L’aventura de la Martina i la Mireia</p></div>
       <div class="menu">
         <button class="pr" id="juga" data-focus>${ic('joc')}${cont ? 'Continua' : 'Juga'}</button>
         <button class="sec" id="aj">${ic('ajustos')}Ajustos</button>
         ${standalone ? '' : `<button class="sec" id="inst">${ic('mes')}Com s’instal·la a l’iPad</button>`}
       </div>`,
      null,
    );
    this.on('#juga', () => this.choose());
    this.on('#aj', () => this.settings(() => this.title()));
    this.on('#inst', () => this.install(() => this.title()));
  }

  choose() {
    // once there is something to tell, the card tells what each one has done
    const fets = (s: Sis, res: string) => {
      const d = this.save.de(s);
      const n = Object.keys(d.stars).length;
      return n || d.total ? `<span class="fets">${ic('estrella')}<b>${n}</b>${ic('llumeta')}<b>${d.coins}</b></span>` : `<span>${res}</span>`;
    };
    this.open(
      'tria',
      `<h2>Amb qui vols començar?</h2>
       <div class="cartes">
         <button class="carta mar" data-s="mar"><img src="${this.pics.marCos ?? ''}" alt=""><b>Martina</b>${fets('mar', 'Flota amb la bombolla i atrapa llumetes amb la seva llum.')}</button>
         <button class="carta mir" data-s="mir"><img src="${this.pics.mirCos ?? ''}" alt=""><b>Mireia</b>${fets('mir', 'Fa doble salt, plana amb el barret i llança el ganxo.')}</button>
       </div>
       <p class="nota">Cada germana té les seves estrelles i llumetes. Pots canviar quan vulguis.</p>
       <button class="torna" data-back>${ic('enrere')}Torna</button>`,
      () => this.title(),
    );
    this.on('.carta', (el) => {
      this.close();
      this.hud.hidden = false;
      document.body.classList.remove('portada');
      this.hooks.start(el.dataset.s as Sis);
      this.inGame = true;
    });
  }

  togglePause() {
    if (!this.inGame) return;
    if (this.menuOpen) {
      if (this.panel.matches('.quiz, .taula')) this.back?.();
      else this.resume();
      return;
    }
    this.click();
    this.hooks.pause(true);
    this.pause();
  }
  private pause() {
    this.open(
      'pausa',
      `<div class="full"><h2>Pausa</h2><div class="menu">
        <button class="pr" data-back data-focus>${ic('joc')}Continua</button>
        <button class="sec" id="mo">${ic('mapa')}Mapa del món</button>
        <button class="sec" id="al">${ic('album')}Àlbum d’estrelles</button>
        <button class="sec" id="ve">${ic('vestit')}Vestidor</button>
        <button class="sec" id="ka">${ic('kart')}Carreres de karts</button>
        <button class="sec" id="co">${ic('teclat')}Com es juga</button>
        <button class="sec" id="aj">${ic('ajustos')}Ajustos</button>
        <button class="sec" id="in">${ic('casa')}Surt a la portada</button>
      </div></div>`,
      () => this.resume(),
    );
    this.on('#al', () => this.album(() => this.pause()));
    this.on('#ve', () => this.vestidor(() => this.pause()));
    this.on('#mo', () => this.hooks.map());
    this.on('#ka', () => this.hooks.races());
    this.on('#co', () => this.controls(() => this.pause()));
    this.on('#aj', () => this.settings(() => this.pause()));
    this.on('#in', () => { this.hooks.home(); });
  }

  private vestidor(back: () => void) {
    vestidor(this, this.save, this.hooks, back);
  }

  album(back: () => void, sis: Sis = this.save.data.sis) {
    const d = this.save.de(sis);
    const st = d.stars;
    const meves = seves(this.goals, sis);
    const zones: Zone[] = ['placa', 'platja', 'pirineu', 'andorra', 'garrotxa', 'girona', 'bigues', 'barcelona', 'illes'];
    const card = (g: Goal) => {
      const m = st[g.id];
      const best = d.best[g.kind === 'kart' ? `volta:${g.id}` : g.id];
      return `<li class="${m ? `feta ${m}` : ''}">${ic('estrella')}<div><b>${g.nom}</b><span class="qui" style="--c:${COLOR[g.who]}">${QUI[g.who]}</span>
        <p>${m ? (best ? `${g.kind === 'kart' ? 'Millor volta' : 'Millor temps'}: ${temps(best)} segons` : 'Aconseguida!') : g.pista}</p></div>
        <button class="mini txt" data-g="${g.id}">${m ? 'Torna-hi' : 'Guia’m'}</button></li>`;
    };
    this.open(
      'album',
      `<div class="full gran"><header><h2>Àlbum</h2><div class="seg nenes" role="group" aria-label="De qui">${(['mar', 'mir'] as const).map((s) => `<button data-s="${s}" aria-pressed="${s === sis}"><img src="${this.pics[s] ?? ''}" alt="">${QUI[s]}</button>`).join('')}</div><p>${meves.filter((g) => st[g.id]).length} de ${meves.length} estrelles<small>Entre les dues, ${this.save.nStars} de ${this.goals.length}</small></p><button class="rodo" data-back aria-label="Tanca">${ic('tanca')}</button></header>
       <div class="cos">${zones.map((z) => {
         const gs = meves.filter((g) => g.zone === z);
         return `<section><h3>${ZONA[z]} <small>${gs.filter((g) => st[g.id]).length} de ${gs.length}</small></h3><ul>${gs.map(card).join('')}</ul></section>`;
       }).join('')}
       <section><h3>Amics de viatge <small>${d.friends.length} de ${this.friends.length}, de totes dues</small></h3><div class="amics">${this.friends.map((f) => {
         const ok = d.friends.includes(f.id);
         return `<figure class="${ok ? 'ok' : ''}"><img src="${this.pics[f.id] ?? ''}" alt=""><figcaption>${ok ? f.nom : 'Per trobar'}</figcaption></figure>`;
       }).join('')}</div></section>
       <section><h3>Visites <small>jocs i tresors</small></h3><div class="amics">${([['pap', 'El papa'], ['mam', 'La mama'], ['tio', 'El tiet'], ['tia', 'La tieta'], ['avi', 'L’avi'], ['iai', 'La iaia'], ['gatet', 'El gatet'], ['gosset', 'El gosset']] as const).map(([k, nom]) => {
         const n = k === 'gatet' || k === 'gosset' ? d.mascotes[k] : d.papis[k];
         return `<figure class="${n ? 'ok' : ''}"><img src="${this.pics[k] ?? this.pics[`${k}_cap`] ?? ''}" alt=""><figcaption>${n ? `${nom} · ${n}` : 'Vindrà de visita'}</figcaption></figure>`;
       }).join('')}</div></section>
       <section><h3>Secrets <small>${d.secrets.length} de ${SECRETS.length}: explora per trobar-los</small></h3><div class="amics">${SECRETS.map((q) => {
         const ok = d.secrets.includes(q.id);
         return `<figure class="${ok ? 'ok' : ''}"><img src="${this.pics[q.pic] ?? ''}" alt=""><figcaption>${ok ? q.nom : 'Què deu ser?'}</figcaption></figure>`;
       }).join('')}</div></section>
       <section><h3>Insígnies <small>${d.insignies.length} de ${INSIGNIES.length}</small></h3><div class="insignies">${INSIGNIES.map((b) => {
         const ok = d.insignies.includes(b.id);
         return `<figure class="${ok ? 'ok' : ''}" style="--c:${b.color}"><span>${ic('estrella')}</span><figcaption><b>${b.nom}</b>${b.com}</figcaption></figure>`;
       }).join('')}</div></section>
       <section><h3>Regals de la cabana <small>${d.regals.length} de ${REGALS.length}</small></h3><div class="insignies">${REGALS.map((r) => {
         const ok = d.regals.includes(r.id);
         const on = d.rastre === r.id;
         return `<figure class="${ok ? 'ok' : ''}" style="--c:${r.color}"><span>${ic('regal')}</span><figcaption><b>${r.nom}</b>${ok ? 'Ja el tens!' : d.total >= r.need ? 'Ja el pots obrir a la cabana' : `Quan n’hagi recollit ${r.need} llumetes. En porta ${d.total}`}</figcaption>${ok && r.rastre ? `<button class="mini txt" data-r="${r.id}" aria-pressed="${on}">${on ? 'Treu-lo' : 'Posa’l'}</button>` : ''}</figure>`;
       }).join('')}</div></section></div></div>`,
      back,
    );
    // the same page with other things in it: it does not come in again
    const canvia = (s: Sis, y = 0) => {
      this.album(back, s);
      (this.panel.querySelector('.full') as HTMLElement).style.animation = 'none';
      (this.panel.querySelector('.cos') as HTMLElement).scrollTop = y;
    };
    this.on('[data-s]', (el) => canvia(el.dataset.s as Sis));
    this.on('[data-r]', (el) => {
      posa(d, PECES.find((p) => p.regal && p.id === el.dataset.r)!);
      this.hooks.vesteix();
      canvia(sis, (this.panel.querySelector('.cos') as HTMLElement).scrollTop);
    });
    this.on('[data-g]', (el) => {
      this.hooks.track(el.dataset.g!, sis);
      this.resume();
    });
  }

  /** Which button does what, for the kind of control in use. */
  controls(back: () => void) {
    const m = document.body.dataset.mode as 'touch' | 'keys' | 'pad';
    const k = (...t: string[]) => t.map((x) => `<b class="tecla">${x}</b>`).join(' ');
    const t = {
      touch: [['Caminar o girar', 'Mou el dit a l’esquerra'], ['Mirar', 'Mou el dit a la dreta'], ['Saltar', `Botó gros. Mantén-lo premut per flotar o planar`], ['Acció', 'Botó groc: llum, ganxo, escàner i pujar al kart'], ['Picar a terra', 'Botó groc quan ets a l’aire'], ['Canviar de germana', 'Toca la seva cara'], ['Derrapar amb el kart', 'Mantén el botó gros mentre gires'], ['Objecte o turbo', 'Botó groc'], ['Baixar del kart', 'Botó de la porta']],
      keys: [['Caminar o girar', k('W', 'A', 'S', 'D') + ' o fletxes'], ['Mirar', `Ratolí premut, o ${k('J', 'L', 'I', 'K')}`], ['Saltar', `${k('Espai')} Mantén-la premuda per flotar o planar`], ['Acció', k('E') + ' o ' + k('Maj')], ['Picar a terra', k('E') + ' a l’aire'], ['Canviar de germana', k('Q') + ' o ' + k('Tab')], ['Derrapar amb el kart', `${k('Espai')} mentre gires`], ['Objecte o turbo', k('E') + ' o ' + k('Maj')], ['Baixar del kart', k('Q')], ['Pausa', k('Esc')]],
      pad: [['Caminar o girar', 'Palanca esquerra'], ['Mirar', 'Palanca dreta'], ['Saltar', k('A') + ' o ' + k('✕')], ['Acció', `${k('X')} o ${k('B')}`], ['Picar a terra', `${k('X')} a l’aire`], ['Canviar de germana', `${k('Y')} o els botons de dalt`], ['Derrapar amb el kart', `${k('A')} mentre gires`], ['Objecte o turbo', k('X')], ['Baixar del kart', k('Y')]],
    }[m] as [string, string][];
    this.open('ajustos', `<div class="full"><header><h2>Com es juga</h2><button class="rodo" data-back aria-label="Tanca">${ic('tanca')}</button></header><div class="cos"><dl class="tecles">${t.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></div>`, back);
  }

  settings(back: () => void) {
    const s = this.save.data.set;
    const { abans } = this.save;
    const torna = () => this.settings(back);
    const sw = (k: keyof Settings, t: string, sub = '') => `<label class="fila"><span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" role="switch" data-k="${k}" ${s[k] ? 'checked' : ''}></label>`;
    this.open(
      'ajustos',
      `<div class="full"><header><h2>Ajustos</h2><button class="rodo" data-back aria-label="Tanca">${ic('tanca')}</button></header><div class="cos">
        <label class="fila"><span><b>Volum</b></span><input type="range" min="0" max="1" step="0.05" value="${s.volum}" aria-label="Volum"></label>
        ${sw('musica', 'Música')}
        <div class="fila"><span><b>Qualitat</b><small>S’aplica en tornar a obrir el joc</small></span><div class="seg" role="group" aria-label="Qualitat">${(['auto', 'alta', 'baixa'] as const).map((k) => `<button data-q="${k}" aria-pressed="${s.qualitat === k}">${{ auto: 'Automàtica', alta: 'Alta', baixa: 'Lleugera' }[k]}</button>`).join('')}</div></div>
        <div class="fila"><span><b>Controls</b><small>Automàtic canvia sol segons què facis servir</small></span><div class="seg" role="group" aria-label="Controls">${(['auto', 'touch', 'keys', 'pad'] as const).map((k) => `<button data-c="${k}" aria-pressed="${s.control === k}">${{ auto: 'Automàtic', touch: 'Tàctil', keys: 'Teclat', pad: 'Comandament' }[k]}</button>`).join('')}</div></div>
        <div class="fila"><span><b>Hora del dia</b><small>Automàtica: de tant en tant es pon el sol i surten les estrelles</small></span><div class="seg" role="group" aria-label="Hora del dia">${(['auto', 'dia', 'nit'] as const).map((k) => `<button data-l="${k}" aria-pressed="${s.llum === k}">${{ auto: 'Automàtica', dia: 'Dia', nit: 'Nit' }[k]}</button>`).join('')}</div></div>
        ${sw('esquerrana', 'Botons a l’esquerra', 'Per a qui juga amb la mà esquerra')}
        ${sw('fletxes', 'Fletxes a terra', 'Mostren el camí fins a la pròxima estrella')}
        ${sw('tranquil', 'Mode tranquil', 'La càmera es mou menys')}
        ${sw('estalvi', 'Estalvi de bateria', '30 imatges per segon: la bateria dura més')}
        <div class="fila"><span><b>Còpia de la partida</b><small>Un fitxer per guardar-la o passar-la a un altre dispositiu</small></span><span class="dos"><button class="mini txt" id="desa">Desa</button><button class="mini txt" id="obre">Obre</button></span></div>
        ${abans ? `<div class="fila"><span><b>Partida d’abans</b><small>${diu(abans)}</small></span><button class="mini txt" id="rec">Recupera-la</button></div>` : ''}
        <div class="fila"><span><b>Partida</b><small>Es guarda sola, només en aquest dispositiu</small></span><button class="mini txt perill" id="esb">Esborra-la</button></div>
      </div></div>`,
      back,
    );
    const range = this.panel.querySelector('input[type=range]') as HTMLInputElement;
    range.oninput = () => {
      s.volum = Number(range.value);
      this.hooks.setting('volum');
    };
    range.onchange = () => this.audio.play('be');
    for (const c of this.panel.querySelectorAll<HTMLInputElement>('input[type=checkbox]'))
      c.onchange = () => {
        const k = c.dataset.k as 'musica' | 'esquerrana' | 'tranquil' | 'estalvi' | 'fletxes';
        s[k] = c.checked;
        this.applySettings();
        this.hooks.setting(k);
        this.audio.play('click');
      };
    this.on('[data-q]', (el) => {
      s.qualitat = el.dataset.q as Settings['qualitat'];
      for (const b of this.panel.querySelectorAll<HTMLElement>('[data-q]')) b.setAttribute('aria-pressed', String(b === el));
      this.hooks.setting('qualitat');
    });
    this.on('[data-l]', (el) => {
      s.llum = el.dataset.l as Settings['llum'];
      for (const b of this.panel.querySelectorAll<HTMLElement>('[data-l]')) b.setAttribute('aria-pressed', String(b === el));
      this.hooks.setting('llum');
    });
    this.on('[data-c]', (el) => {
      s.control = el.dataset.c as Settings['control'];
      for (const b of this.panel.querySelectorAll<HTMLElement>('[data-c]')) b.setAttribute('aria-pressed', String(b === el));
      this.hooks.setting('control');
    });
    this.on('#esb', () =>
      this.confirm('Vols esborrar la partida?', 'Les dues germanes tornaran a començar sense estrelles, llumetes ni amics. Si us en penediu, la podreu recuperar des d’Ajustos.', 'Esborra-la', () => this.hooks.reset(), torna, true),
    );
    this.on('#desa', () => void desaCopia(this.save, this));
    this.on('#obre', () => obreCopia(this.save, this, torna, () => this.hooks.reload()));
    this.on('#rec', () =>
      this.confirm('Vols recuperar la partida d’abans?', `${diu(abans!)}. La d’ara quedarà guardada en el seu lloc.`, 'Recupera-la', () => {
        this.save.desfes();
        this.hooks.reload();
      }, torna),
    );
  }

  confirm(t: string, sub: string, yes: string, ok: () => void, no: () => void, perill = false) {
    this.open('confirma', `<div class="full"><h2>${t}</h2><p class="nota">${sub}</p><div class="menu"><button class="pr" data-back data-focus>No, torna enrere</button><button class="sec ${perill ? 'perill' : ''}" id="ok">${yes}</button></div></div>`, no);
    this.on('#ok', ok);
  }

  install(back: () => void) {
    this.open(
      'instal',
      `<div class="full"><header><h2>Com s’instal·la a l’iPad</h2><button class="rodo" data-back aria-label="Tanca">${ic('tanca')}</button></header>
       <ol class="passos">
         <li>${ic('compartir')}<span>Obre aquesta pàgina amb <b>Safari</b> i toca <b>Compartir</b>. Si no veus el botó, toca primer els tres punts.</span></li>
         <li>${ic('mes')}<span>Tria <b>Afegir a la pantalla d’inici</b> i després <b>Afegir</b>.</span></li>
         <li>${ic('joc')}<span>Obre el joc des de la icona nova. Es veu a pantalla completa i també funciona <b>sense internet</b>.</span></li>
       </ol>
       <p class="nota">La partida de la icona i la de Safari són diferents. Si ja has jugat, desa’n una còpia a Ajustos i obre-la des de la icona.</p></div>`,
      back,
    );
  }

  private openMap() {
    if (!this.inGame) return;
    if (this.panel.classList.contains('mon') && this.menuOpen) return this.resume();
    if (this.menuOpen) return;
    this.click();
    this.hooks.map();
  }
  /** The whole world from above: a tap on a place and there we go. */
  mon(m: Mapa, go: (id: string) => void, joc: (id: string) => void) {
    this.hooks.pause(true);
    const pos = (q: { x: number; y: number }) => `left:${q.x.toFixed(2)}%;top:${q.y.toFixed(2)}%`;
    this.open(
      'mon',
      `<div class="full" style="--k:${m.ratio.toFixed(4)}"><div class="mon-dibuix"><img src="${m.img}" alt="">
        <svg class="fils" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${m.marques.map((s) => `<line x1="${s.px}" y1="${s.py}" x2="${s.x}" y2="${s.y}"/>`).join('')}</svg>
        ${m.marques.map((s) => `<i class="punt" style="left:${s.px}%;top:${s.py}%"></i>`).join('')}
        ${m.marques.map((s) => `<button class="marca ${s.petit ? 'petit' : ''} ${s.x > 80 && s.nom.length > 8 ? 'vora' : ''}" data-p="${s.id}" style="${pos(s)}"><img src="${this.pics[PARADA[s.id] ?? 'furgoneta'] ?? ''}" alt=""><b>${s.nom}</b><small class="${s.fetes[0] === s.fetes[1] ? 'totes' : ''}" aria-label="${s.fetes[0]} de ${s.fetes[1]} estrelles">${ic('estrella')}${s.fetes[0]}/${s.fetes[1]}</small></button>`).join('')}
        <span class="jo" style="${pos(m.jo)}"><img src="${this.pics[m.jo.sis] ?? ''}" alt="Ets aquí"></span></div>
        <aside><header><h2>On anem?</h2><button class="rodo" data-back aria-label="Tanca">${ic('tanca')}</button></header>
        <p>Toca un lloc del mapa o tria un joc.</p>
        <div class="jocs">${(Object.keys(GRUPS) as Grup[]).map((k) => {
          const l = m.jocs.filter((j) => j.grup === k);
          return l.length ? `<h3>${GRUPS[k]}</h3>${l.map((j) => `<button data-j="${j.id}" style="--c:${COLOR[j.who]}"><span class="qui">${ic(j.icona)}</span><b>${j.nom}</b>${j.feta ? `<i class="ic est feta" role="img" aria-label="Aconseguida">${ICONES.estrella}</i>` : ''}</button>`).join('')}` : '';
        }).join('')}</div>
        <p class="lleg"><i style="--c:var(--mar)"></i>Martina<i style="--c:var(--mir)"></i>Mireia<i style="--c:var(--sol)"></i>Totes dues</p></aside></div>`,
      () => this.resume(),
    );
    this.on('[data-p]', (el) => {
      this.resume();
      go(el.dataset.p!);
    });
    this.on('[data-j]', (el) => {
      this.resume();
      joc(el.dataset.j!);
    });
  }

  travel(stops: readonly Parada[], here: string, go: (s: Parada) => void, title = 'On anem?') {
    this.hooks.pause(true);
    this.open(
      'viatge',
      `<div class="full"><header><h2>${title}</h2><button class="rodo" data-back aria-label="Tanca">${ic('tanca')}</button></header><div class="parades">${stops
        .map((s) => `<button data-p="${s.id}" ${s.id === here ? 'disabled' : ''}><img src="${this.pics[PARADA[s.id] ?? 'furgoneta'] ?? ''}" alt=""><b>${s.nom}</b><small>${s.id === here ? 'Ets aquí' : ''}</small></button>`)
        .join('')}</div></div>`,
      () => this.resume(),
    );
    this.on('[data-p]', (el) => {
      this.resume();
      go(stops.find((s) => s.id === el.dataset.p)!);
    });
  }

  /** Circuit, kind of race, difficulty, laps and kart. What was chosen last time is already marked. */
  cursa(c: CursaCfg, go: (id: string, o: Opcions) => void) {
    this.hooks.pause(true);
    const o = { ...c.o };
    let tria = c.tria;
    const seg = (k: string, nom: string, l: [string, string, Icona?][], v: string) =>
      `<div class="opc" data-t="${k}"><b>${nom}</b><div class="seg" role="group" aria-label="${nom}">${l.map(([id, t, i]) => `<button data-${k}="${id}" aria-pressed="${id === v}">${i ? ic(i) : ''}${t}</button>`).join('')}</div></div>`;
    this.open(
      'carrera',
      `<div class="full"><header><h2>Carrera de karts</h2><button class="rodo" data-back aria-label="Tanca">${ic('tanca')}</button></header>
      <div class="pistes" role="group" aria-label="Circuit">${c.pistes.map((p) => `<button data-c="${p.id}" aria-pressed="${p.id === tria}">${tracat(p.x, p.z)}<b>${p.nom}</b><small>${p.volta ? `Millor volta: ${temps(p.volta)} s` : `${Math.round(p.len / 10) * 10} metres`}</small>${p.feta ? `<i class="ic est feta" role="img" aria-label="Aconseguida">${ICONES.estrella}</i>` : ''}</button>`).join('')}</div>
      <div class="opcions">
        ${seg('m', 'Prova', [['cursa', 'Cursa', 'kart'], ['copa', 'Copa', 'copa'], ['crono', 'Contrarellotge', 'rellotge']], o.mode)}
        ${seg('n', 'Rivals', [['0', 'Tranquils'], ['1', 'Ràpids'], ['2', 'Molt ràpids']], String(o.nivell))}
        ${seg('v', 'Voltes', [['1', '1'], ['2', '2'], ['3', '3'], ['5', '5']], String(o.voltes))}
        ${seg('k', 'Kart', (Object.keys(MODELS) as Model[]).map((k) => [k, MODELS[k].nom]), o.model)}
      </div>
      <footer><p class="nota" aria-live="polite"></p><button class="pr" id="va" data-focus>${ic('joc')}Som-hi!</button></footer></div>`,
      () => this.resume(),
    );
    const nota = this.panel.querySelector('.nota')!;
    const say = () => {
      (this.panel.querySelector('[data-t="n"]') as HTMLElement).classList.toggle('apagat', o.mode === 'crono');
      const best = c.crono(tria, o.voltes);
      nota.textContent = o.mode === 'copa' ? 'Els tres circuits seguits. Guanya qui fa més punts.' : o.mode === 'crono' ? (best ? `Rècord: ${temps(best)} segons. Corre contra el teu fantasma!` : 'Sola contra el rellotge, amb la germana darrere.') : `${MODELS[o.model].nom}: ${MODELS[o.model].diu.toLowerCase()}.`;
    };
    const tick = (k: string, set: (v: string) => void) =>
      this.on(`[data-${k}]`, (el) => {
        set(el.getAttribute(`data-${k}`)!);
        for (const b of el.parentElement!.children) b.setAttribute('aria-pressed', String(b === el));
        say();
      });
    tick('c', (v) => (tria = v));
    tick('m', (v) => (o.mode = v as Opcions['mode']));
    tick('n', (v) => (o.nivell = Number(v) as Opcions['nivell']));
    tick('v', (v) => (o.voltes = Number(v) as Opcions['voltes']));
    tick('k', (v) => (o.model = v as Model));
    say();
    this.on('#va', () => {
      this.resume();
      go(tria, o);
    });
  }
  resultats(r: Resultats, again: () => void, out: () => void) {
    this.center.classList.remove('on');
    this.hooks.pause(true);
    const nom = (w: string) => (w === 'mar' || w === 'mir' ? QUI[w] : (this.friends.find((f) => f.id === w)?.nom ?? '').replace(/^./, (l) => l.toUpperCase()));
    const end = (fn: () => void) => () => {
      this.resume();
      fn();
    };
    this.open(
      'carrera',
      `<div class="full resum"><header>${r.win ? `<span class="trofeu">${ic('copa')}</span>` : ''}<h2>${r.titol}</h2></header>
      ${r.files.length ? `<ol class="podi">${r.files.map((f, i) => `<li class="${f.jo ? 'jo' : ''}"><b class="n" data-p="${i + 1}">${i + 1}</b><img src="${this.pics[f.who] ?? ''}" alt=""><span>${nom(f.who)}</span>${r.copa ? `<small>+${f.mes}</small><b>${f.punts} punts</b>` : ''}</li>`).join('')}</ol>` : ''}
      <p class="temps"><span>Temps <b>${temps(r.t)}</b></span><span>Millor volta <b>${temps(r.volta)}</b>${r.rec ? ' <em>Rècord!</em>' : ''}</span>${r.millor ? `<span>Rècord <b>${temps(r.millor)}</b></span>` : ''}</p>
      <footer><button class="sec" id="surt">${ic('enrere')}Surt</button><button class="pr" id="mes" data-focus>${ic('joc')}${r.seguent}</button></footer></div>`,
      end(out),
    );
    this.on('#surt', end(out));
    this.on('#mes', end(again));
  }

  // ------------------------------------------------------------------ quiz
  private option(o: Opcio): string {
    if (typeof o === 'string') return `<span class="t">${o}</span>`;
    if ('color' in o) return `<span class="dib"><i class="color" style="background:${o.color}"></i></span><span class="t">${o.t}</span>`;
    if ('forma' in o) {
      const [c, d] = FORMA[o.forma]!;
      return `<span class="dib"><svg viewBox="0 0 100 100" fill="${c}" aria-hidden="true">${d}</svg></span><span class="t">${o.t}</span>`;
    }
    const k = 'n' in o ? o.n : 1;
    return `<span class="dib n${k}">${`<img src="${this.pics[o.img] ?? ''}" alt="" draggable="false">`.repeat(k)}</span><span class="t">${o.t}</span>`;
  }
  /** Paper stars from the right answer and the sister jumping for joy. */
  confetti(from: HTMLElement, sis: Sis) {
    const r = from.getBoundingClientRect();
    const box = document.createElement('div');
    box.className = 'festa';
    const cs = ['#ff7fb2', '#ffd83d', '#49c3dc', '#8d6be0', '#52c46a', '#ff9a2e'];
    let h = `<img src="${this.pics[`${sis}Cos`] ?? ''}" alt="">`;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.283 + Math.random() * 0.3;
      const d = 90 + Math.random() * 190;
      h += `<i style="left:${r.x + r.width / 2}px;top:${r.y + r.height / 2}px;color:${cs[i % 6]};--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d - 60).toFixed(0)}px;--r:${Math.round(Math.random() * 540 - 270)}deg;animation-delay:${(Math.random() * 0.08).toFixed(2)}s">${i % 3 ? '' : ICONES.estrella}</i>`;
    }
    box.innerHTML = h;
    this.root.append(box);
    setTimeout(() => box.remove(), 1500);
  }
  quiz(c: QuizCfg) {
    const qs = shuffle(c.bank).slice(0, c.n);
    let i = 0;
    const end = (ok: boolean) => {
      this.close();
      c.done(ok);
    };
    const ask = () => {
      const p = qs[i]!;
      const pic = typeof p.o[0] !== 'string';
      const ops = shuffle(p.o.map((o, k) => ({ o, ok: k === 0 })));
      this.open(
        `quiz ${c.sis} ${pic ? 'dibuixos' : ''}`,
        `<div class="full"><header><div class="punts" aria-label="Pregunta ${i + 1} de ${qs.length}">${qs.map((_, k) => `<i class="${k < i ? 'fet' : k === i ? 'ara' : ''}"></i>`).join('')}</div>
          <button class="rodo" data-back aria-label="Ara no">${ic('tanca')}</button></header>
          <h2>${p.q}</h2><div class="ops">${ops.map((x, k) => `<button data-o="${k}">${this.option(x.o)}</button>`).join('')}</div><p class="resp" role="status"></p></div>`,
        () => end(false),
      );
      const resp = this.panel.querySelector('.resp') as HTMLElement;
      let busy = false;
      let misses = 0;
      for (const b of this.panel.querySelectorAll<HTMLButtonElement>('[data-o]'))
        b.onclick = () => {
          if (busy) return;
          this.audio.unlock();
          if (ops[Number(b.dataset.o)]!.ok) {
            busy = true;
            b.classList.add('be');
            this.confetti(b, c.sis);
            resp.textContent = p.be;
            this.audio.play('be');
            setTimeout(() => {
              if (this.panel.hidden || !this.panel.contains(b)) return;
              i++;
              if (i < qs.length) ask();
              else end(true);
            }, Math.max(1500, p.be.length * 62));
          } else {
            b.disabled = true;
            this.audio.play('gairebe');
            // Martina gets the answer pointed out sooner than Mireia
            const clue = ++misses >= (c.sis === 'mar' ? 1 : 2);
            if (clue) (this.panel.querySelectorAll('[data-o]')[ops.findIndex((x) => x.ok)] as HTMLElement).classList.add('pista');
            resp.textContent = clue ? 'Gairebé! Mira la que es mou.' : 'Gairebé! Prova’n una altra.';
          }
        };
    };
    ask();
  }
}
const PARADA: Record<string, string> = { placa: 'font', ametlla: 'casa', platja: 'poble', pirineu: 'cabana', andorra: 'refugi', illes: 'globus', garrotxa: 'ermita', barcelona: 'temple', girona: 'catedral', bigues: 'masia', parc: 'portalada', kartPlatja: 'far', kartPirineu: 'pineu', kartIlles: 'nuvol' };
