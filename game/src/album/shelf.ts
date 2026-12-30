import { albumNumber, clockText, discover, indexText } from './directory';
import { lineMark } from '../waypoint/terminus';
import { printAt } from '../waypoint/plates';
import { LinerNotes } from '../waypoint/liner';
import { TripDesk } from '../waypoint/trips';
import { musicTitle } from '../waypoint/radio';
import { acceptLocal, type Library } from './library';
import { sides, sideFor, Sleeve, fileLimit, type Programme } from './sequence';
import type { Conductor } from './director';
import type { AlbumTrack } from './types';
import { worldFor } from './worlds';
import { cast } from './travelers/cast';
import { mark, btn, safe } from './symbols';
import { ServiceCard, runName } from './route-preview';
import { Mixtape } from './mixtape';
import type { RouteMix } from './tape';
import { TicketBook } from './tickets/book';
import { services } from '../manhattan/line';
import { skies } from '../manhattan/skies';
import cover from './cover.webp?url';

type Filter = 'all' | 'played' | 'liked' | 'unheard';
export type Take = {
  role: 'seat' | 'drive';
  number: number;
  mode: Programme;
  from: number;
  resume?: boolean;
  mix?: RouteMix;
  route: number;
  sky: number;
};
type ShelfActions = {
  begin: (q: Take) => void;
  close: () => void;
  queue: (n: number) => void;
  mute: () => void;
  muted: () => boolean;
};
const routeOptions = services
  .map(({ code, name }, i) => `<option value="${i}">${code} · ${safe(name)}</option>`)
  .join('');
const times = skies.map(({ name }, i) => `<option value="${i}">${safe(name)}</option>`).join('');
const sidesMenu = sides
  .map((s, i) => `<option value="${i}">${String(i + 1).padStart(2, '0')} · ${safe(s.name)}</option>`)
  .join('');
const sideName = (n: number) => sides[sideFor(n)];
const chips = (k: Filter, text: string) => `<button data-filter="${k}">${text}</button>`;
const modes: Record<Programme, string> = {
  radio: 'Night radio',
  side: 'This set',
  all: 'In order',
  tour: 'World tour',
  favourites: 'Favourites',
  once: 'One song',
  mix: 'Mixtape',
};
const shortOrder: Record<Programme, string> = {
  radio: 'Radio',
  side: 'Set',
  all: 'All',
  tour: 'Tour',
  favourites: 'Liked',
  once: 'Single',
  mix: 'Mix',
};
const notes: Record<Programme, string> = {
  mix: 'Your running order, with Manhattan between songs.',
  radio: 'A different record every few minutes. Manhattan in between.',
  side: 'This set in sequence with short city interludes.',
  all: 'All songs in album order, starting here and going once around.',
  tour: 'All journeys in catalogue order.',
  favourites: 'Your saved tracks in the order you chose them.',
  once: 'One full song, then back to the timetable.',
};
function menu() {
  return `<header class="ns-top">
    <div class="ns-seal">${lineMark}<span>Waypoint</span></div>
    <h1 id="ns-heading">Songs Between Stops</h1>
    <div class="ns-tools">
     ${btn('resume', 'Continue from your last recording', 'restart', 'Continue', 'ns-rejoin')}
     ${btn('plan', 'Choose a trip or plan by time', 'clock', 'Trips')}
     ${btn('mix', 'Make a mixtape or edit upcoming songs', 'tape', 'Mixtape')}
     ${btn('tickets', 'Open the ticket book', 'ticket', 'Tickets')}
     ${btn('more', 'Local files · progress, recordings and subtitles', 'import', 'Local files')}
     ${btn('mute', 'Sound', 'sound')}
     ${btn('back', 'Back', 'close', '', 'ns-back')}
    </div>
 </header>
 <div class="ns-main">
   <section class="ns-portrait" aria-label="Selected journey">
     <div class="ns-plate"></div>
     <div class="ns-post">
      <div class="ns-ticket"><span class="ns-order"></span><span class="ns-locale"></span></div>
      <h2></h2>
      <p class="ns-desc"></p>
      <div class="ns-play">
       <div class="ns-round">${mark('record')}</div>
       <button class="ns-song" type="button" data-night="liner" aria-haspopup="dialog" title="Photographs, film and listening notes"><b></b><span></span></button>
       ${btn('heart', 'Add to favourites', 'heart')}
       ${btn('pick', 'Choose this recording and English subtitles from disk', 'add')}
       ${btn('request', 'Play this track next', 'queue')}
      </div>
      <div class="ns-details"></div>
     </div>
    </section>
    <section class="ns-nav" aria-label="Find a journey">
     <label class="ns-filter">${mark('search')}<input type="search" maxlength="110" aria-label="Find a song, artist, guest, place or number" placeholder="Song, guest or place" title="Search by song, artist, guest, place or number" data-night="search" autocomplete="off" spellcheck="false"></label>
     <nav class="ns-tabs" aria-label="Filter records">
       ${chips('all', 'All') + chips('unheard', 'Unheard') + chips('played', 'Played') + chips('liked', 'Favourites')}
       <small class="ns-n"></small>
     </nav>
     <div class="ns-sides"><label>${mark('note')}<select aria-label="Browse a set" data-night="set"><option value="-1">All twelve sets</option>${sidesMenu}</select></label><span></span></div>
     <div class="ns-list" role="group" aria-label="Records"></div>
     <div class="ns-progress"></div>
    </section>
 </div>
 <footer class="ns-foot">
  <div class="ns-select">
   <div class="ns-custom">
    <button data-night="route" type="button" aria-label="Preview route and weather" title="Preview route and weather" aria-haspopup="dialog">${mark('route')}</button>
    <label><span>Route</span><select aria-label="Route" data-night="line">${routeOptions}</select><i class="ns-dial" aria-hidden="true"></i></label>
    <label><span>Time</span><select aria-label="Time and weather" data-night="sky">${times}</select><i class="ns-dial" aria-hidden="true"></i></label>
    <label><span>Play</span><select aria-label="Play order" data-night="mode">${Object.entries(modes)
      .filter(([k]) => k !== 'tour')
      .map(([k, s]) => `<option value="${k}">${s}</option>`)
      .join('')}</select><i class="ns-dial" aria-hidden="true"></i></label>
   </div>
   <div class="ns-fine"></div>
  </div>
  <div class="ns-begin">
    ${btn('drive', 'Take the wheel', 'wheel', 'Take the wheel')}
    ${btn('seat', 'Take a window seat', 'seat', 'Window seat')}
  </div>
 </footer>
 <aside class="ns-files" hidden>
  <div>
   <section class="ns-transfer">
    <span class="ns-eyebrow">Your ticket book</span>
    <h3>Keep your place</h3>
    <p>Take your listening history, favourites, subtitle timing and next song to another folder or browser. The small JSON file holds no music or lyrics.</p>
    <p class="ns-local"></p>
    <div class="ns-choice">
      ${btn('save', 'Save progress to a file', 'download', 'Save progress')}
      ${btn('restore', 'Load progress from a file', 'import', 'Load progress')}
    </div>
    <input type="file" data-progress accept=".json,application/json" hidden>
    <p class="ns-save-note" role="status" aria-live="polite"></p>
    <div class="ns-confirm" hidden>
      <label><input type="checkbox" data-night="take-journey"> <span>Use this file’s Continue position</span></label>
      ${btn('accept', 'Merge progress with this browser', 'check', 'Merge')}
      ${btn('cancel-load', 'Cancel import', 'close', 'Cancel')}
    </div>
   </section>
   <section class="ns-input">
   <span class="ns-eyebrow">Private library</span>
   <h3>Bring a recording</h3>
   <p>Choose your audio and English subtitles (SRT or WebVTT). Files stay in this tab unless you save a copy.</p>
   <div class="ns-current"></div>
   <label class="ns-keep" hidden>
    <input data-night="keep" type="checkbox">
    <span>Keep a copy in this browser<small>Only for this import. Anyone using this browser profile may access saved files. Keep your originals.</small></span>
   </label>
   ${btn('here', 'Pair files for this song', 'add', 'Pair this song')}
   ${btn('many', 'Choose several recordings or subtitles', 'import', 'Pair several')}
   <p>For a batch, use the three-digit number or exact track title. A matching name such as <b>117.m4a</b> and <b>117.srt</b> works. Use one recording and one set of lines per track.</p>
   <p class="ns-extra" role="status" aria-live="polite"></p>
   <div class="ns-discard">
   ${btn('erase', 'Remove all saved copies from this browser', 'bin', 'Clear saved copies')}
   ${btn('unlink', 'Remove added files for this song', 'bin', 'Unpair this song')}
   </div>
   </section>
   ${btn('done', 'Close local files', 'close')}
  </div>
 </aside>
 <input type="file" data-pair multiple accept="${acceptLocal}" hidden>
 <div class="ns-report" role="status" hidden></div>`;
}

/** All copy inserted from a file or a name is treated as plain text. */
export class NightShelf {
  readonly el = document.createElement('dialog');
  private lib: Library;
  private act: ShelfActions;
  private player?: Conductor;
  private selected = 119;
  private filter: Filter = 'all';
  private side = -1;
  private mode: Programme = 'radio';
  private liner?: LinerNotes;
  private desk?: TripDesk;
  private portrait = '';
  private exposure = 0;
  private from = 0;
  private returning = false;
  private onDuty = false;
  private target?: number;
  private announcement = 0;
  private importing = false;
  private deleteArmed = false;
  private previewFile?: string;
  private inspection = 0;
  private book?: TicketBook;
  private serviceCard?: ServiceCard;
  private mixtape?: Mixtape;
  private get<T extends HTMLElement = HTMLElement>(selector: string) {
    return this.el.querySelector<T>(selector)!;
  }
  private find<T extends HTMLElement = HTMLElement>(id: string) {
    return this.get<T>('[data-night="' + id + '"]');
  }
  constructor(lib: Library, actions: ShelfActions) {
    this.lib = lib;
    this.act = actions;
    this.el.className = 'night-shelf';
    this.el.setAttribute('aria-labelledby', 'ns-heading');
    this.el.innerHTML = menu();
    this.get('.ns-custom').addEventListener('change', () => this.dials());
    this.get<HTMLInputElement>('[data-progress]').addEventListener('change', (e) => {
      const input = e.target as HTMLInputElement;
      const file = input.files?.[0];
      input.value = '';
      if (file) void this.inspect(file);
    });
    this.get<HTMLInputElement>('[data-pair]').addEventListener('change', (e) => {
      const field = e.target as HTMLInputElement;
      if (field.files?.length) void this.attach([...field.files], this.target);
      field.value = '';
    });
    this.el.addEventListener('cancel', (e) => {
      e.preventDefault();
      if (!this.get('.ns-files').hidden) this.more(false);
      else this.close();
    });
    this.el.addEventListener('click', (e) => this.action(e));
    this.el.addEventListener('dragover', (e) => e.preventDefault());
    this.el.addEventListener('drop', (e) => {
      e.preventDefault();
      const files = e.dataTransfer?.files;
      if (files?.length)
        void this.attach(
          [...files],
          (e.target as Element)?.closest('.ns-portrait,.ns-files') ? this.selected : undefined,
        );
    });
    this.el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return;
      const target = e.target as HTMLElement;
      if (!this.get('.ns-files').hidden && e.key === 'Tab') {
        const list = Array.from(
          this.el.querySelectorAll<HTMLElement>('.ns-files :is(button,input):not([hidden],[disabled])'),
        ).filter((node) => node.offsetHeight > 0);
        if (target === (e.shiftKey ? list[0] : list.at(-1))) {
          e.preventDefault();
          (e.shiftKey ? list.at(-1) : list[0])?.focus();
        }
        return;
      }
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      if (!target.matches('input,select') && e.key === '/') {
        e.preventDefault();
        this.find('search').focus();
      }
      if (e.key === 'Enter' && target === this.find('search')) {
        e.preventDefault();
        const first = this.get<HTMLButtonElement>('[data-record]');
        first?.click();
        first?.focus();
        return;
      }
      if (!target.closest('.ns-list')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const b = (
          e.key === 'ArrowDown' ? target.nextElementSibling : target.previousElementSibling
        ) as HTMLButtonElement | null;
        if (b) {
          b.click();
          b.focus();
        }
      }
    });
    this.find('search').oninput = () => this.rows(false);
    this.find<HTMLSelectElement>('set').onchange = (e) => {
      this.side = Number((e.target as HTMLSelectElement).value);
      if (this.side >= 0) {
        this.mode = 'side';
        this.selected = this.items()[0]?.number ?? this.selected;
        this.from = 0;
        this.returning = false;
      }
      this.update();
    };
    this.find<HTMLSelectElement>('mode').onchange = (e) => {
      const mode = (e.target as HTMLSelectElement).value as Programme;
      if (mode === 'mix') {
        this.details();
        this.showMix(this.find('mode'));
        return;
      }
      this.mode = mode;
      this.returning = false;
      if (this.mode === 'favourites' && !lib.log.hearts.includes(this.selected)) {
        const first = lib.log.hearts.find((n) => lib.has(n)) ?? lib.log.hearts[0];
        if (first) {
          this.filter = 'all';
          this.side = -1;
          this.find<HTMLInputElement>('search').value = '';
          this.select(first);
          this.rows();
          return;
        }
      }
      this.details();
    };
    document.body.append(this.el);
    // A film, the guide and a second ride can all have this edition open.
    window.addEventListener('storage', (e) => {
      if (e.key === Sleeve.key || e.key === null) this.sync();
    });
    window.addEventListener('focus', () => this.sync());
    void lib.restored.then(() => {
      if (!this.open || !lib.kept.size) return;
      const mark = lib.log.mark;
      this.find('resume').hidden = !mark || this.onDuty || !lib.has(mark.number);
      this.update();
    });
    const list = this.get('.ns-list');
    new ResizeObserver(() => {
      if (this.open) this.alignSelection();
    }).observe(list);
    document.fonts.ready.then(() => {
      if (this.open) this.alignSelection();
    });
  }
  private sync() {
    const log = this.lib.log;
    const liked = log.hearts.join();
    const stamps = log.complete.join();
    const visits = log.visits.length;
    const persisted = log.saved;
    const hasMark = !!log.mark;
    if (!log.refresh() && persisted === log.saved) return;
    if (liked !== log.hearts.join()) this.player?.favouritesChanged();
    // Rebuild only for changes the shelf can display. Ordinary clock
    // checkpoints from the other tab must not disturb scrolling or focus.
    if (!this.open) return;
    if (
      hasMark !== !!log.mark ||
      persisted !== log.saved ||
      liked !== log.hearts.join() ||
      stamps !== log.complete.join() ||
      visits !== log.visits.length
    )
      this.redraw();
  }
  private redraw() {
    const list = this.get('.ns-list');
    const top = list.scrollTop;
    const focused = (document.activeElement as HTMLElement | null)?.dataset?.record;
    this.rows(false);
    this.details();
    list.scrollTop = top;
    if (focused && /^\d+$/.test(focused)) {
      const row = this.get('[data-record="' + focused + '"]');
      (row ?? this.find('search')).focus({ preventScroll: true });
    }
  }
  private items(): AlbumTrack[] {
    let pool = (this.side < 0 ? this.lib.list.map((t) => t.number) : sides[this.side].tracks)
      .map((i) => this.lib.track(i))
      .filter(Boolean);
    if (this.filter === 'played') pool = pool.filter((t) => this.lib.log.finished(t.number));
    if (this.filter === 'unheard') pool = pool.filter((t) => !this.lib.log.visits.includes(t.number));
    if (this.filter === 'liked') pool = pool.filter((t) => this.lib.log.hearts.includes(t.number));
    return discover(pool, this.find<HTMLInputElement>('search').value, (t) =>
      [
        indexText(this.lib.source(t.number)),
        worldFor(t.id).name,
        sideName(t.number).name,
        cast.get(t.number)?.name,
      ].join(' '),
    );
  }
  get open() {
    return this.el.open;
  }
  show(n: number | undefined, player?: Conductor, route = 0, sky = 2, attached = false) {
    this.player = player;
    this.sync();
    if (!player) {
      if (attached) this.mode = 'once';
      else if (this.onDuty) this.mode = 'radio';
    }
    this.onDuty = attached || !!player;
    this.selected = this.lib.track(n || 0) ? n! : player?.departure || this.selected;
    this.from = 0;
    this.returning = false;
    this.el.classList.toggle('on-run', this.onDuty);
    this.find<HTMLSelectElement>('line').value = String(route);
    this.find<HTMLSelectElement>('sky').value = String(sky);
    this.find<HTMLSelectElement>('line').disabled = this.onDuty;
    this.find<HTMLSelectElement>('sky').disabled = this.onDuty;
    if (player?.departure) this.mode = player.queue.mode;
    this.find<HTMLInputElement>('search').value = '';
    this.side = -1;
    this.filter = 'all';
    this.find('plan').hidden = !!player;
    this.find('request').hidden = !player;
    const mark = this.lib.log.mark;
    this.find('resume').hidden = !mark || this.onDuty || !this.lib.has(mark.number);
    this.find('back').setAttribute('aria-label', this.onDuty ? 'Back to the road' : 'Back to Waypoint');
    this.find('back').title = this.onDuty ? 'Back to the road' : 'Back to Waypoint';
    this.find('back').autofocus = true;
    this.get('.ns-report').hidden = true;
    if (!this.el.open) this.el.showModal();
    this.update();
  }
  notes() {
    this.liner ??= new LinerNotes();
    this.liner.show(this.selected, !!this.lib.reading(this.selected), cast.get(this.selected)?.name, () =>
      this.more(true),
    );
  }
  trips() {
    if (this.player || !this.el.open) return;
    this.desk ??= new TripDesk(this.lib);
    this.desk.open({
      current: this.selected,
      choices: this.items().map((t) => t.number),
      start: (trip, role) => {
        if (!this.el.open || this.player || !trip.songs.length || !trip.songs.every((n) => this.lib.has(n))) return;
        if (role === 'edit') return this.showMix(this.find('plan'), trip);
        const { line: route, sky } = this.service();
        this.hide();
        this.act.begin({ role, number: trip.songs[0], mode: 'mix', mix: trip, route, sky, from: 0 });
      },
    });
  }
  hide() {
    this.desk?.hide();
    this.liner?.hide();
    this.serviceCard?.hide();
    this.mixtape?.hide();
    this.book?.hide();
    this.el.close();
  }
  private close() {
    this.hide();
    this.act.close();
  }
  private select(n: number, from = 0) {
    if (!this.lib.track(n)) return;
    this.selected = n;
    if (!this.player && this.mode === 'mix') this.mode = 'once';
    this.returning = false;
    this.from = from;
    this.get('[data-record][aria-current="true"]')?.removeAttribute('aria-current');
    this.get('[data-record="' + n + '"]')?.setAttribute('aria-current', 'true');
    this.details();
  }
  private alignSelection() {
    const list = this.get('.ns-list');
    const current = list.querySelector<HTMLElement>('[aria-current="true"]');
    if (!current) return;
    const dy = current.getBoundingClientRect().top - list.getBoundingClientRect().top;
    const room = Math.max(0, list.clientHeight - current.offsetHeight);
    list.scrollTop += dy - Math.min(room * 0.4, current.offsetHeight * 1.4);
  }
  private rows(center = true) {
    const rows = this.items();
    for (const el of this.el.querySelectorAll<HTMLButtonElement>('[data-filter]'))
      el.setAttribute('aria-pressed', String(this.filter === el.dataset.filter));
    this.get('.ns-n').textContent = String(rows.length);
    this.find<HTMLSelectElement>('set').value = String(this.side);
    const list = this.get('.ns-list');
    list.innerHTML =
      rows
        .map((t) => {
          const n = t.number,
            paired = this.lib.has(n),
            active = this.player?.departure === n;
          const time = paired ? clockText(this.lib.length(n)) : 'Pair';
          const favourite = this.lib.log.hearts.includes(n);
          const route = this.lib.reading(n)?.route;
          const source = this.lib.source(n);
          const info = route ? (cast.get(n)?.name ?? sideName(n).name) : t.artist;
          const hint = route ? [t.title, source.title, source.artist] : [t.title, worldFor(t.id).name];
          return `<button class="ns-row${paired ? '' : ' ns-empty'}" data-record="${n}" ${n === this.selected ? 'aria-current="true"' : ''} title="${safe(hint.join(' · '))}">
     <span class="ns-index">${active ? mark('radio') : albumNumber(n)}</span>
     <span class="ns-info"><b>${safe(t.titleEn)}</b><span>${safe(info)}</span></span>
     <span class="ns-check">${favourite ? mark('heart') : this.lib.log.finished(n) ? mark('check') : ''}</span>
     <span class="ns-duration">${time}</span>
    </button>`;
        })
        .join('') ||
      (this.filter === 'liked'
        ? '<p>Save a song with the heart on its sleeve.</p>'
        : '<p>No matches here. Try another set, filter or name.</p>');
    list.scrollTop = 0;
    if (center) this.alignSelection();
    const progress = this.get('.ns-progress');
    const { log } = this.lib;
    this.find('resume').hidden = !log.mark || this.onDuty || !this.lib.has(log.mark.number);
    progress.textContent = !log.saved
      ? 'This tab only · ' + log.complete.length + ' played in full'
      : this.lib.list.length +
        ' worlds  ·  ' +
        this.lib.log.visits.length +
        ' visited  ·  ' +
        this.lib.log.complete.length +
        ' played in full';
  }
  private art(n: number) {
    const plate = this.get('.ns-plate');
    const photo = printAt(n);
    if (photo === this.portrait) return;
    this.portrait = photo;
    const turn = ++this.exposure;
    const image = new Image();
    image.decoding = 'async';
    image.alt = '';
    image.onload = () => {
      if (turn !== this.exposure) return;
      const prev = plate.lastElementChild;
      for (const i of [...plate.children]) if (i !== prev) i.remove();
      plate.append(image);
      if (!prev) return;
      const fade =
        !document.documentElement.classList.contains('reduced') &&
        !matchMedia('(prefers-reduced-motion:reduce)').matches;
      if (fade && image.animate) {
        image.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 290, easing: 'ease-out' }).onfinish = () =>
          prev.remove();
      } else prev.remove();
    };
    image.onerror = () => {
      if (turn !== this.exposure) return;
      image.onerror = null;
      image.src = cover;
    };
    image.src = photo;
  }
  private details() {
    const n = this.selected,
      t = this.lib.track(n),
      place = worldFor(t.id);
    const has = this.lib.has(n),
      liked = this.lib.log.hearts.includes(n);
    const cap = this.lib.cap(n);
    const set = sideName(n);
    this.art(n);
    this.el.style.setProperty('--place', place.accent);
    this.get('.ns-order').textContent = albumNumber(n);
    this.get('.ns-locale').textContent = set.name;
    this.get('.ns-portrait h2').textContent = place.name;
    this.get('.ns-desc').textContent = place.description;
    const reading = this.lib.reading(n);
    const title = reading ? 'Evelyn’s letter' : t.titleEn;
    const credit = reading ? musicTitle(reading.route) : t.artist + (t.title === t.titleEn ? '' : ' · ' + t.title);
    this.get('.ns-song b').textContent = title;
    this.get('.ns-song span').textContent = 'Photos & credits  ›';
    this.get('.ns-song').title = credit;
    this.get('.ns-song').setAttribute('aria-label', title + '. View photographs, film and listening notes.');
    this.get('.ns-round').title = credit;
    const heart = this.find('heart');
    heart.setAttribute('aria-pressed', String(liked));
    heart.title = liked ? 'Remove from favourites' : 'Add to favourites';
    heart.setAttribute('aria-label', heart.title);
    const soundOn = !this.act.muted();
    this.find('mute').innerHTML = mark(soundOn ? 'sound' : 'quiet');
    this.find('mute').setAttribute('aria-label', soundOn ? 'Mute sound' : 'Unmute sound');
    this.find('mute').title = soundOn ? 'Mute sound' : 'Unmute sound';
    const details = this.get('.ns-details');
    const language =
      cap?.timing === 'letters'
        ? 'Original score  ·  English text'
        : cap?.timing === 'timed'
          ? 'English subtitles'
          : cap?.timing === 'approximate'
            ? 'English · approximate timing'
            : cap?.timing === 'instrumental'
              ? 'Instrumental'
              : 'No timed subtitles';
    const duration = has
      ? clockText(this.lib.length(n))
      : this.from
        ? ''
        : 'Scenic ride · add a recording for sound';
    const flag = has
      ? this.from
        ? 'From ' + clockText(this.from)
        : this.lib.linked(n)
          ? 'Local files'
          : this.lib.log.finished(n)
            ? 'Played in full'
            : ''
      : '';
    details.textContent = [duration, language, flag].filter(Boolean).join('   ·   ');
    const modes = this.find<HTMLSelectElement>('mode');
    if (this.mode === 'favourites' && !this.lib.log.hearts.length) this.mode = 'once';
    if (this.mode === 'mix' && !this.returning && !this.player) this.mode = 'once';
    this.find<HTMLButtonElement>('request').disabled = !this.player?.queue.canRequest(this.selected);
    modes.querySelector<HTMLOptionElement>('[value="favourites"]')!.disabled = !this.lib.log.hearts.length;
    modes.querySelector<HTMLOptionElement>('[value="mix"]')!.textContent =
      this.mode === 'mix' ? 'Mixtape' : 'Make a mix…';
    modes.value = this.mode;
    this.dials();
    const same = this.player?.canKeep(this.selected, this.mode) && !this.from;
    const carried =
      this.mode !== 'side'
        ? undefined
        : this.returning
          ? this.lib.log.resumeOrder?.source[0]
          : same
            ? this.player?.queue.sideHome
            : undefined;
    const playing = carried ? sideName(carried) : set;
    const series = this.mode === 'side' ? playing.tracks : this.mode === 'favourites' ? this.lib.log.hearts : null;
    const actual = series?.filter((k) => this.lib.has(k)).length;
    this.get('.ns-fine').textContent =
      this.mode === 'once' && reading
        ? 'One letter set to music, then back to Manhattan.'
        : this.mode === 'side'
          ? playing.name + ' · ' + actual + ' stops · ' + playing.description
          : this.mode === 'favourites' && !liked
            ? 'This song first, then your favourites.'
            : notes[this.mode];
    this.get('.ns-sides span').textContent = this.side < 0 ? '' : sides[this.side].tracks.length + ' stops';
    this.find('seat').querySelector('span')!.textContent = same
      ? 'Window seat'
      : this.onDuty
        ? 'Play by window'
        : 'Window seat';
    this.find('drive').querySelector('span')!.textContent =
      this.onDuty && !same ? 'Play & drive' : 'Take the wheel';
  }
  private update() {
    this.rows();
    this.details();
  }
  private notice(text: string) {
    const b = this.get('.ns-report');
    b.textContent = text;
    b.hidden = false;
    window.clearTimeout(this.announcement);
    this.announcement = window.setTimeout(() => {
      b.hidden = true;
    }, 4700);
  }
  private async attach(files: File[], target?: number) {
    if (this.importing) return;
    this.importing = true;
    const visible = !this.get('.ns-files').hidden;
    const keep = visible && this.find<HTMLInputElement>('keep').checked && !!this.lib.drawer;
    let probe: OfflineAudioContext | undefined;
    let r;
    try {
      this.el.setAttribute('aria-busy', 'true');
      r = await this.lib.attach(files, target, {
        keep,
        probe: async (file) => {
          // Decode one at a time, off the speakers. Reject an unreadable file
          // before it can replace an existing song or claim an empty slot.
          probe ??= new OfflineAudioContext(1, 1, 24000);
          const b = await probe.decodeAudioData(await file.arrayBuffer());
          return b.duration;
        },
        progress: (i, total) => {
          const text = 'Checking file ' + i + ' of ' + total;
          if (visible) this.get('.ns-extra').textContent = text;
          else if (total > 1) this.notice(text);
        },
      });
    } catch {
      this.notice('Could not read these files. Pair them individually.');
      return;
    } finally {
      this.importing = false;
      this.el.removeAttribute('aria-busy');
      this.find<HTMLInputElement>('keep').checked = false;
    }
    this.more(false);
    this.from = 0;
    this.returning = false;
    this.update();
    this.notice(
      [
        r.records + ' recordings',
        r.lines + ' subtitle files',
        r.missed ? r.missed + ' skipped. Check the format or pair individually.' : '',
        r.saveFailed
          ? 'Could not save here. Paired for this tab.'
          : keep && (r.lines || r.records)
            ? 'Saved in this browser.'
            : '',
      ]
        .filter(Boolean)
        .join(' · '),
    );
  }
  private saveProgress() {
    const status = this.get('.ns-save-note');
    try {
      this.player?.flush();
      const blob = new Blob([this.lib.log.toFile()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = 'Waypoint - Songs Between Stops.json';
      link.href = url;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      status.textContent = 'Look for “Waypoint - Songs Between Stops.json” in your downloads.';
    } catch {
      status.textContent = 'Could not create the progress file. Check browser downloads.';
    }
  }
  private resetProgress() {
    this.inspection++;
    this.previewFile = undefined;
    this.get('.ns-choice').hidden = false;
    this.get('.ns-confirm').hidden = true;
    this.find<HTMLInputElement>('take-journey').checked = false;
    this.get('.ns-save-note').textContent = '';
    const log = this.lib.log;
    const desc = log.saved ? 'This browser' : 'This tab only';
    this.get('.ns-local').textContent =
      desc + '  ·  ' + log.complete.length + ' of ' + this.lib.list.length + ' played in full';
  }
  private async inspect(file: File) {
    this.resetProgress();
    const turn = this.inspection;
    const note = this.get('.ns-save-note');
    note.textContent = 'Reading progress…';
    try {
      if (file.size > fileLimit) throw Error();
      const text = await file.text();
      if (turn !== this.inspection) return;
      const info = Sleeve.inspectFile(text);
      const jump = info.bookmark;
      const source = jump
        ? ' Continue with ' + this.lib.track(jump.number).titleEn + ' at ' + clockText(jump.time) + '.'
        : '';
      note.textContent =
        'From the file · ' +
        info.complete +
        ' played in full · ' +
        info.hearts +
        ' saved. ' +
        'Merge adds missing progress and keeps your own settings.' +
        (jump && this.onDuty ? ' This ride stays in place.' : source);
      this.previewFile = text;
      this.get('.ns-confirm').hidden = false;
      this.get('.ns-choice').hidden = true;
      this.get('.ns-confirm label').hidden = this.onDuty || !jump || !this.lib.log.mark;
      this.find('cancel-load').focus();
    } catch {
      if (turn === this.inspection)
        note.textContent = 'Choose a Waypoint or Night Album progress file. Your progress is unchanged.';
    }
  }
  private acceptProgress() {
    if (!this.previewFile) return;
    const log = this.lib.log;
    const fromFile = !this.onDuty && this.find<HTMLInputElement>('take-journey').checked;
    log.mergeFile(this.previewFile, fromFile);
    this.player?.favouritesChanged();
    this.returning = false;
    this.from = 0;
    this.redraw();
    this.resetProgress();
    this.get('.ns-save-note').textContent = log.saved
      ? 'Merged. Your ticket book is up to date.'
      : 'Merged for this tab only. Save a copy before closing it.';
    this.find('save').focus();
  }
  private more(on: boolean) {
    this.resetProgress();
    this.get('.ns-files').hidden = !on;
    this.find<HTMLInputElement>('keep').checked = false;
    this.get('.ns-keep').hidden = !this.lib.drawer || this.lib.restoreFailed;
    this.deleteArmed = false;
    this.find('erase').hidden = !this.lib.kept.size;
    this.get('[data-night="erase"] span').textContent = 'Clear saved copies';
    this.get('.ns-extra').textContent = this.lib.restoreFailed
      ? 'Browser storage unavailable. New files will stay in this tab.'
      : this.lib.kept.size
        ? 'Saved here for ' + this.lib.kept.size + (this.lib.kept.size === 1 ? ' song.' : ' songs.')
        : '';
    if (on) this.get('.ns-files').scrollTop = 0;
    for (const s of ['.ns-top', '.ns-main', '.ns-foot']) this.get(s).inert = on;
    if (on) {
      const source = this.lib.source(this.selected);
      this.get('.ns-current').textContent = [albumNumber(this.selected), source.artist, source.title].join(' · ');
      this.find('unlink').hidden = !this.lib.linked(this.selected);
      this.find('save').focus({ preventScroll: true });
    } else this.find('more').focus();
  }
  private async forget(n?: number) {
    this.importing = true;
    try {
      await this.lib.forget(n);
      this.more(false);
      this.update();
      this.notice(
        n ? 'The original edition is back in place.' : 'Saved copies cleared. Original files are unchanged.',
      );
    } catch {
      this.get('.ns-extra').textContent = 'Saved copies could not be removed. Please try again.';
    } finally {
      this.importing = false;
    }
  }
  plan(trip: RouteMix) {
    if (!this.el.open || (this.onDuty && !this.player) || trip.songs.some((n) => !this.lib.has(n))) return;
    this.showMix(this.find('mix'), trip);
  }
  // Keep the native pickers, with the unabridged text available on every platform.
  private dials() {
    const { line, sky } = this.service();
    const update = (id: string, text: string) => {
      const picker = this.find<HTMLSelectElement>(id);
      const caption = picker.nextElementSibling!;
      if (caption.textContent !== text) caption.textContent = text;
      picker.title = picker.selectedOptions[0]?.text || text;
    };
    update('line', services[line].code);
    update('sky', ['Day', 'Rain', 'Night', 'Snow'][sky]);
    const order = this.find<HTMLSelectElement>('mode').value as Programme;
    update('mode', shortOrder[order] || shortOrder[this.mode]);
  }
  private service() {
    return { line: +this.find<HTMLSelectElement>('line').value, sky: +this.find<HTMLSelectElement>('sky').value };
  }
  private previewService(opener: HTMLElement, chosen?: () => void) {
    this.serviceCard ??= new ServiceCard();
    this.serviceCard.show(this.service(), this.onDuty, opener, ({ line, sky }) => {
      if (!this.open || this.onDuty) return;
      this.find<HTMLSelectElement>('line').value = String(line);
      this.find<HTMLSelectElement>('sky').value = String(sky);
      this.dials();
      chosen?.();
    });
  }
  private showMix(opener: HTMLElement, trip?: RouteMix) {
    this.mixtape ??= new Mixtape(this.lib, (n) => printAt(n));
    const player = this.player;
    const queue = player?.queue.snapshot();
    const resume = !player && this.returning && this.mode === 'mix' ? this.lib.log.resumeOrder : undefined;
    const first = this.lib.has(this.selected) ? [this.selected] : [];
    const initial = queue?.bag ?? (resume ? [resume.current, ...resume.bag] : first);
    const current = player && (player.performing || player.waiting) ? player.current : undefined;
    this.mixtape.show(
      {
        sharedDraft: !!trip,
        initial: trip ?? { songs: initial, gap: queue?.gap ?? resume?.gap ?? (queue?.mode === 'radio' ? 120 : 18) },
        current,
        aboard: !!player,
        label: () => runName(this.service()),
        route: (button, chosen) => this.previewService(button, chosen),
        play: (plan, role) => {
          if (role === 'apply') {
            if (player && player === this.player) {
              player.arrange(plan.songs, plan.gap);
              this.mode = 'mix';
              this.close();
            }
            return;
          }
          const number = plan.songs[0];
          if (!number) return;
          this.hide();
          const { line: route, sky } = this.service();
          this.act.begin({ role, number, mode: 'mix', from: 0, route, sky, mix: plan });
        },
      },
      opener,
    );
  }
  private action(event: MouseEvent) {
    const target = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!target) return;
    const { record, filter, night } = target.dataset;
    if (this.importing && night !== 'back' && night !== 'done') return;
    if (record) {
      this.select(+record);
      return;
    }
    if (filter) {
      this.filter = filter as Filter;
      this.rows();
      return;
    }
    const n = this.selected;
    switch (night) {
      case 'plan':
        this.trips();
        break;
      case 'liner':
        this.notes();
        break;
      case 'route':
        this.previewService(target);
        break;
      case 'mix':
        this.showMix(target);
        break;
      case 'tickets':
        this.book ??= new TicketBook(
          this.lib,
          (key) => {
            this.side = -1;
            this.filter = 'all';
            this.find<HTMLInputElement>('search').value = '';
            this.select(key);
            this.rows();
            this.get(`[data-record="${key}"]`)?.focus({ preventScroll: true });
          },
          (key) => printAt(key),
        );
        this.book.show(this.selected, target);
        break;
      case 'seat':
      case 'drive': {
        const take = {
          role: night as Take['role'],
          number: n,
          mode: this.mode,
          from: this.from,
          resume: this.returning,
          route: +this.find<HTMLSelectElement>('line').value,
          sky: +this.find<HTMLSelectElement>('sky').value,
        };
        this.hide();
        this.act.begin(take);
        return;
      }
      case 'heart': {
        this.lib.log.favourite(n);
        this.player?.favouritesChanged();
        this.player?.flush();
        this.redraw();
        break;
      }
      case 'request':
        this.act.queue(n);
        this.notice('Up next · ' + this.lib.track(n).titleEn);
        break;
      case 'mute':
        this.act.mute();
        this.details();
        break;
      case 'resume': {
        const m = this.lib.log.mark;
        if (m) {
          this.filter = 'all';
          this.side = -1;
          this.find<HTMLInputElement>('search').value = '';
          const order = this.lib.log.resumeOrder;
          this.select(m.number, m.time);
          if (order && order.mode !== 'tour') this.mode = order.mode;
          this.returning = true;
          this.update();
          this.notice(
            'Continue ' +
              this.lib.track(m.number).titleEn +
              ' at ' +
              clockText(m.time) +
              '. Choose a seat or the wheel.',
          );
        }
        break;
      }
      case 'save':
        this.saveProgress();
        break;
      case 'restore':
        this.get<HTMLInputElement>('[data-progress]').click();
        break;
      case 'accept':
        this.acceptProgress();
        break;
      case 'cancel-load':
        this.resetProgress();
        this.find('restore').focus();
        break;
      case 'more':
        this.more(true);
        break;
      case 'done':
        this.more(false);
        break;
      case 'unlink':
        void this.forget(n);
        break;
      case 'erase':
        if (this.deleteArmed) void this.forget();
        else {
          this.deleteArmed = true;
          this.get('[data-night="erase"] span').textContent = 'Confirm removal';
          this.get('.ns-extra').textContent =
            'Remove all saved copies from this browser? Your original files stay untouched.';
        }
        break;
      case 'pick':
      case 'here':
      case 'many':
        this.target = night === 'many' ? undefined : n;
        this.get<HTMLInputElement>('[data-pair]').click();
        break;
      case 'back':
        this.close();
        break;
    }
  }
}
