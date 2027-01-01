/** The dressing room: try things on, buy them with sparks, wear them. */
import { clau, compra, estat, LLOCS, model, PECES, posa, type Estat, type Lloc, type Peca } from '../entities/botiga.ts';
import { SECRETS } from '../entities/secretsdades.ts';
import { ICONES, type Icona } from './icones.ts';
import type { UI } from './ui.ts';
import type { Save } from '../engine/save.ts';

export interface VestidorHooks {
  /** her picture with this on */
  emprova(p: Peca | null): string;
  /** something has changed: dress her and save */
  vesteix(): void;
}
const ic = (n: Icona) => `<i class="ic">${ICONES[n]}</i>`;
const NOM = { mar: 'la Martina', mir: 'la Mireia' } as const;

export function vestidor(ui: UI, save: Save, h: VestidorHooks, back: () => void) {
  const d = save.data;
  let tria: Peca | null = null;
  const peu: Record<Estat, (p: Peca) => string> = {
    posat: () => 'El porta posat',
    teva: () => 'Ja és seu',
    pots: (p) => `Val ${p.preu} llumetes`,
    falten: (p) => `Val ${p.preu} llumetes`,
    secret: (p) => `Primer heu de trobar un secret: ${SECRETS.find((s) => s.id === p.secret)!.nom.toLowerCase()}`,
    regal: () => 'És dins d’un regal de la cabana',
  };
  const sub: Record<Estat, (p: Peca) => string> = { posat: () => 'Posat', teva: () => 'Teu', pots: (p) => String(p.preu), falten: (p) => String(p.preu), secret: () => 'Secret', regal: () => 'Regal' };
  ui.open(
    'vest',
    `<div class="full gran"><div class="mirall ${d.sis}"><img alt="La germana vestida"><p class="peu" role="status"></p><button class="pr" id="vf" data-focus></button></div>
     <div class="armari"><header><h2>Vestidor de ${NOM[d.sis]}</h2><span class="pill moneder">${ic('llumeta')}<b></b></span><button class="rodo" data-back aria-label="Tanca">${ic('tanca')}</button></header>
     <div class="cos">${(Object.keys(LLOCS) as Lloc[]).map((l) => `<h3>${LLOCS[l]}</h3><div class="peces" role="group" aria-label="${LLOCS[l]}">${PECES.filter((p) => p.lloc === l).map((p) => `<button data-v="${clau(p)}" style="--c:${p.color}">${l === 'rastre' ? `<span class="taca">${ic(clau(p) === 'rcors' ? 'cor' : clau(p) === 'rneu' ? 'floc' : 'estrella')}</span>` : `<img src="${ui.pics[model(p)] ?? ''}" alt="">`}<b>${p.nom}</b><small></small></button>`).join('')}</div>`).join('')}</div></div></div>`,
    back,
  );
  const q = <T extends HTMLElement>(s: string) => ui.panel.querySelector(s) as T;
  const img = q<HTMLImageElement>('.mirall img');
  const boto = q<HTMLButtonElement>('#vf');
  const pinta = () => {
    img.src = h.emprova(tria);
    q('.moneder b').textContent = String(d.coins);
    for (const b of ui.panel.querySelectorAll<HTMLElement>('[data-v]')) {
      const p = PECES.find((k) => clau(k) === b.dataset.v)!;
      const e = estat(d, p);
      b.className = e;
      b.setAttribute('aria-pressed', String(p === tria));
      b.querySelector('small')!.innerHTML = (e === 'pots' || e === 'falten' ? ic('llumeta') : '') + sub[e](p);
    }
    const e = tria && estat(d, tria);
    q('.peu').textContent = tria ? `${tria.nom}. ${peu[e!](tria)}` : 'Toca una peça per emprovar-la';
    boto.hidden = !tria;
    if (!tria) return;
    boto.disabled = e === 'falten' || e === 'secret' || e === 'regal';
    boto.textContent = { posat: 'Treu-t’ho', teva: 'Posa-t’ho', pots: 'Compra', falten: `Falten ${tria.preu - d.coins}`, secret: 'Per trobar', regal: 'A la cabana' }[e!];
  };
  ui.on('[data-v]', (el) => {
    tria = PECES.find((k) => clau(k) === el.dataset.v)!;
    pinta();
  });
  boto.onclick = () => {
    if (!tria) return;
    const nova = compra(d, tria);
    if (!nova) posa(d, tria);
    h.vesteix();
    ui.audio.play(nova ? 'regal' : 'click');
    pinta();
    if (nova) ui.confetti(img, d.sis);
  };
  pinta();
}
