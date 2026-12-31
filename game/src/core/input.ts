import { Magnifier } from './magnifier';
import type { DragControl } from './grip';
import { WalkingThumb } from './thumb';
import { bindings } from './bindings';
import type { Pad } from './pad';
/** Optional direct manipulation of a physical cab control. A captured
 * pointer belongs to one control or to the camera for its whole gesture. */
export interface SurfaceControl {
  readonly active: boolean;
  readonly inspecting?:boolean;
  navigate?(key:string):void;
  down(e: PointerEvent, el: HTMLElement): boolean;
  cursor(e: PointerEvent, el: HTMLElement): string;
  move(e: PointerEvent): void;
  up(e: PointerEvent): void;
  clear(): void;
}
export interface PadState {
  forward: number;
  back: number;
  steer: number;
  hold: boolean;
  x: number;
  y: number;
}
export const neutral = (): PadState => ({ forward: 0, back: 0, steer: 0, hold: false, x: 0, y: 0 });
export type Action =
  | 'exit'
  | 'doors'
  | 'lights'
  | 'horn'
  | 'camera'
  | 'reset'
  | 'mute'
  | 'radio'
  | 'walk-cab'
  | 'pause'
  | 'one'
  | 'two'
  | 'wiper' | 'demist'
  | 'selector' | 'switches'
  | 'frontDoor' | 'rearDoor' | 'desk' | 'starter' | 'selectR' | 'selectN' | 'selectD' | 'knee' | 'ramp' | 'retard'
  | 'enter'
  | 'assist'
  | 'slow'
  | 'course'
  | 'picture'
  | 'shutter'
  | 'guide'
  | 'packet'
  | 'remind'
  | 'rear'
  | 'bags';

const KEYS: Record<string, Action> = {
  KeyQ: 'exit',
  KeyE: 'doors',
  Semicolon: 'frontDoor',
  Quote: 'rearDoor',
  KeyJ: 'packet',
  KeyZ: 'guide',
  KeyF: 'remind',
  KeyL: 'lights',
  KeyH: 'horn',
  KeyC: 'camera',
  KeyR: 'reset',
  KeyM: 'mute',
  KeyN: 'radio',
  KeyG: 'assist',
  KeyT: 'slow',
  KeyX: 'course',
  KeyB: 'bags',
  KeyY: 'rear',
  KeyV: 'picture',
  Slash: 'shutter',
  KeyP: 'pause',
  Escape: 'pause',
  Digit1: 'one',
  Digit2: 'two',
  Digit3: 'starter',
  Digit4: 'selectR',
  Digit5: 'selectN',
  Digit6: 'selectD',
  Digit7: 'knee',
  Digit8: 'ramp',
  Digit9: 'retard',
  Digit0: 'desk',
  Minus: 'switches',
  Equal: 'selector',
  Comma: 'wiper',
  Period: 'demist',
  Enter: 'enter',
};

export class Input {
  stick = neutral();
  surface?: SurfaceControl;
  // A raised switch can cover the otherwise clickable instrument panel.
  foregroundTap?: (e: PointerEvent) => boolean | DragControl;
  canWalk?:()=>boolean;
  magnify?:(delta:number)=>void;
  rollCloser?:(x:number,y:number)=>boolean;
  private readonly lens:Magnifier;
  private readonly thumb=new WalkingThumb(()=>!this.magnify&&!!this.canWalk?.());
  private crossing=false;
  onDeck?: (pad: Pad) => boolean;
  private turning = false;
  private held = new Set<string>();
  private pointers = new Map<number, HTMLElement>();
  private pedals = new Map<number, {y:number;span:number;start:number;force:number}>();
  onAction: (a: Action) => void = () => {};
  lookX = 0;
  lookY = 0;
  grasp?: (event:PointerEvent)=>DragControl|undefined;
  private drag: { id: number; x: number; y: number; grip?:DragControl } | null = null;

  constructor(private canvas: HTMLElement) {
    this.lens=new Magnifier(canvas,()=>this.magnify,()=>{
      this.drag?.grip?.release(true);
      this.drag=null;
    },(x,y)=>this.rollCloser?.(x,y)??false);
    addEventListener('pointerdown', () => bindings.usingPad(false), { capture: true });
    addEventListener('keydown', () => bindings.usingPad(false), { capture: true });
    addEventListener('keydown', (e) => {
      if (e.target instanceof Element && e.target.closest('dialog[open]')) return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const code = bindings.key(e.code);
      if (!code) return;
      // Space and Enter must retain native activation on a focused
      // control even if flying has been assigned a different key.
      if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement?.closest('button,[role="button"]'))
        return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      const key = KEYS[code];
      if (e.shiftKey && key === 'radio') return;
      const a = e.shiftKey && key === 'bags' ? 'walk-cab' : key;
      // Crossing from walking to driving clears movement. A repeated
      // keydown cannot restore gas until the physical key is pressed again.
      if (e.repeat && !this.held.has(code)) return;
      if (!e.repeat && a) {
        this.onAction(a);
        // A shortcut can move focus to a search box. The keystroke
        // that opened it must not become the first search character.
        if (document.activeElement?.closest('dialog[open]')) {
          e.preventDefault();
          return;
        }
      }
      this.held.add(code);
    });
    addEventListener('keyup', (e) => this.held.delete(bindings.key(e.code)));
    addEventListener('blur', () => this.clear());

    // Track each finger separately. A thumb can keep accelerating when the
    // steering finger lifts, leaves its target or is claimed by the OS.
    document.querySelectorAll<HTMLElement>('[data-hold],[data-pedal]').forEach((key) => {
      key.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        this.pointers.set(e.pointerId, key);
        // The touring coach has pressure-sensitive treadles. A thumb
        // starts at an easy pull. Slide up to press, down to feather.
        if(e.pointerType==='touch' && key.matches('.night-service:not(.night-guide) .ms-go [data-pedal]')){
          const start=key.dataset.pedal==='KeyS'?.78:.6;
          const span=Math.max(41,Math.min(68,key.getBoundingClientRect().height*.76));
          this.pedals.set(e.pointerId,{y:e.clientY,start,span,force:start});
          key.style.setProperty('--pressure',String(start));
        }
        key.setPointerCapture(e.pointerId);
        key.classList.add('pressed');
      });
      key.addEventListener('pointermove',e=>{
        const pedal=this.pedals.get(e.pointerId);
        if(!pedal || key!==this.pointers.get(e.pointerId))return;
        pedal.force=Math.max(0,Math.min(1,pedal.start+(pedal.y-e.clientY)/pedal.span));
        key.style.setProperty('--pressure',pedal.force.toFixed(3));
      });
      const release = (e: PointerEvent) => {
        this.pointers.delete(e.pointerId);
        this.pedals.delete(e.pointerId);
        if (![...this.pointers.values()].includes(key)){
          key.classList.remove('pressed');
          key.style.removeProperty('--pressure');
        }
      };
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
        key.addEventListener(event, release);
      key.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    canvas.addEventListener('pointerdown', (e) => {
      // A grip already under the finger belongs to the fitting. Empty
      // lower-left space remains the walking pad, including a second touch.
      const contact = this.foregroundTap?.(e);
      const grip=!this.drag && !this.surface?.active && e.button===0
        ? (typeof contact === 'object' ? contact : this.grasp?.(e)) : undefined;
      if (!grip && this.thumb.down(e,canvas))return;
      if (this.drag || this.surface?.active || e.button !== 0) return;
      if (!contact && this.surface?.down(e, canvas)) {
        canvas.style.cursor = 'grabbing';
        canvas.setPointerCapture(e.pointerId);
        return;
      }
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, grip };
      canvas.setPointerCapture(e.pointerId);
    });
    for (const ev of ['pointerup','pointercancel','lostpointercapture'] as const) {
      canvas.addEventListener(ev,(e)=>{
        // Even a thumb that comes all the way back to its starting
        // pixel has finished a walk. Don't commit a tap beneath it.
        if(this.thumb.release(e)&&ev==='pointerup') {
          e.stopImmediatePropagation();
          return;
        }
        const drag=this.drag;
        if(drag?.id===e.pointerId && drag.grip?.held){
          drag.grip.release(ev!=='pointerup');
          this.drag=null;
          canvas.style.cursor='';
          if(ev==='pointerup')e.stopImmediatePropagation();
          return;
        }
        if (!this.surface?.active) return;
        this.surface.up(e);
        if (!this.surface.active) canvas.style.cursor = '';
      });
    }
    canvas.addEventListener('lostpointercapture', (e) => {
      if (this.drag?.id === e.pointerId) this.drag = null;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (this.thumb.move(e))return;
      if (!this.drag && this.surface) {
        if (this.surface.active) this.surface.move(e);
        else if (e.pointerType === 'mouse') {
          const cue = this.surface.cursor(e,canvas);
          if (canvas.style.cursor!==cue) canvas.style.cursor = cue;
        }
        return;
      }
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      if(d.grip) {
        if(d.grip.move(e.clientX-d.x,e.clientY-d.y)){
          if(d.grip.held) canvas.style.cursor='grabbing';
          return;
        }
        d.grip=undefined;
      }
      this.turn((d.x - e.clientX) * 0.005, (e.clientY - d.y) * 0.004);
      d.x = e.clientX;
      d.y = e.clientY;
    });
  }
  clear(keepForward = false) {
    this.lens.clear();
    if(!this.crossing)this.thumb.clear();
    for (const key of this.held) {
      if (!keepForward || (key !== 'KeyW' && key !== 'ArrowUp')) this.held.delete(key);
    }
    this.pointers.forEach(key=>{ key.classList.remove('pressed');key.style.removeProperty('--pressure'); });
    this.pedals.clear();
    this.pointers.clear();
    this.stick = neutral();
    this.resetLook();
  }
  /** Camera motion belongs to fixed simulation steps, not the number
   * of animation callbacks or controller polls in a second. */
  rotate(dt: number) {
    const x = this.stick.x + this.any('KeyO') - this.any('KeyU');
    const y = this.stick.y + this.any('KeyK') - this.any('KeyI');
    this.turning = !!(x || y);
    if (this.turning) this.turn(-Math.max(-1, Math.min(1, x)) * dt * 2.23, Math.max(-1, Math.min(1, y)) * dt * 1.34);
  }
  private turn(x: number, y: number) {
    const { sensitivity, invert } = bindings.tuning;
    const yaw = x * sensitivity / 100;
    const pitch = y * (invert ? -1 : 1) * sensitivity / 100;
    if(this.turnView){ this.turnView(yaw,pitch); return; }
    this.lookX += yaw;
    this.lookY = Math.max(-.35, Math.min(.7, this.lookY+pitch));
  }
  resetLook() {
    this.turning = false;
    this.drag?.grip?.release(true);
    this.surface?.clear();
    if(this.canvas.style?.cursor)this.canvas.style.cursor='';
    this.drag = null;
    this.lookX = this.lookY = 0;
  }
  get dragging() {
    return this.drag !== null || this.turning;
  }
  private any(...codes: string[]) {
    for (const code of codes) if (this.held.has(code)) return 1;
    let pressure=0;
    for(const [pointer,key] of this.pointers){
      if(codes.includes(key.dataset.hold??key.dataset.pedal!))
        pressure=Math.max(pressure,this.pedals.get(pointer)?.force??1);
    }
    return pressure;
  }
  onFoot = false;
  // A player holding the camera has priority over an automatic turn.
  turnView?: (right:number, down:number)=>void;
  private triggerHold = false;
  /** A step across the last row must not act like releasing and
   * pressing the movement keys again. Never carry vehicle actions. */
  throughAisle(change:()=>void) {
    const keys=[...this.held].filter(k=>/^(Key[WASDUOIK]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(k));
    const {forward,back,steer,x,y}=this.stick;
    const drag=this.drag?.grip ? null : this.drag;
    // The same canvas still has capture. Leave the physical camera
    // gesture intact, even if either scene clears its own focus state.
    this.crossing=true;
    try {change();} finally {this.crossing=false;}
    this.drag=drag;
    for(const key of keys)this.held.add(key);
    Object.assign(this.stick,{forward,back,steer,x,y});
    this.triggerHold=false;
  }
  handOff() {
    const { forward, back, steer } = this.stick;
    this.triggerHold = forward > 0.05 || back > 0.05 || Math.abs(steer) > 0.15;
    this.clear();
    // An animation frame can contain several physics ticks. Don't
    // mistake reset's synthetic neutral for an actual pad sample.
    if (this.triggerHold) Object.assign(this.stick, { forward, back, steer });
  }
  get running() {
    return this.any('ShiftLeft', 'ShiftRight') === 1 || this.space;
  }
  get shoulder() {
    return this.any('BracketLeft') - this.any('BracketRight');
  }
  get space() {
    return this.held.has('Space') || this.stick.hold;
  }
  controls() {
    if (!this.stick.forward && !this.stick.back && Math.abs(this.stick.steer) < 0.15) this.triggerHold = false;
    const walk=this.thumb;
    if((walk.forward||walk.steer)&&!walk.allowed())walk.clear();
    const reverse = Math.max(this.any('KeyS', 'ArrowDown'), this.triggerHold ? 0 : this.stick.back,-walk.forward);
    const steer = this.any('KeyA', 'ArrowLeft') - this.any('KeyD', 'ArrowRight');
    return {
      throttle: Math.max(this.any('KeyW', 'ArrowUp'), this.triggerHold ? 0 : this.stick.forward, walk.forward),
      brake: Math.max(reverse, this.space ? 1 : 0),
      reverse,
      steer: steer || walk.steer || (this.triggerHold ? 0 : this.stick.steer),
    };
  }
}
