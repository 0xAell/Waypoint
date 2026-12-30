import type { PictureRun } from '../excursion/picture';
import type { Game } from '../game';
import type { Journey } from '../story/journey';
import type { Hud } from '../ui/hud';
import type { ControlCard } from '../ui/controls';
import { current, cycle, initial, point, scrollReading, visit, type Direction } from '../ui/focus';
import { bindings, padSlots } from './bindings';
import { neutral, type Input } from './input';
import { Pad } from './pad';
import { browseRecords } from '../album/remote';

const walkTargets = '.near .primary|.slips .slip|.district';
const prefer = [
  '.primary[data-do="tab:3"]',
  '.replace-print [data-do="camera:back"]',
  '.review-actions .secondary',
  '[data-do="take-scarf"]',
  '[data-do="road"]',
  '[data-do="print-now"]',
  '[data-position="0"]',
  '[data-position]',
  'nav .selected',
  '.review-actions .primary',
  '.review-actions [data-do="photos"]',
  '.air-ticket',
  '.answers .primary',
  '.primary',
  '[data-do="next"]',
].join('|');
const directions: Record<string, Direction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};
const click = (el: HTMLElement | undefined) => {
  if (el instanceof HTMLInputElement && el.id === 'copy-name') el.form?.requestSubmit();
  else el?.click();
};
type Panel = { scope: HTMLElement; first: string };
// A second native dialog can be open over the paused dispatch sheet.
// Native modal focus belongs to the top layer, not the first entry in the DOM.
function activeSheet() {
  return (
    document.activeElement?.closest<HTMLElement>('dialog[open]') ??
    document.querySelector<HTMLElement>('.night-route[open]') ??
    document.querySelector<HTMLElement>('.night-tickets[open],.night-mix[open]') ??
    document.querySelector<HTMLElement>('dialog[open]')
  );
}

/** Buttons for navigating sheets and dialogs intentionally never remap.
 * Gameplay controls call the same actions as keyboard and touch. */
export class Controller {
  readonly pad = new Pad();
  private context = '';
  private moving = false;
  private connected = false;
  private keyboard(event: KeyboardEvent) {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.isComposing ||
      (event.target instanceof Element && event.target.closest('.night-shelf, .night-tickets, .night-mix')) ||
      event.target instanceof HTMLTextAreaElement ||
      event.target instanceof HTMLInputElement
    )
      return;
    const direction = directions[event.code];
    if (!direction) return;
    const { j, card } = this;
    if (
      !card.active &&
      j.active &&
      !j.paused &&
      ['game', 'sheet', 'pocket', 'plate', 'picture', 'typeset', 'camera', 'intro', 'walk', 'arcade', 'bags', 'air'].includes(
        j.phase,
      )
    )
      return;
    if (
      !card.active &&
      j.active &&
      !j.paused &&
      j.phase === 'reader' &&
      j.world.bus.reader.look === 'read' &&
      (direction === 'left' || direction === 'right')
    )
      return;
    const panel = this.panel();
    if (!panel) return;
    point(panel.scope, direction, panel.first);
    event.preventDefault();
  }
  constructor(
    private g: Game,
    private j: Journey,
    private input: Input,
    private hud: Hud,
    private card: ControlCard,
    private pauseOnLoss: () => void,
    private pictures: PictureRun,
  ) {
    addEventListener('keydown', (e) => this.keyboard(e), { capture: true });
    addEventListener('blur', () => this.pad.blur());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pad.blur();
    });
  }
  private panel(): Panel | undefined {
    const { j, g, hud } = this;
    const dialog = activeSheet();
    if (dialog)
      return {
        scope: dialog,
        first:
          '[data-keep]|[data-page][aria-pressed="true"]|[data-panel][aria-pressed="true"]|[data-save="back"]|[data-save="close"]',
      };
    if (j.active) {
      if (j.paused) return { scope: j.root.querySelector<HTMLElement>('.intermission')!, first: '[data-do="resume"]' };
      if (['air', 'walk', 'arcade', 'bags'].includes(j.phase) || (j.field && !j.field.review)) return;
      const scope = j.root.querySelector<HTMLElement>('.layer')!;
      if (j.phase === 'barrow') return { scope, first: '.line-choice|.throw-paper|.ride-options .btn' };
      if (j.phase === 'reader') return { scope, first: '.next-leaf' };
      if (j.phase === 'records') return { scope, first: '.deck-play|.record-line' };
      if (j.phase === 'hatbox') return { scope, first: '.hat-ask' };
      if (j.phase === 'gazette') return { scope, first: '.spot-block|.news-forward|.news-link' };
      if (j.phase === 'tin') return { scope, first: '.set-fork|.tin-go' };
      if (j.phase === 'game') return { scope, first: '.shutter|.freeze|[data-pad]|.tip' };
      return { scope, first: prefer };
    }
    if (g.mode === 'drive') return;
    if (g.mode === 'paused') {
      const sheet = document.querySelector<HTMLElement>('#manhattan:not([hidden]) .ms-panel:not([hidden])');
      if (sheet) return { scope: sheet, first: '[data-city="resume"]|[data-city="begin"]|[data-city="again"]' };
    }
    if (g.mode === 'dialog') return { scope: hud.root.querySelector<HTMLElement>('.dialog')!, first: '.yes' };
    return { scope: hud.screen, first: '.confirmation .secondary|.wp-play|.city-start|.story-start|.resume|.primary' };
  }
  private back(scope: HTMLElement) {
    const { card, g, j } = this;
    if (card.active) return card.back();
    if (scope.matches('dialog')) {
      (
        scope.querySelector<HTMLButtonElement>('.ns-files:not([hidden]) [data-night="done"]') ??
        scope.querySelector<HTMLButtonElement>('[data-stub="close"],[data-night="back"],[data-mix="close"],[data-run="cancel"]') ??
        scope.querySelector<HTMLButtonElement>('[data-save="back"]') ??
        scope.querySelector<HTMLButtonElement>('[data-save="close"],[data-leave]')
      )?.click();
    } else if (j.active) j.key('Escape');
    else if (g.mode === 'dialog') this.input.onAction('two');
    else if (g.mode === 'report') scope.querySelector<HTMLButtonElement>('.r-btns .text-link')?.click();
    else {
      const cancel = scope.querySelector<HTMLButtonElement>('.confirmation .secondary');
      if (cancel) cancel.click();
      else this.input.onAction('pause');
    }
  }
  private browse({ scope, first }: Panel, dt: number) {
    const { pad: p, j, g, card } = this;
    if (card.active && card.listening) {
      if (p.hit(9) || p.hit(8)) card.back();
      else {
        const n = padSlots.find((id) => p.hit(id));
        if (n !== undefined) card.bindButton(n);
      }
      return;
    }
    if (this.pictures.active && this.pictures.pad(p, dt)) return;
    if (p.hit(1) || (p.hit(9) && scope.matches('dialog'))) return this.back(scope);
    if (scope.hasAttribute('aria-busy') && scope.getAttribute('aria-busy') === 'true') return;
    if (browseRecords(scope,p)) return;
    if (g.mode === 'dialog' && p.hit(2)) {
      scope.querySelector<HTMLButtonElement>('.d-listen:not([hidden])')?.click();
      return;
    }
    let arrow = p.nav;
    if (j.active && !j.paused && !scope.matches('dialog')) {
      if (j.phase === 'intro' && p.move.y < -0.6) {
        j.key('KeyW');
        arrow = p.arrow;
      }
      if (j.phase === 'game') {
        if (p.hit(2) || p.hit(3)) return j.key(p.hit(2) ? 'KeyH' : 'KeyR');
        const task = j.workshop?.task;
        if (task === 'roll' || task === 'whales') {
          this.walkAxes();
          arrow = p.arrow;
          if (task === 'whales' && (p.move.x || p.move.y)) visitUnlessAlready(scope, '.shutter');
        }
      } else if (j.phase === 'barrow') {
        if (p.hit(2) || p.hit(3)) return j.key(p.hit(2) ? 'KeyH' : j.world.backStep?.requesting ? 'KeyF' : 'KeyC');
      } else if (j.phase === 'reader') {
        if (p.hit(2) || p.hit(3)) return j.key(p.hit(2) ? 'KeyF' : 'KeyZ');
      } else if (j.phase === 'hatbox') {
        if (p.hit(2)) return j.key('KeyH');
      } else if (j.phase === 'gazette') {
        if (p.hit(2) || p.hit(3)) return j.key(p.hit(2) ? 'KeyH' : 'KeyF');
      } else if (j.phase === 'tin') {
        if (p.hit(2) || p.hit(3)) return j.key(p.hit(2) ? 'KeyF' : 'KeyE');
      } else if (j.phase === 'typeset') {
        if (p.hit(2) || p.hit(3)) return j.key(p.hit(2) ? 'KeyH' : 'KeyZ');
        if (arrow && current(scope)?.matches('[data-position]')) {
          j.key('Arrow' + arrow[0].toUpperCase() + arrow.slice(1));
          return;
        }
      } else if (j.pocket) {
        if (p.hit(2) || p.hit(3)) return j.key(p.hit(2) ? 'KeyF' : 'KeyZ');
        if (p.move.x || p.move.y) j.pocket.turn(dt * 3.24 * p.move.x, dt * 2.43 * p.move.y);
        arrow = p.arrow;
      } else if (j.phase === 'sheet' && p.hit(2)) return j.key('KeyF');
      else if ((j.phase === 'plate' || j.phase === 'picture') && (p.throttle > 0.2 || p.brake > 0.2) && p.zoom)
        return j.key(p.zoom < 0 ? 'ArrowLeft' : 'ArrowRight');
    }
    if (!scope.contains(document.activeElement) || document.activeElement === scope) visit(initial(scope, first));
    if (arrow === 'left' || arrow === 'right') {
      const input = document.activeElement;
      if (input instanceof HTMLInputElement && input.type === 'range' && scope.contains(input)) {
        if (arrow === 'right') input.stepUp();
        else input.stepDown();
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
    }
    if (p.hit(4) || p.hit(5)) cycle(scope, p.hit(5));
    else if (arrow) point(scope, arrow, first);
    else if (p.hit(0) || (p.hit(9) && g.mode === 'title' && !j.active)) {
      const focus = current(scope) ?? initial(scope, first);
      if (focus) click(focus);
      else if (j.active && !j.paused) j.key('Enter');
      return;
    }
    if (p.look.y && !(this.pictures.active && scope.dataset.page === 'finder'))
      scrollReading(scope, p.look.y * dt * Math.max(350, innerHeight * 0.96));
  }
  private walkAxes() {
    const { x, y } = this.pad.move,
      s = this.input.stick;
    s.steer = -x;
    s.forward = Math.max(0, -y);
    s.back = Math.max(0, y);
    s.x = this.pad.look.x;
    s.y = this.pad.look.y;
  }
  private foot() {
    const { j, pad: p } = this,
      w = j.root;
    this.walkAxes();
    const s = this.input.stick;
    s.hold = p.holding(2);
    if (p.move.x || p.move.y || p.look.x || p.look.y) {
      if (!this.moving && w.contains(document.activeElement)) (document.activeElement as HTMLElement)?.blur();
      this.moving = true;
    } else this.moving = false;
    if (p.arrow) {
      point(w, p.arrow, walkTargets);
      return;
    }
    if (p.tapped(0)) {
      const el = current(w);
      if (el) {
        el.blur();
        el.click();
      } else j.key('KeyE');
    } else if (p.tapped(1)) {
      const el = current(w);
      if (el) el.blur();
      else
        (
          w.querySelector<HTMLButtonElement>('[data-do="cancel"],[data-do="market"]') ??
          w.querySelector<HTMLButtonElement>('[data-do="back-cab"],[data-do="front"]')
        )?.click();
    } else
      this.keys([
        [2, 'Space'],
        [3, 'KeyJ'],
        [4, 'KeyV'],
        [5, 'KeyH'],
        [10, 'KeyR'],
        [11, 'KeyC'],
      ]);
  }
  private keys(list: [number, string][]) {
    for (const [slot, key] of list)
      if (this.pad.tapped(slot)) {
        this.j.key(key);
        return true;
      }
    return false;
  }
  private fly() {
    this.walkAxes();
    this.input.stick.hold = this.pad.holding(0) || this.pad.holding(5);
    this.keys([
      [1, 'KeyJ'],
      [2, 'KeyG'],
      [3, 'KeyC'],
      [4, 'KeyH'],
      [10, 'KeyR'],
    ]);
  }
  private camera() {
    this.walkAxes();
    const s = this.input.stick,
      p = this.pad;
    if (p.look.x || p.look.y) {
      s.steer = -p.look.x * 0.35;
      s.back = Math.max(0, p.look.y * 0.35);
      s.forward = Math.max(0, -p.look.y * 0.35);
    }
    if (
      this.keys([
        [0, 'Space'],
        [1, 'Escape'],
        [2, 'KeyV'],
        [3, 'KeyJ'],
        [4, 'KeyQ'],
        [5, 'KeyF'],
        [10, 'KeyG'],
        [11, 'KeyR'],
      ])
    )
      return;
    if (p.zoom) this.j.key(p.zoom > 0 ? 'Equal' : 'Minus');
    else if (p.arrow) this.j.key(p.arrow === 'up' || p.arrow === 'down' ? 'KeyL' : 'KeyT');
  }
  private consoleFocus = false;
  // Stay in the live cab. Steering, analog pedals and emergency braking
  // work while the D-pad and shoulders reach every switch in the bank.
  private inCab() {
    const p=this.pad
    const console=this.input.surface
    if(console?.inspecting){
      this.consoleFocus=false
      const key=p.tapped(11)||p.tapped(1)?'forward':p.tapped(4)?'switches':p.tapped(5)?'selector':p.tapped(0)?'use':p.arrow
      if(key)console.navigate?.(key)
      return true
    }
    if(!this.consoleFocus&&!p.tapped(11))return false
    const scope=document.querySelector<HTMLElement>('#manhattan:not([hidden]) .ms-road:not([hidden]):not(.minimal):not(.on-stand) .ms-circuit')
    if(!scope){this.consoleFocus=false;return false}
    if(!this.consoleFocus){
      if(scope.hidden)this.input.onAction('desk')
      this.consoleFocus=true
      if(!scope.hidden)visit(initial(scope,'.ready'))
      return true
    }
    if(p.tapped(11)||p.tapped(1)){
      this.consoleFocus=false
      current(scope)?.blur()
      if(!scope.hidden)this.input.onAction('desk')
      return true
    }
    if(scope.hidden)return true
    if(p.arrow)point(scope,p.arrow,'.ready')
    else if(p.tapped(4)||p.tapped(5))cycle(scope,p.tapped(5))
    else if(p.tapped(0)){
      const target=current(scope)
      if(target){click(target);visit(current(scope)??(target.matches(':enabled')?target:initial(scope,'.ready')))}
      else visit(initial(scope,'.ready'))
    }else if(!scope.contains(document.activeElement))visit(initial(scope,'.ready'))
    return true
  }
  private drive() {
    const { input: i, pad: p } = this,
      s = i.stick;
    s.steer = -p.move.x;
    if (i.onFoot) {
      this.consoleFocus=false;
      if(i.onDeck?.(p))return;
      s.forward = Math.max(-p.move.y, p.throttle, 0);
      s.back = Math.max(p.move.y, p.brake, 0);
      s.x = p.look.x;
      s.y = p.look.y;
      s.hold = p.holding(2);
      if (p.tapped(0)) i.onAction('doors');
      else if (p.tapped(1)) i.onAction('bags');
      else if (p.tapped(3)) i.onAction('camera');
      else if (p.tapped(4)) i.onAction('exit');
      else if (p.tapped(5)) i.onAction('remind');
      else if (p.tapped(11)) i.onAction('reset');
      else if (p.tapped(12)) i.onAction('rear');
      else if (p.tapped(13)) i.onAction('picture');
      return;
    }
    s.forward = p.throttle;
    s.back = p.brake;
    s.x = p.look.x;
    s.y = p.look.y;
    s.hold = p.holding(2);
    if(this.inCab()||i.onDeck?.(p))return;
    if (p.holding(11) && p.tapped(3) && this.g.freeDrive && !this.g.tour) i.onAction('picture');
    else if (p.tapped(0)) i.onAction('doors');
    else if (p.tapped(1)) i.onAction('bags');
    else if (p.tapped(3)) i.onAction('camera');
    else if (p.tapped(4)) i.onAction('lights');
    else if (p.tapped(5)) i.onAction('horn');
    else if (p.tapped(10)) i.onAction('radio');
    else if (p.tapped(11)) i.resetLook();
    else if (p.hit(12)) i.onAction('assist');
    else if (p.hit(13)) i.onAction('reset');
    else if (p.hit(14)) i.onAction('slow');
    else if (p.hit(15) && !this.g.tour) i.onAction('course');
  }
  private signature() {
    const { j, g, hud } = this;
    const dialog = activeSheet();
    if (dialog) return dialog.className + (this.pictures.active ? this.pictures.state : '');
    if (j.active) return j.paused ? 'break' : j.phase + (j.field?.review ? '.review' : '');
    return g.mode === 'title' || g.mode === 'paused' ? hud.screen.className : g.mode;
  }
  private route(dt: number) {
    const { card, j, g, pad: p } = this;
    const dialog = activeSheet();
    // The same single action is available by gamepad, pointer and keyboard.
    if (!dialog && !j.active && g.mode === 'title' && this.hud.atPlatform) {
      if (p.hit(0) || p.hit(9)) this.hud.onPlay();
      return;
    }
    if (p.hit(8)) {
      if (dialog) return card.active ? card.back() : undefined;
      if (j.active && !j.paused) j.pause();
      else if (!j.active && g.mode === 'drive') this.input.onAction('pause');
      card.open('gamepad');
      return;
    }
    if (!dialog && p.hit(9)) {
      if (j.active) return j.key('KeyP');
      if (g.mode === 'drive' || hudGuide(this.hud)) return this.input.onAction('pause');
    }
    const panel = this.panel();
    if (panel||!bindings.pad) this.consoleFocus=false;
    if (panel) this.browse(panel, dt);
    else if (!j.active) this.drive();
    else if (j.phase === 'air') this.fly();
    else if (j.phase === 'camera') this.camera();
    else this.foot();
  }
  update(dt: number) {
    const { pad: p, card, input } = this;
    if (!document.hasFocus()) return;
    p.sample(dt);
    if (p.connected !== this.connected || card.active) {
      this.connected = p.connected;
      card.sample(p.connected, p.values, p.axes);
    }
    if (!p.live) {
      this.consoleFocus=false;
      if (this.context) input.stick = neutral();
      this.context = '';
      if (p.disconnected && bindings.pad) {
        if (this.j.active || this.g.mode === 'drive') this.pauseOnLoss();
        bindings.usingPad(false);
      }
      return;
    }
    input.stick = neutral();
    const before = this.signature();
    if (this.context && before !== this.context) p.fence();
    this.context = before;
    this.route(dt);
    if (this.context !== this.signature()) {
      this.context = this.signature();
      p.fence();
      input.stick = neutral();
    }
  }
}

function visitUnlessAlready(root: HTMLElement, selector: string) {
  if (document.activeElement?.matches(selector)) return;
  visit(root.querySelector<HTMLElement>(selector) ?? undefined);
}
function hudGuide(hud: Hud) {
  return hud.screen.classList.contains('guide');
}
