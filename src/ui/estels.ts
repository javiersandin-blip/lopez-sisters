/** Constellations from the real place of their stars: right ascension in hours, declination in degrees and brightness. */
export interface Estels { id: string; nom: string; diu: string; estels: readonly (readonly [number, number, number])[]; /** the drawing, as one or more strokes */ tracos: readonly (readonly number[])[] }
export const CONSTEL: readonly Estels[] = [
  { id: 'cassiopea', nom: 'Cassiopea', diu: 'Té forma de W i des de Catalunya es veu tot l’any.', estels: [[0.153, 59.15, 2.3], [0.675, 56.54, 2.2], [0.945, 60.72, 2.2], [1.43, 60.24, 2.7], [1.907, 63.67, 3.4]], tracos: [[0, 1, 2, 3, 4]] },
  { id: 'carro', nom: 'El Carro', diu: 'És un tros de l’Óssa Major. Les dues estrelles del final assenyalen l’estrella polar.', estels: [[13.79, 49.31, 1.9], [13.4, 54.93, 2.2], [12.9, 55.96, 1.8], [12.26, 57.03, 3.3], [11.9, 53.69, 2.4], [11.03, 56.38, 2.4], [11.06, 61.75, 1.8]], tracos: [[0, 1, 2, 3, 4, 5, 6, 3]] },
  { id: 'cigne', nom: 'El Cigne', diu: 'Vola per la Via Làctia les nits d’estiu. A la cua hi té la Deneb.', estels: [[20.69, 45.28, 1.3], [20.37, 40.26, 2.2], [19.94, 35.08, 3.9], [19.51, 27.96, 3.1], [20.77, 33.97, 2.5], [19.75, 45.13, 2.9]], tracos: [[0, 1, 2, 3], [4, 1, 5]] },
  { id: 'orio', nom: 'Orió', diu: 'El gran caçador de l’hivern. Les tres estrelles del mig són el cinturó.', estels: [[5.919, 7.41, 0.5], [5.418, 6.35, 1.6], [5.533, -0.3, 2.2], [5.604, -1.2, 1.7], [5.679, -1.94, 1.9], [5.242, -8.2, 0.1], [5.796, -9.67, 2.1]], tracos: [[0, 1, 2, 3, 4, 0], [2, 5, 6, 4]] },
  { id: 'lleo', nom: 'El Lleó', diu: 'Es veu a la primavera. La Regulus és el cor del lleó.', estels: [[10.14, 11.97, 1.4], [10.122, 16.76, 3.5], [10.33, 19.84, 2.1], [10.278, 23.42, 3.4], [9.879, 26.01, 3.9], [9.764, 23.77, 3], [11.235, 20.52, 2.6], [11.818, 14.57, 2.1], [11.237, 15.43, 3.3]], tracos: [[5, 4, 3, 2, 1, 0, 8, 7, 6, 2], [6, 8]] },
  { id: 'lira', nom: 'La Lira', diu: 'La Vega és una de les estrelles més brillants del cel d’estiu.', estels: [[18.616, 38.78, 0], [18.746, 37.61, 4.3], [18.835, 33.36, 3.5], [18.982, 32.69, 3.2], [18.908, 36.9, 4.3]], tracos: [[0, 1, 2, 3, 4, 1]] },
];
/** On the sky of the panel, 100 wide and 62 high, as seen from the ground: east to the left. */
export function projecta(c: Estels, w = 100, h = 62, marge = 11): { x: number; y: number }[] {
  const r = Math.PI / 180;
  const a0 = c.estels.reduce((s, q) => s + q[0], 0) / c.estels.length;
  const d0 = (c.estels.reduce((s, q) => s + q[1], 0) / c.estels.length) * r;
  const p = c.estels.map(([a, d]) => {
    const da = (a - a0) * 15 * r;
    return { x: -Math.cos(d * r) * Math.sin(da), y: -(Math.cos(d0) * Math.sin(d * r) - Math.sin(d0) * Math.cos(d * r) * Math.cos(da)) };
  });
  const [xs, ys] = [p.map((q) => q.x), p.map((q) => q.y)];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((w - 2 * marge) / (x1 - x0), (h - 2 * marge) / (y1 - y0));
  return p.map((q) => ({ x: w / 2 + (q.x - (x0 + x1) / 2) * k, y: h / 2 + (q.y - (y0 + y1) / 2) * k }));
}
/** Joining stars: each pair once, in any order. */
export class Unir {
  readonly falten: Set<string>;
  readonly fetes: [number, number][] = [];
  ma = -1;
  errors = 0;
  constructor(c: Estels) {
    this.falten = new Set(c.tracos.flatMap((t) => t.slice(1).map((q, i) => Unir.k(t[i]!, q))));
  }
  static k(a: number, b: number) { return a < b ? `${a}-${b}` : `${b}-${a}`; }
  /** true: joined, or the hand is on a new star · false: these two do not go together */
  toca(i: number): boolean {
    const a = this.ma;
    if (a === i) return true;
    if (a >= 0) {
      const k = Unir.k(a, i);
      if (this.falten.delete(k)) this.fetes.push([a, i]);
      else if (this.fetes.every((q) => Unir.k(...q) !== k)) {
        this.ma = i;
        this.errors++;
        return false;
      }
    }
    this.ma = i;
    return true;
  }
  get done() { return !this.falten.size; }
}
