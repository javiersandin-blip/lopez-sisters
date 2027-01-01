/** Two instruments to play with the fingers: the grand piano and the table of rhythms. */
import { FILES, MOSTRES, negra, Seguidor, SOLFA, TINT, TONADES, type Tonada } from './cancons.ts';
import { cap, ic, Panells, type TaulaCfg } from './panells.ts';

const nom = (m: number) => SOLFA[m % 12]!;

export class MusicaUI extends Panells {
  // ------------------------------------------------------------------ piano
  piano(c: TaulaCfg, can?: Tonada) {
    const { ui } = this;
    const mar = c.sis === 'mar';
    const [n0, n1] = mar ? [60, 79] : [60, 84];
    const tecles = Array.from({ length: n1 - n0 + 1 }, (_, i) => n0 + i);
    const blanques = tecles.filter((m) => !negra(m));
    const w = 100 / blanques.length;
    const seg = can ? new Seguidor(can, mar) : null;
    const bt = (m: number) => {
      const k = blanques.filter((q) => q < m).length;
      return negra(m)
        ? `<button class="tn" data-m="${m}" style="left:${(k * w - w * 0.3).toFixed(3)}%;width:${(w * 0.6).toFixed(3)}%" aria-label="${nom(m)}"></button>`
        : `<button class="tb" data-m="${m}" style="left:${(k * w).toFixed(3)}%;width:${w.toFixed(3)}%;--c:${TINT[m % 12]}" aria-label="${nom(m)}"><span>${nom(m)}</span></button>`;
    };
    ui.open(
      `taula piano ${c.sis}`,
      `<div class="full gran">${cap(can ? can.nom : 'El piano', can ? `<button class="sec" id="escolta">${ic('nota')}<span>Escolta-la</span></button><button class="sec" id="lliure">${ic('enrere')}<span>Cançons</span></button>` : `<button class="sec" id="grava" aria-pressed="false">${ic('regal')}<span>Grava</span></button><button class="sec" id="repro" disabled>${ic('joc')}<span>Escolta’t</span></button>`)}
      ${seg ? '<div class="tira" aria-hidden="true"></div>' : `<div class="cans">${TONADES.map((q) => `<button data-c="${q.id}">${ic('nota')}${q.nom}</button>`).join('')}</div>`}
      <div class="teclat">${blanques.map(bt).join('')}${tecles.filter(negra).map(bt).join('')}</div></div>`,
      () => this.tanca(c, null),
    );
    ui.audio.calla = true;
    const t = this.els('.teclat')[0]!;
    const tecla = new Map(this.els('[data-m]').map((q) => [Number(q.dataset.m), q]));
    const pinta = () => {
      if (!seg) return;
      for (const q of tecla.values()) q.classList.remove('ara');
      tecla.get(seg.ara)?.classList.add('ara');
      this.els('.tira')[0]!.innerHTML = seg.notes.slice(seg.i, seg.i + 9).map(([m, l]) => `<i style="--c:${TINT[m % 12]};--l:${Math.min(4, l)}">${nom(m)}</i>`).join('') + `<b>${seg.i} de ${seg.notes.length}</b>`;
    };
    pinta();
    let grava: { t: number; l: [number, number][] } | null = null;
    let presa: [number, number][] = [];
    let sona = 0;
    const colpeja = (m: number) => {
      const q = tecla.get(m);
      if (!q) return;
      ui.audio.toca('piano', m, 1, 1.1);
      q.classList.add('on');
      this.despres(190, q, () => q.classList.remove('on'));
    };
    const toca = (m: number) => {
      ui.audio.unlock();
      sona++;
      colpeja(m);
      if (grava && grava.l.length < 500) grava.l.push([performance.now() - grava.t, m]);
      if (!seg || !can) return;
      const r = seg.toca(m);
      if (r === 'fi') {
        for (const q of tecla.values()) q.classList.remove('ara');
        this.despres(900, t, () => this.final(c, 'Quin concert!', `Has tocat «${can.nom}» al piano.`, 'si', () => this.piano(c)));
      } else if (r === 'be') pinta();
    };
    /** several fingers at once, and sliding along the keys */
    const dits = new Map<number, number>();
    const sota = (e: PointerEvent) => Number((document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-m]') as HTMLElement | null)?.dataset.m ?? -1);
    t.onpointerdown = (e) => {
      const m = sota(e);
      if (m < 0) return;
      e.preventDefault();
      dits.set(e.pointerId, m);
      toca(m);
    };
    t.onpointermove = (e) => {
      const m = sota(e);
      if (!dits.has(e.pointerId) || m < 0 || m === dits.get(e.pointerId)) return;
      dits.set(e.pointerId, m);
      if (!seg) toca(m);
    };
    t.onpointerup = t.onpointercancel = t.onpointerleave = (e) => void dits.delete(e.pointerId);
    // with the keyboard or the gamepad there is no pointer
    t.onclick = (e) => {
      const m = Number((e.target as HTMLElement).closest<HTMLElement>('[data-m]')?.dataset.m ?? -1);
      if (e.detail === 0 && m >= 0) toca(m);
    };
    const reprodueix = (l: readonly (readonly [number, number])[]) => {
      const k = ++sona;
      for (const [at, m] of l) this.despres(at, t, () => k === sona && colpeja(m));
    };
    ui.on('[data-c]', (b) => this.piano(c, TONADES.find((q) => q.id === b.dataset.c)!));
    ui.on('#lliure', () => this.piano(c));
    ui.on('#escolta', () => {
      let at = 0;
      reprodueix(seg!.notes.map(([m, l]) => {
        const q = [at, m] as const;
        at += l * can!.ms;
        return q;
      }));
    });
    ui.on('#grava', (b) => {
      if (grava) {
        const ini = grava.l[0]?.[0] ?? 0;
        presa = grava.l.map(([a, m]) => [a - ini, m]);
        grava = null;
      } else grava = { t: performance.now(), l: [] };
      b.setAttribute('aria-pressed', String(!!grava));
      b.querySelector('span')!.textContent = grava ? 'Atura' : 'Grava';
      (this.els('#repro')[0] as HTMLButtonElement).disabled = !!grava || !presa.length;
    });
    ui.on('#repro', () => reprodueix(presa));
    // the notes are calculated little by little, before they are needed
    tecles.forEach((m, i) => this.despres(40 + i * 25, t, () => ui.audio.prepara('piano', [m])));
  }

  // ------------------------------------------------------------------ rhythms
  ritmes(c: TaulaCfg) {
    const { ui } = this;
    const mar = c.sis === 'mar';
    const files = mar ? FILES.slice(0, 6) : FILES;
    const n = mar ? 8 : 16;
    const g = files.map(() => Array<boolean>(n).fill(false));
    ui.open(
      `taula ritmes ${c.sis}`,
      `<div class="full gran">${cap('La taula de ritmes', '<p class="diu">Encén botons i escolta què passa</p>')}
      <div class="graella" style="--n:${n};--f:${files.length}">${files.map((f, j) => `<b style="--c:${f.c}">${f.nom}</b>${g[j]!.map((_, i) => `<button data-k="${j}-${i}" aria-pressed="false" aria-label="${f.nom} ${i + 1}" style="--c:${f.c}" class="${i % 4 ? '' : 'q'}"></button>`).join('')}`).join('')}</div>
      <div class="ordres"><img class="balla" src="${ui.pics.marCos ?? ''}" alt=""><button class="sec" id="lent">${ic('baixa')}<span>Lent</span></button><button class="sec" id="rapid">${ic('salta')}<span>Ràpid</span></button><button class="sec" id="net">${ic('refer')}<span>Buida</span></button><button class="sec" id="sorpresa">${ic('regal')}<span>Sorpresa</span></button><button class="pr" id="fet" disabled>${ic('estrella')}<span>Ja està!</span></button><img class="balla" src="${ui.pics.mirCos ?? ''}" alt=""></div></div>`,
      () => this.tanca(c, null),
    );
    ui.audio.calla = true;
    const b = this.els('[data-k]');
    const at = (j: number, i: number) => b[j * n + i]!;
    const fet = this.els('#fet')[0] as HTMLButtonElement;
    const posa = (j: number, i: number, on: boolean) => {
      g[j]![i] = on;
      at(j, i).setAttribute('aria-pressed', String(on));
    };
    const sona = (j: number) => {
      const f = files[j]!;
      if ('perc' in f) ui.audio.cop(f.perc, 1.6);
      else ui.audio.toca('marimba', f.nota, 0.8, 0.5);
    };
    /** the first touch decides whether the finger paints or rubs out */
    let pinta: boolean | null = null;
    const taula = this.els('.graella')[0]!;
    const sota = (e: PointerEvent) => (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-k]') as HTMLElement | null)?.dataset.k?.split('-').map(Number);
    const toca = (q: number[] | undefined) => {
      if (!q) return;
      const [j, i] = q as [number, number];
      pinta ??= !g[j]![i];
      if (g[j]![i] === pinta) return;
      posa(j, i, pinta);
      if (pinta) sona(j);
    };
    taula.onpointerdown = (e) => {
      ui.audio.unlock();
      e.preventDefault();
      pinta = null;
      toca(sota(e));
    };
    taula.onpointermove = (e) => pinta !== null && toca(sota(e));
    taula.onpointerup = taula.onpointercancel = taula.onpointerleave = () => void (pinta = null);
    taula.onclick = (e) => {
      if (e.detail !== 0) return;
      pinta = null;
      toca((e.target as HTMLElement).closest<HTMLElement>('[data-k]')?.dataset.k?.split('-').map(Number));
      pinta = null;
    };
    let ms = 210;
    let pas = -1;
    let voltes = 0;
    let quan = performance.now() + 300;
    const balla = this.els('.balla');
    const va = () => {
      if (!this.viu(taula)) return;
      pas = (pas + 1) % n;
      const plenes = g.filter((f) => f.some(Boolean)).length;
      for (let j = 0; j < files.length; j++) {
        at(j, (pas + n - 1) % n).classList.remove('ara');
        at(j, pas).classList.add('ara');
        if (g[j]![pas]) sona(j);
      }
      if (pas % 2 === 0) for (const q of balla) q.classList.toggle('amunt', plenes > 0 && pas % 4 === 0);
      if (pas === n - 1) voltes = plenes >= 3 ? voltes + 1 : 0;
      fet.disabled = voltes < (mar ? 2 : 1);
      // in time even when one of them comes late
      quan = Math.max(quan + ms, performance.now() - ms);
      setTimeout(va, Math.max(0, quan - performance.now()));
    };
    setTimeout(va, 300);
    ui.on('#lent', () => (ms = Math.min(300, ms + 25)));
    ui.on('#rapid', () => (ms = Math.max(120, ms - 25)));
    ui.on('#net', () => g.forEach((f, j) => f.forEach((_, i) => posa(j, i, false))));
    ui.on('#sorpresa', () => {
      const m = MOSTRES[Math.floor(Math.random() * MOSTRES.length)]!;
      g.forEach((f, j) => f.forEach((_, i) => posa(j, i, m[j]![i % 8] === 'x')));
    });
    ui.on('#fet', () => this.final(c, 'Quin ritme!', 'Has fet una cançó ben teva.', 'si', () => this.ritmes(c)));
    for (const f of files) if (!('perc' in f)) ui.audio.prepara('marimba', [f.nota]);
  }
}
