import { takeHome } from '../../core/takeHome';
import { albumNumber } from '../directory';
import type { Library } from '../library';
import { runningOrder, sideFor, sides } from '../sequence';
import { mark, safe } from '../symbols';
import { imprint, pressTicket, postcard } from './paper';
import { chartEntry, itinerary, nightChart } from './chart';
import './book.css';

const button = (key: string, name: string, icon: Parameters<typeof mark>[0], copy = '') =>
  `<button type="button" data-stub="${key}" aria-label="${name}" title="${name}">${mark(icon)}${copy ? '<span>' + copy + '</span>' : ''}</button>`;
const panel = `
<header>
 <div><strong id="nt-title">Ticket book</strong><span class="nt-total"></span></div>
 <div class="nt-tools">
 ${button('chart', 'Open the star chart', 'stars', 'Star chart')}
 ${button('close', 'Back to the album', 'close')}
 </div>
</header>
<div class="nt-pages">
 <article>
  <div class="nt-scene"></div>
  <div class="nt-type">
   <span class="nt-set"></span>
   <h2></h2>
  </div>
  <div class="nt-print">
   <button class="nt-slip" type="button" data-stub="flip">
    <span><canvas aria-hidden="true"></canvas><canvas aria-hidden="true"></canvas></span>
   </button>
  </div>
  <div class="nt-lower">
   <div class="nt-caption" role="status" aria-live="polite" aria-atomic="true"></div>
   <nav aria-label="Selected ticket">
    ${button('before', 'Previous journey', 'left')}
    ${button('turn', 'Read the note on the back', 'turn', 'Read note')}
    ${button('save', 'Save both sides as a PNG', 'download', 'Save')}
    ${button('select', 'Find the recording on the album shelf', 'record', 'Find song')}
    ${button('next', 'Next journey', 'right')}
   </nav>
  </div>
 </article>
 <section aria-label="All tickets in album order">
  <div class="nt-key">
   <span>Your journeys</span>
   <div class="nt-line"><i></i></div>
   <button type="button" data-stub="latest">Last collected</button>
  </div>
  <div class="nt-grid"></div>
  <p class="nt-after"></p>
 </section>
</div>
<div class="nt-folio" hidden>
 <div class="nt-sky">
  <canvas role="img"></canvas>
  <div class="nt-links"></div>
 </div>
 <footer>
  <p class="nt-legend" role="status"></p>
  ${button('poster', 'Save a 3600 × 2400 star chart', 'download', 'Save print')}
 </footer>
</div>`;

/** A view onto the existing listen log. Opened above the paused shelf, with
 * no playback or profile mutations. Every sheet is struck from the same dies
 * used for the paper on the driver's clipboard. */
export class TicketBook {
  private el = document.createElement('dialog');
  private lib: Library;
  private onSong: (n: number) => void;
  private image: (n: number) => string;
  private selected = 0;
  private reverse = false;
  private unfolded = false;
  private returnTo?: HTMLElement;
  private buttonMap = new Map<number, HTMLButtonElement>();
  private get<T extends HTMLElement = HTMLElement>(selector: string) {
    return this.el.querySelector<T>(selector)!;
  }
  private find(s: string) {
    return this.get<HTMLButtonElement>(`[data-stub="${s}"]`);
  }
  constructor(lib: Library, select: (n: number) => void, image: (n: number) => string) {
    this.lib = lib;
    this.onSong = select;
    this.image = image;
    const d = this.el;
    d.className = 'night-tickets';
    d.setAttribute('aria-labelledby', 'nt-title');
    d.innerHTML = panel;
    this.find('close').autofocus = true;
    d.addEventListener('click', (e) => this.action(e));
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.back();
    });
    d.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (this.unfolded) {
        const group = (e.target as HTMLButtonElement).dataset.stopset;
        if (group !== undefined) {
          const offset = ({ ArrowUp: -4, ArrowDown: 4, ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[
            e.key
          ];
          if (offset) {
            e.preventDefault();
            const i = (Number(group) + offset + sides.length) % sides.length;
            this.get<HTMLButtonElement>('[data-stopset="' + i + '"]').focus();
          }
        }
        return;
      }
      const name = e.key;
      const grid = (e.target as HTMLElement).closest('.nt-grid');
      if (['ArrowRight', 'ArrowLeft'].includes(name)) {
        e.preventDefault();
        this.step(name === 'ArrowRight' ? 1 : -1, !!grid);
      } else if (grid && ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(name)) {
        e.preventDefault();
        const i = sideFor(this.selected);
        const row = sides[i].tracks;
        const next = sides[(i + sides.length + (name === 'ArrowDown' ? 1 : -1)) % sides.length].tracks;
        this.choose(
          name === 'Home'
            ? row[0]
            : name === 'End'
              ? row.at(-1)!
              : next[Math.min(next.length - 1, row.indexOf(this.selected))],
          true,
        );
      }
    });
    d.addEventListener('drop', (e) => e.preventDefault());
    d.addEventListener('dragover', (e) => e.preventDefault());
    document.body.append(d);
  }
  private index() {
    const complete = this.lib.log.complete;
    this.get('.nt-total').textContent = `${complete.length} / ${runningOrder.length}`;
    this.get('.nt-line i').style.width = (100 * complete.length) / runningOrder.length + '%';
    this.find('latest').hidden = !complete.length;
    this.get('.nt-grid').innerHTML = sides
      .map((side) => {
        return `<div class="nt-row"><span>${safe(side.name)}</span><div>${side.tracks
          .map((n) => {
            const s = imprint(this.lib, n);
            const name = safe(
              `${s.order} · ${s.destination} · ${s.track.titleEn} · ${s.serial ? 'Collected' : 'Not collected'}`,
            );
            return `<button type="button" data-punch="${n}" title="${name}" aria-label="${name}" tabindex="-1" class="${s.serial ? 'issued' : ''}">${
              s.serial
                ? '<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="' +
                  s.stamp +
                  '"/></svg>'
                : albumNumber(n)
            }</button>`;
          })
          .join('')}</div></div>`;
      })
      .join('');
    this.buttonMap.clear();
    for (const node of this.el.querySelectorAll<HTMLButtonElement>('button[data-punch]'))
      this.buttonMap.set(+node.dataset.punch!, node);
    this.get('.nt-after').textContent = !this.lib.log.saved
      ? 'This browser keeps tickets until the tab closes. Save any favourites before you leave.'
      : complete.length === runningOrder.length
        ? 'A full book. Thanks for riding every mile with us.'
        : 'Listen to a whole song to punch its ticket. You can come back and finish a ride later in this browser.';
  }
  show(selected: number, source: HTMLElement) {
    this.returnTo = source;
    this.index();
    this.el.showModal();
    this.el.scrollTop = 0;
    this.choose(selected);
    const paper = this.get('.nt-scene');
    paper.setAttribute('aria-hidden', 'true');
    void document.fonts.ready.then(() => {
      if (this.el.open) this.render();
    });
  }
  private back() {
    if (this.unfolded) this.unfold(false);
    else this.hide();
  }
  hide() {
    if (!this.el.open) return;
    if (this.unfolded) this.unfold(false);
    this.el.close();
    this.returnTo?.focus({ preventScroll: true });
    this.get('.nt-scene').replaceChildren();
    const c = this.get<HTMLCanvasElement>('.nt-sky canvas');
    c.width = c.height = 0;
    delete c.dataset.ready;
    this.get('.nt-links').replaceChildren();
    this.buttonMap.clear();
    this.get('.nt-grid').replaceChildren();
  }
  private step(d: number, focus = false) {
    const i = runningOrder.indexOf(this.selected);
    this.choose(runningOrder[(i + d + runningOrder.length) % runningOrder.length], focus);
  }
  private choose(n: number, focus = false) {
    const old = this.buttonMap.get(this.selected);
    if (old) {
      old.tabIndex = -1;
      old.removeAttribute('aria-current');
    }
    const item = this.buttonMap.get(n)!;
    item.setAttribute('aria-current', 'true');
    item.tabIndex = 0;
    this.selected = n;
    const strip = this.get('.nt-slip span');
    strip.getAnimations().forEach((a) => a.cancel());
    this.reverse = false;
    strip.classList.remove('turning', 'turned');
    this.render();
    const ill = this.get('.nt-scene');
    const image = new Image();
    image.alt = '';
    image.decoding = 'async';
    image.src = this.image(n);
    ill.replaceChildren(image);
    if (focus) {
      item.focus({ preventScroll: true });
      item.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    }
  }
  private render() {
    const s = imprint(this.lib, this.selected);
    this.get('.nt-set').textContent = `${s.order}  /  ${s.sleeve}`;
    this.get('h2').textContent = s.destination;
    const [front, back] = this.el.querySelectorAll('canvas');
    pressTicket(front, s, false);
    if (s.serial) pressTicket(back, s, true);
    else {
      back.width = 0;
      back.height = 0;
    }
    if (!s.serial && ['turn', 'flip', 'save'].some((key) => this.find(key) === document.activeElement)) {
      this.find('select').focus({ preventScroll: true });
    }
    this.find('flip').disabled = !s.serial;
    this.find('save').hidden = this.find('turn').hidden = !s.serial;
    this.label();
  }
  private label() {
    const s = imprint(this.lib, this.selected);
    const text = this.reverse ? 'See front' : 'Read note';
    const caption = this.get('.nt-caption');
    const desc = s.note
      ? this.reverse
        ? s.note + '  —  Evelyn'
        : `${s.track.titleEn} · ${s.track.artist}`
      : 'Play the whole song to collect this ticket and read Evelyn’s note.';
    caption.textContent = desc;
    this.find('flip').setAttribute(
      'aria-label',
      s.note ? text + ' · ' + desc : 'Uncollected ticket for ' + s.destination,
    );
    this.find('turn').setAttribute('aria-label', text);
    this.find('turn').title = text;
    this.find('turn').querySelector('span')!.textContent = text;
  }
  private turn() {
    if (!this.lib.log.finished(this.selected)) return;
    this.reverse = !this.reverse;
    const card = this.get('.nt-slip span');
    card.classList.add('turning');
    card.classList.toggle('turned', this.reverse);
    this.label();
  }
  private async save() {
    const n = this.selected;
    try {
      const print = await postcard(imprint(this.lib, n));
      if (!print) throw Error('No print');
      takeHome('Waypoint - Ticket ' + albumNumber(n) + '.png', print);
    } catch {
      if (this.el.open && this.selected === n)
        this.get('.nt-caption').textContent = 'This browser couldn’t save a picture. The ticket is still here.';
    }
  }
  private unfold(open: boolean) {
    this.unfolded = open;
    const label = open ? 'Back to tickets' : 'Open the star chart';
    this.find('chart').setAttribute('aria-label', label);
    this.find('chart').title = label;
    this.find('chart').innerHTML = open
      ? mark('left') + '<span>Tickets</span>'
      : mark('stars') + '<span>Star chart</span>';
    this.find('close').hidden = open;
    this.get('#nt-title').textContent = open ? 'Star chart' : 'Ticket book';
    this.get('.nt-pages').hidden = open;
    this.get('.nt-folio').hidden = !open;
    this.el.scrollTop = 0;
    this.find('chart').focus({ preventScroll: true });
    if (!open) return;
    const { log, first, last, message } = itinerary(this.lib);
    const c = this.get<HTMLCanvasElement>('.nt-sky canvas');
    this.find('poster').hidden = !log.length;
    this.get('.nt-legend').textContent =
      log.length === runningOrder.length && window.innerWidth > 820
        ? 'Choose a constellation to revisit your last stop in that set. Mr. March left a note on the print.'
        : message;
    c.setAttribute(
      'aria-label',
      'The long way home. ' +
        (log.length ? log.length + ' stops from ' + first + ' to ' + last + '.' : 'An empty sky.'),
    );
    if (!c.dataset.ready) {
      nightChart(c, this.lib);
      c.dataset.ready = 'true';
      this.get('.nt-links').innerHTML = sides
        .map((_, i) => {
          const { target, lit, full, side, x, y } = chartEntry(log, i);
          const text = safe(
            side.name +
              ' · ' +
              lit +
              ' of ' +
              side.tracks.length +
              ' · ' +
              (full ? 'Last collected' : 'Next ticket') +
              ' · ' +
              imprint(this.lib, target).destination,
          );
          return `<button type="button" data-stopset="${i}" data-full="${full}" title="${text}" aria-label="${text}" style="left:${(x - 14) / 18}%;top:${(y - 22) / 12}%"></button>`;
        })
        .join('');
    }
  }
  private async poster() {
    try {
      await document.fonts.ready;
      const c = document.createElement('canvas');
      nightChart(c, this.lib, 2);
      const image = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/png'));
      c.width = c.height = 0;
      if (!image) throw Error('No chart');
      takeHome('Waypoint - Star Chart - ' + this.lib.log.complete.length + ' stops.png', image);
    } catch {
      if (this.unfolded)
        this.get('.nt-legend').textContent =
          'The chart is safe in the ticket book, but this browser couldn’t save a picture.';
    }
  }
  private action(e: MouseEvent) {
    const target = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!target) return;
    if (target.dataset.stopset !== undefined) {
      const { target: to } = chartEntry(this.lib.log.complete, +target.dataset.stopset);
      this.unfold(false);
      this.choose(to);
      return;
    }
    const n = Number(target.dataset.punch);
    if (n) {
      this.choose(n);
      if (this.get('article').getBoundingClientRect().bottom < 170) this.el.scrollTop = 0;
      return;
    }
    switch (target.dataset.stub) {
      case 'flip':
      case 'turn':
        this.turn();
        break;
      case 'next':
        this.step(1);
        break;
      case 'before':
        this.step(-1);
        break;
      case 'select':
        this.hide();
        this.onSong(this.selected);
        break;
      case 'save':
        void this.save();
        break;
      case 'latest': {
        const end = this.lib.log.complete.at(-1);
        if (end) this.choose(end);
        this.el.scrollTop = 0;
        break;
      }
      case 'chart':
        this.unfold(!this.unfolded);
        break;
      case 'poster':
        void this.poster();
        break;
      case 'close':
        this.back();
        break;
    }
  }
}
