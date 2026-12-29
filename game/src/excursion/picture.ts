import { printJpeg } from '../core/print';
import type { Pad } from '../core/pad';
import type { Game } from '../game';
import type { Sound } from '../core/audio';
import { bindings } from '../core/bindings';
import { clamp } from '../core/math';
import type { Input } from '../core/input';
import { takeHome } from '../core/takeHome';
import { smallPrint } from '../story/film';
import { lines, stopKeys } from '../story/lines';
import { icon } from '../ui/glyphs';
import { stopArt } from '../ui/woodcuts';
import {
  atStop,
  frameFor,
  ink,
  lookouts,
  neutralFrame,
  nextStop,
  perspectives,
  placeNames,
  timeOfDay,
} from './lookout';
import { folioNumber, marginalia, poster, rangerStamp } from './alderwood';
import { printLimit } from './negatives';
import { transfer } from './sunday';
import './picture.css';

type Page = 'finder' | 'print' | 'album' | 'leaf';
type Dial = 'angle' | 'rise' | 'zoom';
const control = (name: string, label: string, cls = '', extras = '') =>
  `<button type="button" class="${cls}" data-run="${name}" ${extras}>${label}</button>`;
const previous = (name: string) => control(name, icon('left'), 'spin', 'aria-label="Previous view"');
const again = (name: string) => control(name, icon('right'), 'spin', 'aria-label="Next view"');
const help = (n: number) => {
  // Announcements begin at Clocktower, after leaving Central.
  const key = stopKeys[(n + stopKeys.length - 1) % stopKeys.length];
  return lines.stops[key][0];
};
const link = () => control('exit', icon('wheel') + ' Drive', 'back-cab', 'data-leave');
const state = (n: number) => String(n).padStart(2, '0');
const count = (n: number) => state(n) + ' / 11';
function slice(data: HTMLCanvasElement) {
  const tiny = smallPrint(data, printLimit);
  return { data, tiny };
}
function names(i: number) {
  return i >= 0 ? placeNames[i] : 'On the road';
}

const label = (value: number) => (Math.abs(value) < 0.01 ? '0°' : Math.round(value) + '°');

/** One quiet exposure of the road as it is. Traffic, weather particles,
 * damage and the running clock retain the exact same simulation step. */
export class PictureRun {
  private d = document.createElement('dialog');
  private page: Page = 'finder';
  private aim = neutralFrame();
  private index = 0;
  private lighting = 0;
  private view = 1;
  private shot?: ReturnType<typeof slice>;
  private camera?: Game['freeCam'];
  private pick = -1;
  private drawn = false;
  private board = 0;
  private saving = false;
  private update = 0;
  private pointer?: { id: number; x: number; y: number; angle: number; rise: number };
  private lastRead = '';
  private nextRead = 0;
  get active() {
    return this.d.open;
  }
  get pictures() {
    return this.g.profile.city;
  }
  get done() {
    return this.pictures.filter(Boolean).length;
  }
  get place() {
    return this.g.course === 'city' ? atStop(this.g.route, this.g.s) : -1;
  }
  constructor(
    private g: Game,
    private input: Input,
    private sound: Sound,
    private render: (width: number) => HTMLCanvasElement,
    private canDraw: () => boolean,
  ) {
    const d = this.d;
    d.className = 'picture-run';
    d.setAttribute('aria-label', 'The Picture Run');
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.back();
    });
    d.addEventListener('click', (e) => {
      const button = e.target instanceof Element && e.target.closest<HTMLButtonElement>('[data-run]');
      if (button && !button.disabled) this.act(button.dataset.run!);
    });
    d.addEventListener('input', (e) => {
      if (!(e.target instanceof HTMLInputElement)) return;
      const dim = e.target.dataset.dial as Dial;
      if (dim) this.adjust(dim, e.target.valueAsNumber);
    });
    d.addEventListener('keydown', (e) => this.key(e));
    d.addEventListener(
      'wheel',
      (e) => {
        if (!(e.target instanceof HTMLCanvasElement) || this.page !== 'finder' || this.index === ink) return;
        e.preventDefault();
        this.adjust('zoom', this.aim.zoom - e.deltaY * 0.0023);
      },
      { passive: false },
    );
    d.addEventListener('pointerdown', (e) => {
      const c = e.target;
      if (
        !(c instanceof HTMLCanvasElement) ||
        this.page !== 'finder' ||
        this.index === ink ||
        e.button !== 0 ||
        this.pointer
      )
        return;
      c.setPointerCapture(e.pointerId);
      this.pointer = { x: e.clientX, y: e.clientY, id: e.pointerId, angle: this.aim.angle, rise: this.aim.rise };
    });
    d.addEventListener('pointermove', (e) => {
      const drag = this.pointer;
      if (!drag || drag.id !== e.pointerId || !(e.target instanceof HTMLCanvasElement)) return;
      this.adjust('angle', drag.angle - (94 * (e.clientX - drag.x)) / e.target.offsetWidth);
      this.adjust('rise', drag.rise - (106 * (e.clientY - drag.y)) / e.target.offsetHeight);
    });
    d.addEventListener('lostpointercapture', () => {
      this.pointer = undefined;
    });
  }

  get state() {
    return this.page;
  }
  private padTurn = 0;
  private padLift = 0;
  pad(p: Pad, dt: number) {
    if (p.hit(1)) {
      this.back();
      return true;
    }
    if (p.hit(9)) {
      this.close();
      return true;
    }
    if (p.hit(3)) {
      this.act(this.page === 'album' ? 'find' : 'album');
      return true;
    }
    if (this.page !== 'finder' || this.index === ink) return false;
    if (p.hit(2)) {
      this.act('after');
      return true;
    }
    if (p.hit(11)) {
      this.act('home');
      return true;
    }
    if (p.zoom) this.adjust('zoom', this.aim.zoom + 0.06 * p.zoom);
    this.padTurn += p.look.x * dt * 42;
    this.padLift -= p.look.y * dt * 42;
    if (Math.abs(this.padTurn) >= 1) {
      this.adjust('angle', this.aim.angle + Math.trunc(this.padTurn));
      this.padTurn %= 1;
    }
    if (Math.abs(this.padLift) >= 1) {
      this.adjust('rise', this.aim.rise + Math.trunc(this.padLift));
      this.padLift %= 1;
    }
    return false;
  }

  private key(e: KeyboardEvent) {
    if (e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey || e.isComposing) return;
    const key = bindings.key(e.code);
    if (key === 'KeyV') {
      e.preventDefault();
      if (!e.repeat) this.close();
      return;
    }
    if (key === 'KeyJ') {
      e.preventDefault();
      if (!e.repeat) this.act(this.page === 'album' ? 'find' : 'album');
      return;
    }
    if (this.page === 'finder' && this.index !== ink) {
      if (key === 'KeyC' || key === 'KeyT' || key === 'KeyR') {
        e.preventDefault();
        if (!e.repeat) this.act(key === 'KeyC' ? 'after' : key === 'KeyT' ? 'light' : 'home');
      } else if (key === 'Minus' || key === 'Equal') {
        e.preventDefault();
        this.adjust('zoom', this.aim.zoom + (key === 'Minus' ? -0.05 : 0.05));
      }
    }
  }

  private steering() {
    const n = this.place;
    if (n >= 0) return { n, distance: 0 };
    const ahead = nextStop(this.g.route, this.g.s, this.pictures);
    return { n: ahead.leg, distance: ahead.metres };
  }
  /** Tiny label by the crash course switch. Never hide the course controls. */
  sign() {
    if (!this.g.freeDrive || this.g.tour || this.g.mode !== 'drive' || this.active) return;
    const now = performance.now();
    if (this.lastRead && now < this.nextRead) return;
    this.nextRead = now + 96;
    const { n, distance } = this.steering();
    const city = this.g.course === 'city';
    const here = city && !distance;
    const fresh = here && !this.pictures[n];
    const number = here ? folioNumber(n) : '';
    const visible = here
      ? this.pictures[n]
        ? '✓ ' + number
        : number
      : city && Number.isFinite(distance)
        ? Math.ceil(distance / 10) * 10 + ' m'
        : '';
    const line = city ? 'Picture run' : 'Photo';
    const label = line + visible;
    if (label === this.lastRead) return;
    this.lastRead = label;
    const b = document.querySelector<HTMLElement>('.drive .take-picture')!;
    b.querySelector('span')!.textContent = line;
    b.querySelector('b')!.textContent = visible;
    b.classList.toggle('in-range', fresh);
    const purpose = here ? (n === ink ? 'Collect a print at ' : 'Photograph ') + placeNames[n] : 'Open the road camera';
    bindings.title(b, 'V', 'road', purpose);
    b.setAttribute('aria-label', purpose);
  }
  open() {
    const g = this.g;
    if (this.active || !g.freeDrive || g.tour || g.mode !== 'drive' || document.querySelector('dialog[open]')) return;
    this.input.clear();
    this.sound.update(0, 0, 0, 0, g.sky.night, false);
    this.sound.fx('switch');
    this.index = this.place;
    this.camera = g.freeCam;
    this.view = this.index < 0 ? 1 : 0;
    this.aim = neutralFrame();
    this.shot = undefined;
    this.lighting = Math.max(
      0,
      timeOfDay.findIndex((l) => l.light === g.freeLight),
    );
    g.freeCam = (cam) => frameFor(g, cam, this.index, this.view, this.aim);
    this.lastRead = '';
    document.body.append(this.d);
    this.d.showModal();
    this.find();
  }
  private close() {
    if (!this.active) return;
    this.sound.hush();
    this.sound.fx('paper');
    ++this.board;
    this.input.clear();
    this.pointer = undefined;
    this.saving = false;
    this.shot = undefined;
    this.g.freeCam = this.camera ?? null;
    this.g.lightForPrint(this.g.freeLight);
    this.d.close();
    this.d.remove();
    this.d.replaceChildren();
    this.render(0);
    this.sign();
  }
  private back() {
    if (this.page === 'leaf') this.album();
    else if (this.page === 'finder') this.close();
    else this.find();
  }
  private top() {
    return `<header class="parade">
      <div><strong>The Picture Run</strong><span>Free drive</span></div>
      <nav>${this.page === 'album' ? control('find', icon('camera') + ' Camera') : control('album', icon('book') + ' Album <b>' + count(this.done) + '</b>')}${link()}</nav>
    </header>`;
  }
  private show(page: Page, body: string, focus: string) {
    ++this.board;
    this.pointer = undefined;
    this.padTurn = this.padLift = 0;
    this.page = page;
    this.saving = false;
    this.d.dataset.page = page;
    this.d.removeAttribute('aria-busy');
    this.d.innerHTML = '<main>' + this.top() + body + '</main>';
    this.d.scrollTop = 0;
    this.d.scrollLeft = 0;
    const target =
      this.d.querySelector<HTMLElement>('[data-keep][data-run="' + focus + '"]') ??
      this.d.querySelector<HTMLElement>('[data-run="' + focus + '"]');
    target?.focus({ preventScroll: true });
  }
  private viewName() {
    return this.view === 0 ? lookouts[this.index] : perspectives[this.view];
  }
  private viewButtons() {
    return `<div class="frame-choice">${previous('before')}<b aria-live="polite">${this.viewName()}</b>${again('after')}</div>`;
  }
  private info(i: number, cls: string) {
    return `<div class="road-no"><small>${i < 0 ? 'Free photograph' : 'Stop ' + folioNumber(i) + ' &nbsp; · &nbsp; ' + cls}</small><h2>${names(i)}</h2></div>`;
  }

  private dial(name: Dial, line: string, lo: number, hi: number, step = 1) {
    return `<label class="picture-dial">${line}<input type="range" min="${lo}" max="${hi}" step="${step}" value="${this.aim[name]}" data-dial="${name}" aria-label="${line}"><span></span></label>`;
  }
  private find() {
    const i = this.index;
    const desk = i === ink;
    this.sound.hush();
    this.shot = undefined;
    this.show(
      'finder',
      `<section class="light-table">
      <div class="film-holder">
        <canvas class="road-view" width="1280" height="800" aria-label="${desk ? 'Pinewood Edge ranger’s print' : 'Live preview. Drag to turn and lift.'}"></canvas>
        <div class="caps">${desk ? '<span>Forest Office</span>' : bindings.pad ? '<span>X view · Y album · LT / RT zoom</span>' : '<span>Drag to reframe</span><em>8 × 5</em>'}</div>
      </div>
      <aside>
        ${this.info(i, this.pictures[i] ? 'Collected' : 'New view')}
        ${
          desk
            ? `<p class="ranger-note"><b>No photography, please.</b><br/>The ranger keeps a woodblock under the counter for visitors. Dave made the tracks himself.</p>`
            : `
          ${this.viewButtons()}
          <div class="sundial">${timeOfDay.map((t, n) => control('hour-' + n, `<i></i>${t.label}`, 'exposure', `aria-pressed="${this.lighting === n}"`)).join('')}</div>
          <div class="wind">
            ${this.dial('angle', 'Turn', -40, 40)}
            ${this.dial('rise', 'Lift', -10, 64)}
            ${this.dial('zoom', 'Zoom', 0.78, 2, 0.01)}
          </div>
          <div class="drag-copy"><small>Light stays for this drive.</small>${control('home', icon('restart') + ' Reset')}</div>`
        }
        ${i < 0 ? '<p class="ramble">' + this.ahead() + '</p>' : ''}
        ${control('expose', icon(desk ? 'ticket' : 'camera') + (desk ? 'Pull a print' : 'Take photo'), 'release', 'data-keep')}
      </aside>
    </section>`,
      'expose',
    );
    this.d.dataset.ranger = String(desk);
    if (desk) {
      const c = this.d.querySelector('canvas')!;
      c.getContext('2d')!.drawImage(rangerStamp(), 0, 0, c.width, c.height);
    } else {
      this.recap();
      this.invalidate();
    }
  }
  private ahead() {
    if (this.g.course === 'bridge') return 'Switch to the city course for the eleven-stop album.';
    const ahead = nextStop(this.g.route, this.g.s, this.pictures, this.index);
    if (!Number.isFinite(ahead.metres)) return 'All eleven stops collected. Your poster is ready in the album.';
    return 'Next print · ' + placeNames[ahead.leg] + ' · ' + ahead.metres + ' m ahead';
  }
  private recap() {
    for (const el of this.d.querySelectorAll<HTMLInputElement>('[data-dial]')) {
      const k = el.dataset.dial as Dial;
      const x = this.aim[k];
      el.value = String(x);
      el.nextElementSibling!.textContent =
        k === 'angle' ? label(x) : k === 'zoom' ? x.toFixed(2) + '×' : (x > 0 ? '+' : '') + x;
    }
  }
  private adjust(k: Dial, q: number) {
    const el = this.d.querySelector<HTMLInputElement>('[data-dial="' + k + '"]')!;
    el.value = String(clamp(q, Number(el.min), Number(el.max)));
    this.aim[k] = el.valueAsNumber;
    this.recap();
    this.invalidate();
  }
  invalidate() {
    if (!this.active || this.page !== 'finder' || this.index === ink || this.update) return;
    this.update = requestAnimationFrame(() => {
      this.update = 0;
      if (!this.active || this.page !== 'finder' || this.index === ink || !this.canDraw()) return;
      const c = this.d.querySelector('canvas')!;
      const source = this.render(this.g.profile.settings.touch ? 960 : 1280);
      c.getContext('2d')!.drawImage(source, 0, 0, c.width, c.height);
    });
  }

  private collect() {
    if (this.index < 0 || !this.shot) return;
    this.drawn = !!this.shot.tiny;
    if (!this.drawn) return;
    this.pictures[this.index] = this.shot.tiny;
    this.g.profile.save();
    this.sound.fx(this.done === 11 ? 'star' : 'stamp');
  }
  private expose() {
    const i = this.index;
    this.drawn = false;
    this.sound.play(i === ink ? 'ticket' : 'shutter');
    const c = i === ink ? rangerStamp() : document.createElement('canvas');
    if (i !== ink) {
      c.width = 1920;
      c.height = 1200;
      if (!this.canDraw()) return;
      const src = this.render(1920);
      if (!this.canDraw()) return;
      c.getContext('2d')!.drawImage(src, 0, 0);
    }
    this.shot = slice(c);
    if (i >= 0 && !this.pictures[i]) this.collect();
    this.proof();
  }
  private proof() {
    const i = this.index;
    const replace = i >= 0 && !this.drawn && !!this.shot?.tiny;
    const status =
      i < 0
        ? 'This picture is outside the album. Save a JPEG before you drive on.'
        : replace
          ? 'Your old print stays in the album until you replace it.'
          : !this.drawn
            ? 'This print did not fit in the album. Save the JPEG to keep it.'
            : !this.g.profile.saved
              ? 'In this session only. Export a JPEG to keep this print.'
              : this.ahead();
    this.show(
      'print',
      `<section class="light-table">
      <div class="film-holder developed">
        <canvas width="1280" height="800" aria-label="${names(i)}"></canvas>
      </div>
      <aside>
        ${this.info(i, replace ? 'New take' : this.drawn ? 'In the album' : 'Loose print')}
        ${i >= 0 ? `<blockquote>${marginalia[i]}</blockquote>` : ''}
        <p class="copy-lead" role="status">${status}</p>
        <section class="receipt">
        ${replace ? control('swap', icon('restart') + ' Replace old print', 'change') : ''}
        ${control('save', icon('export') + ' Save JPEG')}
        ${control('find', icon('camera') + ' Retake')}
        </section>
        ${this.done === 11 && i >= 0 ? control('album', icon('book') + ' See full album', 'release', 'data-keep') : control('exit', icon('wheel') + ' Drive on', 'release', 'data-keep')}
      </aside>
    </section>`,
      replace ? 'swap' : i < 0 ? 'save' : this.done === 11 ? 'album' : 'exit',
    );
    const c = this.d.querySelector('canvas')!;
    c.getContext('2d')!.drawImage(this.shot!.data, 0, 0, c.width, c.height);
  }

  private mark(i: number) {
    const src = this.pictures[i],
      here = i === this.index;
    const image = src ? '<img src="' + src + '" alt=""/>' : stopArt(i);
    return control(
      'see-' + i,
      `<div>${image}<b>${folioNumber(i)}</b>${here ? '<i>Here</i>' : ''}</div><span>${names(i)}</span>`,
      'road-mat' + (src ? ' kept' : ''),
      `aria-label="${names(i)} · ${src ? 'Collected' : 'Open place'}${here ? ' · Here' : ''}"`,
    );
  }
  private album() {
    this.sound.hush();
    this.sound.fx('journal');
    const all = this.done === 11;
    const focus = this.page === 'leaf' && this.pick >= 0 ? this.pick : Math.max(0, this.index);
    const replay = !this.sound.muted && this.sound.announce;
    const green = this.g.profile.harbour;
    const promise = all ? (green ? 'Return to claret' : 'Try harbour green') : '11 prints · New paint';
    const colour = green ? 'harbour green' : 'claret';
    const reward = all
      ? 'The depot has a spare tin of enamel. Nell is wearing ' + colour + '.'
      : 'Every stop earns a print. Collect all eleven to choose a second colour for Nell.';
    this.show(
      'album',
      `<section class="picture-album">
      <div class="press-note">
        <div><small>${count(this.done)} &nbsp; · &nbsp; ${all ? 'Complete' : 'Road album'}</small>
          <h2>${all ? 'All the way round' : 'Ten photos and a woodcut'}</h2>
          <p role="status">${all ? reward : replay ? 'Drive within 57 m of each stop. Choose a place to hear Nell’s announcement.' : 'Drive within 57 m of each stop. Choose a place to read Nell’s announcement.'}</p></div>
        ${control('poster', icon('export') + ' Save poster', 'release')}
      </div>
      <div class="mounts">
        ${placeNames.map((_, i) => this.mark(i)).join('')}
        ${control('coat', '<div>' + transfer(!green) + '</div><span>' + promise + '</span>', 'road-mat repaint', all ? 'aria-label="' + promise + '"' : 'disabled title="' + reward + '"')}
      </div>
    </section>`,
      'see-' + focus,
    );
    if (all && this.d.querySelector('.picture-album')!.scrollHeight > innerHeight * 0.92) {
      this.d.querySelector<HTMLButtonElement>('[data-run="coat"]')?.focus({ preventScroll: true });
      this.d.querySelector<HTMLElement>('[data-run="coat"]')?.scrollIntoView({ block: 'nearest' });
    } else this.d.querySelector<HTMLElement>('[data-run="see-' + focus + '"]')?.scrollIntoView({ block: 'nearest' });
  }
  private leaf(i: number) {
    this.pick = i;
    this.sound.hush();
    const src = this.pictures[i];
    const here = i === this.index;
    const delta = Math.round(this.g.route.wrap(this.g.route.stops[i] - this.g.s));
    const cue = help(i);
    const line =
      this.g.course === 'bridge'
        ? 'Switch to the city course to visit this stop.'
        : here
          ? 'Nell is here.'
          : delta + ' m ahead on the city course.';
    this.show(
      'leaf',
      `<section class="light-table">
      <div class="film-holder ${src ? 'developed' : 'unseen'}">${src ? `<img src="${src}" alt="${names(i)}">` : stopArt(i)}</div>
      <aside>
       ${this.info(i, src ? 'Collected' : 'Missing print')}
       <blockquote>“${cue}”</blockquote>
       <p class="copy-lead">${line}</p>
       <section class="receipt">
        ${this.sound.announce && !this.sound.muted ? control('listen', icon('sound') + ' Hear Nell') : ''}
        ${src ? control('reprint', icon('export') + ' Save copy') : ''}
        ${here ? control('find', icon('camera') + ' Camera') : ''}
       </section>
       ${control('album', icon('left') + ' All stops', 'release', 'data-keep')}
      </aside>
    </section>`,
      'album',
    );
    this.sound.say(i || 11);
  }
  private async sheet() {
    if (this.saving) return;
    this.saving = true;
    const generation = this.board;
    const save = this.d.querySelector<HTMLButtonElement>('[data-run="poster"]')!;
    const info = this.d.querySelector<HTMLElement>('.press-note p')!;
    save.disabled = true;
    try {
      const sheet = await poster(this.pictures.slice());
      if (!this.active || generation !== this.board) return;
      this.sound.fx('press');
      takeHome('Waypoint - The Picture Run.jpg', printJpeg(sheet));
      info.textContent = 'Landscape · 11 × 8½ inches · 300 dpi';
    } catch {
      info.textContent = 'The poster did not print. Try saving each photo separately.';
    } finally {
      if (generation === this.board) {
        save.disabled = false;
        this.saving = false;
      }
    }
  }
  private act(key: string) {
    if (!this.active) return;
    if (key === 'exit') return this.close();
    if (key === 'album') return this.album();
    if (key === 'find') return this.find();
    if (this.page === 'album') {
      if (key === 'coat' && this.done === 11) {
        this.g.changeCoat();
        this.sound.fx('star');
        if (this.index === ink) return this.album();
        this.view = 1;
        this.aim = neutralFrame();
        this.find();
        return;
      }
      if (key === 'poster') void this.sheet();
      else if (key.startsWith('see-')) this.leaf(Number(key.slice(4)));
      return;
    }
    const file = (i: number) => 'Waypoint - ' + (i < 0 ? '' : folioNumber(i) + ' ') + names(i) + '.jpg';
    if (this.page === 'leaf') {
      if (key === 'listen') this.sound.say(this.pick || 11);
      if (key === 'reprint' && this.pictures[this.pick]) takeHome(file(this.pick), this.pictures[this.pick]!);
      return;
    }
    if (this.page === 'print') {
      if (key === 'save' && this.shot) {
        this.sound.fx('paper');
        takeHome(file(this.index), printJpeg(this.shot.data));
      } else if (key === 'swap') {
        this.collect();
        this.proof();
      }
      return;
    }
    if (key === 'expose') return this.expose();
    if (this.index === ink) return;
    if (key === 'after' || key === 'before' || key === 'home') {
      if (key !== 'home') {
        const start = this.index >= 0 ? 0 : 1;
        const n = 3 - start;
        this.view = start + ((this.view - start + n + (key === 'after' ? 1 : -1)) % n);
        this.d.querySelector('.frame-choice b')!.textContent = this.viewName();
      }
      this.aim = neutralFrame();
      this.recap();
    } else if (key.startsWith('hour-') || key === 'light') {
      this.lighting = key === 'light' ? (this.lighting + 1) % timeOfDay.length : Number(key.slice(5));
      this.g.lightForPrint(timeOfDay[this.lighting].light);
      this.d
        .querySelectorAll('.exposure')
        .forEach((b, i) => b.setAttribute('aria-pressed', String(this.lighting === i)));
    } else return;
    this.sound.play('tick');
    this.invalidate();
  }
}
