/** Plates of the seek-and-find book: a crowd of the real models, different every time, drawn once as a picture. */
import * as THREE from 'three';
import type { Lamina, Tema } from '../ui/taules.ts';
import { MIDES } from './mascotaview.ts';
import type { Game } from './game.ts';
import type { Sis } from './control.ts';
import type { Outfit } from './sister.ts';

interface Cosa { m: string; nom: string; pic?: string; s?: number; y?: number }
interface Fons { terra: string; franja: string; munt: [string, number][]; baix: [string, number][]; cel: string }
/** For each theme: the crowd (model, scale), and what can be asked for. */
const TEMES: Record<string, Tema & Fons & { coses: Cosa[] }> = {
  platja: {
    id: 'platja', nom: 'La platja', pic: 'castell', terra: '#f6dda4', franja: '#49b9dd', cel: '#49b9dd',
    baix: [['tovallola', 0.9], ['galleda', 1.5], ['pilota', 1], ['rem_mir', 0.7]],
    munt: [['parasol', 0.8], ['tovallola', 0.95], ['parasol', 0.72], ['castell', 0.62], ['palmera', 0.42], ['pilota', 1], ['boia', 0.8], ['barca', 0.42], ['taula_mar', 0.62], ['taula_mir', 0.62], ['tovallola', 0.9], ['galleda', 1.5], ['gavina', 0.9], ['caixa', 0.55], ['banderola', 0.6], ['rem_mir', 0.7]],
    coses: [{ m: 'cranc', nom: 'El cranc' }, { m: 'tortuga', nom: 'La tortuga' }, { m: 'aneguet', nom: 'L’aneguet', s: 1.1 }, { m: 'estrellamar', nom: 'L’estrella de mar', s: 1.2 }, { m: 'petxina', nom: 'La petxina', s: 1.2 }, { m: 'far', nom: 'El far', s: 0.16 }, { m: 'dofi', nom: 'El dofí', s: 0.55, y: 0.45 }, { m: 'lloro', nom: 'El lloro' }, { m: 'ampolla', nom: 'L’ampolla', s: 1.6 }],
  },
  neu: {
    id: 'neu', nom: 'La neu', pic: 'pineu', terra: '#f3f8ff', franja: '#cfe3f7', cel: '#bcd9f2',
    baix: [['trineu', 0.7], ['esquis_mar', 0.9], ['roca1', 0.3]],
    munt: [['pineu', 0.46], ['pineu', 0.36], ['trineu', 0.85], ['roca1', 0.5], ['mur_neu', 0.6], ['porta_v', 0.62], ['porta_b', 0.62], ['pineu', 0.4], ['caixa', 0.5], ['diana_a', 0.6], ['fanal', 0.42], ['arbust', 0.7], ['banc', 0.62], ['esquis_mar', 0.9]],
    coses: [{ m: 'marmota', nom: 'La marmota' }, { m: 'mussol', nom: 'El mussol' }, { m: 'isard', nom: 'L’isard', s: 0.85 }, { m: 'ieti', nom: 'El ieti', s: 0.45 }, { m: 'refugi', nom: 'El refugi', s: 0.14 }, { m: 'gat', nom: 'El gat' }, { m: 'esquis_mir', nom: 'Els esquís blaus', s: 1 }, { m: 'bolet', nom: 'El bolet', s: 0.55 }],
  },
  festa: {
    id: 'festa', nom: 'La festa del poble', pic: 'globus', terra: '#9bd673', franja: '#6fbf5a', cel: '#8fd0f0',
    baix: [['flor', 1.4], ['pilota', 1], ['tanca', 0.5]],
    munt: [['arbre', 0.42], ['llumflor', 0.8], ['fanal', 0.45], ['caixa', 0.6], ['banc', 0.72], ['font', 0.32], ['globus', 0.24], ['flor', 1.4], ['banderola', 0.7], ['arbust', 0.8], ['pilota', 1], ['tanca', 0.62], ['parasol', 0.72], ['taula_fitxes', 0.72], ['totem', 0.6]],
    coses: [{ m: 'granota', nom: 'La granota' }, { m: 'gat', nom: 'El gat' }, { m: 'lloro', nom: 'El lloro' }, { m: 'furgoneta', nom: 'La furgoneta', s: 0.34 }, { m: 'estrella', nom: 'L’estrella', s: 0.6, y: 0.4 }, { m: 'bolet', nom: 'El bolet', s: 0.55 }, { m: 'mussol', nom: 'El mussol' }, { m: 'moli', nom: 'El molí', s: 0.24 }, { m: 'casa', nom: 'La casa', s: 0.13 }],
  },
};
/** Portraits that the lists need. */
export const RETRATS = [...new Set(Object.values(TEMES).flatMap((t) => t.coses.map((c) => c.pic ?? c.m)))];
export const LAMINES: readonly Tema[] = Object.values(TEMES);
const GENT = [['mar', 'La Martina'], ['mir', 'La Mireia'], ['pap', 'El papa'], ['mam', 'La mama'], ['tio', 'El tiet'], ['tia', 'La tieta'], ['avi', 'L’avi'], ['iai', 'La iaia']] as const;

const barreja = <T>(l: readonly T[]): T[] => l.map((q) => [Math.random(), q] as const).sort((a, b) => a[0] - b[0]).map((q) => q[1]);

export function dibuixa(game: Game, id: string, sis: Sis, intent = 0): Lamina {
  const t = TEMES[id]!;
  const { view, renderer: r } = game;
  const petita = innerHeight < 560;
  const mar = sis === 'mar';
  // columns and rows of the crowd: fewer and bigger for Martina and on a telephone
  const files = (mar ? 9 : 13) - (petita ? 2 : 0);
  const cols = Math.round(files * 1.45);
  const pas = 1.12;
  const s = new THREE.Scene();
  s.background = new THREE.Color(t.cel);
  s.environment = game.scene.environment;
  const [W, D] = [cols * pas, files * pas * 1.12];
  const terra = new THREE.Mesh(new THREE.PlaneGeometry(W * 3, D * 3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: t.terra, roughness: 1 }));
  terra.receiveShadow = true;
  const franja = new THREE.Mesh(new THREE.PlaneGeometry(W * 3, D).rotateX(-Math.PI / 2).translate(0, 0.01, -D * 0.92), new THREE.MeshStandardMaterial({ color: t.franja, roughness: id === 'platja' ? 0.25 : 1 }));
  franja.receiveShadow = true;
  const sol = new THREE.DirectionalLight('#fff3dc', 2.7);
  sol.position.set(-W * 0.4, 16, D * 0.7);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -W * 0.75, right: W * 0.75, top: D * 1.1, bottom: -D * 1.1, near: 1, far: 60 });
  sol.shadow.normalBias = 0.03;
  s.add(terra, franja, sol, new THREE.HemisphereLight('#ffffff', '#c4d2e4', 0.5));

  // places in a shaken grid, back to front
  const llocs: { x: number; z: number; f?: number }[] = [];
  for (let f = 0; f < files; f++) for (let c = 0; c < cols; c++) llocs.push({ x: (c - (cols - 1) / 2 + (f % 2 ? 0.25 : -0.25) + (Math.random() - 0.5) * 0.3) * pas, z: (f - (files - 1) / 2) * pas * 1.12 + (Math.random() - 0.5) * 0.3, f });

  // who has to be found: always people, and more and smaller things for Mireia
  const gent = barreja(GENT).slice(0, mar ? 3 : 4);
  const pelut = Math.random() < 0.5 ? (['salsitxa', 'El gos salsitxa', 'gosset_cap'] as const) : (['gatet', 'El gatet', 'gatet_cap'] as const);
  const coses = barreja(t.coses).slice(0, mar ? 2 : 4);
  const tornar: (() => void)[] = [];
  const buscats: { o: THREE.Object3D; nom: string; pic: string; k: number }[] = [];
  const roba: Outfit = id === 'platja' ? 'e' : id === 'neu' ? 'n' : 'a';
  const persona = (k: (typeof GENT)[number][0], nom: string) => {
    const v = k === 'mar' || k === 'mir' ? game.views[k] : game.papiViews[k];
    const cos = k === 'mar' || k === 'mir' ? game.movers[k] : game.visites.flatMap((p) => [p.ell, p.ella]).find((q) => q.qui === k)!;
    const { root } = v;
    const { parent, visible } = root;
    const [p, q] = [root.position.clone(), root.quaternion.clone()];
    const { worn } = v;
    v.dress(roba);
    v.ghost = false;
    v.update(cos, 0.001);
    root.visible = true;
    const o = new THREE.Group();
    o.add(root);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    tornar.push(() => {
      v.dress(worn);
      v.ghost = k === game.active;
      root.visible = visible;
      root.position.copy(p);
      root.quaternion.copy(q);
      parent?.add(root);
    });
    buscats.push({ o, nom, pic: k, k: 0.95 });
  };
  for (const [k, nom] of gent) persona(k, nom);
  {
    const [m, nom, pic] = pelut;
    const q = MIDES[m];
    const o = new THREE.Group();
    const part = (p: string, x: number, y: number, z: number) => {
      const g = view.mesh(`${m}_${p}`);
      g.position.set(x, y, z);
      o.add(g);
    };
    part('cos', 0, 0, 0);
    part('cap', 0, q.cap[0], q.cap[1]);
    part('cua', 0, q.cua[0], q.cua[1]);
    for (const [x, y, z] of [q.davant, q.darrere]) for (const e of [1, -1]) part('pota', x * e, y, z);
    buscats.push({ o, nom, pic, k: q.k * 1.35 });
  }
  for (const c of coses) {
    const g = view.mesh(c.m);
    const o = new THREE.Group();
    g.position.y = c.y ?? 0;
    o.add(g);
    buscats.push({ o, nom: c.nom, pic: c.pic ?? c.m, k: c.s ?? 1 });
  }
  const lliures = barreja(llocs.filter((q) => q.f! > 0 && q.f! < files - 1 && Math.abs(q.x) < W / 2 - pas * 1.4));
  const usats = new Map<number, (typeof llocs)[number]>();
  const posa = (i: number) => {
    const b = buscats[i]!;
    const vell = usats.get(i);
    const l = lliures.pop() ?? vell!;
    if (vell && vell !== l) lliures.unshift(vell);
    usats.set(i, l);
    b.o.position.set(l.x, 0, l.z);
    b.o.rotation.y = (Math.random() - 0.5) * 1.1;
    b.o.scale.setScalar(b.k);
  };
  buscats.forEach((b, i) => {
    posa(i);
    s.add(b.o);
  });
  const munt = new THREE.Group();
  let bossa: [string, number][] = [];
  const omple = (l: (typeof llocs)[number], baix = false) => {
    if (!bossa.length) bossa = barreja(t.munt);
    const [m, k] = baix ? t.baix[Math.floor(Math.random() * t.baix.length)]! : bossa.pop()!;
    const g = view.mesh(m);
    g.position.set(l.x, 0, l.z);
    g.rotation.y = Math.random() * 6.28;
    g.scale.setScalar(k * (0.92 + Math.random() * 0.16));
    munt.add(g);
  };
  {
    const ocupats = new Set(usats.values());
    for (const l of llocs) if (!ocupats.has(l)) omple(l);
  }
  s.add(munt);

  // a long lens from above, like in the books
  const ratio = 1.72;
  const cam = new THREE.PerspectiveCamera(16, ratio, 1, 400);
  const el = 0.66;
  const d = (W * 0.5 * 0.97) / (Math.tan((8 * Math.PI) / 180) * ratio);
  // the crowd reaches the lower edge; what is left over is the strip at the back
  const cz = D / 2 - (W * 0.97) / ratio / Math.sin(el) / 2 + 0.25;
  cam.position.set(0, Math.sin(el) * d, cz + Math.cos(el) * d);
  cam.lookAt(0, 0, cz);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();

  // how much of each one can be seen, with flat colours: whoever is too hidden moves to another place
  const [vw, vh] = [860, 500];
  const rt = new THREE.WebGLRenderTarget(vw, vh);
  const px = new Uint8Array(vw * vh * 4);
  const pla = (k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(k / 255, 0, 0, THREE.LinearSRGBColorSpace), fog: false, toneMapped: false });
  const negre = pla(0);
  const colors = buscats.map((_, i) => pla((i + 1) * 16));
  const mats = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  const pinta = (o: THREE.Object3D, m: THREE.Material) =>
    o.traverse((q) => {
      if (!(q instanceof THREE.Mesh)) return;
      if (!mats.has(q)) mats.set(q, q.material);
      q.material = m;
    });
  type Caixa = { n: number; x0: number; x1: number; y0: number; y1: number };
  const mira = (): Caixa[] => {
    r.setRenderTarget(rt);
    r.clear();
    r.render(s, cam);
    r.readRenderTargetPixels(rt, 0, 0, vw, vh, px);
    const c = buscats.map(() => ({ n: 0, x0: vw, x1: 0, y0: vh, y1: 0 }));
    for (let i = 0, p = 0; i < px.length; i += 4, p++) {
      const k = Math.round(px[i]! / 16) - 1;
      if (k < 0 || !c[k]) continue;
      const x = p % vw;
      const y = vh - 1 - Math.floor(p / vw);
      const q = c[k]!;
      q.n++;
      if (x < q.x0) q.x0 = x;
      if (x > q.x1) q.x1 = x;
      if (y < q.y0) q.y0 = y;
      if (y > q.y1) q.y1 = y;
    }
    return c;
  };
  const ombres = r.shadowMap.enabled;
  const fons = s.background;
  r.shadowMap.enabled = false;
  s.background = null;
  r.setClearColor(0x000000, 1);
  let vist: Caixa[] = [];
  const sols: number[] = [];
  for (let volta = 0; volta < 12; volta++) {
    pinta(s, negre);
    buscats.forEach((b, i) => pinta(b.o, colors[i]!));
    vist = mira();
    munt.visible = false;
    const sol2 = mira();
    // each one by itself, once, to know its size
    if (!sols.length)
      for (let i = 0; i < buscats.length; i++) {
        buscats.forEach((b, k) => (b.o.visible = k === i));
        sols.push(mira()[i]!.n);
        if (i === buscats.length - 1) for (const b of buscats) b.o.visible = true;
      }
    munt.visible = true;
    const min = mar ? 0.72 : 0.5;
    const mals = vist.flatMap((v, i) => (v.n < sols[i]! * min || v.n < 60 || v.x0 < 6 || v.x1 > vw - 7 || v.y0 < 6 || v.y1 > vh - 7 ? [i] : []));
    if (!mals.length || volta === 11) break;
    for (const i of mals) {
      const { position: p } = buscats[i]!.o;
      const v = vist[i]!;
      // hidden by another one who is looked for, or cut by the edge: to another place
      if (sol2[i]!.n < sols[i]! * min || v.x0 < 6 || v.x1 > vw - 7 || v.y0 < 6 || v.y1 > vh - 7) {
        const vell = usats.get(i)!;
        posa(i);
        omple(vell, true);
        const nou = usats.get(i)!;
        munt.remove(...munt.children.filter((q) => q.position.x === nou.x && q.position.z === nou.z));
        continue;
      }
      // hidden by the crowd: what is in front becomes something low, first the closest
      for (const q of munt.children.filter((c) => Math.abs(c.position.x - p.x) < 1.35 && c.position.z > p.z - 0.4 && c.position.z < p.z + 1.6 + volta * 0.8)) {
        munt.remove(q);
        omple(q.position, true);
      }
    }
  }
  r.setRenderTarget(null);
  for (const [m, mat] of mats) m.material = mat;
  s.background = fons;
  r.shadowMap.enabled = ombres;
  r.shadowMap.needsUpdate = true;

  const alt = petita ? 760 : 1100;
  r.setPixelRatio(1);
  r.setSize(Math.round(alt * ratio), alt, false);
  r.render(s, cam);
  const img = r.domElement.toDataURL('image/jpeg', 0.88);

  for (const f of tornar) f();
  sol.dispose();
  rt.dispose();
  for (const m of [negre, ...colors, terra.material, franja.material]) m.dispose();
  terra.geometry.dispose();
  franja.geometry.dispose();
  game.quality.apply();
  game.resize();
  const pitjor = Math.min(...vist.map((v, i) => v.n / sols[i]!));
  // a crowd without a good place for everybody: another one
  if (pitjor < (mar ? 0.72 : 0.5) && intent < 4) return dibuixa(game, id, sis, intent + 1);
  return { img, ratio, vist: pitjor, coses: buscats.map((b, i) => ({ nom: b.nom, pic: b.pic, x: vist[i]!.x0 / vw, y: vist[i]!.y0 / vh, w: (vist[i]!.x1 - vist[i]!.x0) / vw, h: (vist[i]!.y1 - vist[i]!.y0) / vh })) };
}
