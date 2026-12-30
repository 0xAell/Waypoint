import { clockText, discover, albumNumber } from '../directory';
import { mark } from '../symbols';
import { banks, labelFor, pressingFor } from './codes';
import type { StereoFace } from './face';
import type { Conductor } from '../director';
import type { Library } from '../library';
import { runningOrder } from '../sequence';
import { rideFrom } from '../tape';
import { byNumber } from '../../waypoint/radio';
import { LinerNotes } from '../../waypoint/liner';
import { cast } from '../travelers/cast';
import { prefs } from '../../core/preferences';
import './selector.css';

interface Actions {
  clear(): void;
  adjust(): void;
  mute(): void;
  muted(): boolean;
  wake(): void;
  shelf(n: number): void;
  inside(): boolean;
  selected?(): void;
  click?(pitch: number): void;
}

// Crop the moving dial of the actual machine above its full-size title strips.
// One touch plays a record. The mixer and trip tools stay folded into the case.
const selector = `<div class="st-case">
  <header>
    <h2 id="st-name">Jukebox</h2>
    <button class="st-face" data-st="play" aria-label="Play or pause"><span></span></button>
    <button data-st="close" data-leave aria-label="Close jukebox">${mark('close')}</button>
    <div class="st-id"><small></small><b></b></div>
  </header>
  <div class="st-row">
    <label>${mark('search')}<input type="search" spellcheck="false" autocapitalize="off" autocomplete="off" enterkeyhint="go" aria-label="Search songs" placeholder="Title, artist or code"></label>
    <span class="st-count" role="status"></span>
    <button data-st="saved" aria-label="Show favourites" title="Favourites" aria-pressed="false">${mark('heart')}</button>
    <button data-st="more" aria-label="Playback and trip options" title="Playback and trip options" aria-controls="st-options" aria-expanded="false">${mark('glow')}</button>
  </div>
  <div id="st-options" hidden>
    <div class="st-scrub"><time></time><input type="range" min="0" max="1" step=".05" aria-label="Seek in this song"><time></time></div>
    <div class="st-switches">
      <button data-st="prev" aria-label="Restart or previous" title="Restart or previous">${mark('before')}</button>
      <button data-st="next" aria-label="Next song" title="Next song">${mark('next')}</button>
      <button data-st="shuffle" title="Random song" aria-label="Random song">${mark('stars')}</button>
      <button data-st="mute" aria-label="Mute sound">${mark('sound')}</button>
      <input class="st-level" type="range" min="0" max="100" step="1" aria-label="Music volume">
    </div>
    <div class="st-tools">
      <button data-st="notes" aria-haspopup="dialog" title="Photos, credits and letter">${mark('book')}Sleeve</button>
      <button data-st="shelf" aria-haspopup="dialog">${mark('route')}Trip planner</button>
    </div>
  </div>
  <div class="st-songs" aria-label="Song list" role="group"></div>
  <div class="st-empty" hidden><p></p><button data-st="all">All songs</button></div>
</div>`;
const place = (n: number) => byNumber.get(n)?.place ?? '';

/** A single tap on a card changes the song on the moving coach.
 * The planner remains available for composing longer trips. */
export class Stereo {
  private readonly paper = document.createElement('dialog');
  private readonly rows = new Map<number, HTMLDivElement>();
  private readonly search: HTMLInputElement;
  private readonly level: HTMLInputElement;
  private readonly seek: HTMLInputElement;
  private readonly list: HTMLElement;
  private readonly order: number[];
  private liner?: LinerNotes;
  private filtering = false;
  private last = '';
  private visible: number[] = [];
  private drag = false;
  private held = false;
  private fresh = true;
  private get<E extends HTMLElement = HTMLElement>(s: string) {
    return this.paper.querySelector<E>(s)!;
  }
  private button(id: string) {
    return this.get<HTMLButtonElement>('[data-st="' + id + '"]');
  }

  constructor(
    private lib: Library,
    private p: Conductor,
    private dial: StereoFace,
    private act: Actions,
  ) {
    const d = this.paper;
    d.className = 'bus-stereo';
    d.setAttribute('aria-labelledby', 'st-name');
    d.innerHTML = selector;
    this.order = runningOrder.filter((n) => this.lib.has(n));
    this.search = this.get('input[type=search]');
    this.list = this.get('.st-songs');
    this.seek = this.get('.st-scrub input');
    this.level = this.get('.st-level');
    this.level.oninput = () => {
      prefs.ride.song = this.level.valueAsNumber;
      this.level.setAttribute('aria-valuetext', this.level.value + '%');
      act.adjust();
    };
    this.level.onchange = () => prefs.save();
    this.seek.oninput = () => {
      if (!this.drag) {
        this.held = p.paused;
        p.pause();
        this.drag = true;
      }
      this.get('.st-scrub time').textContent = clockText(this.seek.valueAsNumber);
    };
    this.seek.onpointercancel = this.seek.onblur = this.seek.onchange = () => this.commitSeek();
    this.search.oninput = () => {
      this.options(false);
      this.filter();
    };
    this.search.onkeydown = (e) => {
      if (e.key === 'Enter' && this.visible.length && !e.isComposing) {
        e.preventDefault();
        this.choose(this.visible[0]);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.list.querySelector<HTMLButtonElement>('div:not([hidden]) > button')?.focus();
      }
    };
    this.list.onkeydown = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const button = (e.target as Element).closest<HTMLButtonElement>('button[data-track]');
      if (!button) return;
      const index = this.visible.indexOf(Number(button.dataset.track));
      let next = index;
      switch (e.key) {
        case 'Home': next = 0; break;
        case 'End': next = this.visible.length - 1; break;
        case 'ArrowDown': next++; break;
        case 'ArrowUp': next--; break;
        default: return;
      }
      e.preventDefault();
      if (next < 0) this.search.focus({ preventScroll: true });
      else this.rows.get(this.visible[next])?.querySelector<HTMLButtonElement>(
        button.dataset.st === 'like' ? '[data-st=like]' : '[data-st=tune]',
      )?.focus();
    };
    d.addEventListener('click', (e) => {
      if (e.target === d) {
        const r = d.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) this.close();
        return;
      }
      const b = (e.target as Element).closest<HTMLButtonElement>('button');
      if (!b || b.disabled) return;
      this.act.wake();
      const n = Number(b.dataset.track);
      if (b.dataset.st === 'tune' || b.dataset.st === 'more') this.act.click?.(b.dataset.st === 'tune' ? 0.9 : 1.07);
      switch (b.dataset.st) {
        case 'close':
          this.close();
          break;
        case 'more':
          this.options(!!this.get('#st-options').hidden);
          break;
        case 'saved':
          this.options(false);
          this.filtering = !this.filtering;
          this.filter();
          break;
        case 'all':
          this.filtering = false;
          this.search.value = '';
          this.filter();
          this.button('saved').focus({ preventScroll: true });
          break;
        case 'like': {
          const y = this.list.scrollTop;
          this.lib.log.favourite(n);
          this.p.favouritesChanged();
          this.filter();
          this.list.scrollTop = y;
          if (b.closest('[hidden]')) this.search.focus({ preventScroll: true });
          break;
        }
        case 'tune':
          this.choose(n);
          break;
        case 'next':
          this.p.next();
          break;
        case 'prev':
          this.p.previous();
          break;
        case 'play':
          if (this.p.frame?.preview) this.choose(this.p.frame.number);
          else if (!this.p.current) this.choose(this.visible[0] ?? this.order[0]);
          else this.p.transport();
          break;
        case 'mute':
          act.mute();
          break;
        case 'shuffle': {
          const options = this.visible.filter((n) => n !== this.p.current);
          const pick = options[Math.floor(Math.random() * options.length)] ?? this.visible[0];
          if (pick) this.choose(pick);
          break;
        }
        case 'notes': {
          const record = this.p.frame?.number || this.p.departure;
          if (!record) break;
          this.options(false);
          this.button('more').focus({ preventScroll: true });
          this.liner ??= new LinerNotes();
          this.liner.show(record, false, cast.get(record)?.name);
          break;
        }
        case 'shelf': {
          const current = p.departure;
          this.close();
          act.shelf(current || this.order[0]);
          break;
        }
      }
      this.update();
    });
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.close();
    });
    document.body.append(d);
  }
  get open() {
    return this.paper.open;
  }
  private options(expanded: boolean) {
    this.get('#st-options').hidden = !expanded;
    this.button('more').setAttribute('aria-expanded', String(expanded));
  }
  private commitSeek() {
    if (!this.drag) return;
    this.drag = false;
    this.p.seek(this.seek.valueAsNumber);
    if (!this.held) this.p.play();
  }
  private build() {
    this.fresh = false;
    for (const n of this.order) {
      const t = this.lib.track(n);
      const row = document.createElement('div');
      row.innerHTML = `<button data-st="tune"><span></span><div><b></b><small></small></div><time></time></button>
        <button data-st="like">${mark('heart')}</button>`;
      const [play, like] = row.querySelectorAll('button');
      play.dataset.track = like.dataset.track = String(n);
      play.querySelector('span')!.textContent = labelFor(n);
      play.querySelector('b')!.textContent = t.titleEn || t.title;
      play.querySelector('small')!.textContent = t.artist + '  ·  ' + place(n);
      play.querySelector('time')!.textContent = clockText(this.lib.length(n));
      play.title = labelFor(n) + ' · ' + t.title + ' · ' + t.artist + ' · ' + place(n) + ' · Nº ' + albumNumber(n);
      like.setAttribute('aria-label', 'Favourite ' + (t.titleEn || t.title));
      like.title = 'Favourite';
      this.list.append(row);
      this.rows.set(n, row);
    }
  }
  private filter() {
    this.button('saved').setAttribute('aria-pressed', String(this.filtering));
    const query = this.search.value.trim().toUpperCase();
    // A letter shows its rack. A letter and digit is a slot, so even an
    // empty slot (K9) never falls through to a title or artist match.
    const rack = query.length === 1 && banks.includes(query);
    const slot = /^[A-Z]\d$/.test(query);
    const code = pressingFor(query);
    this.dial.browse(rack ? query : code ? labelFor(code)[0] : '');
    const pool = this.order.filter((n) => !this.filtering || this.lib.log.hearts.includes(n));
    this.visible = rack
      ? pool.filter((n) => labelFor(n)[0] === query)
      : slot
        ? pool.filter((n) => n === code)
        : discover(pool.map((n) => this.lib.track(n)), query, (t) => place(t.number)).map((t) => t.number);
    for (const [n, r] of this.rows) {
      r.hidden = !this.visible.includes(n);
      r.querySelector('[data-st=like]')!.setAttribute('aria-pressed', String(this.lib.log.hearts.includes(n)));
    }
    const count = this.visible.length;
    this.get('.st-count').textContent = count + (this.filtering ? ' saved' : count === 1 ? ' song' : ' songs');
    this.list.hidden = !count;
    this.list.scrollTop = 0;
    this.get('.st-empty').hidden = !!count;
    this.button('shuffle').disabled = !count;
    this.get('.st-empty p').textContent = pool.length
      ? 'Try a song name or a code like A2.'
      : 'Tap a heart to keep a song here.';
  }
  show(hint?: number) {
    if (this.open) return;
    this.act.clear();
    this.act.wake();
    if (this.fresh) {
      // A shared link can point at one strip on first inspection. Only a
      // deliberate press on the jukebox can change the playing record.
      const link = location.hash;
      const id = /^#(?:songs|notes)\/([a-z0-9_-]+)$/i.exec(link)?.[1];
      const track = id ? this.lib.list.find((t) => t.number === Number(id) || t.id === id) : undefined;
      hint ??= track?.number ?? rideFrom(link)?.songs[0];
      this.build();
    }
    this.search.value = hint && this.order.includes(hint) ? labelFor(hint) : '';
    this.options(false);
    this.filtering = false;
    this.last = '';
    // The listening seat borrows this canvas between visits.
    this.get('.st-face').prepend(this.dial.canvas);
    this.filter();
    this.level.value = String(prefs.ride.song);
    this.level.setAttribute('aria-valuetext', this.level.value + '%');
    this.button('shelf').hidden = this.act.inside();
    this.paper.showModal();
    this.update();
    if (matchMedia('(pointer:fine)').matches) {
      this.search.focus({ preventScroll: true });
      if (this.search.value) this.search.select();
    } else this.button('close').focus({ preventScroll: true });
    if (!this.search.value) this.rows.get(this.p.departure)?.scrollIntoView({ block: 'center' });
  }
  choose(n: number) {
    if (!this.order.includes(n)) return;
    const p = this.p;
    this.act.wake();
    this.close();
    this.act.selected?.();
    // Keep any hand-made queue and make Previous go back to the real
    // last record. A retry deliberately opens a fresh request.
    if (n === p.current && !p.frame?.preview && (p.performing || p.waiting)) {
      if (p.paused) p.play();
    } else if (n !== p.current && p.current && p.queue.canRequest(n)) {
      p.putNext(n);
      p.next();
    } else p.select(n, 'all');
  }
  close() {
    if (!this.open) return;
    this.commitSeek();
    this.liner?.hide();
    this.dial.browse('');
    this.paper.close();
    this.act.clear();
  }
  update() {
    if (!this.open) return;
    const p = this.p,
      f = p.frame,
      n = f?.number || p.departure;
    const id = [n, p.paused, p.waiting, !!f, f?.preview, p.nextRecord, this.act.muted()].join(':');
    if (id !== this.last) {
      this.last = id;
      const song = this.lib.track(n);
      this.button('notes').disabled = !n;
      this.get('.st-id b').textContent = song ? labelFor(n) + '  ·  ' + (song.titleEn || song.title) : 'Manhattan';
      this.get('.st-id small').textContent = f?.preview
        ? 'Tap record to retry'
        : p.waiting
          ? 'Tuning in'
          : p.paused
            ? 'Paused'
            : f
              ? 'Playing'
              : p.rest
                ? 'Up next'
                : 'City service';
      const play = this.button('play'),
        mute = this.button('mute');
      const waiting = p.paused || p.canReplay || !n || f?.preview;
      this.get('.st-face span').innerHTML = mark(waiting ? 'go' : 'hold');
      play.title = f?.preview ? 'Retry song' : waiting ? 'Play' : 'Pause';
      play.setAttribute('aria-label', play.title);
      play.classList.toggle('st-ready', !!waiting);
      mute.setAttribute('aria-label', this.act.muted() ? 'Unmute' : 'Mute');
      mute.innerHTML = mark(this.act.muted() ? 'quiet' : 'sound');
      this.button('next').disabled = !p.queue.next;
      this.button('prev').disabled = !p.current;
      for (const [k, r] of this.rows) {
        r.querySelector('button')!.setAttribute('aria-current', String(k === n));
      }
    }
    if (this.drag || this.get('#st-options').hidden) return;
    this.seek.disabled = !f || f.preview;
    this.seek.max = String(f?.duration || 1);
    this.seek.value = String(f?.time || 0);
    const now = clockText(f?.time || 0);
    this.seek.setAttribute('aria-valuetext', now);
    this.get('.st-scrub time').textContent = now;
    this.get('.st-scrub time:last-child').textContent = clockText(f?.duration || (n ? this.lib.length(n) : 0));
  }
  dispose() {
    this.close();
    this.liner?.dispose();
    this.paper.remove();
  }
}
