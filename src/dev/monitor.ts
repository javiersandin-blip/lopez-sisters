/**
 * Performance panel, only with ?perf in the address. It is a separate file that a normal game never
 * downloads into memory. On the iPad: open the game with ?perf at the end and play.
 */
import Stats from 'stats-gl';
import GUI from 'lil-gui';
import type { Game } from '../entities/game.ts';

export function monitor(game: Game) {
  const r = game.renderer;
  // Safari has no GPU timer unless it is turned on in its feature flags: ask only where it exists
  const gpu = !!r.getContext().getExtension('EXT_disjoint_timer_query_webgl2');
  const stats = new Stats({ trackGPU: gpu, horizontal: false });
  document.body.append(stats.dom);
  stats.dom.style.cssText += ';top:auto;bottom:0;left:50%;transform:translateX(-50%);z-index:40;pointer-events:none';
  void stats.init(r);

  const v = { fps: 0, crides: 0, triangles: '', resolucio: '', ajuda: '', limit: '', pitjor: 0, memoria: `${(game.bytes / 1e6).toFixed(1)} MB`, sombra: true };
  const gui = new GUI({ title: 'Rendiment', width: 250 });
  gui.domElement.style.zIndex = '40';
  for (const [k, n] of [['fps', 'Imatges per segon'], ['pitjor', 'Pitjor imatge (ms)'], ['crides', 'Crides de dibuix'], ['triangles', 'Triangles'], ['resolucio', 'Resolució'], ['limit', 'Límit del sistema'], ['memoria', 'Geometria a la GPU'], ['ajuda', 'Ajuda (Martina · Mireia)']] as const) gui.add(v, k).name(n).listen().disable();
  gui.add(game.quality.gov, 'ratio', 0.75, game.quality.gov.max, 0.05).name('Resolució a mà').onChange(() => game.resize());
  gui.add(v, 'sombra').name('Ombres').onChange((on: boolean) => (game.sky.sun.castShadow = on));

  let n = 0;
  let sum = 0;
  let worst = 0;
  let last = performance.now();
  const draw = game.frame.bind(game);
  game.frame = (dt) => {
    draw(dt);
    stats.update();
    const now = performance.now();
    worst = Math.max(worst, now - last);
    sum += now - last;
    last = now;
    if (++n < 30) return;
    v.fps = Math.round(30000 / sum);
    v.pitjor = Math.round(worst);
    v.crides = r.info.render.calls;
    v.triangles = `${Math.round(r.info.render.triangles / 1000)} mil`;
    v.resolucio = `${r.domElement.width} × ${r.domElement.height} (${game.quality.ratio.toFixed(2)})`;
    v.limit = game.quality.gov.capped ? 'sí' : 'no';
    v.ajuda = `${game.ajuda.level('mar')} · ${game.ajuda.level('mir')}`;
    n = sum = worst = 0;
  };
}
