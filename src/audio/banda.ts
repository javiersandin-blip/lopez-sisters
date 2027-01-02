/** Plays the songs of musica.ts with small instruments calculated on the iPad itself: each one is baked once and then only replayed. */
import { aOctava, FORMA, llegeix, RITMES, sota, type Canco, type Instrument, type Perc } from './musica.ts';

const SR = 32000;
/** every sample serves the notes around it */
const PAS = 5;
const TAU = Math.PI * 2;
/** loudness and place of each part */
const VOL: Record<Instrument, number> = { ukulele: 0.5, pizzicato: 0.62, marimba: 0.72, campanetes: 0.42, steel: 0.52, xiulet: 0.4, flauta: 0.44, clarinet: 0.36, acordio: 0.3, piano: 0.55, trompeta: 0.34, baix: 0.85, tuba: 0.7 };
/** sounds that last as long as the note, instead of fading by themselves */
const SOSTE = new Set<Instrument>(['xiulet', 'flauta', 'clarinet', 'acordio', 'trompeta', 'tuba']);

/** One note of an instrument, from -1 to 1. No randomness that matters: the same each time. */
export function cou(v: Instrument, midi: number): Float32Array<ArrayBuffer> {
  const f = 440 * 2 ** ((midi - 69) / 12);
  const len = { ukulele: 0.9, pizzicato: 0.5, marimba: 0.8, campanetes: 1.3, steel: 1, xiulet: 1.5, flauta: 1.5, clarinet: 1.5, acordio: 1.5, piano: 1.4, trompeta: 1.5, baix: 0.8, tuba: 1 }[v];
  const n = Math.floor(len * SR);
  const d = new Float32Array(n);
  let llavor = midi * 7919 + 13;
  const rnd = () => ((llavor = (llavor * 16807) % 2147483647) / 2147483647) * 2 - 1;
  if (v === 'ukulele' || v === 'pizzicato' || v === 'baix') {
    // a string: noise that goes round and round and becomes softer
    const p = SR / f;
    const m = Math.floor(p);
    const fr = p - m;
    const line = new Float32Array(m + 2);
    let low = 0;
    const toc = { ukulele: 0.55, pizzicato: 0.35, baix: 0.16 }[v];
    for (let i = 0; i < line.length; i++) line[i] = low += (rnd() - low) * toc;
    const mitja = line.reduce((a, b) => a + b, 0) / line.length;
    for (let i = 0; i < line.length; i++) line[i]! -= mitja;
    const perd = { ukulele: 0.9935, pizzicato: 0.972, baix: 0.992 }[v];
    let w = 0;
    let prev = 0;
    for (let i = 0; i < n; i++) {
      const a = line[w % (m + 1)]!;
      const b = line[(w + 1) % (m + 1)]!;
      const s = a + (b - a) * (1 - fr);
      line[w % (m + 1)] = (s * 0.5 + prev * 0.5) * perd;
      prev = s;
      w++;
      d[i] = s;
    }
    if (v === 'baix') for (let i = 0; i < n; i++) d[i] = d[i]! * 0.6 + Math.sin((TAU * f * i) / SR) * 0.35 * Math.exp((-i / SR) * 3.2);
  } else {
    const parts: Record<string, [number, number, number][]> = {
      // times the note, loudness, how fast it fades
      marimba: [[1, 1, 5], [3.93, 0.28, 16], [9.2, 0.08, 40]],
      campanetes: [[1, 1, 3.4], [2.76, 0.4, 6], [5.4, 0.16, 12], [8.9, 0.05, 22]],
      steel: [[1, 1, 4], [2, 0.55, 5], [3.01, 0.22, 8], [4.1, 0.14, 12]],
      piano: [[1, 1, 2.6], [2, 0.42, 3.6], [3, 0.2, 5], [4, 0.1, 7], [5, 0.05, 9]],
      xiulet: [[1, 1, 0], [2, 0.05, 0]],
      flauta: [[1, 1, 0], [2, 0.3, 0], [3, 0.1, 0], [4, 0.03, 0]],
      clarinet: [[1, 1, 0], [3, 0.42, 0], [5, 0.17, 0], [7, 0.07, 0], [2, 0.05, 0]],
      acordio: [[1, 1, 0], [1.006, 0.9, 0], [2, 0.5, 0], [2.009, 0.4, 0], [3, 0.3, 0], [4, 0.16, 0], [5, 0.1, 0]],
      trompeta: [[1, 1, 0], [2, 0.75, 0], [3, 0.5, 0], [4, 0.3, 0], [5, 0.18, 0], [6, 0.1, 0]],
      tuba: [[1, 1, 1.2], [2, 0.45, 2], [3, 0.2, 3], [4, 0.08, 5]],
    };
    const l = parts[v]!;
    const viu = v === 'xiulet' || v === 'flauta' || v === 'trompeta';
    let buf = 0;
    for (const [k, a, c] of l) {
      if (f * k > SR * 0.45) continue;
      let ph = k * 0.7;
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        // the player's vibrato arrives after a moment
        const vib = viu ? Math.sin(TAU * 5.4 * t) * Math.min(1, Math.max(0, t - 0.16) * 4) * (v === 'xiulet' ? 0.011 : 0.006) : 0;
        ph += (TAU * f * k * (1 + vib)) / SR;
        // upper notes of the brass open a bit later
        const obre = v === 'trompeta' && k > 1 ? Math.min(1, t * (26 / k)) : 1;
        d[i]! += Math.sin(ph) * a * obre * (c ? Math.exp(-t * c) : 1);
      }
    }
    if (v === 'flauta' || v === 'xiulet') for (let i = 0; i < n; i++) { buf += (rnd() - buf) * 0.35; d[i]! += buf * (0.05 + 0.3 * Math.exp((-i / SR) * 45)); }
    if (v === 'marimba' || v === 'steel') for (let i = 0; i < SR * 0.012; i++) d[i]! += rnd() * 0.25 * (1 - i / (SR * 0.012));
  }
  // gentle beginning and end, all equally loud
  const puja = Math.floor(SR * (SOSTE.has(v) ? 0.028 : 0.002));
  const baixa = Math.floor(SR * 0.05);
  let max = 1e-6;
  for (let i = 0; i < n; i++) {
    if (i < puja) d[i]! *= i / puja;
    if (i > n - baixa) d[i]! *= (n - i) / baixa;
    max = Math.max(max, Math.abs(d[i]!));
  }
  for (let i = 0; i < n; i++) d[i]! /= max;
  return d;
}
export function couPerc(v: Perc): Float32Array<ArrayBuffer> {
  const n = Math.floor({ bombo: 0.22, caixa: 0.16, maraca: 0.06, mans: 0.14, fusta: 0.07, picarols: 0.16, pandereta: 0.14 }[v] * SR);
  const d = new Float32Array(n);
  let llavor = v.length * 7919 + v.charCodeAt(0);
  const rnd = () => ((llavor = (llavor * 16807) % 2147483647) / 2147483647) * 2 - 1;
  let low = 0;
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const r = rnd();
    low += (r - low) * 0.3;
    const hi = r - low;
    if (v === 'bombo') {
      ph += (TAU * (48 + 90 * Math.exp(-t * 38))) / SR;
      d[i] = Math.sin(ph) * Math.exp(-t * 15) + r * 0.1 * Math.exp(-t * 220);
    } else if (v === 'caixa') d[i] = hi * 0.7 * Math.exp(-t * 26) + Math.sin(TAU * 190 * t) * 0.4 * Math.exp(-t * 30);
    else if (v === 'maraca') d[i] = hi * Math.min(1, t * 130) * Math.exp(-t * 62);
    else if (v === 'mans') d[i] = (low * 1.2 + hi * 0.5) * ((t < 0.011 ? Math.exp(-t * 260) : 0) + (t >= 0.011 ? Math.exp(-(t - 0.011) * 38) : 0));
    else if (v === 'fusta') d[i] = (Math.sin(TAU * 880 * t) + Math.sin(TAU * 1310 * t) * 0.5) * Math.exp(-t * 75);
    else {
      const k = v === 'picarols' ? 24 : 34;
      d[i] = ([5230, 6710, 8140, 9630].reduce((a, f) => a + Math.sin(TAU * f * t), 0) * 0.16 + hi * 0.35) * Math.exp(-t * k) * (v === 'picarols' ? 0.7 + 0.3 * Math.sin(TAU * 31 * t) : 1);
    }
  }
  let max = 1e-6;
  for (const q of d) max = Math.max(max, Math.abs(q));
  for (let i = 0; i < n; i++) d[i]! /= max;
  return d;
}
const PV: Record<Perc, number> = { bombo: 0.62, caixa: 0.2, maraca: 0.1, mans: 0.22, fusta: 0.16, picarols: 0.12, pandereta: 0.13 };
const PP: Record<Perc, number> = { bombo: 0, caixa: 0.1, maraca: 0.4, mans: -0.2, fusta: -0.45, picarols: 0.3, pandereta: 0.35 };

/** the songs were measured: these sounded louder or softer than the rest */
const VOLUM: Partial<Record<Canco, number>> = { curses: 0.72, pirineu: 0.87, placa: 0.93, taula: 1.2 };

export class Banda {
  private readonly ctx: BaseAudioContext;
  private readonly out: AudioNode;
  private readonly mostres = new Map<string, AudioBuffer>();
  private readonly pans = new Map<number, StereoPannerNode>();
  /** the song that sounds, with its own volume: when it changes, the old one fades away */
  private bus: GainNode;
  private canco: Canco;
  private vol: Canco | null = null;
  private tram = 0;
  private compas = 0;
  private tic = 0;
  private when = 0;
  /** a race against the clock */
  rapid = false;

  constructor(ctx: BaseAudioContext, out: AudioNode, canco: Canco) {
    this.ctx = ctx;
    this.out = out;
    this.canco = canco;
    this.bus = this.obre(ctx.currentTime);
    this.when = ctx.currentTime + 0.1;
  }
  get sona() { return this.canco; }
  private obre(t: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(VOLUM[this.canco] ?? 1, t + 0.25);
    g.connect(this.out);
    return g;
  }
  /** Another song, from its beginning, as soon as the bar ends. */
  toca(id: Canco) {
    this.vol = id === this.canco ? null : id;
  }
  private canvia(t: number) {
    const vell = this.bus;
    vell.gain.cancelScheduledValues(t);
    vell.gain.setValueAtTime(1, t);
    vell.gain.linearRampToValueAtTime(0.0001, t + 0.9);
    if ('suspend' in this.ctx) setTimeout(() => vell.disconnect(), 3500);
    this.canco = this.vol!;
    this.vol = null;
    this.pans.clear();
    this.bus = this.obre(t);
    this.tram = this.compas = this.tic = 0;
  }
  /** Writes everything that has to sound until then. */
  fins(t: number, mut = false) {
    const ara = this.ctx.currentTime;
    if (this.when < ara - 0.25) this.when = ara + 0.05;
    while (this.when < t) {
      const s = llegeix(this.canco);
      // on a bar, or in the middle of it when the change cannot wait
      if (this.vol && this.tic % (s.per / 2) === 0) {
        this.canvia(this.when);
        continue;
      }
      const e = 30 / (s.bpm * (this.rapid ? 1.14 : 1));
      if (!mut) this.pas(this.when + (this.tic % 2 && s.per === 8 ? e * s.swing : 0), e);
      this.when += e;
      if (++this.tic >= s.per) {
        this.tic = 0;
        if (++this.compas >= FORMA[this.tram]!.n) {
          this.compas = 0;
          this.tram = (this.tram + 1) % FORMA.length;
        }
      }
    }
  }
  private pas(t: number, e: number) {
    const s = llegeix(this.canco);
    const f = FORMA[this.tram]!;
    const c = s.parts[f.part][this.compas]!;
    const k = this.tic;
    const a = c.acords[Math.floor((k / s.per) * c.acords.length)]!;
    const r = RITMES[s.groove];
    const ultim = this.compas === f.n - 1;
    for (const [q, g, l] of r.baix) if (q === k) this.nota(s.baix, aOctava(a[g]!, s.baix === 'tuba' ? 38 : 36), t, 0.9, e * l * 0.95, 0);
    for (const [q, v] of r.coixi) {
      if (q !== k) continue;
      const des = s.coixi === 'ukulele' ? 60 : 57;
      if (r.arpegi) this.nota(s.coixi, aOctava(a[[0, 1, 2, 1, 2, 1, 2, 1][k]!]!, des), t, v * 0.62, e * 1.6, -0.3);
      else a.forEach((cl, i) => this.nota(s.coixi, aOctava(cl, des), t + i * (s.coixi === 'ukulele' ? 0.011 : 0), v * 0.36, e * 0.9, -0.3));
    }
    if (f.ple > 0)
      for (const [p, l] of Object.entries(r.perc) as [Perc, string][]) {
        const q = l[k];
        if (q === '.' || q === undefined) continue;
        // the clapping and the wood come in when the song is fuller
        if (f.ple < 2 && (p === 'mans' || p === 'fusta')) continue;
        this.cop(p, t, q === 'x' ? 1 : 0.5);
      }
    // a little roll to announce the next part
    if (ultim && k >= s.per - 2 && f.ple > 0 && s.groove !== 'calma' && s.groove !== 'nit') this.cop('caixa', t, 0.5 + (k - s.per + 2) * 0.35);
    if (this.rapid) this.cop('maraca', t + e / 2, 0.7);
    for (const q of c.notes) {
      if (q.tic !== k) continue;
      const len = e * q.len * (q.len === 1 ? 0.82 : 0.94);
      const viu = k === 0 ? 1 : k % 2 ? 0.84 : 0.92;
      if (f.veu !== null) {
        const v = s.lead[f.veu]!;
        this.nota(v, q.n, t, viu, len, 0.12);
        if (f.segona) this.nota(s.lead[1 - f.veu]!, sota(q.n, a), t + 0.006, viu * 0.5, len, 0.38);
        // small bells above the long notes of the full parts
        if (f.ple === 3 && q.len > 1 && v !== 'campanetes') this.nota('campanetes', q.n + 12, t, 0.3, len, 0.5);
      } else if (q.len > 1 && this.compas % 2) this.nota(s.lead[1]!, q.n, t, 0.5, len, 0.3);
    }
  }
  private mostra(id: string, fes: () => Float32Array<ArrayBuffer>): AudioBuffer {
    let b = this.mostres.get(id);
    if (!b) {
      const d = fes();
      b = this.ctx.createBuffer(1, d.length, SR);
      b.copyToChannel(d, 0);
      this.mostres.set(id, b);
    }
    return b;
  }
  private pan(p: number): AudioNode {
    let n = this.pans.get(p);
    if (!n) {
      n = this.ctx.createStereoPanner();
      n.pan.value = p;
      n.connect(this.bus);
      this.pans.set(p, n);
    }
    return n;
  }
  private nota(v: Instrument, n: number, t: number, vol: number, len: number, p: number) {
    const arrel = Math.round(n / PAS) * PAS;
    this.sonaMostra(this.mostra(v + arrel, () => cou(v, arrel)), 2 ** ((n - arrel) / 12), t, vol * VOL[v], SOSTE.has(v) ? len : len + 0.35, SOSTE.has(v) ? 0.05 : 0.16, this.pan(p));
  }
  /** For the piano and the table of rhythms: straight to an output, at once. */
  solta(v: Instrument, n: number, vol: number, len: number, out: AudioNode) {
    const arrel = Math.round(n / PAS) * PAS;
    this.sonaMostra(this.mostra(v + arrel, () => cou(v, arrel)), 2 ** ((n - arrel) / 12), this.ctx.currentTime, vol * VOL[v], len, 0.25, out);
  }
  colpeja(p: Perc, vol: number, out: AudioNode) {
    this.sonaMostra(this.mostra(p, () => couPerc(p)), 1, this.ctx.currentTime, vol * PV[p], 0.5, 0.02, out);
  }
  prepara(v: Instrument, notes: readonly number[]) {
    for (const n of notes) {
      const arrel = Math.round(n / PAS) * PAS;
      this.mostra(v + arrel, () => cou(v, arrel));
    }
  }
  private cop(p: Perc, t: number, k: number) {
    this.sonaMostra(this.mostra(p, () => couPerc(p)), 1, t, k * PV[p], 0.5, 0.02, this.pan(PP[p]));
  }
  private sonaMostra(b: AudioBuffer, rate: number, t: number, vol: number, len: number, cua: number, out: AudioNode) {
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.setValueAtTime(vol, t + len);
    g.gain.linearRampToValueAtTime(0, t + len + cua);
    s.connect(g).connect(out);
    s.start(t);
    s.stop(t + len + cua + 0.01);
  }
}
