import { bindings } from './bindings';
import type { Direction } from '../ui/focus';

const zero = { x: 0, y: 0 };
export function radial(a: number, b: number, r: number) {
  const length = Math.hypot(a, b);
  if (!(length > r)) return zero;
  const scale = (Math.min(1, length) - r) / (length * (1 - r));
  return { x: a * scale, y: b * scale };
}

const direction = (x: number, y: number): Direction | undefined => {
  if (Math.max(Math.abs(x), Math.abs(y)) < 0.49) return;
  return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down';
};

/** First intentional input wins. Only use the standardized layout, never
 * infer a player's controller from an identifying device name. */
export class Pad {
  private selected = -1;
  private quarantine = false;
  private needsRelease = false;
  private previous = 0;
  private held = 0;
  private pressed = 0;
  private repeat = 0;
  private key?: Direction;
  private zoomKey = 0;
  private zoomTimer = 0;
  private moveLocked = false;

  axes = [0, 0, 0, 0];
  values = Array<number>(16).fill(0);
  move = zero;
  look = zero;
  nav?: Direction;
  arrow?: Direction;
  zoom = 0;
  live = false;
  disconnected = false;
  get connected() {
    return this.selected !== -1;
  }
  get idle() {
    return !(this.held || this.move.x || this.move.y || this.look.x || this.look.y || this.throttle || this.brake);
  }
  get throttle() {
    return this.trigger(7);
  }
  get brake() {
    return this.trigger(6);
  }
  private trigger(i: number) {
    return this.values[i] > 0.045 ? (this.values[i] - 0.045) / 0.955 : 0;
  }
  hit(i: number) {
    return (this.pressed & (1 << i)) !== 0;
  }
  down(i: number) {
    return (this.held & (1 << i)) !== 0;
  }
  tapped(i: number) {
    return this.hit(bindings.button(i));
  }
  holding(i: number) {
    return this.down(bindings.button(i));
  }
  /** A held control can't turn into a different action on a page change. */
  fence() {
    this.needsRelease = this.previous !== 0;
    this.moveLocked = !!(this.move.x || this.move.y);
    this.key = undefined;
    this.zoomKey = 0;
  }
  blur() {
    this.quarantine = this.connected;
    this.live = false;
    this.fence();
  }

  private read() {
    let list: ReturnType<Navigator['getGamepads']>;
    try {
      list = navigator.getGamepads?.() ?? [];
    } catch {
      return;
    }
    let candidate: Gamepad | undefined;
    for (const pad of list) {
      if (!pad || !pad.connected || pad.mapping !== 'standard' || pad.buttons.length < 16) continue;
      if (this.selected === pad.index) candidate = pad;
      if (pad.buttons.some((b) => b.pressed) || pad.axes.some((a, i) => i < 4 && Math.abs(a) > 0.5)) {
        if (pad.index === this.selected || !this.connected || (!this.previous && this.idle)) return pad;
      }
      candidate ??= pad;
    }
    // Report the unplugged pad first, even if another one is present.
    if (!this.connected || candidate?.index === this.selected) return candidate;
  }
  sample(dt: number) {
    if (this.live && !bindings.pad) this.blur();
    const gamepad = this.read();
    this.disconnected = !gamepad && this.connected;
    this.live = false;
    this.nav = this.arrow = undefined;
    this.zoom = 0;
    if (!gamepad) {
      if (this.disconnected) {
        this.selected = -1;
        this.held = this.pressed = this.previous = 0;
        this.move = this.look = zero;
        this.axes.fill(0);
        this.values.fill(0);
        this.quarantine = false;
        this.fence();
      }
      return;
    }
    this.selected = gamepad.index;
    const threshold = bindings.tuning.deadzone / 100;
    for (let i = 0; i < 4; i++) this.axes[i] = gamepad.axes[i] || 0;
    const first = bindings.tuning.southpaw ? 2 : 0;
    const second = 2 - first;
    this.move = radial(this.axes[first], this.axes[first + 1], threshold);
    this.look = radial(this.axes[second], this.axes[second + 1], threshold);
    let raw = 0;
    for (let i = 0; i < 16; i++) {
      const button = gamepad.buttons[i];
      this.values[i] = button.value;
      if (button.pressed || button.value > 0.55) raw |= 1 << i;
    }
    if (!raw) this.needsRelease = false;
    this.pressed = this.needsRelease ? 0 : raw & ~this.previous;
    this.previous = raw;
    this.held = this.needsRelease ? 0 : raw;
    if (!this.move.x && !this.move.y) this.moveLocked = false;
    if (this.quarantine) {
      if (!raw && this.idle) this.quarantine = false;
      return;
    }
    if (!bindings.pad) {
      // A resting pad must not fight keyboard and pointer users.
      const intent =
        !!this.pressed ||
        Math.max(
          Math.abs(this.move.x),
          Math.abs(this.move.y),
          Math.abs(this.look.x),
          Math.abs(this.look.y),
          this.throttle,
          this.brake,
        ) > 0.28;
      if (!intent) return;
      bindings.usingPad(true);
    }
    this.live = true;

    const arrows = this.down(12)
      ? 'up'
      : this.down(13)
        ? 'down'
        : this.down(14)
          ? 'left'
          : this.down(15)
            ? 'right'
            : undefined;
    const key = arrows ?? (!this.moveLocked ? direction(this.move.x, this.move.y) : undefined);
    this.repeat -= dt;
    if (key && (key !== this.key || this.repeat <= 0)) {
      this.repeat = key !== this.key ? 0.37 : 0.127;
      this.nav = key;
      this.arrow = arrows;
    }
    this.key = key;
    const zoomKey = (this.throttle > 0.25 ? 1 : 0) - (this.brake > 0.25 ? 1 : 0);
    this.zoomTimer -= dt;
    if (zoomKey && (zoomKey !== this.zoomKey || this.zoomTimer <= 0)) {
      this.zoomTimer = zoomKey === this.zoomKey ? 0.104 : 0.25;
      this.zoom = zoomKey;
    }
    this.zoomKey = zoomKey;
  }
}
