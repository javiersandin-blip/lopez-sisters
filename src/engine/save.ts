/** Progress stays on the device. Nothing is sent anywhere. */
import type { Opcions } from '../entities/kart.ts';
export interface Settings { volum: number; musica: boolean; qualitat: 'auto' | 'alta' | 'baixa'; esquerrana: boolean; tranquil: boolean; estalvi: boolean; fletxes: boolean; control: 'auto' | 'touch' | 'keys' | 'pad' }
export interface SaveData {
  v: 1;
  stars: Record<string, 'or' | 'plata' | 'bronze' | 'si'>;
  friends: string[];
  coins: number;
  /** best times: races on foot by id, kart laps as volta:id, whole time trials as crono:id:laps */
  best: Record<string, number>;
  /** last race options of each sister, ghosts of the best time trials (x, y, z five times a second) and cups won */
  cursa: Record<'mar' | 'mir', Opcions>;
  fantasmes: Record<string, number[]>;
  copes: number;
  sis: 'mar' | 'mir';
  seen: string[];
  /** badges won, presents opened, trail in use, soap bubbles popped and last place visited */
  insignies: string[];
  regals: string[];
  /** hidden surprises found */
  secrets: string[];
  rastre: string;
  pops: number;
  /** treasures found with the kitten and with the puppy */
  mascotes: { gatet: number; gosset: number };
  /** games finished with Papa, Mama, the uncle and the aunt */
  papis: { pap: number; mam: number; tio: number; tia: number };
  lloc: string;
  set: Settings;
}
const KEY = 'lopez-sisters';
const fresh = (): SaveData => ({
  v: 1, stars: {}, friends: [], coins: 0, best: {}, fantasmes: {}, copes: 0,
  cursa: { mar: { mode: 'cursa', nivell: 0, voltes: 2, model: 'estel' }, mir: { mode: 'cursa', nivell: 1, voltes: 3, model: 'estel' } }, sis: 'mar', seen: [], insignies: [], regals: [], secrets: [], rastre: '', pops: 0, mascotes: { gatet: 0, gosset: 0 }, papis: { pap: 0, mam: 0, tio: 0, tia: 0 }, lloc: 'placa',
  set: { volum: 0.8, musica: true, qualitat: 'auto', esquerrana: false, tranquil: false, estalvi: false, fletxes: true, control: 'auto' },
});

export class Save {
  data: SaveData = fresh();
  constructor() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw) as Partial<SaveData>;
        const f = fresh();
        if (d.v === 1) this.data = { ...f, ...d, set: { ...f.set, ...d.set }, papis: { ...f.papis, ...d.papis }, mascotes: { ...f.mascotes, ...d.mascotes } };
      }
    } catch {
      /* private mode or damaged data: start again */
    }
  }
  write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* storage full or blocked: keep playing */
    }
  }
  /** Erase progress, keep settings. */
  reset() {
    this.data = { ...fresh(), set: this.data.set };
    this.write();
  }
  get nStars() {
    return Object.keys(this.data.stars).length;
  }
}
