/** The picture that each of them painted last. It stays on this device. */
import type { Sis } from '../entities/control.ts';
const clau = (s: Sis) => `lopez-quadre-${s}`;
export const Quadres = {
  desa(s: Sis, img: string) {
    try {
      localStorage.setItem(clau(s), img);
    } catch { /* private window or full: the picture lasts until she closes the game */ }
  },
  llegeix(s: Sis): string {
    try {
      const q = localStorage.getItem(clau(s)) ?? '';
      return q.startsWith('data:image/') ? q : '';
    } catch {
      return '';
    }
  },
};
