import type { Pad } from '../core/pad';
import { current, cycle, initial, point, visit, type Direction } from '../ui/focus';

/** The same lamp, record buttons and timeline for the keyboard and a
 * standard controller. There is no second player or private focus order. */
export class RecordRemote {
  constructor(
    private node: HTMLElement,
    lifetime: AbortSignal,
  ) {
    addEventListener('keydown', (e) => this.keyboard(e), { capture: true, signal: lifetime });
  }
  private get popup() {
    return this.node.querySelector<HTMLElement>('.nr-listen:not([hidden])');
  }
  private target() {
    return this.node.querySelector('.nr-drawer:not([hidden])') ? '[data-night="play"]' : '[data-night="menu"]';
  }
  private enter() {
    const popup = this.popup;
    visit(popup ? initial(popup, 'input') : initial(this.node, this.target()));
  }
  private back() {
    const options = this.node.querySelector<HTMLButtonElement>('[data-night=tools][aria-expanded=true]');
    if (options) { options.click(); visit(options); return; }
    if(this.node.querySelector('.nr-angles:not([hidden])')) {
      this.node.querySelector<HTMLButtonElement>('[data-night=look]')?.click();
      visit(initial(this.node,'[data-night=look]'));
      return;
    }
    const book = this.popup?.querySelector<HTMLButtonElement>('.nr-book:not([hidden]) [data-night=bookDone]');
    if (book) {
      book.click();
      visit(initial(this.popup!, '[data-night=book]'));
      return;
    }
    const mixing = this.popup?.querySelector<HTMLButtonElement>(
      '.nr-balance:not([hidden]) [data-night=levelsDone]',
    );
    if (mixing) {
      mixing.click();
      visit(initial(this.popup!, '[data-night=levels]'));
      return;
    }
    const trigger = this.node.querySelector<HTMLButtonElement>('[data-night="scope"]');
    if (this.popup && trigger) {
      trigger.click();
      visit(trigger);
    } else {
      this.node.querySelector<HTMLButtonElement>('[data-night=menu][aria-expanded=true]')?.click();
      current(this.node)?.blur();
    }
  }
  private move(direction: Direction, pad: boolean) {
    const el = current(this.node);
    if (el?.dataset.night === 'verse') {
      const next =
        direction === 'up' ? el.previousElementSibling : direction === 'down' ? el.nextElementSibling : null;
      if (next instanceof HTMLElement) return visit(next);
      const action =
        direction === 'left' || direction === 'up' ? 'bookDone' : direction === 'down' ? 'sing' : 'sync';
      return visit(initial(this.node, '[data-night=' + action + ']'));
    }
    if (
      ((el?.closest('.nr-book header') && direction === 'down') ||
        (el?.closest('.nr-book footer') && direction === 'up')) &&
      this.popup
    )
      return visit(initial(this.popup, '[data-line][aria-current=time]|[data-line]'));
    if (
      pad &&
      el instanceof HTMLInputElement &&
      el.type === 'range' &&
      (direction === 'right' || direction === 'left')
    ) {
      el.value = String(+el.value + (direction === 'right' ? 5 : -5));
      for (const type of ['input', 'change']) el.dispatchEvent(new Event(type, { bubbles: true }));
    } else point(this.popup ?? this.node, direction, this.target());
  }
  private press() {
    const el = current(this.node);
    if (!el) return this.enter();
    const action = el.dataset.night;
    if (el instanceof HTMLInputElement) return this.back();
    const invite = el.classList.contains('nr-invite');
    el.click();
    if (action==='menu' || action==='tools') {
      if (action==='tools' && el.getAttribute('aria-expanded')==='true') return visit(initial(this.node,'[data-night=pause]'));
      return this.enter();
    }
    if (action==='look' && this.node.querySelector('.nr-angles:not([hidden])')) return visit(initial(this.node,'.nr-angles button[aria-pressed=true]|.nr-angles button:not([hidden])'));
    if (action === 'scope' || action === 'levels') return this.enter();
    if (action === 'book') return visit(initial(this.node, '[data-night=sing]'));
    if (action === 'bookDone') return visit(initial(this.node, '[data-night=book]'));
    if (action === 'levelsDone') return visit(initial(this.node, '[data-night=levels]'));
    // A standing passenger can move, and a newly seated one should be
    // looking through the window instead of still operating the controls.
    if (
      invite ||
      this.node.hidden ||
      ['walk', 'wheel', 'switch', 'lighter', 'leave', 'stand', 'rear', 'arcade', 'turn'].includes(action ?? '')
    )
      return;
    if (el.matches(':enabled') && !el.closest('[hidden]')) visit(el);
    else this.enter();
  }
  /** Called after steering and brake axes, before any button actions. */
  sample(p: Pad) {
    if (this.node.hidden || !this.node.isConnected) return false;
    const focus = this.node.contains(document.activeElement);
    if (p.tapped(10)) {
      if (focus) this.back();
      else this.enter();
      return true;
    }
    if (!focus) return false;
    if (p.hit(1)) this.back();
    else if (p.hit(4) || p.hit(5)) cycle(this.popup ?? this.node, p.hit(5));
    else if (p.arrow) this.move(p.arrow, true);
    else if (p.hit(0)) this.press();
    return true;
  }
  private keyboard(e: KeyboardEvent) {
    if (this.node.hidden || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const focus = this.node.contains(document.activeElement);
    if (!focus) {
      if (e.key === 'Escape' && this.node.querySelector('.nr-drawer:not([hidden])')) {
        this.back();
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (
        e.code !== 'Tab' ||
        e.shiftKey ||
        document.activeElement !== document.body ||
        document.querySelector('dialog[open]')
      )
        return;
      this.enter();
    } else if (e.key === 'Escape') this.back();
    else if ((e.key === 'Home' || e.key === 'End') && current(this.node)?.dataset.night === 'verse') {
      const page = this.popup?.querySelector('.nb-page');
      const el = e.key === 'Home' ? page?.firstElementChild : page?.lastElementChild;
      if (el instanceof HTMLElement) visit(el);
    } else if (e.key === 'Enter' || e.code === 'Space') {
      if (!e.repeat) this.press();
    } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      if (e.target instanceof HTMLInputElement && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
      this.move(e.key.slice(5).toLowerCase() as Direction, false);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }
}

function stepOption(el: HTMLSelectElement, direction: number) {
  const choices = Array.from(el.options).filter((o) => !o.disabled && (o.value !== 'mix' || o.selected));
  if (!choices.length) return;
  const i = choices.findIndex((o) => o.selected);
  el.value = choices[(i + direction + choices.length) % choices.length].value;
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Jump across a long album without tabbing past every track. Disabled
 * choices (e.g. an empty favourites list) cannot become the play order. */
export function browseRecords(scope: HTMLElement, p: Pad) {
  if (scope.matches('.night-mix')) {
    const focus = current(scope);
    if (focus instanceof HTMLSelectElement && (p.nav === 'left' || p.nav === 'right' || p.hit(0))) {
      stepOption(focus, p.nav === 'left' ? -1 : 1);
      return true;
    }
    if (p.hit(2) || p.hit(3)) {
      const tab = p.hit(2) ? 'order' : 'choose';
      const top = scope.querySelector<HTMLButtonElement>('[data-mix="' + tab + '"]');
      if (top?.offsetHeight) top.click();
      visit(
        initial(
          scope,
          tab === 'order'
            ? '[data-list] button:enabled|[data-mix="gap"]'
            : '[data-items] button|[data-mix="filter"]',
        ),
      );
      return true;
    }
    return false;
  }
  if (!scope.matches('.night-shelf') || scope.querySelector('.ns-files:not([hidden])')) return false;
  const focus = current(scope);
  if (p.hit(2)) {
    visit(
      initial(
        scope,
        focus?.hasAttribute('data-record')
          ? '[data-night="seat"]|[data-night="drive"]'
          : '[data-record][aria-current="true"]|[data-record]|[data-night="set"]',
      ),
    );
    return true;
  }
  if (p.hit(3)) {
    visit(initial(scope, '[data-night="set"]'));
    return true;
  }
  if (focus instanceof HTMLSelectElement && (p.nav === 'left' || p.nav === 'right' || p.hit(0))) {
    stepOption(focus, p.nav === 'left' ? -1 : 1);
    return true;
  }
  if (p.zoom && focus?.hasAttribute('data-record')) {
    const rows = Array.from(scope.querySelectorAll<HTMLButtonElement>('[data-record]'));
    const row = rows.indexOf(focus as HTMLButtonElement);
    visit(rows[Math.max(0, Math.min(rows.length - 1, row + 5 * p.zoom))]);
    return true;
  }
  return false;
}
