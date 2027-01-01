/** The saved game as a file, to keep it or to take it to another device. Nothing is sent anywhere by the game. */
import { llegeix, resum, type Resum, type Save } from '../engine/save.ts';
import type { UI } from './ui.ts';

const DIA = new Intl.DateTimeFormat('ca', { day: 'numeric', month: 'long', year: 'numeric' });
const n = (k: number) => `${k} ${k === 1 ? 'estrella' : 'estrelles'}`;
export const diu = (r: Resum) => `${r.quan ? `${DIA.format(r.quan)}: ` : ''}Martina ${n(r.estrelles.mar)}, Mireia ${n(r.estrelles.mir)}`;

/** Shared on a tablet (to Files, to another device), downloaded on a computer. */
export async function desaCopia(save: Save, ui: UI) {
  const nom = `lopez-sisters-${new Date().toISOString().slice(0, 10)}.txt`;
  const f = new File([save.exporta()], nom, { type: 'text/plain' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) {
    try {
      await navigator.share({ files: [f] });
      ui.toast('Còpia desada', 2400);
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // closed without choosing anything
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f);
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  ui.toast('Còpia desada a les descàrregues', 2800);
}

export function obreCopia(save: Save, ui: UI, back: () => void, fet: () => void) {
  const i = document.createElement('input');
  i.type = 'file';
  i.accept = '.txt,.json,text/plain,application/json';
  i.onchange = async () => {
    const f = i.files?.[0];
    if (!f) return;
    const raw = f.size < 4e6 ? await f.text().catch(() => '') : '';
    const p = llegeix(raw);
    if (!p) {
      ui.toast('Aquest fitxer no és una còpia del joc', 3200);
      return;
    }
    ui.confirm('Vols obrir aquesta còpia?', `${diu(resum(p))}. La partida d’ara es guardarà per si la vols recuperar.`, 'Obre la còpia', () => {
      save.importa(raw);
      fet();
    }, back);
  };
  i.click();
}
