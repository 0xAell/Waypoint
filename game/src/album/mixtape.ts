import { takeHome } from '../core/takeHome';
import { albumNumber, clockText, discover, indexText } from './directory';
import type { Library } from './library';
import { gaps, isGap, maxMixLength, pendingLimit, sideFor, sides } from './sequence';
import { Tape, mixFile, mixFrom, gapName, limit, type RouteMix } from './tape';
import { mark, safe } from './symbols';
import { worldFor } from './worlds';
import { cast } from './travelers/cast';
import './mixtape.css';

type Button = Parameters<typeof mark>[0];
type Options = {
  initial: RouteMix;
  // A shared itinerary is already a change to the current ride before editing.
  sharedDraft?: boolean;
  current?: number;
  aboard: boolean;
  label: () => string;
  route: (button: HTMLElement, chosen: () => void) => void;
  play: (plan: RouteMix, view: 'drive' | 'seat' | 'apply') => void;
};
const tools = (id: string, title: string, icon: Button, label = '', disabled = false) =>
  `<button type="button" data-mix="${id}" aria-label="${safe(title)}" title="${safe(title)}" ${disabled ? 'disabled' : ''}>${mark(icon)}${label ? '<span>' + safe(label) + '</span>' : ''}</button>`;
const shell = `
<header class="mix-top">
 <div><span class="mix-reels">${mark('tape')}</span><h1 id="nm-title">Mixtape</h1><button type="button" data-mix="route" aria-haspopup="dialog">${mark('route')}<span class="mix-route"></span></button></div>
 <div>${tools('load', 'Load a mixtape file', 'import', 'Load') + tools('save', 'Save these track numbers and timing as a mixtape file', 'download', 'Save mix') + tools('close', 'Cancel and return to the album', 'close')}</div>
 <input hidden type="file" accept=".json,application/json">
</header>
<nav aria-label="Build a mixtape" class="mix-tabs">
 ${tools('choose', 'Browse songs', 'note', 'Songs')}
 ${tools('order', 'Edit running order', 'queue', 'Order')}
</nav>
<div class="mix-inside">
 <section class="mix-picker" aria-label="Browse songs">
   <label class="mix-search">${mark('search')}<input type="search" aria-label="Search songs, places or passengers" placeholder="Song, place, artist or guest" maxlength="110"></label>
   <div class="mix-filter"><select aria-label="Filter songs" data-mix="filter">
    <option value="all">All songs</option><option value="liked">Favourites</option><option value="unheard">Unheard</option><option value="guests">With a passenger</option>
    ${sides.map((s, i) => `<option value="${i}">${safe(s.name)}</option>`).join('')}
   </select>${tools('batch', 'Add the matching songs in album order', 'add', 'Add all')}</div>
   <div class="mix-scroll" data-items></div>
 </section>
 <section class="mix-order" aria-label="Running order">
   <div class="mix-bar">
    <h2>Running order</h2>
    <div>${tools('undo', 'Undo last edit', 'turn', 'Undo') + tools('wipe', 'Clear the draft', 'bin', 'Clear')}</div>
   </div>
   <div class="mix-current" hidden></div>
   <div class="mix-scroll" data-list></div>
 </section>
</div>
<footer>
 <div class="mix-tools">
  <label><span>City break</span><select data-mix="gap" aria-label="Drive through Manhattan between songs">${gaps.map((t) => `<option value="${t}">${gapName(t)}</option>`).join('')}</select></label>
  <span class="mix-dates"></span>
 </div>
 <div class="mix-play">
  ${tools('drive', 'Start the mix at the wheel', 'wheel', 'Take the wheel')}
  ${tools('seat', 'Start the mix in a window seat', 'seat', 'Window seat')}
  ${tools('apply', 'Apply to this ride', 'check', 'Update ride')}
 </div>
</footer>
<p role="status" class="mix-note" hidden></p>`;
export class Mixtape {
  private readonly el = document.createElement('dialog');
  private tape = new Tape();
  private options?: Options;
  private back?: HTMLElement;
  private loadIndex = 0;
  private timer = 0;
  private matches: number[] = [];
  private drag = -1;
  private get<T extends HTMLElement = HTMLElement>(selector: string) {
    return this.el.querySelector<T>(selector)!;
  }
  private key<T extends HTMLElement = HTMLButtonElement>(name: string) {
    return this.get<T>('[data-mix="' + name + '"]');
  }
  private get search() {
    return this.get<HTMLInputElement>('input[type=search]');
  }
  private get filter() {
    return this.key<HTMLSelectElement>('filter');
  }
  private get file() {
    return this.get<HTMLInputElement>('input[type=file]');
  }
  constructor(
    private library: Library,
    private photo: (n: number) => string,
  ) {
    const d = this.el;
    d.className = 'night-mix';
    d.setAttribute('aria-labelledby', 'nm-title');
    d.innerHTML = shell;
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.hide();
    });
    d.addEventListener('click', (e) => this.press(e));
    d.addEventListener('keydown', (e) => this.keyboard(e));
    this.search.oninput = this.filter.onchange = () => this.browse();
    this.key<HTMLSelectElement>('gap').onchange = (e) => {
      const n = Number((e.target as HTMLSelectElement).value);
      if (isGap(n)) {
        this.tape.space(n);
        this.summary();
      }
    };
    this.file.onchange = () => {
      const file = this.file.files?.[0];
      this.file.value = '';
      if (file) void this.load(file);
    };
    // Dragging is optional. The two arrows and Alt + Up/Down perform the same move.
    const row = (e: DragEvent) => (e.target as HTMLElement).closest<HTMLElement>('[data-pos]');
    d.addEventListener('dragstart', (e) => {
      const item = row(e);
      if (!item || !e.dataTransfer) {
        e.preventDefault();
        return;
      }
      this.drag = Number(item.dataset.pos);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', item.dataset.pos!);
      item.classList.add('mix-held');
    });
    d.addEventListener('dragover', (e) => {
      e.preventDefault();
      const item = row(e);
      this.el.querySelector('.mix-drop')?.classList.remove('mix-drop');
      if (item && this.drag >= 0) item.classList.add('mix-drop');
    });
    d.addEventListener('drop', (e) => {
      e.preventDefault();
      const item = row(e);
      if (item && this.drag >= 0) this.move(this.drag, Number(item.dataset.pos));
      this.clearDrag();
    });
    d.addEventListener('dragend', () => this.clearDrag());
    document.body.append(d);
  }
  private clearDrag() {
    this.drag = -1;
    this.el.querySelectorAll('.mix-held,.mix-drop').forEach((r) => r.classList.remove('mix-held', 'mix-drop'));
  }
  show(options: Options, opener: HTMLElement) {
    this.options = options;
    this.back = opener;
    this.tape = new Tape(options.initial.songs, options.initial.gap);
    this.key('apply').hidden = !options.aboard;
    this.key('drive').hidden = this.key('seat').hidden = options.aboard;
    this.routeLabel();
    const current = this.get('.mix-current');
    current.hidden = !options.current;
    current.textContent = options.current ? 'On board  ·  ' + this.place(options.current) : '';
    this.get('h2').textContent = options.aboard ? 'Up next' : 'Running order';
    this.filter.value = 'all';
    this.search.value = '';
    this.browse();
    this.draw();
    this.tab(options.aboard ? 'order' : 'choose');
    this.get('[data-list]').scrollTop = 0;
    this.el.showModal();
    // Avoid raising an on-screen keyboard on a phone.
    const target = options.aboard ? 'order' : 'choose';
    (this.key(target).offsetHeight ? this.key(target) : this.key('close')).focus({ preventScroll: true });
  }
  hide() {
    if (!this.el.open) return;
    this.clearDrag();
    this.loadIndex++;
    this.options = undefined;
    this.get('.mix-note').hidden = true;
    this.el.close();
    this.back?.focus({ preventScroll: true });
  }
  private tab(name: string) {
    this.el.dataset.pane = name;
    for (const n of ['choose', 'order']) this.key(n).setAttribute('aria-pressed', String(n === name));
  }
  private say(text: string) {
    const node = this.get('.mix-note');
    window.clearTimeout(this.timer);
    node.textContent = text;
    node.hidden = false;
    this.timer = window.setTimeout(() => {
      node.hidden = true;
    }, 2900);
  }
  private place(n: number) {
    return worldFor(this.library.track(n).id).name;
  }
  private browse() {
    const by = this.filter.value,
      lib = this.library;
    const choices =
      by === 'liked'
        ? lib.log.hearts
        : by === 'unheard'
          ? this.library.available.filter((n) => !lib.log.visits.includes(n))
          : by === 'guests'
            ? this.library.available.filter((n) => cast.has(n))
            : by === 'all'
              ? sides.flatMap((s) => s.tracks)
              : sides[Number(by)].tracks;
    const pool = choices.filter((n) => lib.has(n)).map((n) => lib.track(n));
    this.matches = discover(pool, this.search.value, (t) =>
      [
        indexText(lib.source(t.number)),
        this.place(t.number),
        cast.get(t.number)?.name,
        sides[sideFor(t.number)].name,
      ].join(' '),
    ).map((t) => t.number);
    const items = this.get('[data-items]');
    items.innerHTML =
      this.matches
        .map((n) => {
          const t = lib.track(n),
            place = this.place(n);
          return `<button type="button" class="mix-band" data-add="${n}" title="${safe(t.title + ' · ' + place)}">
       <small>${albumNumber(n)}</small><span><b>${safe(t.titleEn)}</b><em>${safe(lib.reading(n) ? (cast.get(n)?.name ?? sides[sideFor(n)].name) : t.artist + ' · ' + place)}</em></span>
       <time>${clockText(lib.length(n))}</time><i></i></button>`;
        })
        .join('') || '<p class="mix-empty">No songs here. Try a different name or set.</p>';
    items.scrollTop = 0;
    this.syncChoices();
  }
  private syncChoices() {
    const present = new Set(this.tape.songs);
    for (const el of this.el.querySelectorAll<HTMLButtonElement>('[data-add]')) {
      const n = Number(el.dataset.add),
        added = present.has(n);
      if (el.getAttribute('aria-pressed') === String(added)) continue;
      el.setAttribute('aria-pressed', String(added));
      el.setAttribute(
        'aria-label',
        (added ? 'Remove ' : 'Add ') + this.library.track(n).titleEn + ' · ' + this.place(n),
      );
      el.querySelector('i')!.innerHTML = mark(added ? 'check' : 'add');
    }
    this.key('batch').disabled = this.matches.every((n) => present.has(n));
  }
  private draw(reveal?: number, focus?: string) {
    const songs = this.tape.songs;
    this.syncChoices();
    const list = this.get('[data-list]');
    list.innerHTML =
      songs
        .map((n, i) => {
          const name = this.place(n);
          return `<article class="mix-leaf" draggable="true" data-pos="${i}" data-song="${n}">
      <small>${String(i + 1).padStart(2, '0')}</small>
      <img loading="lazy" decoding="async" draggable="false" src="${this.photo(n)}" alt="">
      <span><b>${safe(name)}</b><em>${safe(this.library.track(n).titleEn)}</em></span>
      <time>${clockText(this.library.length(n))}</time>
      ${tools('up', 'Move ' + name + ' earlier', 'left', '', !i)}
      ${tools('down', 'Move ' + name + ' later', 'right', '', i === songs.length - 1)}
      ${tools('remove', 'Remove ' + name, 'close')}
    </article>`;
        })
        .join('') ||
      `<p class="mix-empty">${this.options?.aboard ? 'No more songs. The bus stays in Manhattan.' : 'Add a song or a whole set to plan your ride.'}</p>`;
    this.summary();
    if (reveal === undefined) return;
    const row = list.querySelector<HTMLElement>('[data-pos="' + reveal + '"]');
    if (focus)
      (
        row?.querySelector<HTMLButtonElement>('[data-mix="' + focus + '"]:enabled') ??
        row?.querySelector<HTMLButtonElement>('button:enabled') ??
        this.key('undo')
      ).focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'nearest' });
  }
  private summary() {
    const { songs, gap } = this.tape;
    this.key('save').disabled = this.key('wipe').disabled = !songs.length;
    this.key('undo').disabled = !this.tape.canUndo;
    this.key('seat').disabled = this.key('drive').disabled = !songs.length;
    this.key('apply').disabled = (!this.tape.changed && !this.options?.sharedDraft) ||
      (!songs.length && !this.options?.initial.songs.length);
    const action = songs.length ? 'Update ride' : this.options?.current ? 'End after song' : 'Stay in city';
    const button = this.key('apply');
    button.title = action;
    button.setAttribute('aria-label', action);
    button.querySelector('span')!.textContent = action;
    this.key<HTMLSelectElement>('gap').value = String(gap);
    this.key('order').querySelector('span')!.textContent = 'Order · ' + songs.length;
    const count = songs.length === 1 ? '1 song' : songs.length + ' songs';
    this.get('.mix-dates').textContent =
      count + '  ·  ' + clockText(this.tape.total((n) => this.library.length(n)));
    this.get('.mix-dates').title = 'Playing time including city breaks between these songs';
  }
  private move(i: number, j: number) {
    if (this.tape.move(i, j)) {
      this.draw(j, i < j ? 'down' : 'up');
      this.say('Moved ' + this.place(this.tape.songs[j]) + ' to ' + (j + 1));
    }
  }
  private get capacity() {
    return this.options?.aboard ? pendingLimit('mix') : maxMixLength;
  }
  private append(songs: number[]) {
    if (this.tape.songs.length + songs.filter((n) => !this.tape.songs.includes(n)).length > this.capacity) {
      this.say('Remove a stop to make room.');
      return;
    }
    const count = this.tape.add(songs);
    if (!count) return;
    this.draw(this.tape.songs.length - 1);
    if (count > 1) this.say(count + ' songs added');
  }
  private async load(file: File) {
    const revision = ++this.loadIndex;
    if (file.size > limit) {
      this.say('Choose a small Waypoint mixtape.');
      return;
    }
    try {
      const mix = mixFrom(await file.text());
      if (revision !== this.loadIndex) return;
      if (mix.songs.some((n) => !this.library.has(n))) throw Error('A recording is missing from this edition.');
      if (mix.songs.length > this.capacity) throw Error('Start a new ride to load this many songs.');
      this.tape.restore(mix);
      this.tab('order');
      this.draw(0);
      this.say('Mixtape loaded');
    } catch (err) {
      if (revision === this.loadIndex)
        this.say(err instanceof Error ? err.message : 'Could not read this mixtape.');
    }
  }
  private keyboard(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.isComposing) return;
    const button = e.target as HTMLElement;
    const row = button.closest<HTMLElement>('[data-pos]');
    if (e.altKey && row && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const i = Number(row.dataset.pos);
      this.move(i, i + (e.key === 'ArrowUp' ? -1 : 1));
    } else if (!e.altKey && e.key === '/' && button !== this.search) {
      e.preventDefault();
      this.tab('choose');
      this.search.focus();
    } else if (button === this.search && e.key === 'Enter' && this.matches.length) {
      e.preventDefault();
      this.append([this.matches[0]]);
    } else if (button.dataset.add && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const next = e.key === 'ArrowUp' ? button.previousElementSibling : button.nextElementSibling;
      (next as HTMLButtonElement | null)?.focus();
    }
  }
  private routeLabel() {
    const label = this.options!.label();
    const control = this.key('route');
    this.get('.mix-route').textContent = label;
    control.title = 'Preview route and weather · ' + label;
    control.setAttribute('aria-label', control.title);
  }
  private press(e: MouseEvent) {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!button || !this.options) return;
    const { mix, add } = button.dataset;
    this.get('.mix-note').hidden = true;
    if (add) {
      const at = this.tape.songs.indexOf(Number(add));
      if (at < 0) this.append([Number(add)]);
      else {
        this.tape.remove(at);
        this.draw();
      }
      return;
    }
    const i = Number(button.closest<HTMLElement>('[data-pos]')?.dataset.pos);
    switch (mix) {
      case 'route':
        this.options.route(button, () => this.routeLabel());
        break;
      case 'close':
        this.hide();
        break;
      case 'choose':
      case 'order':
        this.tab(mix);
        break;
      case 'up':
        this.move(i, i - 1);
        break;
      case 'down':
        this.move(i, i + 1);
        break;
      case 'remove':
        this.tape.remove(i);
        this.draw(Math.min(i, this.tape.songs.length - 1), 'remove');
        break;
      case 'undo':
        this.tape.undo();
        this.draw();
        break;
      case 'wipe':
        this.tape.wipe();
        this.draw();
        this.key('undo').focus({ preventScroll: true });
        break;
      case 'batch':
        this.append(this.matches);
        break;
      case 'save': {
        try {
          takeHome(
            'Waypoint - Mix ' + albumNumber(this.tape.songs[0]) + '.json',
            new Blob([mixFile(this.tape)], { type: 'application/json' }),
          );
          this.say('Only the track numbers and city break are in this file.');
        } catch {
          this.say('The mix is still here. Try saving it again.');
        }
        break;
      }
      case 'load':
        this.file.click();
        break;
      case 'seat':
      case 'drive':
      case 'apply': {
        const { play } = this.options;
        const mixCopy = { songs: this.tape.songs.slice(), gap: this.tape.gap };
        if (mixCopy.songs.some((n) => !this.library.has(n))) {
          this.say('This ride needs a missing recording.');
          return;
        }
        this.hide();
        play(mixCopy, mix);
        break;
      }
    }
  }
}
