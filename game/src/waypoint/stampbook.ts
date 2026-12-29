import { mark, safe } from '../album/symbols';
import type { Passport } from './passport';
import { lineMark } from './terminus';
import { illustration, souvenir } from './souvenir';
import { takeHome } from '../core/takeHome';
const spreads: Record<string, [Parameters<typeof mark>[0], string]> = {
  'first-fare': ['ticket', 'Line 13'],
  marsh: ['stars', 'Lantern Marsh'],
  market: ['doors', 'Clock Market'],
  stops: ['route', 'Manhattan'],
  crossing: ['turn', 'Friends’ Crossing'],
  photograph: ['camera', 'Lantern Arcade'],
  post: ['book', 'Postcards'],
  transfers: ['ticket', 'The Long Aisle'],
  tour: ['map', 'Grand tour'],
  sides: ['record', 'Songs Between Stops'],
  home: ['lamp', 'Alderwick'],
  map: ['stars', 'All destinations'],
};
const two = (v: number) => String(v).padStart(2, '0');
const stampIcon = (id: string) => mark(spreads[id]?.[0] ?? 'map');

/** The twelve lines live on the actual ticket. No separate progress file and
 * no unlock gates. The map always permits a direct visit or a replay. */
export class StampBook {
  private readonly sheet = document.createElement('dialog');
  private which = 0;
  private seen?: Set<string>;
  private readonly fresh = new Set<string>();

  /** Returning to the platform can reveal a new stamp. This cue lasts
   * only for this session and never becomes a second source of progress. */
  observe(book: Passport) {
    const now = new Set(book.milestones.filter((m) => m.earned).map((m) => m.id));
    if (this.seen) for (const id of now) if (!this.seen.has(id)) this.fresh.add(id);
    for (const id of this.fresh) if (!now.has(id)) this.fresh.delete(id);
    this.seen = now;
    return this.fresh.size;
  }
  badge(book: Passport, button: HTMLButtonElement) {
    const n = this.observe(book);
    button.classList.toggle('wpt-fresh', n > 0);
    const small = button.querySelector('small');
    if (small)
      small.textContent = n
        ? n === 1
          ? 'New stamp'
          : n + ' new'
        : book.completed + ' / ' + book.milestones.length;
  }
  private entry?: HTMLButtonElement;
  private go: (link: string) => void;
  constructor(go: (link: string) => void) {
    this.go = go;
    const d = this.sheet;
    d.className = 'wpt-pass';
    d.setAttribute('aria-labelledby', 'wpt-pass-title');
    d.addEventListener('close', () => {
      if (this.entry?.isConnected && !document.querySelector('dialog[open]'))
        this.entry.focus({ preventScroll: true });
    });
    d.addEventListener('keydown', (e) => e.stopPropagation());
    document.body.append(d);
  }
  get active() {
    return this.sheet.open;
  }
  open(book: Passport, entry?: HTMLButtonElement) {
    if (this.active) return;
    this.entry = entry;
    this.observe(book);
    const unread = book.milestones.findIndex((m) => this.fresh.has(m.id));
    this.which = unread >= 0 ? unread : Math.max(0, book.milestones.indexOf(book.next));
    const d = this.sheet;
    d.innerHTML = `<div class="wpt-binding">
      <header>${lineMark}<strong>Waypoint</strong><span>Line 13</span>
        <button data-act="close" aria-label="Close passport">${mark('exit')}</button>
      </header>
      <div class="wpt-paper">
        <section class="wpt-pages">
          <div class="wpt-headline"><h2 id="wpt-pass-title">My passport</h2><span>${two(book.completed)} / ${two(book.milestones.length)}</span></div>
          <p>Pick a stamp to plan your next trip.</p>
          <div class="wpt-places" aria-label="Journey stamps" role="group">${book.milestones
            .map(
              (m, i) => `
            <button data-i="${i}" class="${m.earned ? 'stamped' : ''}${this.fresh.has(m.id) ? ' wpt-unread' : ''}" aria-label="${two(i + 1)}. ${safe(m.title)}. ${m.earned ? 'Stamped' : m.current + ' of ' + m.target}" title="${safe(m.title)}">
              <span>${stampIcon(m.id)}</span><small>${two(i + 1)}</small>${m.earned ? mark('check') : ''}
            </button>`,
            )
            .join('')}
          </div>
          <button data-act="suggest" class="wpt-suggest">${mark('map')}${book.completed === book.milestones.length ? 'The way home' : 'Suggested trip'}<b>${two(this.which + 1)}</b></button>
          <p class="wpt-legal">${book.saved ? 'Stamps stay in this browser, even after 30 duties.' : 'Some progress may only last this session.'}</p>
        </section>
        <div class="wpt-fold"></div>
        <section class="wpt-sheet">
          <div class="wpt-souvenir"><img alt="" /><span></span>
            <button data-act="keep" hidden title="Save a 6 × 4 inch postcard" aria-label="Save this postcard as a picture">${mark('download')} Postcard</button>
          </div>
          <div class="wpt-entry" aria-live="polite" aria-atomic="true"></div>
          <button data-act="travel"></button>
        </section>
      </div>
    </div>`;
    const control = (name: string) => d.querySelector<HTMLButtonElement>('[data-act="' + name + '"]')!;
    const dots = Array.from(d.querySelectorAll<HTMLButtonElement>('[data-i]'));
    const activate = (i: number) => {
      const m = book.milestones[i];
      if (!m) return;
      this.which = i;
      dots.forEach((dot, j) => dot.setAttribute('aria-pressed', String(j === i)));
      if (this.fresh.delete(m.id)) {
        dots[i].classList.remove('wpt-unread');
        if (entry) this.badge(book, entry);
      }
      const [, venue] = spreads[m.id] ?? spreads['first-fare'];
      const art = d.querySelector<HTMLImageElement>('.wpt-souvenir img')!;
      const keep = control('keep');
      keep.hidden = !m.earned;
      keep.disabled = true;
      keep.innerHTML = mark('download') + ' Postcard';
      art.onload = () => {
        if (this.which === i && art.naturalWidth) keep.disabled = false;
      };
      art.onerror = () => {
        if (this.which === i) keep.hidden = true;
      };
      art.src = illustration(m.id);
      if (art.complete && art.naturalWidth > 0) keep.disabled = false;
      keep.onclick = () => {
        if (this.which !== i || !m.earned || keep.disabled) return;
        try {
          const photo = souvenir(book, i, art, venue);
          if (!photo) throw Error('Waiting for print');
          takeHome('Waypoint - ' + two(i + 1) + ' - ' + m.title + '.jpg', photo);
        } catch {
          keep.textContent = 'Try again';
        }
      };
      d.querySelector<HTMLElement>('.wpt-souvenir span')!.textContent = venue;
      d.querySelector<HTMLElement>('.wpt-entry')!.innerHTML =
        `<div><span>Journey ${two(i + 1)}</span><b>${m.earned ? 'Stamped' : m.current + ' of ' + m.target}</b></div>
        <h3>${safe(m.title)}</h3><p>${safe(m.objective)}</p>
        ${m.earned ? '<blockquote>' + safe(m.reward) + '</blockquote>' : ''}`;
      control('travel').innerHTML = `<span>${safe(m.cta)}</span>${mark('arrow')}`;
    };
    control('close').onclick = () => d.close();
    control('suggest').onclick = () => activate(book.milestones.indexOf(book.next));
    control('travel').onclick = () => {
      const link = book.milestones[this.which].href;
      this.entry = undefined;
      d.close();
      this.go(link);
    };
    dots.forEach((b, i) => {
      b.onclick = () => activate(i);
      b.onkeydown = (e) => {
        const shift = ({ ArrowRight: 1, ArrowDown: 4, ArrowLeft: -1, ArrowUp: -4 } as Record<string, number>)[
          e.key
        ];
        if (!shift) return;
        e.preventDefault();
        const next = (i + shift + dots.length) % dots.length;
        activate(next);
        dots[next].focus();
      };
    });
    activate(this.which);
    d.showModal();
    dots[this.which].focus({ preventScroll: true });
  }
}
