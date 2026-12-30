import { clockText, discover, albumNumber } from '../directory';
import { mark } from '../symbols';
import { banks, labelFor, pressingFor } from './codes';
import type { StereoFace } from './face';
import type { Conductor } from '../director';
import type { Library } from '../library';
import { runningOrder } from '../sequence';
import { byNumber } from '../../waypoint/radio';
import { printAt } from '../../waypoint/plates';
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

const transport = `<div class="st-machine">
  <div class="st-photo"><img alt=""><span></span></div>
  <div class="st-face" aria-hidden="true"></div>
  <div class="st-id">
    <b></b>
    <span></span>
    <small></small>
  </div>
  <div class="st-scrub"><time></time><input type="range" min="0" max="1" step=".05" aria-label="Seek in this song"><time></time></div>
  <div class="st-switches">
    <button data-st="prev" aria-label="Restart or previous" title="Restart or previous">${mark('before')}</button>
    <button data-st="play" aria-label="Play or pause">${mark('hold')}</button>
    <button data-st="next" aria-label="Next song" title="Next song">${mark('next')}</button>
    <button data-st="mute" aria-label="Mute sound">${mark('sound')}</button>
    <input class="st-level" type="range" min="0" max="100" step="1" aria-label="Music volume">
  </div>
</div>`;
const selector = `<div class="st-case">
  <header><div class="st-line">13</div><h2 id="st-name">Jukebox</h2>
    <button data-st="notes" aria-label="Song photos, credits and letter" aria-haspopup="dialog" title="Photos, credits and letter">${mark('book')}<span>Sleeve</span></button>
    <button data-st="shelf" title="Trip planner" aria-label="Trip planner">${mark('route')}<span>Trip planner</span></button>
    <button data-st="close" data-leave aria-label="Close jukebox">${mark('close')}</button>
  </header>
  ${transport}
  <section class="st-file">
    <div class="st-row">
      <label>${mark('search')}<input type="search" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Search songs" placeholder="Song, artist, world or code"></label>
      <button data-st="saved" aria-label="Show favourites" title="Favourites" aria-pressed="false">${mark('heart')}</button>
    </div>
    <div class="st-keys" role="group" aria-label="Jukebox keys. Choose a letter and a number, or press a title below.">
      <div class="st-tray">
        ${[...banks].map((key) => `<button data-st="bank" data-key="${key}" title="Show ${key} selections" aria-pressed="false">${key}</button>`).join('')}
      </div>
      <div class="st-tray">
        ${[...'123456789'].map((key) => `<button data-st="digit" data-key="${key}" disabled>${key}</button>`).join('')}
        <button data-st="reset" aria-label="Clear selection" title="Clear selection">${mark('close')}</button>
      </div>
    </div>
    <div class="st-count"><span aria-live="polite"></span><button data-st="shuffle">${mark('stars')} Surprise me</button></div>
    <div class="st-songs" aria-label="Song list" role="group"></div>
    <div class="st-empty" hidden><p></p><button data-st="all">All songs</button></div>
  </section>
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
  private bank = '';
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
    this.seek.onblur = this.seek.onchange = () => this.commitSeek();
    this.search.oninput = () => {
      this.bank = '';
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
      if (b.closest('.st-tray')) this.act.click?.(b.dataset.st === 'digit' ? 0.9 : 1.07);
      switch (b.dataset.st) {
        case 'close':
          this.close();
          break;
        case 'bank': {
          const key = b.dataset.key!;
          this.bank = this.bank === key ? '' : key;
          this.filtering = false;
          this.search.value = '';
          this.filter();
          break;
        }
        case 'digit': {
          const id = pressingFor(this.bank + b.dataset.key);
          if (id && this.visible.includes(id)) this.choose(id);
          break;
        }
        case 'saved':
          this.bank = '';
          this.filtering = !this.filtering;
          this.filter();
          break;
        case 'reset':
          this.bank = '';
          this.search.value = '';
          this.filtering = false;
          this.filter();
          break;
        case 'all':
          this.bank = '';
          this.filtering = false;
          this.search.value = '';
          this.filter();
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
      like.setAttribute('aria-label', 'Favourite ' + t.titleEn);
      like.title = 'Favourite';
      this.list.append(row);
      this.rows.set(n, row);
    }
  }
  private filter() {
    this.button('saved').setAttribute('aria-pressed', String(this.filtering));
    const code = pressingFor(this.search.value);
    this.dial.browse(this.bank || (code ? labelFor(code)[0] : ''));
    const pool = this.order.filter(
      (n) => (!this.filtering || this.lib.log.hearts.includes(n)) && (!this.bank || labelFor(n)[0] === this.bank),
    );
    const list =
      code !== undefined
        ? pool.filter((n) => n === code).map((n) => this.lib.track(n))
        : discover(
            pool.map((n) => this.lib.track(n)),
            this.search.value,
            (t) => place(t.number),
          );
    this.visible = list.map((t) => t.number);
    for (const b of this.paper.querySelectorAll<HTMLButtonElement>('[data-st=bank]')) {
      b.setAttribute('aria-pressed', String(b.dataset.key === this.bank));
    }
    for (const b of this.paper.querySelectorAll<HTMLButtonElement>('[data-st=digit]')) {
      const id = pressingFor(this.bank + b.dataset.key);
      b.disabled = !id || !this.visible.includes(id);
      b.title = id
        ? 'Play ' + labelFor(id) + ' · ' + this.lib.track(id).titleEn
        : this.bank
          ? 'Empty slot ' + this.bank + b.dataset.key
          : 'Select a letter first';
      b.setAttribute('aria-label', id || this.bank ? b.title : b.dataset.key!);
    }
    for (const [n, r] of this.rows) {
      r.hidden = !this.visible.includes(n);
      r.querySelector('[data-st=like]')!.setAttribute('aria-pressed', String(this.lib.log.hearts.includes(n)));
    }
    this.get('.st-count span').textContent = this.bank
      ? 'Select ' + this.bank + '1 – ' + this.bank + list.length
      : list.length +
        (this.filtering
          ? list.length === 1
            ? ' favourite'
            : ' favourites'
          : list.length === 1
            ? ' song'
            : ' songs');
    this.list.hidden = !list.length;
    this.list.scrollTop = 0;
    this.get('.st-empty').hidden = !!list.length;
    this.button('shuffle').disabled = !list.length;
    this.get('.st-empty p').textContent = pool.length
      ? 'Try a song name or a code like A2.'
      : 'Tap a heart to keep a song here.';
  }
  show() {
    if (this.open) return;
    this.act.clear();
    this.act.wake();
    this.search.value = '';
    this.bank = '';
    this.filtering = false;
    this.last = '';
    if (this.fresh) this.build();
    // The listening seat borrows this canvas between visits.
    this.get('.st-face').append(this.dial.canvas);
    this.filter();
    this.level.value = String(prefs.ride.song);
    this.level.setAttribute('aria-valuetext', this.level.value + '%');
    this.button('shelf').hidden = this.act.inside();
    this.paper.showModal();
    this.update();
    if (matchMedia('(pointer:fine)').matches) this.search.focus({ preventScroll: true });
    else this.button('close').focus({ preventScroll: true });
    this.rows.get(this.p.departure)?.scrollIntoView({ block: 'center' });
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
      const cover = this.get<HTMLImageElement>('.st-photo img');
      if (n) cover.src = printAt(n);
      cover.hidden = !n;
      this.button('notes').disabled = !n;
      this.get('.st-photo span').textContent = n ? labelFor(n) + '  ·  ' + place(n) : 'Manhattan';
      this.get('.st-id b').textContent = song?.titleEn || song?.title || 'City service';
      this.get('.st-id span').textContent = song
        ? song.artist + '  ·  Nº ' + albumNumber(n)
        : 'Pick a song to change the view';
      this.get('.st-id small').textContent = f?.preview
        ? 'Audio unavailable · tap to retry'
        : p.waiting
          ? 'Tuning in'
          : p.paused
            ? 'Paused'
            : f
              ? f.timing === 'approximate'
                ? 'English · approximate timing'
                : 'English subtitles'
              : p.rest
                ? 'Up next'
                : '';
      const play = this.button('play'),
        mute = this.button('mute');
      const waiting = p.paused || p.canReplay || !n || f?.preview;
      play.innerHTML = mark(waiting ? 'go' : 'hold');
      play.setAttribute('aria-label', f?.preview ? 'Retry song' : waiting ? 'Play' : 'Pause');
      mute.setAttribute('aria-label', this.act.muted() ? 'Unmute' : 'Mute');
      mute.innerHTML = mark(this.act.muted() ? 'quiet' : 'sound');
      this.button('next').disabled = !p.queue.next;
      this.button('prev').disabled = !p.current;
      for (const [k, r] of this.rows) {
        r.querySelector('button')!.setAttribute('aria-current', String(k === n));
      }
    }
    if (this.drag) return;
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
