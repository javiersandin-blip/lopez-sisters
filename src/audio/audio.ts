/** Everything is synthesised: effects, music and ambience. No audio files to download. */
import type { Zone } from '../worlds/terrain.ts';
import { Banda } from './banda.ts';
import type { Canco, Instrument, Perc } from './musica.ts';

type Voice = 'marimba' | 'campana' | 'flauta' | 'baix';
const NOTE = (n: number) => 440 * 2 ** ((n - 69) / 12);

const WET: Record<Zone, number> = { placa: 0.35, platja: 0.18, pirineu: 0.95, illes: 0.55, andorra: 0.6, garrotxa: 0.6, barcelona: 0.4, girona: 0.75, bigues: 0.35 };

export class Audio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  /** under the water everything sounds dull */
  private filtre!: BiquadFilterNode;
  private enfonsat = false;
  private sfx!: GainNode;
  private music!: GainNode;
  private amb!: GainNode;
  private noise!: AudioBuffer;
  private ambF!: BiquadFilterNode;
  /** echo of each place: made up, not recorded */
  private verb!: ConvolverNode;
  private wet!: GainNode;
  private readonly halls = new Map<Zone, AudioBuffer>();
  private readonly loops = new Map<string, { g: GainNode; p: StereoPannerNode; at: number }>();
  private zone: Zone = 'placa';
  private chirp = 3;
  /** it is night and she is outside */
  nit = false;
  private grill = 0;
  private banda: Banda | null = null;
  /** what sounds instead of the song of the place: the fair, a race, a table game */
  private tema: Canco | null = null;
  fast = false;
  volume = 0.8;
  musicOn = true;

  /** Must be called from a user gesture. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume();
      return;
    }
    // play even when the iPad is in silent mode
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'playback';
    const c = (this.ctx = new AudioContext());
    this.master = c.createGain();
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    this.filtre = c.createBiquadFilter();
    this.filtre.type = 'lowpass';
    this.filtre.frequency.value = this.enfonsat ? 900 : 20000;
    this.master.connect(this.filtre).connect(comp).connect(c.destination);
    const bus = (v: number) => {
      const g = c.createGain();
      g.gain.value = v;
      g.connect(this.master);
      return g;
    };
    this.sfx = bus(0.55);
    this.verb = c.createConvolver();
    this.wet = c.createGain();
    this.wet.gain.value = WET[this.zone];
    this.sfx.connect(this.verb).connect(this.wet).connect(this.master);
    this.verb.buffer = this.hall(this.zone);
    this.music = bus(this.musicOn ? 0.2 : 0);
    this.amb = bus(0.1);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    this.ambF = c.createBiquadFilter();
    this.ambF.type = 'lowpass';
    this.ambF.frequency.value = 500;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.13;
    const lg = c.createGain();
    lg.gain.value = 0.045;
    lfo.connect(lg).connect(this.amb.gain);
    lfo.start();
    src.connect(this.ambF).connect(this.amb);
    src.start();
    this.banda = new Banda(c, this.music, this.tema ?? this.zone);
    this.setVolume(this.volume);
  }

  suspend(off: boolean) {
    if (!this.ctx) return;
    if (off) void this.ctx.suspend();
    else void this.ctx.resume();
  }
  setVolume(v: number) {
    this.volume = v;
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }
  sota(on: boolean) {
    this.enfonsat = on;
    if (this.ctx) this.filtre.frequency.setTargetAtTime(on ? 900 : 20000, this.ctx.currentTime, 0.12);
  }
  setMusic(on: boolean) {
    this.musicOn = on;
    if (this.ctx) this.music.gain.setTargetAtTime(on ? 0.2 : 0, this.ctx.currentTime, 0.2);
  }
  setZone(z: Zone) {
    if (z === this.zone) return;
    this.zone = z;
    if (!this.ctx) return;
    const f = { placa: 420, platja: 780, pirineu: 340, illes: 560, andorra: 460, garrotxa: 380, barcelona: 500, girona: 460, bigues: 400 }[z];
    this.ambF.frequency.setTargetAtTime(f, this.ctx.currentTime, 1.5);
    // change the echo in silence, then bring it back
    const t = this.ctx.currentTime;
    this.wet.gain.cancelScheduledValues(t);
    this.wet.gain.setTargetAtTime(0, t, 0.08);
    setTimeout(() => {
      if (!this.ctx || this.zone !== z) return;
      this.verb.buffer = this.hall(z);
      this.wet.gain.setTargetAtTime(WET[z], this.ctx.currentTime, 0.4);
    }, 350);
    this.amb.gain.setTargetAtTime({ placa: 0.05, platja: 0.13, pirineu: 0.07, illes: 0.09, andorra: 0.08, garrotxa: 0.07, barcelona: 0.05, girona: 0.07, bigues: 0.06 }[z], this.ctx.currentTime, 1.5);
  }

  /** Impulse of a place: open air is short and dull, the mountains answer late and long. */
  private hall(z: Zone): AudioBuffer {
    let b = this.halls.get(z);
    if (b) return b;
    const c = this.ctx!;
    const [len, pre, soft] = { placa: [0.8, 0.012, 0.5], platja: [0.35, 0.004, 0.75], pirineu: [2.2, 0.09, 0.62], illes: [1.5, 0.03, 0.4], andorra: [1.7, 0.07, 0.8], garrotxa: [1.6, 0.05, 0.7], barcelona: [0.9, 0.03, 0.5], girona: [1.9, 0.02, 0.45], bigues: [0.7, 0.02, 0.6] }[z] as [number, number, number];
    const n = Math.floor(len * c.sampleRate);
    b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let low = 0;
      for (let i = Math.floor(pre * c.sampleRate); i < n; i++) {
        low += (Math.random() * 2 - 1 - low) * (1 - soft);
        d[i] = low * Math.pow(1 - i / n, 3.2);
      }
    }
    this.halls.set(z, b);
    return b;
  }

  /** Continuous sound that comes from somewhere: water, waves. vol 0..1, pan -1..1. */
  place(id: 'aigua' | 'font' | 'mar', vol: number, pan: number) {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    let l = this.loops.get(id);
    if (!l) {
      if (vol < 0.01) return;
      const s = c.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      s.playbackRate.value = { aigua: 0.7, font: 1.3, mar: 0.45 }[id];
      const f = c.createBiquadFilter();
      f.type = id === 'font' ? 'bandpass' : 'lowpass';
      f.frequency.value = { aigua: 1500, font: 2600, mar: 620 }[id];
      f.Q.value = 0.6;
      const g = c.createGain();
      g.gain.value = 0;
      const p = c.createStereoPanner();
      const slow = c.createGain();
      if (id === 'mar') {
        // waves come and go
        const o = c.createOscillator();
        o.frequency.value = 0.16;
        const k = c.createGain();
        k.gain.value = 0.45;
        slow.gain.value = 0.55;
        o.connect(k).connect(slow.gain);
        o.start();
      }
      s.connect(f).connect(slow).connect(g).connect(p).connect(this.master);
      s.start(0, Math.random());
      l = { g, p, at: -1 };
      this.loops.set(id, l);
    }
    if (Math.abs(vol - l.at) > 0.004) {
      l.at = vol;
      l.g.gain.setTargetAtTime(vol * 0.3, c.currentTime, 0.25);
    }
    l.p.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, pan)), c.currentTime, 0.12);
  }

  /** Motor of the kart: 0..1 speed, negative to switch it off. */
  engine(v: number) {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (!this.motor) {
      if (v < 0) return;
      const o = c.createOscillator();
      o.type = 'triangle';
      const o2 = c.createOscillator();
      o2.type = 'sawtooth';
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 420;
      const g = c.createGain();
      g.gain.value = 0;
      const k = c.createGain();
      k.gain.value = 0.25;
      o.connect(f);
      o2.connect(k).connect(f);
      f.connect(g).connect(this.sfx);
      o.start();
      o2.start();
      this.motor = { o, o2, f, g };
    }
    const m = this.motor;
    const t = c.currentTime;
    m.g.gain.setTargetAtTime(v < 0 ? 0 : 0.05 + Math.min(1, v) * 0.05, t, 0.1);
    if (v < 0) return;
    m.o.frequency.setTargetAtTime(62 + v * 92, t, 0.08);
    m.o2.frequency.setTargetAtTime(31 + v * 46, t, 0.08);
    m.f.frequency.setTargetAtTime(300 + v * 700, t, 0.1);
  }
  private motor: { o: OscillatorNode; o2: OscillatorNode; f: BiquadFilterNode; g: GainNode } | null = null;

  // ---------------------------------------------------------------- synth
  private tone(f: number, t: number, len: number, vol: number, type: OscillatorType, out: AudioNode, to?: number, attack = 0.005) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len + 0.02);
  }
  private hiss(t: number, len: number, vol: number, f0: number, f1: number, q = 1, type: BiquadFilterType = 'bandpass', out: AudioNode = this.sfx) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + len);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random());
    s.stop(t + len);
  }
  /** A filter that makes a harsh sound come out of a mouth. */
  private boca(o: AudioNode, f: number): AudioNode {
    const q = this.ctx!.createBiquadFilter();
    q.type = 'lowpass';
    q.frequency.value = f;
    q.Q.value = 2.5;
    q.connect(o);
    return q;
  }
  private inst(v: Voice, n: number, t: number, vol: number, out: AudioNode, len = 0.5) {
    const f = NOTE(n);
    if (v === 'marimba') {
      this.tone(f, t, len, vol, 'sine', out);
      this.tone(f * 3.93, t, 0.09, vol * 0.35, 'sine', out);
    } else if (v === 'campana') {
      this.tone(f, t, len * 2.2, vol * 0.7, 'sine', out);
      this.tone(f * 2.76, t, len, vol * 0.22, 'sine', out);
    } else if (v === 'flauta') {
      this.tone(f, t, len * 1.7, vol * 0.6, 'triangle', out, undefined, 0.05);
      this.tone(f * 2, t, len * 1.2, vol * 0.1, 'sine', out, undefined, 0.05);
    } else this.tone(f, t, len, vol, 'triangle', out);
  }

  // ---------------------------------------------------------------- music
  /** A song of its own while something lasts; null, the one of the place again. */
  posa(t: Canco | null) {
    this.tema = t;
    this.banda?.toca(t ?? this.zone);
  }
  /** no music under what the girls play themselves */
  calla = false;
  /** One note of an instrument of the band, now. */
  toca(v: Instrument, midi: number, vol = 1, len = 0.5) {
    if (this.ctx?.state === 'running') this.banda?.solta(v, midi, vol, len, this.sfx);
  }
  cop(p: Perc, vol = 1) {
    if (this.ctx?.state === 'running') this.banda?.colpeja(p, vol, this.sfx);
  }
  /** The samples of these notes are calculated before they are needed. */
  prepara(v: Instrument, notes: readonly number[]) { this.banda?.prepara(v, notes); }
  get sona(): Canco { return this.tema ?? this.zone; }
  update(dt: number) {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !this.banda) return;
    this.banda.toca(this.sona);
    this.banda.rapid = this.fast;
    this.banda.fins(c.currentTime + 0.18, !this.musicOn || this.calla);
    if (this.nit && this.zone !== 'andorra' && (this.grill -= dt) < 0) {
      // crickets: three quick trills, now here, now there. And an owl once in a while
      this.grill = 0.9 + Math.random() * 1.3;
      const f = 4100 + Math.random() * 500;
      const k = 0.006 + Math.random() * 0.008;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) this.tone(f, c.currentTime + i * 0.13 + j * 0.028, 0.024, k, 'sine', this.sfx);
      if (Math.random() < 0.05) for (const [d, l] of [[0, 0.3], [0.5, 0.14], [0.7, 0.45]] as const) this.tone(392, c.currentTime + d, l, 0.04, 'sine', this.sfx, 360, 0.06);
    }
    this.chirp -= dt;
    if (this.nit) this.chirp = Math.max(this.chirp, 2);
    if (this.chirp < 0) {
      this.chirp = 3 + Math.random() * 7;
      if (this.zone === 'pirineu' || this.zone === 'placa' || this.zone === 'garrotxa' || this.zone === 'bigues') this.piu(c.currentTime, 0.035, this.sfx);
      else if (this.zone === 'platja') for (let i = 0; i < 3; i++) this.tone(1250, c.currentTime + i * 0.24, 0.2, 0.025, 'triangle', this.sfx, 850);
    }
  }
  private piu(t: number, vol: number, o: AudioNode) {
    const n = 2 + Math.floor(Math.random() * 3);
    const f = 2300 + Math.random() * 1300;
    for (let i = 0; i < n; i++) this.tone(f, t + i * 0.12, 0.08, vol, 'sine', o, f * 1.3);
  }

  // ---------------------------------------------------------------- effects
  play(n: Sfx, k = 0, pan = 0, vol = 1) {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    const t = c.currentTime;
    let o: AudioNode = this.sfx;
    if (pan || vol !== 1) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      const g = c.createGain();
      g.gain.value = vol;
      p.connect(g).connect(this.sfx);
      o = p;
      // let go of the nodes when the sound is over
      setTimeout(() => g.disconnect(), 3000);
    }
    const seq = (notes: number[], gap: number, v: Voice, vol = 0.4, len = 0.4) => notes.forEach((m, i) => this.inst(v, m, t + i * gap, vol, o, len));
    switch (n) {
      case 'salt': this.tone(k ? 300 : 380, t, 0.2, 0.22, 'sine', o, k ? 620 : 800); break;
      case 'doble': this.tone(480, t, 0.22, 0.22, 'sine', o, 1150); this.hiss(t, 0.18, 0.08, 1500, 5000); break;
      case 'terra': this.tone(150, t, 0.1, 0.25 * k + 0.05, 'sine', o, 60); this.hiss(t, 0.08, 0.14 * k, 700, 250); break;
      case 'pas': this.hiss(t, 0.05, 0.055, 900 + Math.random() * 500, 420); break;
      case 'pasFusta': this.tone(210 + Math.random() * 50, t, 0.05, 0.08, 'triangle', o, 120); break;
      case 'pasSorra': this.hiss(t, 0.09, 0.05, 2600, 1100, 0.6); break;
      case 'bombolla': this.tone(420, t, 0.3, 0.14, 'sine', o, 760); this.tone(640, t + 0.06, 0.25, 0.08, 'sine', o, 980); break;
      case 'glopada': for (let i = 0; i < 4; i++) this.tone(300 + Math.random() * 260, t + i * 0.07 + Math.random() * 0.03, 0.09, 0.035, 'sine', o, 620 + Math.random() * 300); break;
      case 'foto': this.hiss(t, 0.03, 0.2, 3200, 2400, 2); this.hiss(t + 0.09, 0.05, 0.16, 2200, 1500, 2); break;
      case 'caramel': seq([72, 76, 79, 84, 91], 0.055, 'marimba', 0.42); this.tone(520, t + 0.1, 0.4, 0.12, 'sine', o, 1560); break;
      case 'cruix': this.hiss(t, 0.018 + k * 0.02, 0.12 + k * 0.16, 2400 + Math.random() * 3800, 900, 1.6, 'bandpass', o); if (k > 0.75) this.tone(190 + Math.random() * 90, t, 0.04, 0.07, 'triangle', o, 90); break;
      case 'bufa': this.hiss(t, 0.45, 0.16, 420, 900, 0.7, 'bandpass', o); this.hiss(t + 0.1, 0.4, 0.07, 1400, 2600, 0.8, 'bandpass', o); break;
      case 'estel': seq([103, 100, 96, 91, 88, 84], 0.05, 'campana', 0.16, 0.7); this.hiss(t, 0.7, 0.035, 5200, 1500, 2, 'bandpass', o); break;
      case 'corda': this.hiss(t, 0.16, 0.13, 700, 260, 1.1, 'bandpass', o); this.tone(120, t + 0.03, 0.05, 0.12, 'sine', o, 70); break;
      case 'plana': this.hiss(t, 0.35, 0.12, 500, 1700, 0.7); break;
      case 'esquitx': this.hiss(t, 0.35, 0.3, 1300, 380, 0.6); this.tone(500, t, 0.18, 0.08, 'sine', o, 160); break;
      case 'bolet': this.tone(170, t, 0.35, 0.35, 'sine', o, 760); this.tone(340, t, 0.3, 0.1, 'triangle', o, 1200); break;
      case 'pop': this.tone(700 + k * 500, t, 0.07, 0.22, 'sine', o, 1700 + k * 900); this.hiss(t, 0.04, 0.12, 4200, 7000, 1, 'bandpass', o); break;
      case 'crida': this.tone(760, t, 0.13, 0.2, 'triangle', o, 1080); this.tone(900, t + 0.19, 0.2, 0.2, 'triangle', o, 620); break;
      case 'insignia': seq([67, 72, 76, 79, 84], 0.07, 'marimba', 0.42); seq([91, 96], 0.14, 'campana', 0.24, 0.7); break;
      case 'regal': seq([60, 67, 72, 76, 79, 84, 88], 0.06, 'campana', 0.34, 0.6); this.hiss(t, 0.5, 0.08, 2500, 9000, 1, 'bandpass', o); break;
      case 'llumeta': seq([84 + (k % 8), 91 + (k % 8)], 0.05, 'campana', 0.24, 0.2); break;
      case 'estrella': seq([72, 76, 79, 84, 88, 91], 0.085, 'campana', 0.42, 0.6); seq([60, 64, 67, 72], 0.12, 'marimba', 0.32); break;
      case 'amic': seq([76, 79, 83, 88], 0.08, 'marimba', 0.4); this.tone(900, t + 0.35, 0.15, 0.12, 'sine', o, 1500); break;
      case 'be': seq([79, 84], 0.09, 'marimba', 0.42); break;
      case 'gairebe': seq([69, 65], 0.13, 'flauta', 0.28, 0.25); break;
      case 'canvi': this.tone(520, t, 0.12, 0.18, 'triangle', o, 900); this.tone(780, t + 0.08, 0.16, 0.16, 'triangle', o, 1300); break;
      case 'anella': seq([76 + (k % 12), 83 + (k % 12)], 0.06, 'marimba', 0.42); break;
      case 'compte': this.inst('marimba', k ? 84 : 72, t, 0.6, o, 0.5); break;
      case 'nota': this.inst('campana', [67, 71, 74, 79, 83][k % 5]!, t, 0.55, o, 0.5); break;
      case 'click': this.tone(660, t, 0.07, 0.14, 'triangle', o, 880); break;
      case 'ganxo': this.hiss(t, 0.22, 0.16, 900, 4200, 2); this.tone(220, t, 0.2, 0.14, 'sawtooth', o, 900); break;
      case 'llum': seq([79, 86, 91], 0.05, 'campana', 0.32, 0.5); this.hiss(t, 0.5, 0.05, 3000, 8000); break;
      case 'empeny': this.hiss(t, 0.14, 0.12, 320, 240, 0.8); break;
      case 'festa': seq([60, 64, 67, 72, 76, 79, 84, 79, 84, 88], 0.12, 'marimba', 0.5); seq([84, 88, 91, 96], 0.3, 'campana', 0.35, 0.8); break;
      case 'derrapa': this.hiss(t, 0.32, 0.12, 1900, 2600, 3, 'bandpass', o); break;
      case 'turbo': this.hiss(t, 0.7, 0.24, 500, 4200, 0.8, 'bandpass', o); this.tone(260, t, 0.5, 0.16, 'sawtooth', o, k ? 1100 : 820); seq([79, 84, 88], 0.05, 'marimba', 0.3); break;
      case 'caixa': seq([72, 79, 76, 83, 79, 86], 0.075, 'marimba', 0.36, 0.2); break;
      case 'bloc': this.tone(190, t, 0.09, 0.3, 'triangle', o, 120); seq([76, 83, 88], 0.06, 'campana', 0.32, 0.3); break;
      case 'xoc': this.tone(140, t, 0.13, 0.28 * k, 'sine', o, 60); this.hiss(t, 0.1, 0.12 * k, 700, 300, 1, 'bandpass', o); break;
      case 'timbre': for (const d of [0, 0.13, 0.3, 0.43]) this.tone(k ? 2350 : 1980, t + d, 0.22, 0.09, 'sine', o, undefined, 0.004); break;
      case 'claxon': this.tone(466, t, 0.13, 0.13, 'square', o); this.tone(587, t + 0.15, 0.2, 0.13, 'square', o); break;
      case 'picat': this.tone(120, t, 0.28, 0.55, 'sine', o, 42); this.hiss(t, 0.24, 0.24, 900, 160, 0.7, 'lowpass', o); break;
      case 'petard': this.hiss(t, 0.5, 0.2, 2400, 200, 0.5, 'lowpass'); this.tone(900, t, 0.25, 0.06, 'sine', o, 1900); break;
      // the pets: a vowel that opens and closes, short barks and a purr
      case 'miau': this.tone(620 + k * 90, t, 0.16, 0.13, 'triangle', o, 1020 + k * 120, 0.04); this.tone(1000 + k * 120, t + 0.13, 0.34, 0.15, 'triangle', o, 560, 0.03); this.tone(2000, t + 0.1, 0.25, 0.025, 'sine', o, 1300, 0.04); break;
      case 'bup': for (const d of k ? [0, 0.17] : [0]) { this.tone(430, t + d, 0.11, 0.26, 'triangle', o, 190, 0.012); this.hiss(t + d, 0.09, 0.16, 1300, 500, 1.2, 'bandpass', o); } break;
      case 'ronc': for (let i = 0; i < 16; i++) this.tone(74 + (i % 8 < 4 ? 0 : 9), t + i * 0.095, 0.085, 0.2, 'triangle', o, 62, 0.02); break;
      case 'casc': for (const d of [0, 0.075]) { this.tone(330 - k * 90 + Math.random() * 40, t + d, 0.05, 0.13, 'triangle', o, 170); this.hiss(t + d, 0.04, 0.09, 1100, 500, 1, 'bandpass', o); } break;
      case 'renill': for (let i = 0; i < 9; i++) this.tone((k ? 1180 : 820) - i * (k ? 62 : 44), t + i * 0.075, 0.09, 0.13 * (1 - i * 0.08), 'sawtooth', o, (k ? 1040 : 700) - i * 50, 0.02); this.hiss(t + 0.7, 0.3, 0.09, 700, 300, 0.8, 'bandpass', o); break;
      case 'abraca': seq([64, 67, 71, 76], 0.13, 'marimba', 0.34); seq([83, 88], 0.2, 'campana', 0.2, 0.6); break;
      case 'riu': for (let i = 0; i < 4; i++) this.tone((k ? 520 : 260) * (1 - i * 0.05), t + i * 0.13, 0.1, 0.16, 'triangle', o, (k ? 400 : 190) * (1 - i * 0.05), 0.015); break;
      case 'cava': this.hiss(t, 0.12, 0.16, 1500 + Math.random() * 500, 500, 0.8, 'bandpass', o); break;
      case 'bota': this.tone(300, t, 0.1, 0.16, 'sine', o, 150); break;
      case 'pedra': { const m = [60, 62, 64, 65, 67, 69, 71, 72][k % 8]!; this.inst('marimba', m, t, 0.5, o, 0.7); this.inst('campana', m + 12, t, 0.16, o, 0.5); break; }
      case 'campana': for (const [q, a] of [[1, 0.34], [2.02, 0.2], [2.41, 0.16], [3.9, 0.08]] as const) this.tone((k ? 262 : 392) * q, t, 2.2 / q, a, 'sine', o); break;
      case 'fulles': for (let i = 0; i < 4; i++) this.hiss(t + i * 0.05, 0.16, 0.16, 2200 + Math.random() * 2600, 1400, 0.7, 'bandpass', o); break;
      case 'ales': for (let i = 0; i < 9; i++) this.hiss(t + i * 0.055, 0.05, 0.16 * (1 - i * 0.09), 1300, 700, 0.8, 'bandpass', o); break;
      case 'parrupa': for (const d of [0, 0.26]) this.tone(430, t + d, 0.22, 0.17, 'sine', o, 380, 0.05); this.tone(520, t + 0.5, 0.3, 0.16, 'sine', o, 400, 0.05); break;
      case 'piu': this.piu(t, 0.12, o); break;
      case 'gavina': for (let i = 0; i < 3; i++) this.tone(1300, t + i * 0.22, 0.2, 0.09, 'triangle', o, 820, 0.03); break;
      // a long moo, and a bleat that trembles
      case 'coc': for (let i = 0; i < 3; i++) this.tone(520 + k * 90, t + i * 0.12, i === 2 ? 0.16 : 0.06, 0.12, 'sawtooth', this.boca(o, 900), i === 2 ? 760 : 430, 0.01); break;
      case 'muuu': this.tone(118, t, 0.95, 0.24, 'sawtooth', this.boca(o, 420), 156, 0.16); this.tone(150, t + 0.55, 0.7, 0.2, 'sawtooth', this.boca(o, 360), 104, 0.1); break;
      case 'bee': for (let i = 0; i < 8; i++) this.tone(392 - i * 7, t + i * 0.075, 0.085, 0.2 * (1 - i * 0.07), 'sawtooth', this.boca(o, 1150), 368 - i * 7, 0.015); break;
      case 'motor': for (let i = 0; i < 9; i++) this.tone(80 + (i % 2) * 18, t + i * 0.09, 0.1, 0.22, 'triangle', o, 95); this.tone(392, t + 0.1, 0.16, 0.14, 'square', o); this.tone(494, t + 0.3, 0.2, 0.14, 'square', o); break;
    }
  }
}
export type Sfx =
  | 'salt' | 'doble' | 'terra' | 'pas' | 'pasFusta' | 'pasSorra' | 'bombolla' | 'glopada' | 'caramel' | 'foto' | 'plana' | 'cruix' | 'bufa' | 'estel' | 'corda' | 'esquitx' | 'bolet' | 'llumeta' | 'estrella' | 'amic' | 'be'
  | 'timbre' | 'derrapa' | 'turbo' | 'caixa' | 'bloc' | 'xoc' | 'claxon' | 'picat' | 'pop' | 'crida' | 'insignia' | 'regal' | 'gairebe' | 'canvi' | 'anella' | 'compte' | 'nota' | 'click' | 'ganxo' | 'llum' | 'empeny' | 'festa' | 'petard' | 'motor' | 'miau' | 'bup' | 'ronc' | 'cava' | 'bota' | 'casc' | 'renill' | 'abraca' | 'riu'
  | 'pedra' | 'campana' | 'fulles' | 'ales' | 'parrupa' | 'piu' | 'gavina' | 'muuu' | 'bee' | 'coc';
