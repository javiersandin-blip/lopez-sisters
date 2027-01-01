/** The map of the world: Catalonia drawn by hand, with each place near where it really is. */
import { clamp, rng } from '../engine/math.ts';
import { ANDORRA, aPunt, CATALUNYA, type LL, RAO, RIUS, SERRES, TERRA, VOLCANS } from './catalunya.ts';

export function pinta(size = 1500): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = Math.round(size * RAO);
  const g = cv.getContext('2d')!;
  const [W, H] = [cv.width, cv.height];
  const u = size / 1000;
  const q = (l: LL) => {
    const p = aPunt(l);
    return [(p.x / 100) * W, (p.y / 100) * H] as const;
  };
  const r = rng(11);
  /** smooth outline: through the middle of every side */
  const forma = (l: readonly LL[], close = true) => {
    const p = l.map(q);
    const n = p.length;
    const mig = (i: number) => [(p[i % n]![0] + p[(i + 1) % n]![0]) / 2, (p[i % n]![1] + p[(i + 1) % n]![1]) / 2] as const;
    g.beginPath();
    if (close) {
      g.moveTo(...mig(0));
      for (let i = 1; i <= n; i++) g.quadraticCurveTo(...p[i % n]!, ...mig(i));
      g.closePath();
    } else {
      g.moveTo(...p[0]!);
      for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(...p[i]!, ...mig(i));
      g.lineTo(...p[n - 1]!);
    }
  };
  g.lineJoin = g.lineCap = 'round';

  // the sea, lighter by the coast
  const mar = g.createLinearGradient(W * 0.35, H * 0.3, W, H);
  mar.addColorStop(0, '#58bfe3');
  mar.addColorStop(1, '#2585c4');
  g.fillStyle = mar;
  g.fillRect(0, 0, W, H);
  forma(TERRA);
  for (const [w, c] of [[74, 'rgb(150 226 240 / 0.28)'], [44, 'rgb(170 236 244 / 0.4)'], [20, 'rgb(214 248 250 / 0.75)']] as const) {
    g.lineWidth = w * u;
    g.strokeStyle = c;
    g.stroke();
  }
  g.strokeStyle = 'rgb(255 255 255 / 0.5)';
  g.lineWidth = 2.6 * u;
  for (let i = 0; i < 46; i++) {
    const [x, y] = [W * (0.3 + r() * 0.7), H * (0.35 + r() * 0.65)];
    g.beginPath();
    g.moveTo(x - 11 * u, y);
    g.quadraticCurveTo(x - 5.5 * u, y - 6 * u, x, y);
    g.quadraticCurveTo(x + 5.5 * u, y - 6 * u, x + 11 * u, y);
    g.stroke();
  }
  // the neighbours, pale
  forma(TERRA);
  g.fillStyle = '#eadfc8';
  g.fill();

  // Catalonia: a soft shadow, green ground and a line of sand all around
  g.save();
  forma(CATALUNYA);
  g.shadowColor = 'rgb(60 70 60 / 0.45)';
  g.shadowBlur = 16 * u;
  g.shadowOffsetY = 6 * u;
  g.fillStyle = '#9fd873';
  g.fill();
  g.restore();
  g.save();
  forma(CATALUNYA);
  g.clip();
  const taca = (l: LL, rad: number, c: string, k = 1) => {
    const [x, y] = q(l);
    const t = g.createRadialGradient(x, y, 0, x, y, rad * u);
    t.addColorStop(0, `rgb(${c} / ${k})`);
    t.addColorStop(1, `rgb(${c} / 0)`);
    g.fillStyle = t;
    g.fillRect(x - rad * u, y - rad * u, 2 * rad * u, 2 * rad * u);
  };
  // dry fields in the west, darker woods towards the mountains
  for (const [l, rad] of [[[0.62, 41.62], 150], [[0.95, 41.62], 120], [[0.55, 41.3], 90], [[0.66, 40.7], 60]] as [LL, number][]) taca(l, rad, '238 214 128', 0.9);
  for (const l of [[1.0, 42.5], [1.4, 42.45], [1.8, 42.3], [2.2, 42.28], [2.5, 42.2], [2.43, 41.8], [1.6, 42.15], [0.35, 40.82], [2.7, 42.35]] as LL[]) taca(l, 105, '86 164 84', 0.75);
  // little woods
  for (let i = 0; i < 420; i++) {
    const [x, y] = [r() * W * 0.9, r() * H];
    const s = (3.5 + r() * 3) * u;
    g.fillStyle = 'rgb(40 90 50 / 0.25)';
    g.beginPath();
    g.arc(x + s * 0.4, y + s * 0.5, s, 0, 7);
    g.fill();
    g.fillStyle = ['#5fae55', '#6fbb58', '#4f9a4c'][i % 3]!;
    g.beginPath();
    g.arc(x, y, s, 0, 7);
    g.fill();
  }
  g.restore();
  forma(CATALUNYA);
  g.lineWidth = 5 * u;
  g.strokeStyle = '#fff6df';
  g.stroke();
  // rivers
  for (const l of RIUS) {
    forma(l, false);
    g.lineWidth = 6.5 * u;
    g.strokeStyle = '#4fb4de';
    g.stroke();
    g.lineWidth = 2.5 * u;
    g.strokeStyle = '#a5e1f4';
    g.stroke();
  }
  // Andorra, a neighbour that does have games
  forma(ANDORRA);
  g.fillStyle = '#dfeaf4';
  g.fill();
  g.setLineDash([7 * u, 6 * u]);
  g.lineWidth = 3.4 * u;
  g.strokeStyle = '#8d6be0';
  g.stroke();
  g.setLineDash([]);
  // mountains, from the back to the front
  for (const [a, b, s, neu] of [...SERRES].sort((m, n) => n[1] - m[1])) {
    const [x, y] = q([a, b]);
    for (const [dx, k] of [[-15, 0.72], [14, 0.8], [0, 1]] as const) {
      const [cx, h, w] = [x + dx * s * u, 34 * s * k * u, 21 * s * k * u];
      const cim = (f: number, c1: string, c2: string) => {
        g.fillStyle = c1;
        g.beginPath();
        g.moveTo(cx - w * f, y - h * (1 - f));
        g.lineTo(cx, y - h);
        g.lineTo(cx + w * 0.16 * f, y - h * (1 - f * 0.86));
        g.fill();
        g.fillStyle = c2;
        g.beginPath();
        g.moveTo(cx, y - h);
        g.lineTo(cx + w * f, y - h * (1 - f));
        g.lineTo(cx + w * 0.16 * f, y - h * (1 - f * 0.86));
        g.fill();
      };
      const base = neu === 1 ? ['#a8a2ac', '#857e92'] : neu ? ['#9bb07c', '#7a945f'] : ['#8fbf68', '#6d9f50'];
      g.fillStyle = base[1]!;
      g.beginPath();
      g.ellipse(cx, y, w, 3.5 * s * u, 0, 0, 7);
      g.fill();
      cim(1, base[0]!, base[1]!);
      if (neu) cim(neu === 1 ? 0.48 : 0.22, '#ffffff', '#dbe6f4');
    }
  }
  for (const l of VOLCANS) {
    const [x, y] = q(l);
    g.fillStyle = '#6ba552';
    g.beginPath();
    g.moveTo(x - 17 * u, y);
    g.quadraticCurveTo(x - 7 * u, y - 4 * u, x - 6 * u, y - 15 * u);
    g.lineTo(x + 6 * u, y - 15 * u);
    g.quadraticCurveTo(x + 7 * u, y - 4 * u, x + 17 * u, y);
    g.fill();
    g.fillStyle = '#7d4b3a';
    g.beginPath();
    g.ellipse(x, y - 15 * u, 6 * u, 2.6 * u, 0, 0, 7);
    g.fill();
  }
  // the islands of the game are invented: little ones with clouds, far out at sea
  for (const [l, s] of [[[3.0, 40.97], 1], [[3.2, 41.06], 0.6], [[3.42, 40.84], 0.8]] as [LL, number][]) {
    const [x, y] = q(l);
    for (const [e, f, c] of [[46, 20, 'rgb(214 248 250 / 0.7)'], [38, 15, '#f8e2a8'], [32, 11, '#8fd268']] as const) {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x, y, e * s * u, f * s * u, 0, 0, 7);
      g.fill();
    }
    g.fillStyle = 'rgb(255 255 255 / 0.9)';
    for (const [dx, dy, k] of [[-20, -26, 9], [-8, -31, 12], [6, -27, 10]] as const) {
      g.beginPath();
      g.arc(x + dx * s * u, y + dy * s * u, k * s * u, 0, 7);
      g.fill();
    }
  }
  // names of what is around
  const nom = (t: string, l: LL, px: number, c: string, gir = 0) => {
    const [x, y] = q(l);
    g.save();
    g.translate(x, y);
    g.rotate(gir);
    g.font = `italic 700 ${clamp(px * u, 9, 80)}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    g.textAlign = 'center';
    g.fillStyle = c;
    g.fillText(t, 0, 0);
    g.restore();
  };
  nom('França', [2.72, 42.72], 30, 'rgb(120 100 70 / 0.6)');
  nom('Aragó', [0.19, 42.0], 27, 'rgb(120 100 70 / 0.6)', -Math.PI / 2);
  nom('Mar Mediterrània', [1.95, 40.78], 36, 'rgb(255 255 255 / 0.85)', -0.32);
  return cv;
}
