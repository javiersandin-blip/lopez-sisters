/** Where the sisters appear when an activity is picked on the map: beside its beginning, both on firm and level ground. */
import { hyp } from '../engine/math.ts';
import { overlaps, type PhysicsWorld } from '../engine/physics.ts';
import type { Goal, Parada } from './layout.ts';
import type { Point } from '../entities/pilot.ts';

/** Families of the list of games, in the order they are shown. */
export const GRUPS = { motor: 'Karts, cavalls i bicis', curses: 'Curses', neu: 'A la neu', mar: 'A la platja i al mar', jocs: 'Jocs i enigmes', taula: 'Llibres i jocs de taula', musica: 'Música', avis: 'A casa dels avis', fira: 'Al parc d’atraccions i la ciutat', aire: 'A volar', aventura: 'Al parc d’aventures i els volcans', camp: 'D’acampada al bosc', escola: 'A l’escola amb els amics', preguntes: 'Preguntes', aventures: 'Aventures' } as const;
export type Grup = keyof typeof GRUPS;
export const grup = (g: Goal): Grup =>
  g.kind === 'foguera' || g.kind === 'estels' || g.kind === 'tenda' ? 'camp' : g.kind === 'amagar' || g.kind === 'comba' || g.kind === 'xarranca' ? 'escola' : g.kind === 'melodia' || g.kind === 'escala' || (g.kind === 'taula' && (g.que === 'piano' || g.que === 'ritmes')) ? 'musica' : g.zone === 'bigues' ? 'avis' : g.kind === 'aeri' || g.kind === 'vol' ? 'aire' : g.kind === 'tirolina' || g.kind === 'corda' || g.kind === 'explora' || g.id === 'circuit' || g.id === 'volca' ? 'aventura' : g.kind === 'russa' || g.kind === 'cavallets' || g.kind === 'xoc' || g.kind === 'avio' || g.kind === 'gols' || g.kind === 'equilibri' ? 'fira' : g.zone === 'andorra' ? 'neu' : g.kind === 'aigua' || g.kind === 'busseig' || g.kind === 'torres' || g.kind === 'golf' ? 'mar' : g.kind === 'kart' || (g.kind === 'cursa' && g.munta) ? 'motor' : g.kind === 'cursa' ? 'curses' : g.kind === 'taula' ? 'taula' : g.kind === 'quiz' ? 'preguntes' : g.kind === 'punt' || g.kind === 'monedes' || g.kind === 'arc' ? 'aventures' : 'jocs';

/** The place itself for games and races. Stars to be reached are not given away: those begin at the foot of the way. */
const inici = (g: Goal): Point => ((g.kind === 'punt' || g.kind === 'corda') && g.route[0]) || g.at;

export function ferm(w: PhysicsWorld, x: number, y: number, z: number): boolean {
  for (const [dx, dz] of [[0, 0], [0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]] as const) {
    const s = w.support(x + dx, z + dz, y + 0.5);
    if (s.water || Math.abs(s.y - y) > 0.3 || s.solid?.dynamic || s.solid?.bounce) return false;
  }
  for (const s of w.query(x, z, 0.5)) if (s.y1 > y + 0.4 && s.y0 < y + 1.6 && overlaps(s, x, z, 0.55) && !s.thin) return false;
  return true;
}

export function arribada(g: { id: string; nom: string }, p: Point, mira: Point, w: PhysicsWorld): Parada & { mira: Point } {
  const y0 = w.support(p.x, p.z, p.y + 0.6).y;
  for (let r = 1.8; r < 6; r += 0.6)
    for (let k = 0; k < 16; k++) {
      // first from the south, where the camera already looks from
      const a = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (Math.PI / 8);
      const [x, z] = [p.x + Math.sin(a) * r, p.z + Math.cos(a) * r];
      const y = w.support(x, z, y0 + 0.5).y;
      const to = hyp(mira.x - x, mira.z - z) < 0.6 ? p : mira;
      const f = Math.atan2(to.x - x, to.z - z);
      if (Math.abs(y - y0) < 0.6 && ferm(w, x, y, z) && ferm(w, x + Math.cos(f) * 1.1, y, z - Math.sin(f) * 1.1)) return { ...g, x, y, z, yaw: f, out: { x, y, z }, mira: to };
    }
  return { ...g, x: p.x, y: y0, z: p.z, yaw: 0, out: { x: p.x, y: y0, z: p.z }, mira };
}
export const alRepte = (g: Goal, w: PhysicsWorld) => arribada(g, inici(g), g.kind === 'punt' || g.kind === 'corda' ? (g.route[1] ?? g.at) : g.at, w);
