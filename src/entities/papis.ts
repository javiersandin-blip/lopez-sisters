/**
 * The family drops by from time to time: Papa and Mama, uncle and aunt, alone or together.
 * Rules and movement only, without a scene, so that they can be tested. What they say is in visites.ts.
 *
 * On the way: they come waving, a hug, and a game. Papa: "you can't catch me", three touches. Mama: "red light, green light".
 * Both together: a snack that gives strength. At home (Llivia, l'Ametlla) they wait for the girls with a hug.
 * The grandparents wait in Bigues i Riells. Grandpa hides a treasure: cold, warm, hot. Grandma: clap, that is, jump, when she says so.
 * Uncle: "now I catch you", run until he is tired. Aunt: "jump when I say so", five times. Both together: a photo.
 */
import { hyp } from '../engine/math.ts';
import type { Body, PhysicsWorld } from '../engine/physics.ts';
import type { Permis } from './mascotes.ts';
import { cami, Caminant, FAN, pla, turn } from './caminant.ts';

export type Qui = 'pap' | 'mam' | 'tio' | 'tia' | 'avi' | 'iai';
export type Familia = 'papis' | 'tiets' | 'avis';
export type Visita = 'ell' | 'ella' | 'tots';
const VISITES: readonly Visita[] = ['ell', 'ella', 'tots'];
export type Gest = 'normal' | 'saluda' | 'abraca' | 'compta' | 'mira' | 'riu' | 'festa';
type Estat = 'fora' | 'arriba' | 'espera' | 'abraca' | 'segueix' | 'atrapa' | 'paret' | 'empaita' | 'salta' | 'busca' | 'berenar' | 'final' | 'casa' | 'adeu';
export type FetPapis = 'arriba' | 'casa' | 'crida' | 'abraca' | 'amic' | 'comença' | 'pillat' | 'un' | 'dos' | 'tres' | 'mira' | 'vista' | 'tocada' | 'pessigolles' | 'cansat' | 'ara' | 'salt' | 'fred' | 'tebi' | 'calent' | 'berenar' | 'premi' | 'adeu' | 'puf';
export interface Llar { x: number; y: number; z: number; yaw: number; dins: boolean }

/** seconds between visits */
const espera = () => 150 + Math.random() * 90;
export const TOCS = 3;
export const SALTS = 5;
/** seconds that the uncle runs before he is tired */
const CANSAT = 22;
/** and he also stops after this many tickles */
const COPS = 5;
/** metres to the hidden treasure: on top of it, hot, warm */
export const TRESOR = [1.3, 3.6, 7] as const;
const PARELLA: Record<Familia, readonly [Qui, Qui]> = { papis: ['pap', 'mam'], tiets: ['tio', 'tia'], avis: ['avi', 'iai'] };

export class Papi extends Caminant {
  readonly qui: Qui;
  gest: Gest = 'normal';
  // what the picture of a person needs (see Cos in sister.ts)
  readonly t = { speed: 5.2 };
  readonly floating = false;
  readonly pounding = 0;
  readonly hook = null;
  readonly jumps = 0;
  constructor(qui: Qui) {
    super(0.26, 1.6, 5.2);
    this.qui = qui;
  }
}

export class Papis {
  readonly familia: Familia;
  readonly ell: Papi;
  readonly ella: Papi;
  qui: Visita = 'ell';
  /** who comes next */
  torn = Math.floor(Math.random() * 3);
  estat: Estat = 'fora';
  t = 0;
  wait = 100;
  /** touches of Papa, or times that Mama saw somebody move */
  n = 0;
  private llars: readonly Llar[] = [];
  private readonly vistes = new Set<number>();
  private llar = -1;
  private pausa = 0;
  private pas = 0;
  private dir = 0;
  private pensa = 0;
  private far = 0;
  private still = 0;
  private beat = 0;
  private abans = false;
  private readonly spot = { x: 0, z: 0 };
  onFet: ((f: FetPapis, p: Papi) => void) | null = null;

  constructor(llars: readonly Llar[] = [], familia: Familia = 'papis') {
    this.llars = llars;
    this.familia = familia;
    this.ell = new Papi(PARELLA[familia][0]);
    this.ella = new Papi(PARELLA[familia][1]);
    // the couples do not come one after the other
    if (familia === 'tiets') this.wait = 40;
    if (familia === 'avis') this.wait = 190;
  }
  get aqui() { return this.estat !== 'fora'; }
  /** the one who leads, and the other one when they come together */
  get a() { return this.qui === 'ella' ? this.ella : this.ell; }
  get b() { return this.qui === 'tots' ? this.ella : null; }
  /** Mama is looking: nobody moves */
  get mirant() { return this.estat === 'paret' && this.pas === 2; }
  get jugant() { return this.estat === 'atrapa' || this.estat === 'paret' || this.estat === 'empaita' || this.estat === 'salta' || this.estat === 'busca'; }
  /** where the treasure of grandpa is, while they look for it */
  get tresor() { return this.estat === 'busca' ? this.spot : null; }
  private set(e: Estat) {
    this.estat = e;
    this.t = this.beat = 0;
  }
  private fet(f: FetPapis, p = this.a) {
    this.onFet?.(f, p);
  }
  private gest(g: Gest) {
    this.a.gest = g;
    if (this.b) this.b.gest = g;
  }
  treu(puf = true) {
    if (!this.aqui) return;
    // nobody said hello yet: they will be at home next time too
    if (!this.abans && this.llar >= 0) this.vistes.delete(this.llar);
    if (puf) {
      this.fet('puf');
      if (this.b) this.fet('puf', this.b);
    }
    this.set('fora');
    this.wait = espera();
  }

  pot(me: Body): 'abraca' | 'juga' | null {
    if (this.estat !== 'espera' && this.estat !== 'segueix' && this.estat !== 'casa') return null;
    if (this.estat === 'casa' && this.t < 4) return null;
    const d = Math.min(this.lluny(this.a, me), this.b ? this.lluny(this.b, me) : 99);
    if (d > 2.2 || Math.abs(this.a.body.y - me.y) > 1.2) return null;
    return this.estat === 'segueix' ? 'juga' : 'abraca';
  }
  abraca() {
    this.set('abraca');
    this.fet('abraca');
  }
  juga(w: PhysicsWorld, me: Body, yaw: number) {
    this.n = 0;
    this.pas = 0;
    this.far = 0;
    if (this.familia === 'avis' && this.qui === 'ell') {
      // somewhere that can be reached walking, neither close nor far
      let best = { a: yaw, l: 0 };
      for (let i = 0; i < 5 && best.l < 8; i++) {
        const q = cami(w, me.x, me.y, me.z, 8 + Math.random() * 5);
        if (q.l > best.l) best = q;
      }
      this.spot.x = me.x + Math.sin(best.a) * Math.max(2, best.l - 0.3);
      this.spot.z = me.z + Math.cos(best.a) * Math.max(2, best.l - 0.3);
      this.pas = -1;
      this.set('busca');
    } else if (this.familia !== 'papis') {
      this.pausa = this.qui === 'ell' ? 2.2 : 1.8;
      this.set(this.qui === 'ell' ? 'empaita' : 'salta');
    } else if (this.qui === 'ell') {
      this.pausa = 0.6;
      this.pensa = 0;
      this.set('atrapa');
    } else {
      // Mama walks to the end of the longest straight in front
      let best = 0;
      let dir = yaw;
      for (const k of FAN) {
        const l = pla(w, me.x, me.y, me.z, yaw + k, 11);
        if (l > best + 0.6) {
          best = l;
          dir = yaw + k;
        }
        if (best >= 9) break;
      }
      this.dir = dir;
      this.spot.x = me.x + Math.sin(dir) * Math.max(1.5, best - 0.4);
      this.spot.z = me.z + Math.cos(dir) * Math.max(1.5, best - 0.4);
      this.set('paret');
    }
    this.fet('comença');
  }
  private lluny(p: Papi, me: Body) {
    return hyp(me.x - p.body.x, me.z - p.body.z);
  }

  update(dt: number, w: PhysicsWorld, me: Body, yaw: number, permis: Permis, pressa = 1) {
    if (permis === 'no') return this.treu();
    if (this.estat === 'fora') {
      if (permis !== 'si') return;
      this.qui = VISITES[this.torn]!;
      this.wait -= dt;
      if (!me.grounded || me.swimming) return;
      const i = this.llars.findIndex((q, k) => !this.vistes.has(k) && Math.abs(me.y - q.y) < 3 && hyp(me.x - q.x, me.z - q.z) < (q.dins ? 7.5 : 13));
      if (i >= 0) this.aCasa(w, i);
      else if (this.wait < 0) this.arriba(w, me);
      return;
    }
    const { a, b } = this;
    this.t += dt;
    if (permis === 'pausa' && this.estat !== 'abraca') {
      this.t -= dt;
      for (const p of [a, b]) if (p) { p.stop(dt); p.fall(w, dt); }
      return;
    }
    if (this.estat !== 'atrapa' && this.estat !== 'empaita') a.fast = 6.4;
    this.still = hyp(me.vx, me.vz) < 0.5 && me.grounded ? this.still + dt : 0;
    const d = this.lluny(a, me);
    let along = true;
    switch (this.estat) {
      case 'arriba':
        this.gest('saluda');
        if (a.go(w, me.x, me.z, dt, 1.7) < 1.9) {
          this.set('espera');
          this.fet('crida');
        } else if (this.t > 12) this.marxa(w, me);
        break;
      case 'espera':
        this.gest(this.t < 4 || this.t % 6 < 2 ? 'saluda' : 'normal');
        if (d > 3.8) a.go(w, me.x, me.z, dt, 1.6);
        else {
          a.stop(dt);
          a.face(me.x, me.z, dt);
        }
        if (this.t > 35) this.marxa(w, me);
        break;
      case 'casa':
        along = false;
        this.gest(this.t % 7 < 2.5 && d < 9 ? 'saluda' : 'normal');
        for (const p of [a, b]) if (p) {
          p.stop(dt);
          if (this.lluny(p, me) < 7) p.face(me.x, me.z, dt);
        }
        if (d > 26) this.treu(false);
        break;
      case 'abraca':
        this.gest('abraca');
        for (const p of [a, b]) if (p) {
          if (this.lluny(p, me) > 0.85) p.go(w, me.x, me.z, dt, 0.8);
          else p.stop(dt);
          p.face(me.x, me.z, dt);
        }
        if (b) {
          // side by side, not one inside the other
          const gap = this.lluny(b, a.body);
          if (gap < 0.85) {
            const k = ((0.85 - gap) * Math.min(1, dt * 8)) / Math.max(gap, 0.05);
            b.body.x += (b.body.x - a.body.x || 0.05) * k;
            b.body.z += (b.body.z - a.body.z) * k;
          }
        }
        along = false;
        if (this.t > 2.6) {
          const casa = this.llar >= 0;
          if (casa && this.abans) this.set('casa');
          else if (this.qui === 'tots') {
            this.set('berenar');
            this.fet('berenar');
          } else {
            this.set('segueix');
            this.fet('amic');
          }
          this.abans = true;
        }
        break;
      case 'segueix': {
        this.gest('normal');
        const x = me.x - Math.sin(yaw) * 1.2 + Math.cos(yaw) * 1.1;
        const z = me.z - Math.cos(yaw) * 1.2 - Math.sin(yaw) * 1.1;
        if (this.still > 0.3 && d < 2.1) {
          a.stop(dt);
          a.face(me.x, me.z, dt);
        } else a.go(w, x, z, dt, 0.4);
        if (this.t > 45) this.marxa(w, me);
        break;
      }
      case 'atrapa':
        this.fuig(dt, w, me, d, pressa);
        break;
      case 'paret':
        this.paret(dt, w, me, d);
        break;
      case 'empaita':
        this.empaita(dt, w, me, d, pressa);
        break;
      case 'salta':
        this.salta(dt, w, me, d);
        break;
      case 'busca':
        this.busca(dt, w, me, d);
        break;
      case 'berenar':
        along = false;
        this.gest('riu');
        for (const p of [a, b]) if (p) {
          p.stop(dt);
          p.face(me.x, me.z, dt);
        }
        if (this.t > 2.4) {
          this.set('final');
          this.fet('premi');
        }
        break;
      case 'final':
        along = false;
        this.gest('festa');
        for (const p of [a, b]) if (p) {
          p.stop(dt);
          p.face(me.x, me.z, dt);
        }
        if (this.t > 3) {
          if (this.llar >= 0) this.set('casa');
          else this.marxa(w, me);
        }
        break;
      case 'adeu':
        this.gest(this.t < 1.4 ? 'saluda' : 'normal');
        if (this.t < 1.4) {
          a.stop(dt);
          a.face(me.x, me.z, dt);
        } else a.go(w, this.spot.x, this.spot.z, dt, 0.2);
        if (this.t > 3.6) return this.treu();
        break;
    }
    a.fall(w, dt);
    if (b) {
      // the other one walks beside
      if (along) {
        const x = a.body.x + Math.cos(a.yaw) * 1.05;
        const z = a.body.z - Math.sin(a.yaw) * 1.05;
        if (b.go(w, x, z, dt, 0.25) < 0.4) b.yaw += turn(b.yaw, a.yaw) * Math.min(1, dt * 8);
      }
      b.fall(w, dt);
      if (this.lluny(b, a.body) > 7) b.place(w, a.body.x, a.body.y + 0.6, a.body.z, a.yaw);
    }
    this.junts(w, me, dt, d);
  }

  /** Papa runs away, never faster than her. If it takes long he lets her win. */
  private fuig(dt: number, w: PhysicsWorld, me: Body, d: number, pressa: number) {
    const a = this.a;
    this.pausa -= dt;
    if (this.pausa > 0) {
      a.gest = 'riu';
      a.stop(dt);
      a.face(me.x, me.z, dt);
      return;
    }
    a.gest = 'normal';
    const tired = this.t > 28;
    if (d < 1.15 && Math.abs(me.y - a.body.y) < 1.3) {
      this.n++;
      this.pensa = 0;
      this.pausa = 1.5;
      if (this.n >= TOCS) {
        this.set('final');
        this.fet('premi');
      } else this.fet('pillat');
      return;
    }
    if ((this.pensa -= dt) < 0) {
      this.pensa = 0.45;
      const away = Math.atan2(a.body.x - me.x, a.body.z - me.z);
      let best = -99;
      for (const k of FAN) {
        const l = pla(w, a.body.x, a.body.y, a.body.z, away + k, 6);
        const s = l + Math.cos(k) * 2.4 + (Math.abs(turn(this.dir, away + k)) < 0.5 ? 0.6 : 0);
        if (s > best) {
          best = s;
          this.dir = away + k;
        }
      }
    }
    a.fast = (tired ? 0.45 : d < 2.5 ? 0.8 : 0.68) * pressa;
    if (d > 9) a.stop(dt); // waits, looking back
    else a.go(w, a.body.x + Math.sin(this.dir) * 3, a.body.z + Math.cos(this.dir) * 3, dt, 0.1);
    if (this.t > 60) {
      this.set('final');
      this.fet('premi');
    }
  }

  /** Uncle runs after her, a little slower than she can run. If he gets her: tickles, and off she goes again. */
  private empaita(dt: number, w: PhysicsWorld, me: Body, d: number, pressa: number) {
    const a = this.a;
    if (this.pausa > 0) {
      this.pausa -= dt;
      this.t -= dt;
      a.gest = 'riu';
      a.stop(dt);
      a.face(me.x, me.z, dt);
      return;
    }
    a.gest = 'normal';
    if (this.t > CANSAT || (this.n >= COPS && this.t > 0)) {
      this.fet('cansat');
      this.set('final');
      this.fet('premi');
      return;
    }
    if (d < 1 && Math.abs(me.y - a.body.y) < 1.1) {
      this.n++;
      this.pausa = 2.4;
      this.fet('pessigolles');
      return;
    }
    a.fast = (d > 7 ? 0.95 : 0.74) * pressa;
    a.go(w, me.x, me.z, dt, 0.3);
  }

  /** Grandpa walks beside her and says cold, warm or hot. If it takes long he goes there himself. */
  private busca(dt: number, w: PhysicsWorld, me: Body, d: number) {
    const a = this.a;
    const m = hyp(me.x - this.spot.x, me.z - this.spot.z);
    this.beat -= dt;
    a.gest = m < TRESOR[1] ? 'festa' : 'normal';
    if (this.t > 30) a.go(w, this.spot.x, this.spot.z, dt, 1);
    else if (d > 2.4) a.go(w, me.x, me.z, dt, 1.8);
    else {
      a.stop(dt);
      a.face(me.x, me.z, dt);
    }
    if (m < TRESOR[0] && this.t > 0.6) {
      this.set('final');
      this.fet('premi');
      return;
    }
    const k = m < TRESOR[1] ? 2 : m < TRESOR[2] ? 1 : 0;
    if (this.beat < 0 && (k !== this.pas || this.beat < -3)) {
      this.pas = k;
      this.beat = 1.1;
      this.fet((['fred', 'tebi', 'calent'] as const)[k]!);
    }
    if (this.t > 75 || m > 32) this.marxa(w, me);
  }

  /** Jump when the aunt says so. There is no way to lose: a missed one comes again. */
  private salta(dt: number, w: PhysicsWorld, me: Body, d: number) {
    const a = this.a;
    this.beat += dt;
    if (d > 3.4) a.go(w, me.x, me.z, dt, 2);
    else {
      a.stop(dt);
      a.face(me.x, me.z, dt);
    }
    if (this.pas === 0) {
      a.gest = this.n && this.beat < 0.7 ? 'festa' : 'normal';
      if (this.beat > this.pausa) {
        this.pas = 1;
        this.beat = 0;
        this.fet('ara');
      }
      return;
    }
    a.gest = 'festa';
    const salta = !me.grounded && me.vy > 1.5;
    if (salta || this.beat > 2) {
      this.pas = 0;
      this.beat = 0;
      this.pausa = 1.1 + Math.random() * 1.1;
      if (salta) {
        this.n++;
        this.fet('salt');
        if (this.n >= SALTS) {
          this.set('final');
          this.fet('premi');
        }
      }
    }
    if (this.t > 70) this.marxa(w, me);
  }

  /** One, two, three, the wall! Move while she counts, still while she looks. */
  private paret(dt: number, w: PhysicsWorld, me: Body, d: number) {
    const a = this.a;
    this.beat += dt;
    if (this.pas === 0) {
      a.gest = 'normal';
      if (a.go(w, this.spot.x, this.spot.z, dt, 0.3) < 0.5 || this.beat > 5) {
        this.pas = 1;
        this.beat = 0;
        this.pausa = 2.1;
        this.pensa = 0;
      }
      return;
    }
    a.stop(dt);
    if (this.pas === 1) {
      a.gest = 'compta';
      a.yaw += turn(a.yaw, this.dir) * Math.min(1, dt * 8);
      const k = Math.min(3, 1 + Math.floor((this.beat / this.pausa) * 3));
      if (k > this.pensa) {
        this.pensa = k;
        this.fet((['un', 'dos', 'tres'] as const)[k - 1]!);
      }
      if (this.beat > this.pausa) {
        this.pas = 2;
        this.beat = 0;
        this.fet('mira');
      }
    } else {
      a.gest = this.beat > 0.7 && this.abans ? 'riu' : 'mira';
      a.yaw += turn(a.yaw, Math.atan2(me.x - a.body.x, me.z - a.body.z)) * Math.min(1, dt * 14);
      // half a second to stop
      if (this.beat > 0.55 && hyp(me.vx, me.vz) > 0.9 && !this.vist) {
        this.vist = true;
        this.n++;
        this.fet('vista');
      }
      if (this.beat > 1.7) {
        this.pas = 1;
        this.beat = 0;
        this.pensa = 0;
        this.vist = false;
        this.pausa = 1.5 + Math.random() * 1.3;
      }
    }
    if (d < 1.4 && Math.abs(me.y - a.body.y) < 1.3 && !this.vist) {
      this.vist = false;
      this.fet('tocada');
      this.set('final');
      this.fet('premi');
    } else if (this.t > 70) this.marxa(w, me);
  }
  private vist = false;

  private marxa(w: PhysicsWorld, me: Body) {
    const b = this.a.body;
    const out = Math.atan2(b.x - me.x, b.z - me.z);
    let best = 0;
    let dir = out;
    for (const k of FAN) {
      const l = pla(w, b.x, b.y, b.z, out + k, 9);
      if (l > best + 0.01) {
        best = l;
        dir = out + k;
      }
      if (best > 6) break;
    }
    this.spot.x = b.x + Math.sin(dir) * best;
    this.spot.z = b.z + Math.cos(dir) * best;
    this.set('adeu');
    this.fet('adeu');
  }
  private comença() {
    this.n = this.far = this.still = 0;
    this.vist = this.abans = false;
    this.ell.fast = this.ella.fast = 5.2;
  }
  private arriba(w: PhysicsWorld, me: Body) {
    this.wait = 0.5;
    const { a, l } = cami(w, me.x, me.y, me.z, 9);
    if (l < 5) return;
    this.comença();
    this.llar = -1;
    this.a.place(w, me.x + Math.sin(a) * l, me.y + 3, me.z + Math.cos(a) * l, a + Math.PI);
    this.b?.place(w, this.a.body.x, this.a.body.y + 0.6, this.a.body.z, a + Math.PI);
    this.torn = (VISITES.indexOf(this.qui) + 1) % 3;
    this.set('arriba');
    this.fet('arriba');
  }
  private aCasa(w: PhysicsWorld, i: number) {
    const q = this.llars[i]!;
    this.vistes.add(i);
    this.comença();
    this.llar = i;
    this.qui = 'tots';
    this.ell.place(w, q.x, q.y + 0.6, q.z, q.yaw);
    this.ella.place(w, q.x + Math.cos(q.yaw) * 1.05, q.y + 0.6, q.z - Math.sin(q.yaw) * 1.05, q.yaw);
    this.set('casa');
    this.t = 4;
    this.fet('casa');
  }
  /** Left behind by a jump or a trip through the air: they appear beside her, or go home. */
  private junts(w: PhysicsWorld, me: Body, dt: number, d: number) {
    if (this.estat === 'adeu' || this.estat === 'casa' || this.estat === 'final' || this.estat === 'fora') return;
    const lim = this.estat === 'empaita' ? 16 : this.jugant ? 24 : 13;
    this.far = d > lim || ((!this.jugant || this.estat === 'empaita') && Math.abs(me.y - this.a.body.y) > 2.4) || this.a.body.swimming ? this.far + dt : 0;
    if (this.far < 2) return;
    if (this.estat === 'empaita') {
      // up a roof or into the water: she got away
      this.fet('cansat');
      this.set('final');
      this.fet('premi');
      return;
    }
    if (this.jugant || !me.grounded || me.swimming) {
      if (this.far > 6 || this.jugant) this.treu();
      return;
    }
    const { a, l } = cami(w, me.x, me.y, me.z, 1.8);
    if (l < 1.8) return;
    this.fet('puf');
    this.a.place(w, me.x + Math.sin(a) * 1.8, me.y + 0.7, me.z + Math.cos(a) * 1.8, a + Math.PI);
    this.fet('puf');
    this.far = 0;
  }
}
