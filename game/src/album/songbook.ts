import { clockText } from './directory';
import { readLight, still } from './reading';
import { Readout } from './readout';
import { pages, lineIndex, type Line } from './verses';
import { btn, mark } from './symbols';
import type { Conductor } from './director';
import type { CaptionFile } from './types';
import './songbook.css';

export const lyrics = `<div class="nr-extra nb-trigger">
  ${btn('book', 'Open the English songbook', 'book', 'Songbook')}
 </div>
 <section class="nr-book" aria-label="English songbook" hidden lang="en">
  <header>
   ${btn('bookDone', 'Back to playback controls', 'left')}
   <div><b></b><small></small></div>
   <button type="button" data-night="type" title="Larger type" aria-label="Larger type" aria-pressed="false">Aa</button>
  </header>
  <div class="nb-page" aria-label="Select a line to play from there"></div>
  <footer>
    ${btn('sing', 'Pause song', 'hold')}
    <small></small>
    ${btn('sync', 'Keep the current line in view', 'glow', 'Following')}
  </footer>
 </section>`;

type Row = { el: HTMLButtonElement; words: HTMLElement };
const button = (scope: HTMLElement, key: string) =>
  scope.querySelector<HTMLButtonElement>('[data-night="' + key + '"]')!;

/** The passenger's foldout follows the TV clock. Browsing moves paper,
 * never the playhead. Only selecting a row asks the conductor to seek. */
export class Songbook {
  private panel: HTMLElement;
  private trigger: HTMLButtonElement;
  private controls: HTMLElement[];
  private page: HTMLElement;
  private sync: HTMLButtonElement;
  private sing: HTMLButtonElement;
  private transport: HTMLElement;
  private lastSecond = -1;
  private total = '';
  private held?: boolean;
  private readout?: Readout;
  private file?: CaptionFile;
  private sheet: Line[] = [];
  private shift = 0;
  private rows: Row[] = [];
  private active = -1;
  private anchor = 0;
  private auto = true;
  private words = false;
  private size: ResizeObserver;
  private player: Conductor;
  constructor(root: HTMLElement, player: Conductor) {
    this.player = player;
    this.panel = root.querySelector('.nr-book')!;
    this.page = this.panel.querySelector('.nb-page')!;
    this.trigger = button(root, 'book');
    this.sync = button(this.panel, 'sync');
    this.sing = button(this.panel, 'sing');
    this.transport = this.panel.querySelector('footer small')!;
    this.controls = Array.from(root.querySelectorAll('.nr-extra'));
    this.trigger.setAttribute('aria-expanded', 'false');
    this.size = new ResizeObserver(() => {
      if (!this.panel.hidden && this.auto) this.center();
    });
    this.size.observe(this.page);
    for (const type of ['wheel', 'touchmove'])
      this.page.addEventListener(type, () => this.follow(false), { passive: true });
    this.page.addEventListener('pointerdown', (e) => {
      if (e.target === this.page) this.follow(false);
    });
    this.page.addEventListener('focusin', (e) => {
      const line = (e.target as HTMLElement).dataset.line;
      if (line != null) {
        this.anchor = Number(line);
        this.follow(false);
      }
    });
  }
  get shown() {
    return !this.panel.hidden;
  }
  open() {
    if (this.trigger.hidden || !this.player.text?.cues.length) return;
    this.panel.hidden = false;
    this.trigger.setAttribute('aria-expanded', 'true');
    for (const row of this.controls) row.hidden = true;
    this.auto = true;
    this.update(true, this.words);
  }
  close() {
    if (this.panel.hidden) return;
    this.panel.hidden = true;
    this.trigger.setAttribute('aria-expanded', 'false');
    for (const row of this.controls) row.hidden = false;
    this.file = undefined;
    this.sheet = [];
    this.rows = [];
    this.readout = undefined;
    this.page.replaceChildren();
  }
  dispose() {
    this.size.disconnect();
  }
  activate(target: HTMLButtonElement) {
    if (!this.panel.contains(target)) return false;
    const key = target.dataset.night;
    if (key === 'bookDone') {
      this.close();
    } else if (key === 'sing') {
      this.player.transport();
    } else if (key === 'type') {
      const large = this.panel.classList.toggle('nb-large');
      target.setAttribute('aria-pressed', String(large));
      this.center();
    } else if (key === 'sync') {
      this.follow(!this.auto);
      if (this.auto) this.rejoin();
    } else if (key === 'verse') {
      const index = Number(target.dataset.line);
      const row = this.sheet[index];
      if (row && this.player.text === this.file) {
        this.player.seek(row.time);
        this.follow(true);
        this.anchor = index;
        this.paint();
        this.center();
      }
    }
    return true;
  }
  private follow(auto: boolean) {
    this.auto = auto;
    this.sync.setAttribute('aria-pressed', String(auto));
    this.sync.querySelector('span')!.textContent = auto ? 'Following' : 'Find line';
    const hint = auto ? 'Stop following the current line' : 'Return to the current line';
    this.sync.title = hint;
    this.sync.setAttribute('aria-label', hint);
  }
  private rejoin() {
    const now = this.player.frame?.time ?? 0;
    const i = this.sheet.findIndex((r) => r.end > now);
    this.anchor = i < 0 ? Math.max(0, this.rows.length - 1) : i;
    this.center();
  }
  private center() {
    const el = this.rows[this.anchor]?.el;
    if (!el) return;
    this.page.scrollTop = el.offsetTop - Math.max(0, (this.page.clientHeight - el.offsetHeight) / 2);
  }
  private bind(file: CaptionFile, length: number, shift: number) {
    this.file = file;
    this.shift = shift;
    this.active = -1;
    this.anchor = 0;
    this.readout = undefined;
    this.held = undefined;
    this.total = clockText(length);
    this.lastSecond = -1;
    this.sheet = pages(file.cues, length, shift);
    const record = this.player.frame!;
    const name = this.panel.querySelector('header b')!;
    name.textContent = record.titleEn || record.title;
    this.panel.querySelector('header small')!.textContent =
      file.timing === 'letters'
        ? 'Evelyn’s letter · select a line to jump'
        : file.timing === 'approximate'
          ? 'English · approximate timing'
          : file.partial
            ? 'English · partial'
            : 'English · select a line to jump';
    this.rows = this.sheet.map(({ time, cue }, i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.dataset.night = 'verse';
      el.dataset.line = String(i);
      if (i > 0 && time - this.sheet[i - 1].end > 3.5) el.className = 'nb-break';
      const at = document.createElement('small');
      at.textContent = clockText(time);
      const words = document.createElement('span');
      words.className = 'nb-words';
      words.textContent = cue.text;
      el.append(at, words);
      return { el, words };
    });
    this.page.replaceChildren(...this.rows.map((r) => r.el));
    if (!this.rows.length) this.page.textContent = 'The lines fall outside this recording. Check subtitle timing.';
    this.follow(true);
  }
  private paint() {
    const f = this.player.frame;
    if (!f) return;
    const i = lineIndex(this.sheet, f.time);
    if (i !== this.active) {
      if (this.active >= 0) {
        const prev = this.rows[this.active];
        prev.el.removeAttribute('aria-current');
        prev.words.textContent = this.sheet[this.active].cue.text;
      }
      this.readout = undefined;
      this.active = i;
      if (i >= 0) {
        this.rows[i].el.setAttribute('aria-current', 'time');
        this.readout = new Readout();
        if (this.auto) {
          this.anchor = i;
          this.center();
        }
      }
    }
    if (i >= 0 && this.readout)
      this.readout.paint(
        this.rows[i].words,
        this.sheet[i].cue.text,
        this.words && f.cue ? readLight(f.cue, f.time) : still,
      );
    const sec = Math.floor(f.time);
    if (this.lastSecond !== sec) {
      this.lastSecond = sec;
      this.transport.textContent = clockText(sec) + ' / ' + this.total;
    }
    if (this.held !== this.player.paused) {
      this.held = this.player.paused;
      this.sing.innerHTML = mark(this.held ? 'go' : 'hold');
      this.sing.title = this.held ? 'Resume playback' : 'Pause playback';
      this.sing.setAttribute('aria-label', this.sing.title);
    }
  }
  update(seated: boolean, words: boolean) {
    const file = this.player.text;
    const f = this.player.frame;
    this.words = words;
    const title = file?.timing === 'letters' ? 'Letter' : 'Songbook';
    if (this.trigger.dataset.title !== title) {
      this.trigger.dataset.title = title;
      const label = title === 'Letter' ? 'Read Evelyn’s letter' : 'Open the English songbook';
      this.trigger.querySelector('span')!.textContent = title;
      this.trigger.title = label;
      this.trigger.setAttribute('aria-label', label);
      this.panel.setAttribute('aria-label', title === 'Letter' ? 'Evelyn’s letter' : 'English songbook');
    }
    const available = seated && file?.cues.length && f && f.number === file.number;
    if (this.trigger.hidden === !!available) this.trigger.hidden = !available;
    if (this.panel.hidden) return;
    if (!available || !file || !f) {
      this.close();
      return;
    }
    const shift = this.player.sleeve.offset(f.number);
    if (file !== this.file || shift !== this.shift) {
      this.bind(file, f.duration, shift);
      this.rejoin();
    }
    this.paint();
  }
}
