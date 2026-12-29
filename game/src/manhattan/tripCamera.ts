import { Quaternion, Vector3, PerspectiveCamera, MathUtils } from 'three';
import { FilmRoll, stock, emulsions, type Negative } from './filmRoll';
import { mounted, contact, negative, gels } from './travelPrint';
import { button } from './sheet';
import { bindings } from '../core/bindings';
import { latitude, type Service, FIFTH, MADISON } from './line';
import { takeHome } from '../core/takeHome';
import { clamp } from '../core/math';
import './tripCamera.css';

/** Place the caption on the block where the photograph was made.
 * The working schedule already shows the next destination as the bus leaves. */
export function photoLocation(p: { x: number; z: number }, line: Service) {
  let nearby = '',
    dist = 36;
  for (const stop of line.calls) {
    const d = Math.hypot(p.x - stop.point[0], p.z - stop.point[1]);
    if (d < dist) {
      nearby = stop.name;
      dist = d;
    }
  }
  if (nearby) return nearby;
  let street = 57;
  for (let i = 58; i <= 96; i++) if (Math.abs(latitude(i) - p.z) < Math.abs(latitude(street) - p.z)) street = i;
  const end = ['th', 'st', 'nd', 'rd'][street % 10] ?? 'th';
  if (p.x > FIFTH + 19 && p.x < MADISON - 19) return 'East ' + street + end + ' Street';
  return (p.x < 75 ? 'Fifth' : 'Madison') + ' Avenue · E ' + street + end;
}

export interface ViewStamp {
  route: string;
  subject: string;
  detail: string;
  minute: string;
  record?: number;
  at?: number;
}
type Mode = 'finder' | 'index' | 'print' | 'forget';
const y = new Vector3(0, 1, 0);
const zones = [
  { label: 'Deep', focus: 1, iris: 0 },
  { label: 'Detail', focus: 0.82, iris: 2.8 },
  { label: 'Rider', focus: 2.5, iris: 3.6 },
  { label: 'Street', focus: 28, iris: 5.6 },
];
const fileName = (q: Negative, style: string) =>
  'Waypoint-' +
  (q.record ? 'Night-' + String(q.record).padStart(3, '0') + '-' : '') +
  q.route +
  '-' +
  q.minute.replace(':', '') +
  '-' +
  q.created +
  '-' +
  style +
  '.jpg';
const text = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const number = (i: number) => String(i).padStart(2, '0');

/** A fixed-point camera. Taking a picture must not advance a tick, move
 * the driver to a free camera, or persist a different steering assist. */
export class TripCamera {
  private mode: Mode;
  private original = new PerspectiveCamera();
  private turn = new Quaternion();
  private pan = 0;
  private tilt = 0;
  private zoom = 1;
  private gel = 0;
  private rack = 0;
  private grid = false;
  private busy = false;
  private active = true;
  private alert = '';
  private selection?: Negative;
  private drag?: { x: number; y: number; id: number };
  private foil?: HTMLElement;
  private originalFilter: string;
  private tapID = 0;
  private sheet: Negative[] = [];
  private off = new AbortController();

  constructor(
    private root: HTMLElement,
    private canvas: HTMLCanvasElement,
    private film: FilmRoll,
    private refresh: () => void,
    private capture: () => HTMLCanvasElement,
    private close: () => void,
    private eco: boolean,
    private info?: ViewStamp,
    anchor?: PerspectiveCamera,
  ) {
    if (anchor) this.original.copy(anchor, false);
    this.mode = info ? 'finder' : 'index';
    this.originalFilter = canvas.style.filter;
    this.display();
    void film.sync().then(() => {
      if (!this.active || this.busy) return;
      if (this.finding) this.labels();
      else if (this.mode === 'index') this.display();
    });
    addEventListener(
      'keydown',
      (e) => {
        if (!this.finding || e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) return;
        const x = +(e.code === 'ArrowLeft') - +(e.code === 'ArrowRight');
        const y = +(e.code === 'ArrowUp') - +(e.code === 'ArrowDown');
        if (!x && !y) return;
        e.preventDefault();
        this.aim((x * 0.043) / this.zoom, (y * 0.043) / this.zoom);
      },
      { signal: this.off.signal, capture: true },
    );
  }
  get finding() {
    return this.mode === 'finder';
  }
  get frame() {
    return this.finding ? zones[this.rack] : zones[0];
  }
  get pinned() {
    return this.info !== undefined;
  }
  pose(cam: PerspectiveCamera) {
    if (!this.pinned) return;
    cam.position.copy(this.original.position);
    cam.quaternion.copy(this.original.quaternion).premultiply(this.turn.setFromAxisAngle(y, this.pan));
    cam.rotateX(this.tilt);
    cam.fov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(this.original.fov * 0.5)) / this.zoom));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }
  dispose() {
    this.active = false;
    this.off.abort();
    this.canvas.style.filter = this.originalFilter;
    this.root.classList.remove('tc-panel', 'tc-live');
    this.root.innerHTML = '';
  }
  private aim(x: number, y: number) {
    this.pan = clamp(this.pan + x, -Math.PI, Math.PI);
    this.tilt = clamp(this.tilt + y, -1.23, 1.23);
    this.refresh();
  }
  private magnify(mult: number) {
    this.zoom = clamp(this.zoom * mult, 1, 4);
    this.labels();
    this.refresh();
  }
  private message() {
    return (
      this.alert ||
      (!this.film.saved && this.film.frames.length ? 'This tab only · Download photos to keep them.' : '')
    );
  }
  private labels() {
    if (!this.active) return;
    if (this.foil) {
      const q = this.foil;
      q.classList.toggle('tc-grid', this.grid);
      const set = (name: string, label: string) =>
        (q.querySelector<HTMLElement>('[data-tc="' + name + '"]')!.textContent = label);
      set('lens', this.zoom.toFixed(1) + '×');
      set('frame', number(this.film.frames.length) + ' / ' + stock);
      set('stock', emulsions[this.gel]);
      set('zone', this.eco ? 'Deep' : this.frame.label);
      q.querySelector<HTMLButtonElement>('[data-city=assist]')!.setAttribute('aria-pressed', String(this.grid));
      q.querySelector<HTMLButtonElement>('[data-city=zone]')!.hidden = this.eco;
      this.canvas.style.filter = gels[this.gel];
    }
    const note = this.root.querySelector<HTMLElement>('.tc-message');
    if (note) {
      note.textContent = this.message();
      note.hidden = !note.textContent;
    }
  }
  private finder() {
    const info = this.info!;
    return `<section class="tc-finder" aria-label="Pocket camera">
    <div class="tc-surface"><span></span><b></b></div>
    <div class="tc-top">
      <div class="tc-where"><b>${info.route}</b> <span>${text(info.subject)}</span> <em>${info.minute}</em></div>
      <div class="tc-index">${button('roll', 'Roll <b data-tc="frame"></b>') + button('dismiss', 'Back', 'exit')}</div>
    </div>
    <div class="tc-bottom">
      <p class="tc-message" role="status" hidden></p>
      <div class="tc-tools">
       <div>${button('assist', 'Grid') + button('negative', '<b data-tc="stock"></b>') + button('zone', '<small>Focus</small><b data-tc="zone"></b>')}</div>
       <button aria-label="Take photograph" class="tc-shutter" data-city="expose"><b></b></button>
       <div>${button('switches', '−') + button('reset', '<b data-tc="lens"></b>') + button('selector', '+') + button('reset-plate', 'Reset')}</div>
      </div>
      <p class="tc-instruct">Drag to frame &nbsp; · &nbsp; Scroll to zoom &nbsp; · &nbsp; ${bindings.name('E')} shutter &nbsp; · &nbsp; Esc back</p>
    </div>
   </section>`;
  }
  private bind() {
    const surface = this.root.querySelector<HTMLElement>('.tc-surface')!;
    surface.onpointerdown = (e) => {
      if (e.button !== 0 || this.drag) return;
      this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
      surface.setPointerCapture(e.pointerId);
    };
    surface.onpointermove = (e) => {
      const d = this.drag;
      if (d?.id !== e.pointerId) return;
      const scale = 1.65 / this.zoom / Math.max(surface.clientHeight, 330);
      this.aim((d.x - e.clientX) * scale, (d.y - e.clientY) * scale);
      d.x = e.clientX;
      d.y = e.clientY;
    };
    surface.onlostpointercapture =
      surface.onpointercancel =
      surface.onpointerup =
        (e) => {
          if (this.drag?.id === e.pointerId) this.drag = undefined;
        };
    surface.addEventListener(
      'wheel',
      (e) => {
        if (e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        this.magnify(Math.exp(-clamp(e.deltaY, -100, 100) * 0.0023));
      },
      { passive: false },
    );
  }
  private gallery() {
    const items = (this.sheet = this.film.frames.slice());
    const grid = items
      .map((q, i) =>
        button(
          'print-' + i,
          `<img alt="" src="${q.jpeg}"><span><em>${q.route} / ${q.minute}</em><b>${text(q.subject)}</b></span>`,
        ),
      )
      .join('');
    return `<section class="ms-card tc-roll"><header><span>Waypoint <i>/</i> Film roll</span>${button('dismiss', this.pinned ? 'Camera' : 'Back', this.pinned ? 'camera' : 'exit')}</header>
    <div class="tc-paper"><div class="tc-line"><h2>Window studies</h2><span>${number(items.length)} / ${stock}</span></div>
     <div class="tc-message" role="status" hidden></div>
     ${
       items.length
         ? `<div class="tc-list">${grid}</div>
      <div class="tc-foot"><p>${this.film.saved ? 'Saved on this device. ' : ''}Open a photograph to make a postcard or keep the original.</p>
      ${button('contact', 'Save contact sheet', 'export')}</div>`
         : `<p class="tc-empty">No photographs yet. On a Manhattan shift, press <b>${bindings.name('Slash')}</b> or open <b>Log → Camera</b>. Your bus and its passengers will hold still.</p>`
     }
    </div></section>`;
  }
  private view() {
    const q = this.selection!;
    const confirm = this.mode === 'forget';
    return `<section class="ms-card tc-proof"><header><span>${q.route} <i>/</i> ${q.minute} · ${q.negative}</span>${button('roll', 'Roll', 'exit')}</header>
    <div class="tc-paper">
     <img alt="${text(q.subject).replaceAll('"', '&quot;')}" src="${q.jpeg}">
     <div class="tc-foot"><div><h2>${text(q.subject)}</h2><p>${text(q.detail)}</p></div>
     ${!confirm ? button('forget', 'Remove') : ''}</div>
     <p class="tc-message" role="status" hidden></p>
     <div class="tc-actions">${
       confirm
         ? '<strong>Remove this photograph from the roll?</strong>' +
           button('cancel-print', 'Keep it') +
           button('confirm-print', 'Remove photo')
         : button('original', 'Save image', 'export') + button('postcard', 'Save postcard', 'export')
     }</div>
    </div></section>`;
  }
  private display(focus = '') {
    this.root.classList.add('tc-panel');
    this.root.classList.toggle('tc-live', this.finding);
    this.foil = undefined;
    this.drag = undefined;
    this.canvas.style.filter = this.originalFilter;
    this.root.innerHTML = this.finding ? this.finder() : this.mode === 'index' ? this.gallery() : this.view();
    this.root.scrollTop = 0;
    if (this.finding) {
      this.foil = this.root.querySelector<HTMLElement>('.tc-finder')!;
      this.bind();
    }
    this.labels();
    if (focus)
      this.root.querySelector<HTMLButtonElement>('[data-city="' + focus + '"]')?.focus({ preventScroll: true });
    this.refresh();
  }

  private async take() {
    this.busy = true;
    try {
      const jpeg = negative(this.capture(), this.gel);
      const created = Date.now();
      const id = created + '-' + Math.round(performance.now()) + '-' + ++this.tapID;
      const frame = { ...this.info!, id, created, jpeg, negative: emulsions[this.gel] };
      const added = await this.film.keep(frame);
      if (!this.active) return;
      this.alert = added
        ? this.film.saved
          ? 'Saved on film · ' + number(this.film.frames.length)
          : 'This tab only · Download to keep the photo.'
        : this.film.frames.length >= stock
          ? 'Roll full · Save and remove a photo to make room.'
          : 'Couldn’t keep that frame. Try again.';
      this.labels();
      if (
        added &&
        !document.documentElement.classList.contains('reduced') &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        this.foil
          ?.querySelector('.tc-shutter b')
          ?.animate([{ transform: 'scale(.64)' }, { transform: 'scale(1)' }], { duration: 230 });
    } catch {
      this.alert = 'The exposure failed. Try again in economy mode.';
      this.labels();
    } finally {
      this.busy = false;
    }
  }
  private async remove() {
    this.busy = true;
    const removed = await this.film.forget(this.selection!.id);
    this.busy = false;
    if (!this.active) return;
    if (!removed) this.alert = 'The roll changed. Please open it again.';
    this.mode = 'index';
    this.display();
  }
  private async save(what: string) {
    this.busy = true;
    try {
      if (what === 'contact') {
        const data = await contact(this.sheet);
        if (this.active) takeHome('Waypoint-Window-studies.jpg', data);
      } else {
        const q = this.selection!;
        const data = what === 'postcard' ? await mounted(q) : q.jpeg;
        if (this.active) takeHome(fileName(q, what), data);
      }
    } catch {
      this.alert = 'Couldn’t print. The photograph is still on the roll.';
      this.labels();
    } finally {
      this.busy = false;
    }
  }
  act(key: string) {
    if (!this.active || this.busy) return;
    if (key === 'shutter') {
      this.close();
      return;
    }
    this.alert = '';
    if (key === 'dismiss' || key === 'pause') {
      if (this.mode === 'forget') this.mode = 'print';
      else if (this.mode === 'print') this.mode = 'index';
      else if (this.mode === 'index' && this.info) this.mode = 'finder';
      else return this.close();
      this.display();
      return;
    }
    if (key === 'roll') {
      this.mode = 'index';
      this.display();
      return;
    }
    if (this.mode === 'index') {
      if (key === 'contact' && this.sheet.length) void this.save(key);
      if (key.startsWith('print-') && this.sheet[Number(key.slice(6))]) {
        this.selection = this.sheet[Number(key.slice(6))];
        this.mode = 'print';
        this.display();
      }
      return;
    }
    if (this.mode === 'forget') {
      if (key === 'confirm-print') void this.remove();
      if (key === 'cancel-print') {
        this.mode = 'print';
        this.display('forget');
      }
      return;
    }
    if (this.mode === 'print') {
      if (key === 'postcard' || key === 'original') void this.save(key);
      if (key === 'forget') {
        this.mode = 'forget';
        this.display('cancel-print');
      }
      return;
    }
    if (key === 'expose' || key === 'enter' || key === 'doors') return void this.take();
    if (key === 'assist') this.grid = !this.grid;
    if (key === 'negative' || key === 'slow') this.gel = (this.gel + 1) % gels.length;
    if (!this.eco && (key === 'zone' || key === 'lights')) this.rack = (this.rack + 1) % zones.length;
    if (key === 'switches') this.magnify(1 / 1.2);
    if (key === 'selector') this.magnify(1.2);
    if (key === 'reset' || key === 'reset-plate') {
      this.zoom = 1;
      this.pan = this.tilt = 0;
    }
    if (key === 'reset-plate') {
      this.rack = this.gel = 0;
      this.grid = false;
    }
    this.labels();
    this.refresh();
  }
}
