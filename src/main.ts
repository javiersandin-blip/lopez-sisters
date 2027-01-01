import * as THREE from 'three';
import './ui/styles.css';
import { Audio } from './audio/audio.ts';
import { Assets } from './engine/assets.ts';
import { Input } from './engine/input.ts';
import { Save } from './engine/save.ts';
import { RETRATS } from './entities/lamina.ts';
import { Game } from './entities/game.ts';
import { model, PECES } from './entities/botiga.ts';
import { UI } from './ui/ui.ts';

const $ = (s: string) => document.querySelector(s) as HTMLElement;
const nextFrame = () => new Promise<void>((r) => setTimeout(r, 0));

async function boot() {
  const load = $('#carrega');
  const bar = $('#carrega i');
  const progress = (k: number) => (bar.style.transform = `scaleX(${k})`);
  const canvas = $('#joc') as HTMLCanvasElement;

  const save = new Save();
  const audio = new Audio();
  audio.volume = save.data.set.volum;
  audio.musicOn = save.data.set.musica;
  const ui = new UI($('#ui'), save, audio);
  const input = new Input(canvas, ui.stick, { jump: ui.jump, action: ui.act, swap: ui.swap });
  input.enabled = false;
  input.lefty = save.data.set.esquerrana;
  const fixed = () => (save.data.set.control === 'auto' ? null : save.data.set.control);
  input.mode = fixed() ?? (matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys');
  ui.mode(input.mode);

  const assets = new Assets();
  await assets.load(import.meta.env.BASE_URL, (k) => progress(k * 0.6));
  progress(0.65);
  await nextFrame();
  const game = new Game(canvas, { assets, ui, input, audio, save });
  progress(0.85);
  await nextFrame();
  ui.goals = game.layout.goals;
  ui.friends = game.layout.friends;
  ui.pics = game.portraits([
    ...new Set([...game.layout.friends.map((f) => f.id), 'palmera', 'pi', 'bolet', 'petxina', 'barca', 'cabana', 'banc', 'parasol', 'pilota', 'castell', 'far', 'flor', 'caixa', 'fanal', 'furgoneta', 'portalada', 'totem', 'estrella', 'globus', 'tanca', 'font', 'pineu', 'nuvol', 'casa', 'poble', 'gatet_cap', 'gosset_cap', 'uni_cap', 'ermita', 'temple', 'vaca', 'ovella', 'conill', 'erico', 'colom', 'campana', 'porteria', 'tio', 'balena', 'catedral', 'masia', 'gallina', 'pastanaga', 'carbassera', 'pou', 'lleona', 'onyar', ...RETRATS, ...PECES.filter((p) => p.lloc !== 'rastre').map(model)]),
  ]);
  progress(0.92);
  await nextFrame();
  await game.renderer.compileAsync(game.scene, game.cam.cam);

  ui.hooks = {
    start: (s) => game.start(s),
    pause: (p) => game.setPaused(p),
    home: () => location.reload(),
    track: (id, sis) => game.guide(id, sis),
    cancelRace: () => game.race?.abort(),
    setting: (k) => {
      save.write();
      const v = save.data.set;
      audio.setVolume(v.volum);
      if (k === 'musica') audio.setMusic(v.musica);
      input.lefty = v.esquerrana;
      game.cam.calm = v.tranquil;
      if (k === 'control') input.force(fixed());
      if (k === 'estalvi') game.quality.saving = v.estalvi;
    },
    emprova: (p) => game.emprova(p),
    vesteix: () => {
      save.write();
      game.guarneix();
      game.refreshHud();
      Object.assign(ui.pics, game.retrats());
      ui.cares();
    },
    races: () => game.openRaces(),
    map: () => game.openMap(),
    reset: () => {
      save.reset();
      location.reload();
    },
    reload: () => location.reload(),
  };
  input.force(fixed());
  ui.sister(save.data.sis);

  addEventListener('resize', () => game.resize());
  // iPadOS may take the GPU away while another app is in front. Everything is rebuilt from scratch.
  let gone = false;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    gone = true;
    save.write();
    game.setPaused(true);
    ui.lost();
    setTimeout(() => location.reload(), 5000);
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  // ask the browser not to clean the saved game away when space is short
  void navigator.storage?.persist?.().catch(() => false);
  document.addEventListener('visibilitychange', () => {
    audio.suspend(document.hidden);
    if (document.hidden) {
      save.write();
      if (game.playing && !game.paused) ui.togglePause();
    } else void awake();
  });
  addEventListener('pointerdown', () => audio.unlock(), true);
  addEventListener('keydown', () => audio.unlock(), true);

  // keep the iPad awake while playing
  let lock: { released: boolean } | null = null;
  const awake = async () => {
    if (lock && !lock.released) return;
    try {
      lock = (await navigator.wakeLock?.request('screen')) ?? null;
    } catch {
      lock = null;
    }
  };
  addEventListener('pointerup', () => void awake(), { once: true });

  const timer = new THREE.Timer();
  timer.connect(document);
  // 120 Hz screens: 60 images are plenty, and the battery lasts longer; 30 when saving
  let last = -1e3;
  const loop = (now = performance.now()) => {
    if (gone || now - last < 1000 / (save.data.set.estalvi ? 31 : 63) - 1) return;
    last = now;
    timer.update();
    ui.nav(input);
    game.frame(timer.getDelta());
  };
  // a few warm-up frames behind the loading screen: shadows, textures
  loop();
  await nextFrame();
  last = -1e3;
  loop();
  progress(1);
  game.renderer.setAnimationLoop(loop);
  ui.title();
  save.onFalla = () => ui.toast('No es pot desar la partida: falta espai al dispositiu', 6000);
  if (save.recuperada) ui.toast('La partida estava malmesa. Hem recuperat l’última còpia', 5000);
  load.classList.add('fora');
  setTimeout(() => load.remove(), 500);

  if (new URLSearchParams(location.search).has('perf')) void import('./dev/monitor.ts').then((m) => m.monitor(game));
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('prova')) Object.assign(window, { joc: game, THREE });
}

boot().catch((e: unknown) => {
  console.error(e);
  const p = $('#carrega p');
  if (p) p.textContent = 'No s’ha pogut obrir el joc. Tanca’l i torna-ho a provar.';
});

if (import.meta.env.PROD && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then((reg) => {
    // a new version only takes over at the title screen, never in the middle of a game
    const swapIn = () => {
      if (reg.waiting && navigator.serviceWorker.controller && document.body.classList.contains('portada')) reg.waiting.postMessage('ja');
    };
    swapIn();
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', swapIn));
    let once = !navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (once) {
        once = false;
        return;
      }
      if (document.body.classList.contains('portada')) location.reload();
    });
  });
}
