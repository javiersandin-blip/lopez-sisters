/** Keeps the frame rate: lowers or raises the render resolution, never the game speed. */
import type * as THREE from 'three';

/**
 * Decides the resolution from the average time between frames. Pure logic, tested in Node.
 *
 * Two cases need care on an iPad: very slow frames must count (they are the ones that need help), and
 * the 30 images per second of the low power mode must not: there, fewer pixels do not make it any faster.
 */
export class Governor {
  ratio: number;
  /** milliseconds between images that the device is able or allowed to reach */
  target: number;
  readonly min: number;
  readonly max: number;
  private good = 0;
  private flat = 0;
  private from = 0;
  private fromMs = 0;
  /** the frame rate is limited by the system, not by the GPU */
  capped = false;

  constructor(ratio: number, min: number, max: number, target = 1000 / 60) {
    this.ratio = ratio;
    this.min = min;
    this.max = max;
    this.target = target;
  }

  /** Returns true when the resolution has changed. */
  tick(ms: number): boolean {
    if (this.capped && ms < this.target * 0.8) {
      this.capped = false;
      this.target = 1000 / 60;
    }
    if (ms > this.target * 1.17) {
      if (!this.from) {
        this.from = this.ratio;
        this.fromMs = ms;
        this.flat = 0;
      } else if (ms > this.fromMs * 0.94) this.flat++;
      else {
        this.from = this.ratio;
        this.fromMs = ms;
        this.flat = 0;
      }
      if (this.flat >= 2) {
        // three steps down and not a millisecond gained: resolution is not the problem
        this.ratio = this.from;
        this.target = ms;
        this.capped = true;
        this.from = 0;
        this.good = 0;
        return true;
      }
      this.good = -14;
      if (this.ratio <= this.min) return false;
      this.ratio = Math.max(this.min, this.ratio * (ms > this.target * 1.55 ? 0.8 : 0.9));
      return true;
    }
    this.from = 0;
    if (ms < this.target * 1.045 && this.ratio < this.max && !this.capped) {
      if (++this.good > 9) {
        this.ratio = Math.min(this.max, this.ratio * 1.08);
        this.good = 0;
        return true;
      }
    } else this.good = Math.min(this.good, 0);
    return false;
  }
}

export class Quality {
  readonly shadow: number;
  readonly grass: number;
  readonly grassDist: number;
  readonly gov: Governor;
  private sum = 0;
  private n = 0;
  private w = 1;
  private h = 1;
  fps = 60;
  private readonly r: THREE.WebGLRenderer;
  private readonly auto: boolean;

  constructor(r: THREE.WebGLRenderer, mode: 'auto' | 'alta' | 'baixa') {
    this.r = r;
    const dpr = window.devicePixelRatio || 1;
    const low = mode === 'baixa';
    this.auto = mode === 'auto';
    this.shadow = low ? 1024 : 2048;
    this.grass = low ? 2200 : 6000;
    this.grassDist = low ? 26 : 46;
    const max = Math.min(dpr, low ? 1.25 : 2);
    this.gov = new Governor(mode === 'alta' ? max : Math.min(max, low ? 1.25 : 1.75), Math.min(max, 1), max);
  }
  get ratio() {
    return this.gov.ratio;
  }
  /** Battery saving: aim for 30 images per second. */
  set saving(on: boolean) {
    this.gov.target = 1000 / (on ? 30 : 60);
    this.gov.capped = false;
    this.sum = this.n = 0;
  }
  apply() {
    this.r.setPixelRatio(this.ratio);
    this.r.setSize(this.w, this.h, false);
  }
  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.apply();
  }
  /** dt: real seconds since the last image, not the clamped step of the simulation. */
  sample(dt: number, changed: () => void) {
    if (dt >= 0.3) {
      this.sum = this.n = 0; // the page was in the background or something was loading
      return;
    }
    this.sum += dt;
    // about three quarters of a second, also when it is slow
    if (++this.n < 12 || (this.n < 45 && this.sum < 0.75)) return;
    const ms = (this.sum / this.n) * 1000;
    this.fps = 1000 / ms;
    this.sum = this.n = 0;
    if (this.auto && this.gov.tick(ms)) changed();
  }
}
