import { clockText, discover, albumNumber } from '../directory';
import { mark } from '../symbols';
import { banks, labelFor, pressingFor } from './codes';
import { Mechanism, keybed } from './mechanism';
import { clamp } from '../../core/math';
import type { StereoFace } from './face';
import type { Conductor } from '../director';
import type { Library } from '../library';
import { runningOrder } from '../sequence';
import { rideFrom } from '../tape';
import { byNumber } from '../../waypoint/radio';
import { LinerNotes } from '../../waypoint/liner';
import { cast } from '../travelers/cast';
import { prefs } from '../../core/preferences';
import { PictureWindow } from './print';
import './selector.css';
import './wallbox.css';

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
    <output class="st-stylus" aria-live="off" hidden></output>
    <div class="st-id"><small></small><b></b></div>
  </header>
  <div class="st-row">
    <label>${mark('search')}<input type="search" spellcheck="false" autocapitalize="off" autocomplete="off" enterkeyhint="go" aria-label="Search songs" placeholder="Title, artist or code"></label>
    <span class="st-count" role="status"></span>
    <button data-st="saved" aria-label="Show favourites" title="Favourites" aria-pressed="false">${mark('heart')}</button>
    <button data-st="more" aria-label="Playback and trip options" title="Playback and trip options" aria-controls="st-options" aria-expanded="false">${mark('glow')}</button>
    <button data-st="close" data-leave aria-label="Close jukebox">${mark('close')}</button>
  </div>
  <figure class="st-window">
    <div></div><figcaption><span></span><b></b></figcaption>
  </figure>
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
  <div class="st-rack">
    <div class="st-songs" aria-label="Song list" role="group"></div>
    <div class="st-empty" hidden><p></p><button data-st="all">All songs</button></div>
  </div>
  ${keybed}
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
  private readonly picture: PictureWindow;
  private readonly mechanism: Mechanism;
  private mark?: { n:number; from:number; at:number; resume:boolean };
  private flick?: Animation;
  private edge = '';
  private readonly order: number[];
  private liner?: LinerNotes;
  private filtering = false;
  private last = '';
  private visible: number[] = [];
  // A phone may pan the visible part of the page without resizing CSS vh.
  // Respect pinch zoom. While typing keep the focused field at the top.
  private keyboard = () => {
    const vv = window.visualViewport, d = this.paper;
    const typing = vv && d.open && vv.scale <= 1.01 &&
      (vv.height < innerHeight - 88 || (vv.height < 307 && document.activeElement === this.search));
    d.toggleAttribute('data-typing', !!typing);
    if (typing) {
      d.style.setProperty('--keyboard-top', vv.offsetTop + 'px');
      d.style.setProperty('--keyboard-room', vv.height + 'px');
    } else {
      d.style.removeProperty('--keyboard-top');
      d.style.removeProperty('--keyboard-room');
    }
  };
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
    this.picture = new PictureWindow(this.get('.st-window'), this.list);
    this.mechanism = new Mechanism(d,(bank,step)=>this.page(bank,step),
      n=>{this.act.click?.(.91);this.choose(n)},
      (stage,offset)=>this.platter(stage,offset));
    this.list.onscroll = () => this.followPage();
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
    this.search.onfocus = this.keyboard;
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
        case 'letter':
          this.mechanism.letter(b.dataset.bank!);
          break;
        case 'digit':
          this.mechanism.digit(b.dataset.slot!);
          break;
        case 'page-next':
        case 'page-prev':
          this.mechanism.flip(b.dataset.st==='page-next'?1:-1);
          break;
        case 'clear':
          this.act.click?.(.86);
          this.filtering=false;
          this.search.value='';
          this.options(false);
          this.filter();
          break;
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
          this.toggle(this.visible[0]);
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
  private page(bank:string, step:number){
    this.act.wake();
    this.act.click?.(step>0?.78:.72);
    this.search.value = bank;
    this.filtering = false;
    this.options(false);
    this.filter();
    this.flick?.cancel();
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches&&!this.dial.still){
      this.flick = this.list.animate([
        {transform:`perspective(720px) rotateX(${step*14}deg)`,filter:'brightness(.67)'},
        {transform:`perspective(720px) rotateX(${-step*1.1}deg)`,filter:'brightness(1.03)',offset:.8},
        {transform:'none',filter:'brightness(1)'},
      ],{duration:230,easing:'cubic-bezier(.16,.63,.32,1)'});
    }
  }
  private followPage(){
    if(!this.open || this.search.value.trim() || this.filtering || this.list.hidden)return;
    // The first unobscured strip sets the index when the rider scrolls all
    // 89 titles by hand. The rack's code must not change with the playlist.
    const rect=this.list.getBoundingClientRect();
    const el=document.elementFromPoint(rect.left+rect.width/2,rect.top+Math.min(41,rect.height*.21));
    const id=el?.closest<HTMLButtonElement>('[data-st=tune]')?.dataset.track;
    if(!id)return;
    const letter=labelFor(+id)[0];
    if(letter===this.edge)return;
    this.edge=letter;
    this.mechanism.light(letter,this.visible);
    this.dial.browse(letter);
    this.picture.leaf(+id);
  }
  platter(stage:'take'|'drag'|'drop'|'cancel', offset:number){
    const f=this.p.frame;
    if(stage==='take'){
      if(!f||f.preview||this.drag||this.mark)return;
      this.mark={n:f.number,from:f.time,at:f.time,resume:!this.p.paused};
      this.p.pause();
    }
    const mark=this.mark;
    if(!mark)return;
    const read=this.get('.st-stylus');
    const same=f&&f.number===mark.n;
    if((stage==='take'||stage==='drag')&&same){
      mark.at=clamp(mark.from+offset*f.duration,0,Math.max(0,f.duration-.15));
      this.dial.cue(mark.at);
      read.hidden=false;
      read.textContent=clockText(mark.at)+' / '+clockText(f.duration);
      return;
    }
    this.mark=undefined;
    this.dial.cue();
    read.hidden=true;
    if(!same)return;
    if(stage==='drop')this.p.seek(mark.at);
    if(mark.resume)this.p.play();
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
    const current = this.p.frame?.number || this.p.departure;
    this.picture.leaf(this.visible.includes(current) ? current : this.visible[0] || current);
    this.get('.st-count').textContent = count + (this.filtering ? ' saved' : count === 1 ? ' song' : ' songs');
    this.edge=rack?query:labelFor(code??this.visible[0]??this.order[0])[0];
    this.mechanism.light(this.edge,this.visible);
    this.list.hidden = !count;
    this.list.scrollTop = 0;
    this.get('.st-empty').hidden = !!count;
    this.button('shuffle').disabled = !count;
    this.get('.st-empty p').textContent = pool.length
      ? 'Try a song name or a code like A2.'
      : 'Tap a heart to keep a song here.';
  }
  private toggle(first = this.order[0]){
    if(this.p.frame?.preview)this.choose(this.p.frame.number);
    else if(!this.p.current)this.choose(first);
    else this.p.transport();
  }
  // Physical keys and the full-size strip reader share the same page
  // and always select through the existing queue and playback rules.
  key(key:string){
    if(this.open)return;
    this.act.wake();
    if(key==='play'){
      this.act.click?.(.72);
      this.toggle();
      return;
    }
    const here=this.dial.selection[0];
    const index=Math.max(0,banks.indexOf(here));
    const bank=key==='<'||key==='>' ? banks[(index+(key==='>'?1:-1)+banks.length)%banks.length] : key;
    if(banks.includes(bank)){
      this.act.click?.(.77);
      this.dial.browse(bank);
      return;
    }
    const next=pressingFor(here+key);
    if(!next || !this.order.includes(next))return;
    this.act.click?.(.91);
    this.dial.browse('');
    this.choose(next);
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
    const bank = this.dial.selection;
    this.search.value = hint && this.order.includes(hint) ? labelFor(hint)
      : bank.length === 1 && banks.includes(bank) ? bank : '';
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
    window.visualViewport?.addEventListener('resize', this.keyboard);
    window.visualViewport?.addEventListener('scroll', this.keyboard);
    this.keyboard();
    this.picture.show();
    this.update();
    if (matchMedia('(pointer:fine)').matches) {
      this.search.focus({ preventScroll: true });
      if (this.search.value) this.search.select();
    } else this.button('close').focus({ preventScroll: true });
    if (!this.search.value) {
      const currentBank = labelFor(this.p.departure || this.order[0])[0];
      const first=pressingFor(currentBank+'1');
      if(first)this.rows.get(first)?.scrollIntoView({ block: 'start' });
      this.mechanism.light(currentBank,this.visible);
    }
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
    this.mechanism.release();
    this.picture.hide();
    this.flick?.cancel();
    this.commitSeek();
    this.liner?.hide();
    this.dial.browse('');
    this.paper.close();
    window.visualViewport?.removeEventListener('resize', this.keyboard);
    window.visualViewport?.removeEventListener('scroll', this.keyboard);
    this.keyboard();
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
      const control=f?.preview ? 'Retry song' : waiting ? 'Play' : 'Pause';
      play.title = control + ' · drag the record to cue';
      play.setAttribute('aria-label', control);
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
