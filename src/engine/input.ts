/** Touch, keyboard, mouse and gamepad merged into one small state. */
import { stick as response, hyp } from './math.ts';

export interface PadState { x: number; y: number; jump: boolean; hold: boolean }

export class Input {
  /** stick, y up = forward */
  mx = 0;
  my = 0;
  lookX = 0;
  lookY = 0;
  jumpHeld = false;
  private jumpQ = false;
  private actionQ = false;
  private swapQ = false;
  private pauseQ = false;
  enabled = true;
  /** buttons on the left, stick on the right */
  lefty = false;
  /** direction read even while a menu is open */
  rawX = 0;
  rawY = 0;
  /** second gamepad drives the other sister */
  second: PadState | null = null;
  /** last kind of control used, to show the right hints */
  mode: 'touch' | 'keys' | 'pad' = 'keys';
  onMode: ((m: Input['mode']) => void) | null = null;
  /** hints and buttons fixed by the player in the settings; null = whatever is being used */
  private fixed: Input['mode'] | null = null;
  force(m: Input['mode'] | null) {
    this.fixed = m;
    if (m && m !== this.mode) {
      this.mode = m;
      this.onMode?.(m);
    }
  }
  /** short tap on the scene, not on a button */
  onTap: ((x: number, y: number) => void) | null = null;

  private readonly keys = new Set<string>();
  private touchX = 0;
  private touchY = 0;
  private touchJump = false;
  private stickId = -1;
  private lookId = -1;
  private ox = 0;
  private oy = 0;
  private lx = 0;
  private ly = 0;
  private tx = 0;
  private ty = 0;
  private tt = 0;
  private readonly prev: boolean[][] = [[], []];
  private readonly two: PadState = { x: 0, y: 0, jump: false, hold: false };
  private readonly v = { x: 0, y: 0 };
  /** asking for gamepads makes garbage: only when there is one */
  private pads = false;
  private readonly stick: HTMLElement;
  private readonly knob: HTMLElement;

  constructor(surface: HTMLElement, stick: HTMLElement, buttons: { jump: HTMLElement; action: HTMLElement; swap: HTMLElement }) {
    this.stick = stick;
    this.knob = stick.firstElementChild as HTMLElement;
    addEventListener('gamepadconnected', () => (this.pads = true));
    this.pads = !!navigator.getGamepads && [...navigator.getGamepads()].some(Boolean);
    const down = (e: PointerEvent) => {
      if (!this.enabled) return;
      this.tx = e.clientX;
      this.ty = e.clientY;
      this.tt = e.timeStamp;
      if (e.pointerType === 'mouse' && this.fixed !== 'touch') {
        if (this.lookId < 0) {
          this.lookId = e.pointerId;
          this.lx = e.clientX;
          this.ly = e.clientY;
        }
        return;
      }
      this.setMode('touch');
      const side = this.lefty ? innerWidth - e.clientX : e.clientX;
      const left = side < innerWidth * 0.45;
      // a palm or a second finger resting on the stick side must not swing the camera
      if (left && this.stickId >= 0) return;
      if (left) {
        this.stickId = e.pointerId;
        this.ox = e.clientX;
        this.oy = e.clientY;
        stick.style.left = `${this.ox}px`;
        stick.style.top = `${this.oy}px`;
        stick.classList.add('on');
        this.moveStick(e);
      } else if (this.lookId < 0) {
        this.lookId = e.pointerId;
        this.lx = e.clientX;
        this.ly = e.clientY;
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId === this.stickId) this.moveStick(e);
      else if (e.pointerId === this.lookId) {
        this.lookX += (e.clientX - this.lx) * (e.pointerType === 'mouse' ? 0.0055 : 0.0075);
        this.lookY += (e.clientY - this.ly) * (e.pointerType === 'mouse' ? 0.0045 : 0.0055);
        this.lx = e.clientX;
        this.ly = e.clientY;
      }
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId === this.stickId) this.releaseStick();
      if (e.pointerId === this.lookId) this.lookId = -1;
      if (this.enabled && e.type === 'pointerup' && e.target === surface && e.timeStamp - this.tt < 260 && hyp(e.clientX - this.tx, e.clientY - this.ty) < 14) this.onTap?.(e.clientX, e.clientY);
    };
    surface.addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);

    const press = (el: HTMLElement, on: () => void, off?: () => void) => {
      let id = -1;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!this.enabled) return;
        id = e.pointerId;
        if (e.pointerType !== 'mouse') this.setMode('touch');
        el.classList.add('down');
        on();
      });
      const end = (e: PointerEvent) => {
        if (e.pointerId !== id) return;
        id = -1;
        el.classList.remove('down');
        off?.();
      };
      addEventListener('pointerup', end);
      addEventListener('pointercancel', end);
    };
    press(buttons.jump, () => { this.jumpQ = true; this.touchJump = true; }, () => { this.touchJump = false; });
    press(buttons.action, () => { this.actionQ = true; });
    press(buttons.swap, () => { this.swapQ = true; });

    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'Escape' || e.code === 'KeyP') this.pauseQ = true;
      if (!this.enabled) return;
      this.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      this.setMode('keys');
      if (e.code === 'Space') this.jumpQ = true;
      if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.actionQ = true;
      if (e.code === 'KeyQ' || e.code === 'Tab') this.swapQ = true;
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.reset());

    // iPad: no zoom, no selection, no callout
    for (const t of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    surface.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    surface.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }

  private setMode(m: Input['mode']) {
    if (m === this.mode || this.fixed) return;
    this.mode = m;
    this.onMode?.(m);
  }

  private moveStick(e: PointerEvent) {
    const R = 58;
    let dx = e.clientX - this.ox;
    let dy = e.clientY - this.oy;
    const d = hyp(dx, dy);
    if (d > R * 1.5) {
      // the base follows a thumb that wanders off
      const k = (d - R * 1.5) / d;
      this.ox += dx * k;
      this.oy += dy * k;
      this.stick.style.left = `${this.ox}px`;
      this.stick.style.top = `${this.oy}px`;
    }
    // with the thumb close to the edge of the screen there is less room: full speed comes sooner
    const room = (space: number) => Math.min(R, Math.max(22, space - 6));
    const rx = dx < 0 ? room(this.ox) : room(innerWidth - this.ox);
    const ry = dy < 0 ? R : room(innerHeight - this.oy);
    const o = response(dx / rx, dy / ry, this.v);
    this.touchX = o.x;
    this.touchY = -o.y;
    const k = d > R ? R / d : 1;
    this.knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  }

  private releaseStick() {
    this.stickId = -1;
    this.touchX = this.touchY = 0;
    this.stick.classList.remove('on');
    this.stick.style.left = this.stick.style.top = '';
    this.knob.style.transform = '';
  }

  reset() {
    this.keys.clear();
    this.releaseStick();
    this.lookId = -1;
    this.touchJump = false;
    this.jumpQ = this.actionQ = this.swapQ = false;
    this.mx = this.my = 0;
  }

  /** Called once per frame before reading. */
  poll(dt: number) {
    const k = this.keys;
    let x = this.touchX + (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let y = this.touchY + (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    let hold = this.touchJump || k.has('Space');
    if (k.size) {
      this.lookX += ((k.has('KeyL') ? 1 : 0) - (k.has('KeyJ') ? 1 : 0)) * 2.4 * dt;
      this.lookY += ((k.has('KeyK') ? 1 : 0) - (k.has('KeyI') ? 1 : 0)) * 1.5 * dt;
    }
    this.second = null;
    if (this.pads) {
      let i = 0;
      for (const g of navigator.getGamepads()) {
        if (!g?.connected || i > 1) continue;
        const was = this.prev[i]!;
        const btn = (n: number) => !!g.buttons[n]?.pressed;
        const hit = (n: number) => btn(n) && !was[n];
        const l = response(g.axes[0] ?? 0, g.axes[1] ?? 0, this.v, 0.16, 0.95);
        const px = l.x + (btn(15) ? 1 : 0) - (btn(14) ? 1 : 0);
        const py = -l.y + (btn(12) ? 1 : 0) - (btn(13) ? 1 : 0);
        if (i === 0) {
          x += px;
          y += py;
          hold ||= btn(0);
          if (px || py || g.buttons.some((b) => b.pressed)) this.setMode('pad');
          const r = response(g.axes[2] ?? 0, g.axes[3] ?? 0, this.v, 0.16, 0.95, 1.7);
          this.lookX += r.x * 3 * dt;
          this.lookY += r.y * 2 * dt;
          if (hit(0)) this.jumpQ = true;
          if (hit(2) || hit(1)) this.actionQ = true;
          if (hit(3) || hit(4) || hit(5)) this.swapQ = true;
          if (hit(9) || hit(8)) this.pauseQ = true;
        } else {
          this.two.x = px;
          this.two.y = py;
          this.two.jump = hit(0);
          this.two.hold = btn(0);
          this.second = this.two;
        }
        for (let n = 0; n < g.buttons.length; n++) was[n] = btn(n);
        i++;
      }
    }
    const d = hyp(x, y);
    if (d > 1) {
      x /= d;
      y /= d;
    }
    this.rawX = x;
    this.rawY = y;
    this.mx = this.enabled ? x : 0;
    this.my = this.enabled ? y : 0;
    this.jumpHeld = hold && this.enabled;
  }

  private take(k: 'jumpQ' | 'actionQ' | 'swapQ' | 'pauseQ') {
    const v = this[k];
    this[k] = false;
    return v && (this.enabled || k === 'pauseQ');
  }
  jump() { return this.take('jumpQ'); }
  action() { return this.take('actionQ'); }
  swap() { return this.take('swapQ'); }
  pause() { return this.take('pauseQ'); }
  /** Something pressed and not read yet. */
  get waiting() { return this.jumpQ; }
  /** Gamepad button read for menus. */
  menuPress() { const a = this.jumpQ; this.jumpQ = false; return a; }
}
