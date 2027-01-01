/** The herds and flocks of animalsdades.ts, alive: they wander, get scared, fly away and like to be stroked. */
import * as THREE from 'three';
import { angleDelta, clamp, damp, hyp } from '../engine/math.ts';
import { ANIMALS_SO, NOMS, RAMATS, type Ramat } from './animalsdades.ts';
import type { Action } from './challenges.ts';
import type { Game } from './game.ts';
import { fet, molts } from './viatge.ts';

const O = new THREE.Object3D();
const C = new THREE.Color();
const ALA = new THREE.Matrix4();
const PAPALLONES = ['#ff7fb2', '#ffd83d', '#3fa7e8', '#ffffff', '#ff9a2e', '#c3a2ff'];
const LLUNY = 78;

interface Bestia {
  x: number;
  y: number;
  z: number;
  yaw: number;
  v: number;
  /** where it goes, and how long it rests */
  tx: number;
  tz: number;
  pausa: number;
  /** its own rhythm */
  f: number;
  /** 0 on the ground .. 1 in the air, and the seconds left of flight */
  alt: number;
  vol: number;
  /** happy after being stroked: follows her for a while */
  content: number;
}
interface Grup { d: Ramat; l: Bestia[]; cos: THREE.InstancedMesh; ales: THREE.InstancedMesh | null; viu: boolean }

export class Animals {
  private readonly game: Game;
  private readonly grups: Grup[] = [];
  private tria: { g: Grup; b: Bestia } | null = null;
  private crit = 4;

  constructor(game: Game) {
    this.game = game;
    for (const d of RAMATS) {
      const bona = d.com === 'papallona';
      const cos = molts(game, bona ? 'ales' : d.que, d.n, !!d.colors || bona);
      const vola = d.com === 'pica' || d.com === 'volta';
      const ales = vola ? molts(game, 'ales', d.n, true) : null;
      const pinta = (m: THREE.InstancedMesh) => {
        const l = bona ? PAPALLONES : d.colors;
        if (l) for (let i = 0; i < d.n; i++) m.setColorAt(i, C.set(l[i % l.length]!));
      };
      pinta(cos);
      if (ales) {
        pinta(ales);
        ales.castShadow = false;
        game.scene.add(ales);
      }
      cos.castShadow = d.com !== 'volta' && !bona;
      game.scene.add(cos);
      const l = Array.from({ length: d.n }, (_, i): Bestia => {
        const a = i * 2.4;
        const r = d.r * Math.sqrt((i + 0.6) / d.n);
        const [x, z] = [d.x + Math.sin(a) * r, d.z + Math.cos(a) * r];
        return { x, z, y: this.terra(x, z), yaw: a * 1.7, v: 0, tx: x, tz: z, pausa: 1 + i * 0.9, f: i * 1.37 + d.x, alt: 0, vol: 0, content: 0 };
      });
      this.grups.push({ d, l, cos, ales, viu: true });
    }
  }
  private terra(x: number, z: number) { return this.game.terrain.heightAt(x, z); }

  /** The nearest one that lets itself be touched. */
  action(): Action | null {
    const { body: b } = this.game.me;
    this.tria = null;
    let best = 2;
    for (const g of this.grups) {
      if (!g.viu || !NOMS[g.d.que].boto || g.d.com === 'volta') continue;
      for (const q of g.l) {
        const d = hyp(q.x - b.x, q.z - b.z);
        if (d < best && q.alt < 0.05 && Math.abs(q.y - b.y) < 1.5) {
          best = d;
          this.tria = { g, b: q };
        }
      }
    }
    const t = this.tria;
    return t ? { label: NOMS[t.g.d.que].boto, icon: 'cor', run: () => this.acarona(t.g, t.b) } : null;
  }
  /** The nearest one on the ground, for the heads to turn. */
  aprop(x: number, z: number): { x: number; y: number; z: number } | null {
    let r: Bestia | null = null;
    let best = 5;
    for (const g of this.grups)
      if (g.viu && g.d.com !== 'volta')
        for (const q of g.l) {
          const d = hyp(q.x - x, q.z - z);
          if (d < best) {
            best = d;
            r = q;
          }
        }
    return r;
  }
  private acarona(gr: Grup, q: Bestia) {
    const { game: g } = this;
    const { que, s } = gr.d;
    q.content = 9;
    q.pausa = 1.3;
    q.v = 0;
    g.audio.play(ANIMALS_SO[que]);
    g.fx.burst(q.x, q.y + 1.1 * s, q.z, { n: 14, color: ['#ff7fb2', '#ff5f7a', '#ffffff'], kind: 3, size: 0.26, speed: 1.3, up: 2.6, life: 1.1, gravity: 1.5 });
    g.ui.toast(NOMS[que].frase, 1500);
    const l = g.save.data.tocats;
    if (!l.includes(que)) {
      l.push(que);
      g.regala(3);
      g.save.write();
      g.check();
    }
  }

  update(dt: number, t: number) {
    const { game: g } = this;
    const c = g.cam.cam.position;
    const b = g.me.body;
    const corre = hyp(b.vx, b.vz);
    for (const gr of this.grups) {
      const { d } = gr;
      const lluny = hyp(c.x - d.x, c.z - d.z);
      gr.viu = lluny < (d.com === 'volta' || d.com === 'neda' ? 130 : LLUNY) + d.r;
      gr.cos.visible = gr.viu;
      if (gr.ales) gr.ales.visible = gr.viu;
      if (!gr.viu) continue;
      gr.l.forEach((q, i) => {
        if (d.com === 'volta') this.volta(gr, q, i, t);
        else if (d.com === 'neda') this.neda(gr, q, i, t);
        else if (d.com === 'papallona') this.papallona(gr, q, i, t);
        else this.camina(gr, q, i, dt, t, b, corre);
      });
      fet(gr.cos);
      if (gr.ales) fet(gr.ales);
    }
    O.scale.setScalar(1);
    O.rotation.set(0, 0, 0, 'XYZ');
    // now and then one of them is heard
    if (g.playing && (this.crit -= dt) < 0) {
      this.crit = 5 + Math.random() * 7;
      const l = this.grups.filter((q) => hyp(b.x - q.d.x, b.z - q.d.z) < 26 && ['vaca', 'ovella', 'colom', 'ocell', 'gavina'].includes(q.d.que));
      const q = l[Math.floor(Math.random() * l.length)];
      if (q) g.audio.play(ANIMALS_SO[q.d.que], 0, clamp((q.d.x - b.x) / 24, -0.7, 0.7), 0.3 * (1 - hyp(b.x - q.d.x, b.z - q.d.z) / 28));
    }
  }
  private camina(gr: Grup, q: Bestia, i: number, dt: number, t: number, b: { x: number; y: number; z: number }, corre: number) {
    const { d } = gr;
    const { game: g } = this;
    const dx = b.x - q.x;
    const dz = b.z - q.z;
    const dist = hyp(dx, dz);
    const alPeu = Math.abs(b.y - q.y) < 2.5 && g.playing;
    q.content = Math.max(0, q.content - dt);
    // birds fly away together when somebody runs at them, or comes too near
    if (d.com === 'pica') {
      if (q.vol <= 0 && alPeu && !q.content && (dist < 1.1 || (corre > 3.2 && dist < 3.8))) {
        gr.l.forEach((o, k) => o.vol <= 0 && !o.content && (o.vol = 6 + k * 0.25));
        g.audio.play('ales', 0, 0, 0.8);
        g.fx.burst(q.x, q.y + 0.6, q.z, { n: 10, color: ['#ffffff', '#e6ebf2'], size: 0.14, speed: 2, up: 2.4, life: 1.1, gravity: 1.6 });
      }
      if (q.vol > 0 || q.alt > 0.01) {
        q.vol -= dt;
        q.alt += ((q.vol > 0.9 ? 1 : 0) - q.alt) * damp(q.vol > 0.9 ? 1.6 : 2.2, dt);
        if (q.vol < 0 && q.alt < 0.03) q.alt = 0;
        const a = t * 1.5 + i * 0.55 + d.x;
        const r = 3.5 + d.r * 0.6 + (i % 3);
        const [x, z] = [d.x + Math.sin(a) * r, d.z + Math.cos(a) * r];
        const k = damp(2.2, dt);
        const [ox, oz] = [q.x, q.z];
        if (q.vol > 0.9) {
          q.x += (x - q.x) * k;
          q.z += (z - q.z) * k;
        } else {
          q.x += (q.tx - q.x) * k;
          q.z += (q.tz - q.z) * k;
        }
        if (hyp(q.x - ox, q.z - oz) > 0.002) q.yaw += angleDelta(q.yaw, Math.atan2(q.x - ox, q.z - oz)) * damp(8, dt);
        q.y = this.terra(q.x, q.z);
        const alt = q.alt * (4.6 + (i % 4) * 0.8);
        this.posa(gr, i, q.x, q.y + alt, q.z, q.yaw, -0.25 * q.alt, 0, d.s);
        this.ala(gr, i, q.alt > 0.04 ? Math.sin(t * 24 + i) : -2);
        return;
      }
    }
    const fuig = d.com === 'salta' && alPeu && !q.content && corre > 4.5 && dist < 4;
    const segueix = q.content > 0 && q.content < 7.8 && dist > 1.9 && dist < 9 && d.com !== 'pica';
    const mira = alPeu && dist < 2.4 && !fuig && !segueix;
    const vmax = ({ vaca: 0.7, ovella: 0.9, conill: 2.6, erico: 0.8, isard: 1.2, marmota: 1, tortuga: 0.35, cranc: 1.5 } as Record<string, number>)[d.que] ?? 0.8;
    if (fuig) {
      const a = Math.atan2(-dx, -dz);
      q.tx = d.x + Math.sin(a) * d.r;
      q.tz = d.z + Math.cos(a) * d.r;
      q.pausa = 0;
    } else if (segueix) {
      q.tx = b.x - (dx / dist) * 1.6;
      q.tz = b.z - (dz / dist) * 1.6;
      q.pausa = 0;
    }
    q.pausa -= dt;
    const fx = q.tx - q.x;
    const fz = q.tz - q.z;
    const falta = hyp(fx, fz);
    let v = 0;
    if (!mira && q.pausa < 0) {
      if (falta < 0.25) {
        // another corner of its meadow
        q.pausa = 1.5 + ((q.f * 7.3 + t) % 1) * 5;
        const a = (q.f * 12.9 + t * 3.7) % 6.283;
        const r = d.r * Math.sqrt((q.f * 5.1 + t * 1.3) % 1);
        q.tx = d.x + Math.sin(a) * r;
        q.tz = d.z + Math.cos(a) * r;
      } else v = vmax * (fuig || segueix ? 2.1 : 1);
    }
    q.v += (v - q.v) * damp(5, dt);
    const costat = d.com === 'costat' ? Math.PI / 2 : 0;
    const vol = mira ? Math.atan2(dx, dz) : v ? Math.atan2(fx, fz) + costat : q.yaw;
    q.yaw += angleDelta(q.yaw, vol) * damp(d.que === 'vaca' ? 2.5 : 6, dt);
    if (q.v > 0.03 && falta > 0.01) {
      const x = q.x + (fx / falta) * q.v * dt;
      const z = q.z + (fz / falta) * q.v * dt;
      const h = this.terra(x, z);
      if (h < 0.35 || Math.abs(h - q.y) > 0.5 || g.world.blocked(x, h + 0.5 * d.s + 0.2, z, 0.3)) {
        q.tx = q.x;
        q.tz = q.z;
        q.pausa = 0.6;
      } else {
        q.x = x;
        q.z = z;
      }
    }
    q.y = this.terra(q.x, q.z);
    const pas = clamp(q.v / vmax);
    const ritme = t * (d.que === 'vaca' ? 5 : 9) + q.f;
    let puja = Math.abs(Math.sin(ritme)) * 0.03 * pas;
    let roll = Math.sin(ritme) * 0.045 * pas;
    let cap = 0;
    if (d.com === 'salta') {
      puja = Math.abs(Math.sin(ritme * 0.75)) * 0.26 * pas;
      cap = -Math.cos(ritme * 0.75) * 0.25 * pas;
      roll = 0;
    } else if (d.com === 'pica' && pas < 0.2 && !mira) cap = Math.max(0, Math.sin(t * 5 + q.f * 3)) * (Math.sin(t * 0.9 + q.f) > 0 ? 0.5 : 0);
    else if (d.com === 'pasta' && pas < 0.2 && !mira && d.que !== 'marmota') cap = Math.max(0, Math.sin(t * 0.7 + q.f)) * 0.07;
    if (q.content > 7.6) puja += Math.abs(Math.sin(t * 11)) * 0.22;
    this.posa(gr, i, q.x, q.y + puja, q.z, q.yaw, cap, roll, d.s);
    this.ala(gr, i, -2);
  }
  /** Writes the place of one of them. */
  private posa(gr: Grup, i: number, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, s: number) {
    O.position.set(x, y, z);
    O.rotation.set(pitch, yaw, roll, 'YXZ');
    O.scale.setScalar(s);
    O.updateMatrix();
    gr.cos.setMatrixAt(i, O.matrix);
  }
  /** Wings over the body that has just been written: k from -1 down to 1 up, less than that folded away. */
  private ala(gr: Grup, i: number, k: number) {
    if (!gr.ales) return;
    const gran = gr.d.que === 'ocell' ? 1 : 1.9;
    if (k < -1.5) ALA.makeScale(0.0001, 0.0001, 0.0001);
    else {
      // the model has its wings raised: a negative height turns them down
      const e = k * 1.1;
      ALA.makeScale(gran, gran * (Math.abs(e) < 0.08 ? 0.08 : e), gran);
      ALA.setPosition(0, (gr.d.que === 'ocell' ? 0.16 : 0.42) - 0.15 * gran * e, 0);
    }
    gr.ales.setMatrixAt(i, ALA.premultiply(O.matrix));
  }
  private volta(gr: Grup, q: Bestia, i: number, t: number) {
    const { d } = gr;
    const w = 7 / d.r;
    const a = t * w * 0.62 + i * 0.42 + d.x;
    const r = d.r + Math.sin(t * 0.3 + i) * 2;
    const y = d.y! + Math.sin(t * 0.5 + i * 1.3) * 1.4 + i * 0.3;
    q.x = d.x + Math.sin(a) * r;
    q.z = d.z + Math.cos(a) * r;
    this.posa(gr, i, q.x, y, q.z, a + Math.PI / 2, -0.1, -0.28, d.s);
    // a few beats and a long glide
    const u = (t * 0.45 + i * 0.37) % 1;
    this.ala(gr, i, u < 0.55 || d.que === 'ocell' ? Math.sin(t * (d.que === 'gavina' ? 9 : 17) + i) : 0.3);
  }
  private neda(gr: Grup, q: Bestia, i: number, t: number) {
    const { d } = gr;
    const a = t * 0.34 + i * 0.3 + d.x;
    const f = t * 1.5 + i * 0.8;
    const y = Math.sin(f) * 1.5 - 0.7;
    const abans = q.y;
    q.x = d.x + Math.sin(a) * (d.r + i);
    q.z = d.z + Math.cos(a) * (d.r + i) * 0.55;
    q.y = y;
    this.posa(gr, i, q.x, y, q.z, a + Math.PI / 2, -Math.cos(f) * 0.8, 0, d.s);
    if (abans > 0 !== y > 0) this.game.fx.burst(q.x, 0.1, q.z, { n: 9, color: ['#ffffff', '#c9f2ff'], speed: 2, up: 3, size: 0.3, life: 0.6, gravity: 8 });
  }
  private papallona(gr: Grup, q: Bestia, i: number, t: number) {
    const { d } = gr;
    const u = t * 0.32 + q.f;
    const x = d.x + Math.sin(u * 1.1 + i) * d.r * 0.8 + Math.sin(u * 3.7) * 0.9;
    const z = d.z + Math.cos(u * 0.9 + i * 2) * d.r * 0.8 + Math.cos(u * 4.3) * 0.9;
    const dx = x - q.x;
    const dz = z - q.z;
    if (hyp(dx, dz) > 0.001) q.yaw = Math.atan2(dx, dz);
    q.x = x;
    q.z = z;
    O.position.set(x, this.terra(x, z) + d.y! + Math.sin(t * 2.6 + i) * 0.45, z);
    O.rotation.set(-0.3, q.yaw, 0, 'YXZ');
    const k = Math.sin(t * 15 + i * 2);
    O.scale.set(0.62 * (0.55 + 0.45 * Math.abs(Math.cos(t * 7.5 + i))), 0.9 * (0.3 + 0.9 * Math.abs(k)), 1.5);
    O.updateMatrix();
    gr.cos.setMatrixAt(i, O.matrix);
  }
}
