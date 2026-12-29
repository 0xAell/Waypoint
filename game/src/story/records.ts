import './records.css';
import type { Sound } from '../core/audio';
import type { Profile } from '../core/profile';
import { prefs } from '../core/preferences';
import { icon, crest } from '../ui/glyphs';
import { request, two } from './buttons';
import { lines } from './lines';
import { townsfolk, type Passage } from './route';

const byline = new Map(townsfolk.map((r) => [r.id, r.name]));
for (const reel of ['nell', 'dawn', 'bags', 'sky']) byline.set(reel, 'Nell');
byline.set('moss', 'Mrs Moss');
byline.set('finch', 'Mr Finch');
byline.set('linnet', 'Miss Linnet');
byline.set('stops', 'Stop announcements');
byline.set('scraps', 'Ticket readings');

function take(ref: string, n: number) {
  const [id, key] = ref.split('.');
  const [text, , duration] = lines[id][key];
  return { id, key, text, duration, n, who: byline.get(id) ?? 'Alderwick' };
}
const transport = (direction: 'older' | 'newer', arrow: 'left' | 'right') =>
  `<button class="deck-step" data-do="record:${direction}" aria-label="${direction === 'older' ? 'Older' : 'Newer'} line">${icon(arrow)}</button>`;

export function gramophone() {
  return `<div class="gramophone" role="dialog" aria-labelledby="record-title">
    <header>
      ${request('record:leave', icon('left') + '<span>Journal</span>', 'rack-return')}
      <h2 id="record-title">Voices of Alderwick</h2>
      <div>
        <button data-do="mute" class="deck-sound"></button>
        <button data-do="pause" aria-label="Pause game">${icon('pause')}</button>
      </div>
    </header>
    <div class="phonograph">
      <div class="turntable" aria-hidden="true">
        <div class="deck-motor">
          <div class="deck-platter"><div class="wax"><div class="label-13">${crest}<span>13</span></div></div></div>
          <div class="pickup"><i></i></div>
          <i class="speed">78</i>
        </div>
      </div>
      <div class="record-script" aria-live="polite" aria-atomic="true">
        <div class="take-head"><i></i><b></b><i></i></div>
        <div class="record-text" tabindex="0"></div>
      </div>
      <div class="deck-console">
        <div class="deck-indicator"><span class="side"></span><div><div class="record-fill"></div></div><time></time></div>
        <div class="deck-controls">
          ${transport('newer', 'left')}
          ${request('record:play', '', 'deck-play')}
          ${transport('older', 'right')}
        </div>
      </div>
    </div>
    <div class="record-sleeve">
      <div class="record-lid"><b>Recently heard</b>${request('record:filter', '', 'same-voice')}</div>
      <div class="record-index" role="group" aria-label="Lines, most recent first"></div>
    </div>
  </div>`;
}

const start = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><path d="M5 2l13 8-13 8z"/></svg>';
const stop =
  '<svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><rect x="3" y="3" width="14" height="14" rx="1"/></svg>';

/** The turntable follows the mixer clock, including decoding and suspension.
 * It never advances the story, adds dialogue or modifies an actor's pose. */
export class Gramophone {
  private readonly takes: ReturnType<typeof take>[];
  private current = 0;
  private filtered = false;
  private playing = false;
  private frame = 0;
  private readonly panel: HTMLElement;
  private readonly list: HTMLElement;
  private readonly fill: HTMLElement;
  private readonly time: HTMLElement;
  private readonly vinyl: HTMLElement;
  private readonly arm: HTMLElement;
  private readonly play: HTMLButtonElement;
  constructor(
    parent: HTMLElement,
    pass: Passage,
    private sound: Sound,
    private settings: Profile['settings'],
  ) {
    this.takes = pass.records.map(take);
    this.panel = parent.querySelector('.gramophone')!;
    this.list = this.panel.querySelector('.record-index')!;
    this.fill = this.panel.querySelector('.record-fill')!;
    this.time = this.panel.querySelector('time')!;
    this.vinyl = this.panel.querySelector('.wax')!;
    this.arm = this.panel.querySelector('.pickup')!;
    this.play = this.panel.querySelector('.deck-play')!;
    this.renderIndex();
    this.select(0);
    (this.play.disabled ? this.list.querySelector<HTMLButtonElement>('button')! : this.play).focus({
      preventScroll: true,
    });
  }
  private get selection() {
    return this.takes[this.current];
  }
  private get sides() {
    return this.filtered ? this.takes.filter((t) => t.who === this.selection.who) : this.takes;
  }
  private renderIndex() {
    const filter = this.panel.querySelector<HTMLButtonElement>('.same-voice')!;
    filter.textContent = this.filtered ? 'Show everyone' : 'This speaker';
    filter.setAttribute('aria-pressed', String(this.filtered));
    this.list.replaceChildren(
      ...this.sides.map((t, index) => {
        const button = document.createElement('button');
        button.className = 'record-line';
        button.dataset.do = 'record:cue-' + t.n;
        const name = document.createElement('b'),
          text = document.createElement('span'),
          number = document.createElement('i');
        name.textContent = t.who;
        number.textContent = two(index + 1);
        text.textContent = t.text;
        button.append(number, name, text);
        return button;
      }),
    );
  }
  private select(n: number) {
    this.close();
    this.current = n;
    const item = this.selection,
      order = this.sides;
    const pos = order.indexOf(item);
    this.panel.querySelector<HTMLElement>('.take-head b')!.textContent = item.who;
    const caption = this.panel.querySelector<HTMLElement>('.record-text')!;
    caption.textContent = item.text;
    caption.scrollTop = 0;
    this.panel.querySelector<HTMLElement>('.side')!.textContent = two(pos + 1) + ' / ' + two(order.length);
    this.panel.querySelector<HTMLButtonElement>('[data-do="record:newer"]')!.disabled = pos === 0;
    this.panel.querySelector<HTMLButtonElement>('[data-do="record:older"]')!.disabled = pos === order.length - 1;
    this.list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const target = this.list.children[pos] as HTMLButtonElement;
    target.setAttribute('aria-current', 'true');
    target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    this.sync();
    this.move(0);
  }
  private get silent() {
    return this.settings.muted || !this.settings.voices || !prefs.mix.speech || !prefs.mix.overall;
  }
  sync() {
    const muted = this.settings.muted;
    const sound = this.panel.querySelector<HTMLButtonElement>('.deck-sound')!;
    sound.innerHTML = icon(muted ? 'quiet' : 'sound');
    sound.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    if (this.silent && this.playing) this.close();
    this.play.disabled = this.silent;
    this.play.innerHTML = this.silent
      ? icon('quiet') + (muted ? 'Muted' : 'Voices off')
      : this.playing
        ? stop + 'Stop'
        : start + 'Play line';
    this.panel.dataset.playing = String(this.playing);
    if (!this.playing || this.settings.reduced) this.move(0);
  }
  private move(seconds: number) {
    const duration = this.selection.duration;
    const progress = Math.min(1, seconds / duration);
    this.fill.style.width = progress * 100 + '%';
    const remaining = '0:' + two(Math.max(0, Math.ceil(duration - seconds)));
    if (this.time.textContent !== remaining) this.time.textContent = remaining;
    const spin = this.settings.reduced ? 0 : seconds * 468;
    this.vinyl.style.transform = `rotate(${spin}deg)`;
    this.arm.style.transform = `rotate(${this.playing ? 22 + (this.settings.reduced ? 0 : progress * 23) : -3}deg)`;
  }
  private tick = () => {
    const { id, key, duration } = this.selection;
    const at = this.sound.reels?.elapsed(id, key);
    if (at === undefined) {
      this.playing = false;
      this.sync();
      // Leave the needle in its cradle. Show a completed side only after
      // real playback, never invent elapsed time for a missing recording.
      if (this.heard) this.move(duration);
      else {
        this.sound.hush();
        this.play.textContent = 'Retry';
      }
      return;
    }
    if (at > 0) this.heard = true;
    this.move(at);
    this.frame = requestAnimationFrame(this.tick);
  };
  private heard = false;
  close() {
    cancelAnimationFrame(this.frame);
    if (this.playing) this.sound.hush();
    this.playing = false;
  }
  action(value: string) {
    const group = this.sides;
    const at = group.indexOf(this.selection);
    if (value === 'play' && !this.silent) {
      if (this.playing) {
        this.close();
        this.sync();
        return;
      }
      this.sound.wake();
      this.sound.cue(this.selection.id, this.selection.key);
      this.playing = true;
      this.heard = false;
      this.sync();
      this.tick();
      return;
    }
    if (value === 'filter') {
      this.filtered = !this.filtered;
      this.renderIndex();
      this.select(this.current);
      return;
    }
    if (value === 'older' || value === 'newer') {
      const side = group[at + (value === 'older' ? 1 : -1)];
      if (side) this.select(side.n);
      return;
    }
    if (value.startsWith('cue-')) {
      const n = Number(value.slice(4));
      if (group.includes(this.takes[n])) this.select(n);
    }
  }
}
