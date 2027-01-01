/** The telescope and the easel in the garden of the grandparents. */
import { CONSTEL, projecta, Unir } from './estels.ts';
import { cap, ic, Panells, type TaulaCfg } from './panells.ts';

const COLORS = ['#1d1b22', '#8a5a3c', '#f0484e', '#ff9a2e', '#ffd83d', '#52c46a', '#1fb5bd', '#3fa7e8', '#8d6be0', '#ff7fb2', '#ffd9b8', '#ffffff'];
const SEGELLS = { estrella: 'M0-10 2.9-3.9 9.5-3.100 4.700 1.500 5.900 8.100 0 4.900-5.900 8.100-4.700 1.500-9.500-3.100-2.900-3.900Z', cor: 'M0 9C-14-1-8-10 0-4 8-10 14-1 0 9Z', flor: 'M0-3a4 4 0 1 1 3 1a4 4 0 1 1-1 4a4 4 0 1 1-4 0a4 4 0 1 1-1-4a4 4 0 1 1 3-1Z' } as const;
type Eina = 'pinzell' | keyof typeof SEGELLS;

export class ArtUI extends Panells {
  /** the one that hangs the picture at home */
  penja: (sis: TaulaCfg['sis'], img: string) => void = () => {};

  // ------------------------------------------------------------------ stars
  estrelles(c: TaulaCfg) {
    const mar = c.sis === 'mar';
    const l = mar ? CONSTEL.filter((q) => ['cassiopea', 'carro', 'lira'].includes(q.id)) : CONSTEL.filter((q) => q.id !== 'lira');
    this.constel(c, l, 0);
  }
  private constel(c: TaulaCfg, l: typeof CONSTEL, k: number) {
    const { ui } = this;
    const mar = c.sis === 'mar';
    const q = l[k]!;
    const p = projecta(q);
    const u = new Unir(q);
    const path = q.tracos.map((t) => 'M' + t.map((i) => `${p[i]!.x.toFixed(1)} ${p[i]!.y.toFixed(1)}`).join('L')).join('');
    let s = 7 + k * 31;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const fons = Array.from({ length: 90 }, () => `<circle cx="${(r() * 100).toFixed(1)}" cy="${(r() * 62).toFixed(1)}" r="${(0.1 + r() * 0.22).toFixed(2)}" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join('');
    const numeros = q.tracos[0]!;
    ui.open(
      `taula cel ${c.sis}`,
      `<div class="full gran">${cap('El telescopi', `<p class="comptador">${k + 1} de ${l.length}</p>`)}<p class="diu" role="status">${mar ? 'Toca les estrelles seguint els números' : 'Uneix les estrelles com al mapa petit'}</p>
      <div class="volta"><svg viewBox="0 0 100 62" class="nit"><g fill="#fff">${fons}</g><g class="linies"></g>${p.map((e, i) => `<g class="estel" data-e="${i}" tabindex="0" role="button" aria-label="Estrella ${i + 1}" transform="translate(${e.x.toFixed(2)} ${e.y.toFixed(2)})"><circle r="6.2" fill="transparent"/><circle class="halo" r="${(3.4 - q.estels[i]![2] * 0.35).toFixed(2)}"/><circle class="nucli" r="${(1.75 - q.estels[i]![2] * 0.2).toFixed(2)}"/>${mar ? `<text y="-3.600">${numeros.indexOf(i) + 1}</text>` : ''}</g>`).join('')}</svg>
      ${mar ? '' : `<svg viewBox="0 0 100 62" class="mapeta" aria-hidden="true"><path d="${path}"/>${p.map((e) => `<circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="2.6"/>`).join('')}</svg>`}</div></div>`,
      () => this.tanca(c, null),
    );
    const diu = this.els('.diu')[0]!;
    const nit = this.els('.nit')[0]!;
    const linies = nit.querySelector('.linies')!;
    const estels = [...nit.querySelectorAll<SVGGElement>('[data-e]')];
    const marca = () => estels.forEach((e, i) => {
      e.classList.toggle('ma', i === u.ma);
      e.classList.toggle('seg', mar && !u.done && i === numeros[u.fetes.length + (u.ma < 0 ? 0 : 1)]);
    });
    marca();
    const toca = (i: number) => {
      if (u.done) return;
      ui.audio.unlock();
      const n = u.fetes.length;
      const be = mar && u.ma >= 0 && i !== numeros[n + 1] && i !== u.ma ? false : mar && u.ma < 0 && i !== numeros[0] ? false : u.toca(i);
      if (!be) ui.audio.play('gairebe');
      else if (u.fetes.length > n) {
        const [a, b] = u.fetes.at(-1)!;
        linies.insertAdjacentHTML('beforeend', `<line x1="${p[a]!.x}" y1="${p[a]!.y}" x2="${p[b]!.x}" y2="${p[b]!.y}"/>`);
        ui.audio.play('nota', u.fetes.length);
      } else ui.audio.play('click');
      marca();
      if (!u.done) return;
      nit.classList.add('feta');
      ui.audio.play('estrella');
      diu.innerHTML = `<b>${q.nom}</b>. ${q.diu}`;
      this.despres(700, nit, () => {
        diu.insertAdjacentHTML('afterend', `<div class="ordres"><button class="pr" id="seg">${ic(k + 1 < l.length ? 'fletxa' : 'estrella')}${k + 1 < l.length ? 'Una altra' : 'Ja les tinc totes!'}</button></div>`);
        ui.on('#seg', () => (k + 1 < l.length ? this.constel(c, l, k + 1) : this.final(c, 'Astrònoma!', `Has trobat ${l.length} constel·lacions: ${l.map((e) => e.nom).join(', ')}.`, 'si', () => this.estrelles(c))));
      });
    };
    for (const e of estels) {
      e.onpointerdown = (v) => {
        v.preventDefault();
        toca(Number(e.dataset.e));
      };
      e.onkeydown = (v) => {
        if (v.key === 'Enter' || v.key === ' ') toca(Number(e.dataset.e));
      };
    }
  }

  // ------------------------------------------------------------------ painting
  pintura(c: TaulaCfg) {
    const { ui } = this;
    const [W, H] = [960, 720];
    ui.open(
      `taula pintura ${c.sis}`,
      `<div class="full gran">${cap('El quadre', '<p class="diu">Pinta el que vulguis: el penjarem a casa dels avis</p>')}
      <div class="taller"><div class="colors" role="group" aria-label="Colors">${COLORS.map((k, i) => `<button data-c="${k}" style="--c:${k}" aria-label="Color ${i + 1}" aria-pressed="${i === 7}"></button>`).join('')}</div>
      <canvas class="tela" width="${W}" height="${H}"></canvas>
      <div class="eines"><div class="gruixos" role="group" aria-label="Gruix">${[10, 26, 60].map((g, i) => `<button data-g="${g}" aria-label="Gruix ${i + 1}" aria-pressed="${i === 1}"><i style="--g:${8 + i * 9}px"></i></button>`).join('')}</div>
      <div class="segells" role="group" aria-label="Segells">${Object.entries(SEGELLS).map(([k, d]) => `<button data-s="${k}" aria-label="${k}" aria-pressed="false"><svg viewBox="-12 -12 24 24"><path d="${d}"/></svg></button>`).join('')}</div>
      <button class="sec" id="desfes">${ic('enrere')}<span>Desfés</span></button><button class="sec" id="net">${ic('refer')}<span>Comença</span></button><button class="pr" id="fet" disabled>${ic('be')}<span>Penja’l</span></button></div></div></div>`,
      () => this.tanca(c, null),
    );
    const cv = this.els('.tela')[0] as unknown as HTMLCanvasElement;
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    g.fillStyle = '#fffdf6';
    g.fillRect(0, 0, W, H);
    g.lineCap = g.lineJoin = 'round';
    let color = COLORS[7]!;
    let gruix = 26;
    let eina: Eina = 'pinzell';
    const fets: ImageData[] = [];
    const fet = this.els('#fet')[0] as HTMLButtonElement;
    const dits = new Map<number, { x: number; y: number }>();
    const on = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    };
    const ratlla = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      g.strokeStyle = color;
      g.lineWidth = gruix;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x + 0.01, b.y);
      g.stroke();
    };
    cv.onpointerdown = (e) => {
      e.preventDefault();
      cv.setPointerCapture(e.pointerId);
      if (!dits.size) {
        fets.push(g.getImageData(0, 0, W, H));
        if (fets.length > 8) fets.shift();
      }
      const p = on(e);
      fet.disabled = false;
      if (eina !== 'pinzell') {
        g.save();
        g.translate(p.x, p.y);
        g.rotate(Math.random() * 0.8 - 0.4);
        g.scale(1.8 + gruix * 0.07, 1.8 + gruix * 0.07);
        g.fillStyle = color;
        g.fill(new Path2D(SEGELLS[eina]));
        g.restore();
        ui.audio.play('pop');
        return;
      }
      dits.set(e.pointerId, p);
      ratlla(p, p);
    };
    cv.onpointermove = (e) => {
      const a = dits.get(e.pointerId);
      if (!a) return;
      const b = on(e);
      ratlla(a, b);
      dits.set(e.pointerId, b);
    };
    cv.onpointerup = cv.onpointercancel = (e) => void dits.delete(e.pointerId);
    const tria = (s: string, b: HTMLElement) => this.els(s).forEach((q) => q.setAttribute('aria-pressed', String(q === b)));
    ui.on('[data-c]', (b) => {
      color = b.dataset.c!;
      tria('[data-c]', b);
    });
    ui.on('[data-g]', (b) => {
      gruix = Number(b.dataset.g);
      tria('[data-g]', b);
    });
    ui.on('[data-s]', (b) => {
      const k = b.dataset.s as Eina;
      eina = eina === k ? 'pinzell' : k;
      this.els('[data-s]').forEach((q) => q.setAttribute('aria-pressed', String(q.dataset.s === eina)));
    });
    ui.on('#desfes', () => {
      const q = fets.pop();
      if (q) g.putImageData(q, 0, 0);
      fet.disabled = !fets.length;
    });
    ui.on('#net', () => {
      fets.push(g.getImageData(0, 0, W, H));
      g.fillStyle = '#fffdf6';
      g.fillRect(0, 0, W, H);
    });
    ui.on('#fet', () => {
      const petit = document.createElement('canvas');
      petit.width = 384;
      petit.height = 288;
      const k = petit.getContext('2d')!;
      k.imageSmoothingQuality = 'high';
      k.drawImage(cv, 0, 0, 384, 288);
      const img = petit.toDataURL('image/jpeg', 0.86);
      this.penja(c.sis, img);
      this.final(c, 'Quin quadre més bonic!', 'Ja està penjat a casa dels avis. Entra-hi i mira’l!', 'si', () => this.pintura(c), img);
    });
  }
}
