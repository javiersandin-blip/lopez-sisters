/**
 * Karts: arcade driving, help for small hands, rivals, objects and the race itself.
 * No rendering here: the tests run whole races in Node.
 */
import { angleDelta, clamp, damp, hyp } from '../engine/math.ts';
import { makeBody, type Body, type PhysicsWorld } from '../engine/physics.ts';
import type { Road } from '../worlds/roads.ts';
import type { Sis } from './control.ts';

export interface KartCmd {
  /** -1 left .. 1 right */
  steer: number;
  /** -1 brake and reverse .. 1 */
  gas: number;
  /** just pressed / held: hop and drift */
  hop: boolean;
  hold: boolean;
}
export type KartEvent = 'salt' | 'derrapa' | 'turbo' | 'terra' | 'barana' | 'xoc' | 'aigua' | 'truc' | 'rampa' | 'cop';
const GRAVITY = 24;
export const VEL: Record<Sis, number> = { mar: 12.2, mir: 13.8 };
/** Three karts to choose from. gir: how much it turns; forca: how long its turbos last. */
export const MODELS = {
  estel: { nom: 'Estel', diu: 'Va bé per a tot', vel: 1, gir: 1, forca: 1 },
  llamp: { nom: 'Llamp', diu: 'El més ràpid', vel: 1.035, gir: 0.93, forca: 0.85 },
  papallona: { nom: 'Papallona', diu: 'Gira molt i té turbos llargs', vel: 0.975, gir: 1.12, forca: 1.3 },
} as const;
export type Model = keyof typeof MODELS;
/** cursa: against three rivals; copa: the three circuits in a row; crono: alone, against the best ghost */
export type Mode = 'cursa' | 'copa' | 'crono';
export interface Opcions { mode: Mode; nivell: 0 | 1 | 2; voltes: 1 | 2 | 3 | 5; model: Model }
/** seconds of drift for the small and the big turbo */
export const MINI = [0.75, 1.7] as const;

export class Kart {
  readonly body: Body = makeBody(0.62, 1.1);
  yaw = 0;
  /** direction of travel: lags behind the nose while drifting */
  dir = 0;
  v = 0;
  max = 13;
  /** 0..1 how much the kart follows the road by itself */
  assist = 0;
  /** turbos on bends without pressing anything */
  easy = false;
  gir = 1;
  forca = 1;
  /** side of the road that is free, when something is in the way: the help steers there */
  evita: number | null = null;
  /** after a bump nothing else can hit it for a moment */
  tomb = 0;
  /** road it cannot leave during a race */
  road: Road | null = null;
  drift = 0;
  charge = 0;
  boost = 0;
  slow = 0;
  shield = 0;
  magnet = 0;
  trick = 0;
  air = 0;
  /** for the picture */
  steer = 0;
  pitch = 0;
  spin = 0;
  /** distance covered along the road since the start line */
  prog = 0;
  private lastS = -1;
  private hit = 0;
  onEvent: ((e: KartEvent, k: number) => void) | null = null;

  place(x: number, y: number, z: number, yaw: number) {
    const b = this.body;
    b.x = x;
    b.y = y;
    b.z = z;
    b.vx = b.vy = b.vz = 0;
    b.grounded = true;
    b.ground = null;
    this.yaw = this.dir = yaw;
    this.v = this.drift = this.charge = this.boost = this.slow = this.shield = this.magnet = this.trick = this.air = this.steer = this.pitch = this.tomb = 0;
    this.lastS = -1;
  }
  /** Level of the turbo that is being charged: 0, 1 or 2. */
  get level() {
    return this.charge > MINI[1] ? 2 : this.charge > MINI[0] ? 1 : 0;
  }
  turbo(t: number) {
    this.boost = Math.max(this.boost, t * this.forca);
    this.onEvent?.('turbo', t);
  }

  /** Something was in the way: a hop, a turn and a little less speed. k: how much it hurts. */
  trompada(k: number) {
    this.v *= 1 - 0.55 * k;
    this.slow = Math.max(this.slow, 0.6 * k);
    this.drift = this.charge = 0;
    this.body.vy = 4;
    this.body.grounded = false;
    this.tomb = 2;
    this.onEvent?.('cop', k);
  }

  update(w: PhysicsWorld, c: KartCmd, dt: number) {
    const b = this.body;
    this.boost = Math.max(0, this.boost - dt);
    this.slow = Math.max(0, this.slow - dt);
    this.shield = Math.max(0, this.shield - dt);
    this.magnet = Math.max(0, this.magnet - dt);
    this.hit -= dt;
    this.tomb = Math.max(0, this.tomb - dt);

    let st = clamp(c.steer, -1, 1);
    if (this.road && this.assist > 0) {
      const l = this.road.find(b.x, b.z, true, b.y)!;
      const lim = l.hw - 1.4;
      const a = follow(this, this.road, clamp(this.evita ?? l.lat * 0.75, -lim, lim));
      st = clamp(st * (1 - this.assist * 0.25) + a * this.assist * (1 - Math.abs(st) * 0.55), -1, 1);
    }

    // drift: hop, slide and let go. Easy karts charge on any long bend.
    if (b.grounded) {
      if (c.hop && !this.drift) {
        b.vy = 3.4;
        b.grounded = false;
        this.onEvent?.('salt', 1);
      }
      if (c.hold && !this.drift && Math.abs(st) > 0.25 && this.v > 6.5) {
        this.drift = Math.sign(st);
        this.charge = 0;
        this.onEvent?.('derrapa', 1);
      }
      if (this.drift) {
        this.charge += dt * (0.75 + 0.45 * Math.max(0, st * this.drift));
        if (!c.hold || this.v < 4) {
          if (this.level) this.turbo(this.level === 2 ? 1.25 : 0.65);
          this.drift = 0;
          this.charge = 0;
        }
      } else if (this.easy) {
        if (Math.abs(st) > 0.42 && this.v > 6) this.charge += dt * 0.8;
        else {
          if (this.level) this.turbo(0.65);
          this.charge = 0;
        }
      }
    } else if (c.hop && this.air > 0.12 && !this.trick) {
      this.trick = 1;
      this.onEvent?.('truc', 1);
    }

    const wet = b.swimming;
    const off = b.grounded && !wet && b.ground?.tag !== 'pista' && b.ground?.tag !== 'rampa' && !this.road;
    let top = this.max * (wet ? 0.5 : off ? 0.8 : 1) * (this.slow > 0 ? 0.6 : 1);
    if (this.boost > 0) top = this.max * 1.36;
    const want = c.gas >= 0 ? top * c.gas : -4.5;
    const acc = this.boost > 0 ? 34 : want > this.v ? 11 : c.gas < 0 ? 24 : 9;
    if (b.grounded || this.boost > 0 || this.v < 5) this.v += clamp(want - this.v, -acc * dt, acc * dt);

    const grip = clamp(Math.abs(this.v) / 4.5) * Math.sign(this.v || 1);
    const rate = this.drift ? this.drift * (1.55 + 0.95 * st * this.drift) : st * 2.05 * this.gir;
    this.yaw -= rate * grip * (b.grounded ? 1 : 0.35) * dt;
    this.dir += angleDelta(this.dir, this.yaw) * damp(this.drift ? 3.4 : this.road?.def.tema === 'neu' ? 6.5 : 10, dt);
    this.steer += (st - this.steer) * damp(12, dt);

    b.vx = Math.sin(this.dir) * this.v;
    b.vz = Math.cos(this.dir) * this.v;
    if (!b.grounded) b.vy = Math.max(-24, b.vy - GRAVITY * dt);
    const [x0, z0, was, vy] = [b.x, b.z, b.grounded, b.vy];
    const ramp = b.ground?.tag === 'rampa' ? b.ground : null;
    w.step(b, dt);

    // the end of a ramp throws the kart up
    if (ramp && was && this.v > 5) {
      const lz = (b.x - ramp.x) * ramp.sin + (b.z - ramp.z) * ramp.cos;
      if (lz > ramp.hd * 0.7) {
        b.vy = 5.6 + this.v * 0.14;
        b.grounded = false;
        b.ground = null;
        this.onEvent?.('rampa', 1);
      }
    }
    const moved = hyp(b.x - x0, b.z - z0);
    if (Math.abs(this.v) > 3 && moved < Math.abs(this.v) * dt * 0.55) {
      this.v *= 1 - Math.min(0.9, 7 * dt);
      if (this.hit < 0) {
        this.hit = 0.6;
        this.onEvent?.('xoc', 1);
      }
    }
    if (b.grounded) {
      if (this.air > 0.25) {
        this.onEvent?.(b.swimming ? 'aigua' : 'terra', Math.min(1, -vy / 12));
        if (this.trick) this.turbo(0.7);
      }
      this.air = this.trick = 0;
    } else {
      this.air += dt;
      if (this.trick) this.trick += dt;
    }

    if (this.road) this.keep(this.road, dt);
    const h = 0.75;
    const [sx, cz] = [Math.sin(this.yaw) * h, Math.cos(this.yaw) * h];
    const f = b.grounded ? w.support(b.x + sx, b.z + cz, b.y + 0.7).y - w.support(b.x - sx, b.z - cz, b.y + 0.7).y : -b.vy * -0.06;
    this.pitch += (clamp(-Math.atan2(f, h * 2), -0.6, 0.6) - this.pitch) * damp(12, dt);
    this.spin += (this.v * dt) / 0.27;
  }

  /** Soft kerbs: the kart slides along them, it never falls and never stops. */
  private keep(r: Road, dt: number) {
    const b = this.body;
    const l = r.find(b.x, b.z, true, b.y)!;
    const lim = l.hw - 0.5;
    const s = l.s;
    if (Math.abs(l.lat) > lim) {
      const side = Math.sign(l.lat);
      const ex = Math.abs(l.lat) - lim;
      const [tx, tz] = [r.tx[l.i]!, r.tz[l.i]!];
      b.x += tz * side * ex;
      b.z -= tx * side * ex;
      let road = Math.atan2(tx, tz);
      if (Math.cos(road - this.dir) < 0) road += Math.PI;
      // only when heading out: right of the road is a smaller angle
      if (angleDelta(road, this.dir) * side < 0) {
        this.dir += angleDelta(this.dir, road) * damp(16, dt);
        this.yaw += angleDelta(this.yaw, road) * damp(7, dt);
      }
      this.v *= 1 - 0.5 * dt;
      if (this.hit < 0) {
        this.hit = 0.5;
        this.onEvent?.('barana', 1);
      }
    }
    if (b.y < l.y - 0.6) {
      b.y = l.y;
      b.vy = 0;
      b.grounded = true;
    }
    if (this.lastS >= 0) {
      let d = s - this.lastS;
      if (d > r.len / 2) d -= r.len;
      if (d < -r.len / 2) d += r.len;
      this.prog += d;
    }
    this.lastS = s;
  }
}

/** Steering that keeps a kart on a lane of the road. */
export function follow(k: Kart, r: Road, lane: number): number {
  const b = k.body;
  const l = r.find(b.x, b.z, true, b.y)!;
  const to = r.at(l.s + 5 + Math.max(0, k.v) * 0.5, lane);
  return clamp(-angleDelta(k.yaw, Math.atan2(to.x - b.x, to.z - b.z)) * 2.3, -1, 1);
}

// ------------------------------------------------------------------ race
export const OBJECTES = ['turbo', 'bombolla', 'ima', 'ruixat', 'triple', 'estel'] as const;
export type Objecte = (typeof OBJECTES)[number];
/** Something that crosses the road. hit: seconds since somebody ran into it. */
export interface Nosa { s: number; lat: number; amp: number; period: number; ph: number; x: number; y: number; z: number; hit: number }
export interface Corredor {
  /** a sister, or the friend that drives */
  who: string;
  kart: Kart;
  bot: boolean;
  lane: number;
  item: Objecte | null;
  /** turbos left of a triple */
  n: number;
  /** the box is still deciding */
  roll: number;
  think: number;
  place: number;
  done: number;
}
export const vaive = (q: { amp: number; period: number; ph: number }, t: number) => Math.sin((t / q.period) * Math.PI * 2 + q.ph) * q.amp;
export type RaceEvent = 'caixa' | 'llumeta' | 'objecte' | 'ruixat' | 'mullat' | 'protegit' | 'volta' | 'final' | 'trompada';

export class CursaKarts {
  readonly road: Road;
  readonly laps: number;
  readonly list: Corredor[] = [];
  readonly boxes: { x: number; y: number; z: number; t: number }[] = [];
  readonly coins: { x: number; y: number; z: number; got: boolean }[] = [];
  readonly pads: { s: number; lat: number }[];
  readonly nosa: Nosa[];
  readonly nivell: number;
  /** alone against the clock */
  readonly sola: boolean;
  /** seconds of each lap, and the path of the player five times a second: x, y, z */
  readonly voltes: number[] = [];
  readonly rastre: number[] = [];
  readonly sis: Sis;
  t = 0;
  coin = 0;
  finished = false;
  onEvent: ((e: RaceEvent, who: Corredor, k: number, item: Objecte | null) => void) | null = null;
  private readonly w: PhysicsWorld;
  private readonly rand: () => number;
  private readonly pace: number;
  private readonly wait: number;
  private readonly cmd: KartCmd = { steer: 0, gas: 1, hop: false, hold: false };

  /** drivers: the player first. help: 0..2, see ajuda.ts. nivell: 0 easy, 1 normal, 2 hard */
  constructor(w: PhysicsWorld, road: Road, laps: number, sis: Sis, drivers: string[], help: number, rand: () => number = Math.random, o: { nivell?: number; model?: Model } = {}) {
    this.w = w;
    this.road = road;
    this.laps = laps;
    this.sis = sis;
    this.rand = rand;
    const nivell = (this.nivell = o.nivell ?? 1);
    this.sola = drivers.length === 1;
    this.pace = (sis === 'mar' ? 0.93 - help * 0.03 : 1 - help * 0.04) + [-0.07, 0, 0.055][nivell]!;
    // how much a rival that is ahead waits for the player
    this.wait = [-0.2, -0.15, -0.08][nivell]!;
    // the player starts second, the rivals around her
    const grid = [1, 0, 2, 3];
    drivers.forEach((who, i) => {
      const kart = new Kart();
      const g = grid[i % 4]!;
      const s = -3 - g * 2.6;
      const p = road.at(s, g % 2 ? 1.7 : -1.7);
      kart.place(p.x, p.y, p.z, p.yaw);
      kart.prog = s;
      kart.road = road;
      kart.max = VEL[sis];
      if (i === 0) {
        kart.easy = sis === 'mar';
        kart.assist = sis === 'mar' ? 0.85 + help * 0.07 : help * 0.3;
        const m = MODELS[o.model ?? 'estel'];
        kart.max *= m.vel;
        kart.gir = m.gir;
        kart.forca = m.forca;
      }
      this.list.push({ who, kart, bot: i > 0, lane: g % 2 ? 1.7 : -1.7, item: null, n: 0, roll: 0, think: 0, place: g + 1, done: 0 });
    });
    if (this.sola) Object.assign(this.me, { item: 'triple', n: 3 });
    else for (const f of road.def.caixes) for (const lat of [-3, -1, 1, 3]) {
      const p = road.at(f * road.len, lat);
      this.boxes.push({ x: p.x, y: p.y + 0.85, z: p.z, t: 0 });
    }
    this.pads = road.def.turbos.map(([f, lat]) => ({ s: f * road.len, lat }));
    this.nosa = road.def.nosa.map(([f, lat, amp, period], i) => ({ s: f * road.len, lat, amp, period, ph: i * 1.7, x: 0, y: 0, z: 0, hit: 9 }));
    this.mou();
    // sparks in waves between the boxes
    for (let s = 12; s < road.len - 14; s += 2.6) {
      const f = s / road.len;
      if (Math.floor(s / 21) % 2 || road.def.caixes.some((c) => Math.abs(c - f) * road.len < 6)) continue;
      const p = road.at(s, Math.sin(s * 0.09) * (road.half(s) - 1.9));
      this.coins.push({ x: p.x, y: p.y + 0.65, z: p.z, got: false });
    }
  }

  get me() {
    return this.list[0]!;
  }
  lap(c: Corredor) {
    return clamp(Math.floor(c.kart.prog / this.road.len) + 1, 1, this.laps);
  }

  use(c: Corredor) {
    const it = c.item;
    if (!it || c.roll > 0) return;
    if (it !== 'triple' || --c.n <= 0) c.item = null;
    const k = c.kart;
    if (it === 'turbo') k.turbo(1.7);
    else if (it === 'triple') k.turbo(1.15);
    else if (it === 'estel') {
      k.turbo(3.4);
      k.shield = Math.max(k.shield, 4);
    }
    else if (it === 'bombolla') k.shield = 8;
    else if (it === 'ima') k.magnet = 7;
    this.onEvent?.('objecte', c, 0, it);
    if (it !== 'ruixat') return;
    for (const o of this.list) {
      const gap = o.kart.prog - k.prog;
      // it only wets who is in front, and nobody ever wets Martina
      if (o === c || gap < 0 || gap > 20 || (!o.bot && this.sis === 'mar')) continue;
      if (o.kart.shield > 0) {
        o.kart.shield = 0;
        this.onEvent?.('protegit', o, 0, null);
      } else {
        o.kart.slow = o.bot ? 1.5 : 0.7;
        this.onEvent?.('mullat', o, 0, null);
      }
    }
  }

  /** Where the things that cross the road are now. */
  private mou() {
    for (const q of this.nosa) {
      q.lat = vaive(q, this.t);
      const p = this.road.at(q.s, q.lat);
      q.x = p.x;
      q.y = p.y;
      q.z = p.z;
    }
  }
  /** Free side of the road when something is in the way a bit ahead. */
  private lliure(k: Kart, lane: number, far: number): number | null {
    const { road } = this;
    const s = ((k.prog % road.len) + road.len) % road.len;
    for (const q of this.nosa) {
      const d = q.s - s;
      if (d < -0.5 || d > far) continue;
      // where it will be when the kart gets there
      const lat = vaive(q, this.t + d / Math.max(6, k.v));
      if (Math.abs(lane - lat) > 2.3) return null;
      const lim = road.half(q.s) - 1.3;
      return clamp(lat > 0 ? lat - 2.8 : lat + 2.8, -lim, lim);
    }
    return null;
  }

  step(dt: number, player: KartCmd) {
    this.t += dt;
    this.mou();
    for (const q of this.nosa) q.hit += dt;
    const { road, list } = this;
    const me = list[0]!;
    for (const c of list) {
      const k = c.kart;
      let cmd = player;
      if (c.bot || c.done) {
        cmd = this.cmd;
        c.think -= dt;
        if (c.think < 0) {
          c.think = 1.6 + this.rand() * 2.2;
          c.lane = (this.rand() - 0.5) * 2 * (road.half(k.prog + 12) - 1.6);
          if (c.item && !c.done && c.bot) this.use(c);
        }
        const lim = road.half(k.prog) - 1.3;
        cmd.steer = follow(k, road, this.lliure(k, c.lane, 13) ?? clamp(c.lane, -lim, lim));
        cmd.gas = c.done ? 0.6 : 1;
        // rivals wait when they are ahead and hurry when they are behind: always in sight
        if (c.bot) k.max = VEL[this.sis] * (this.pace + clamp((me.kart.prog - k.prog) * 0.012, this.wait, 0.1));
      } else k.evita = k.assist > 0 ? this.lliure(k, road.find(k.body.x, k.body.z, true, k.body.y)!.lat, 15) : null;
      const before = k.prog;
      k.update(this.w, cmd, dt);
      const s = ((k.prog % road.len) + road.len) % road.len;
      if (k.body.grounded) for (const p of this.pads) {
        const d = Math.abs(s - p.s);
        if (d < 1.3 && Math.abs(road.find(k.body.x, k.body.z, true, k.body.y)!.lat - p.lat) < 1.8 && k.boost < 0.7) k.turbo(0.9);
      }
      if (k.tomb <= 0) for (const q of this.nosa) {
        if (hyp(q.x - k.body.x, q.z - k.body.z) > 1.35 || k.body.y - q.y > 1.1 || k.body.y < q.y - 2) continue;
        q.hit = 0;
        k.tomb = 2;
        if (k.shield > 0) {
          if (k.boost <= 0) k.shield = 0;
          this.onEvent?.('protegit', c, 0, null);
        } else {
          // the smallest hands lose almost nothing
          k.trompada(c === me && this.sis === 'mar' ? 0.35 : 1);
          this.onEvent?.('trompada', c, 0, null);
        }
      }
      if (c.roll > 0) c.roll -= dt;
      for (const q of this.boxes) {
        if (q.t > 0 || c.done || Math.abs(q.x - k.body.x) > 1.4 || hyp(q.x - k.body.x, q.z - k.body.z) > 1.35 || Math.abs(q.y - k.body.y) > 2) continue;
        q.t = 4;
        if (!c.item) {
          const r = this.rand();
          // who is behind gets speed more often
          const back = c.place > 2 ? 0.55 : 0.3;
          c.item = c.place === 4 && this.rand() < 0.45 ? 'estel' : r < back ? (this.rand() < 0.35 ? 'triple' : 'turbo') : r < back + 0.2 ? 'bombolla' : r < back + 0.38 && !c.bot ? 'ima' : 'ruixat';
          c.n = c.item === 'triple' ? 3 : 1;
          c.roll = 0.8;
        }
        this.onEvent?.('caixa', c, 0, c.item);
      }
      if (c === me && !c.done && this.t * 5 >= this.rastre.length / 3) this.rastre.push(+k.body.x.toFixed(1), +k.body.y.toFixed(1), +k.body.z.toFixed(1));
      if (!c.done && Math.floor(k.prog / road.len) > Math.floor(before / road.len) && k.prog >= road.len) {
        if (c === me) this.voltes.push(this.t - this.voltes.reduce((a, q) => a + q, 0));
        if (k.prog >= this.laps * road.len) {
          c.done = this.t;
          this.onEvent?.('final', c, c.place, null);
          if (c === me) this.finished = true;
        } else this.onEvent?.('volta', c, this.lap(c), null);
      }
    }
    for (const q of this.boxes) q.t -= dt;
    const b = me.kart.body;
    const pull = me.kart.magnet > 0 ? 7 : this.sis === 'mar' ? 2 : 1.35;
    for (const q of this.coins) {
      if (q.got) continue;
      const d = hyp(q.x - b.x, q.z - b.z);
      if (d > pull || Math.abs(q.y - b.y) > 2.5) continue;
      if (d > 1.1) {
        const v = Math.min(d, 26 * dt) / d;
        q.x += (b.x - q.x) * v;
        q.z += (b.z - q.z) * v;
      } else {
        q.got = true;
        this.coin++;
        this.onEvent?.('llumeta', me, this.coin, null);
      }
    }
    // karts nudge each other, nobody loses speed
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const [p, q] = [list[i]!.kart.body, list[j]!.kart.body];
        const [dx, dz] = [q.x - p.x, q.z - p.z];
        const d = hyp(dx, dz);
        if (d > 1.45 || d < 1e-3 || Math.abs(p.y - q.y) > 1.2) continue;
        const push = ((1.45 - d) / d) * Math.min(1, 10 * dt);
        p.x -= dx * push * 0.4;
        p.z -= dz * push * 0.4;
        q.x += dx * push * 0.6;
        q.z += dz * push * 0.6;
      }
    const order = [...list].sort((a, z) => (a.done && z.done ? a.done - z.done : a.done ? -1 : z.done ? 1 : z.kart.prog - a.kart.prog));
    order.forEach((c, i) => (c.place = i + 1));
  }
}
