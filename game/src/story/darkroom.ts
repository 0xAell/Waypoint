import { printJpeg } from '../core/print';
import type { Darkroom } from '../core/negative';
import { develop } from '../core/negative';
import type { Sound } from '../core/audio';
import type { Input } from '../core/input';
import {
  type Subject,
  self,
  canHunt,
  commissions,
  feel,
  filmName,
  Roll,
  stockLabel,
  stocks,
  district,
  views,
  smallPrint,
  type Take,
  firstLoose,
  exposures,
} from './film';
import { Tripod, requestStop } from '../inside/tripod';
import type { Interior } from '../inside/town';
import { icon } from '../ui/glyphs';
import { request, primary, two } from './logbook';
import { saveMark, saveCard } from './proofs';

const mark = (d: string) =>
  `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`;
const rotate = mark(
  'M20 9A8 8 0 0 0 6 6L4 8m0-5v5h5m-5 7a8 8 0 0 0 14 3l2-2m0 5v-5h-5 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
);
const portrait = mark('M11 8A4 4 0 1 1 3 8a4 4 0 1 1 8 0M2 20v-1c0-6 12-6 12 0v1m4-5v6m-3-3h6M14 8h7m-3-3 3 3-3 3');
const grid = mark('M3 3h18v18H3zM9 3v18m6-18v18M3 9h18M3 15h18');
const adjust = mark('M4 4h16v16H4zM4 20 20 4M8 7v4M6 9h4m4 7h4');
const palette = mark(
  'M16 9a6 6 0 1 1-12 0 6 6 0 1 1 12 0M19 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0M21 9a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
);
const set = (el: Element, content: string) => {
  if (el.textContent !== content) el.textContent = content;
};
export const saveAction = (code: string) => request(code, saveMark + ' Save JPEG', 'btn secondary');
const rollTitle = (n: number) => 'Loose print ' + two(n - firstLoose + 1);
const cab = ['Close camera', 'Album'];
const tool = (code: string, art: string, label: string, details?: string) =>
  `<button class="dial dial-${code}" data-do="camera:${code}" title="${details ?? label}" aria-label="${details ?? label}">${art}<span>${label}</span></button>`;
function layout() {
  return `<section class="darkroom" aria-label="Dave’s spare lens" data-mode="compose">
    <div class="glass-mat">
      <div class="sight-grid"></div>
      <div class="sighting" hidden aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="registration" aria-hidden="true"></div>
    </div>
    <header>
      ${tool('exit', icon('left'), 'Town', cab[0])}
      <div class="finder-title"><small>ALDERWICK &nbsp;·&nbsp; No. 13</small><h2>Dave’s spare lens</h2></div>
      ${tool('album', icon('book'), 'Roll', cab[1])}
    </header>
    <div class="bank stocks">
      ${tool('stock', palette, 'Daylight', 'Change film')}
      ${tool('ev', adjust, 'EV 0', 'Change brightness')}
      ${tool('grid', grid, 'Grid', 'Toggle composition grid')}
      ${tool('freeze', icon('pause'), 'Freeze', 'Hold this moment')}
    </div>
    <div class="bank focus-dials">
      ${tool('more', mark('M5 12h14M12 5v14'), 'Closer', 'Zoom in')}
      ${tool('shoot', icon('camera'), 'Snap', 'Take photo')}
      ${tool('less', mark('M5 12h14'), 'Wider', 'Zoom out')}
      ${tool('turn', rotate, 'Selfie', 'Turn camera around')}
    </div>
    <footer>
      ${tool('level', icon('restart'), 'Reset', 'Reset framing')}
      <div class="meter">
        <span role="status" class="framing"></span>
        <small class="meter-reading"></small>
      </div>
      ${tool('pose', portrait, 'Pose', 'Change pose')}
      <span class="format-plate" aria-hidden="true">16 × 10</span>
    </footer>
  </section>`;
}

function developPrint(view: HTMLCanvasElement, cam: Tripod, room?: Darkroom) {
  const out = document.createElement('canvas');
  const frame = cam.crop;
  // A separate high-resolution, HUD-free exposure, even on small
  // screens. Constrained devices can always crop their rendered frame.
  out.width = room ? 1920 : 1280;
  out.height = out.width / 1.6;
  const ctx = out.getContext('2d', { alpha: false });
  if (!ctx) return;
  let ok = false;
  if (room) {
    try {
      ok = develop(room, frame, ctx, cam.selfie ? 3.1 : 1.25);
    } catch {
      /* Fall back to the scene already rendered. */
    }
  }
  if (!ok) {
    const sx = view.width / innerWidth,
      sy = view.height / innerHeight;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      view,
      sx * frame.left,
      sy * frame.top,
      sx * frame.width,
      sy * frame.height,
      0,
      0,
      out.width,
      out.height,
    );
  }
  const filter = filmName(cam.stock, cam.ev);
  if (filter !== 'none') {
    if (typeof ctx.filter === 'string') {
      ctx.save();
      ctx.filter = filter;
      ctx.drawImage(out, 0, 0);
      ctx.restore();
    } else {
      // Keep Safari exports in colour even on older systems without
      // CanvasFilter. CSS filters on the live view use the same matrices.
      const image = ctx.getImageData(0, 0, out.width, out.height);
      grade(image.data, cam.stock, cam.ev);
      ctx.putImageData(image, 0, 0);
    }
  }
  return out;
}
function grade(data: Uint8ClampedArray, stock: number, ev: number) {
  const exposure = Math.pow(2, 0.33 * ev);
  const hue = (-20 * Math.PI) / 180,
    c = Math.cos(hue),
    s = Math.sin(hue);
  for (let k = 0; k < data.length; k += 4) {
    const x = data[k],
      y = data[k + 1],
      z = data[k + 2];
    let r = x,
      g = y,
      b = z;
    if (stock === 1 || stock === 3) {
      const light = 0.2126 * x + 0.7152 * y + 0.0722 * z;
      const a = stock === 1 ? x : light,
        h = stock === 1 ? y : light,
        i = stock === 1 ? z : light;
      const sepia = stock === 1 ? 0.32 : 0.16;
      r = a + sepia * (-0.607 * a + 0.769 * h + 0.189 * i);
      g = h + sepia * (0.349 * a - 0.314 * h + 0.168 * i);
      b = i + sepia * (0.272 * a + 0.534 * h - 0.869 * i);
    }
    if (stock === 2) {
      const v = 0.213 * x + 0.715 * y + 0.072 * z;
      r = v + (x - v) * c + (z - v) * s;
      g = v + (y - v) * c + (0.143 * x + 0.14 * y - 0.283 * z) * s;
      b = v + (z - v) * c - (x - v) * s;
    }
    const lum = 0.213 * r + 0.715 * g + 0.072 * b;
    const sat = stock === 1 ? 1.32 : stock === 2 ? 0.83 : 1;
    const curve = stock === 1 ? 1.07 : stock === 2 ? 1.095 : stock === 3 ? 1.175 : 1;
    const gain = exposure * (stock === 2 ? 1.08 : 1);
    const dark = (lum * (1 - sat) * curve + (1 - curve) * 127.5) * gain;
    data[k] = dark + r * sat * curve * gain;
    data[k + 1] = dark + g * sat * curve * gain;
    data[k + 2] = dark + b * sat * curve * gain;
  }
}

type Controls = ReturnType<Input['controls']>;
export type Action = 'walk' | 'album' | 'return' | 'finish' | 'another';

export class FieldCamera {
  readonly cam: Tripod;
  private panel!: HTMLElement;
  private gate!: HTMLElement;
  private bracket!: HTMLElement;
  private line!: HTMLElement;
  private gauge!: HTMLElement;
  private fingers = new Map<number, { x: number; y: number }>();
  private grid = false;
  private pending?: { data: Take; full: HTMLCanvasElement };
  private filter = '';
  private shotsize = '';
  private info = '';
  private age = 0;
  private warn = '';
  private mounted = -1;
  constructor(
    private host: HTMLElement,
    private canvas: HTMLCanvasElement,
    private w: Interior,
    private roll: Roll,
    private sound: Sound,
    private leave: (action: Action) => void,
    job?: Subject,
    side?: number,
  ) {
    this.cam = w.rig = new Tripod(w, job, side);
    w.set('postcard');
    this.compose();
  }
  get review() {
    return !!this.pending;
  }
  private compose() {
    this.pending = undefined;
    this.mounted = -1;
    this.host.innerHTML = layout();
    this.panel = this.host.querySelector('.darkroom')!;
    this.gate = this.panel.querySelector('.glass-mat')!;
    this.bracket = this.panel.querySelector('.sighting')!;
    this.gauge = this.panel.querySelector('.meter-reading')!;
    this.line = this.panel.querySelector('.framing')!;
    this.shotsize = '';
    this.info = '';
    this.filter = '';
    this.age = 0;
    this.fingers.clear();
    this.gate.onpointerdown = (e) => {
      if (e.button !== 0 || this.fingers.size >= 2) return;
      this.gate.setPointerCapture(e.pointerId);
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    this.gate.onpointermove = (e) => {
      const start = this.fingers.get(e.pointerId);
      if (!start) return;
      if (this.fingers.size === 1) this.cam.swivel(e.clientX - start.x, e.clientY - start.y);
      else {
        for (const [id, other] of this.fingers) {
          if (id === e.pointerId) continue;
          const d = Math.hypot(start.x - other.x, start.y - other.y);
          const n = Math.hypot(e.clientX - other.x, e.clientY - other.y);
          if (n > 12 && d > 12) this.cam.magnify(n / d);
        }
      }
      start.x = e.clientX;
      start.y = e.clientY;
    };
    this.gate.onlostpointercapture =
      this.gate.onpointercancel =
      this.gate.onpointerup =
        (e) => {
          this.fingers.delete(e.pointerId);
        };
    this.panel.addEventListener(
      'wheel',
      (event) => {
        if (event.ctrlKey) return;
        event.preventDefault();
        this.cam.magnify(Math.exp(-0.0018 * Math.min(187, Math.max(-187, event.deltaY))));
      },
      { passive: false },
    );
    this.show();
  }
  private dial(action: string) {
    return this.panel.querySelector<HTMLButtonElement>('.dial-' + action)!;
  }
  private show() {
    if (this.review) return;
    const { cam, gate, panel } = this;
    const { width, height, tiny, tall } = cam.frame;
    const size = [width, height, tiny, tall].join('.');
    if (size !== this.shotsize) {
      panel.classList.toggle('vertical', tall);
      panel.classList.toggle('palm', tiny);
      panel.style.setProperty('--picture-x', width + 'px');
      panel.style.setProperty('--picture-y', height + 'px');
      this.shotsize = size;
    }
    const content = [cam.pose, cam.selfie, cam.freeze, cam.stock, cam.ev, this.grid].join('.');
    if (content !== this.info) {
      const filter = filmName(cam.stock, cam.ev);
      if (filter !== this.filter) {
        this.canvas.style.filter = filter === 'none' ? '' : filter;
        this.filter = filter;
      }
      gate.classList.toggle('gridded', this.grid);
      panel.classList.toggle('self-portrait', cam.selfie);
      this.dial('pose').hidden = !cam.selfie;
      set(
        this.panel.querySelector('h2')!,
        cam.selfie ? feel[cam.pose] : cam.job !== undefined ? commissions[cam.job].title : 'Dave’s spare lens',
      );
      for (const [key, label] of Object.entries({
        stock: stockLabel(cam.stock),
        ev: 'EV ' + (cam.ev > 0 ? '+' : '') + cam.ev,
        turn: cam.selfie ? 'Town' : 'Selfie',
        freeze: cam.freeze ? 'Play' : 'Freeze',
      })) {
        set(this.dial(key).querySelector('span')!, label);
        this.dial(key).setAttribute('aria-label', (this.dial(key).title || key) + ', ' + label);
      }
      this.dial('freeze').setAttribute('aria-pressed', String(cam.freeze));
      this.dial('grid').setAttribute('aria-pressed', String(this.grid));
      this.dial('turn').setAttribute('aria-pressed', String(cam.selfie));
      this.dial('pose').setAttribute('aria-label', 'Change pose, ' + feel[cam.pose]);
      this.info = content;
    }
    const m = cam.choice;
    const aimed = m && !m.reason;
    const onJob = (this.cam.job !== undefined || cam.selfie) && this.w.pass.press.invited;
    const safe = aimed && canHunt(this.w.pass, m.id);
    const lock =
      !!m &&
      m.reason !== 'behind' &&
      (onJob || safe) &&
      m.right > 0.01 &&
      m.bottom > 0.01 &&
      m.top < 0.99 &&
      m.left < 0.99;
    this.bracket.hidden = !lock;
    if (lock) {
      const rect = this.bracket.style;
      const x = Math.min(96, Math.max(0.8, 100 * m.left)),
        y = Math.min(96, Math.max(1, 100 * m.top));
      rect.left = x + '%';
      rect.top = y + '%';
      rect.width = Math.min(99.2, 100 * m.right) - x + '%';
      rect.height = Math.min(99.1, 100 * m.bottom) - y + '%';
    }
    panel.classList.toggle('framed', !!safe);
    const advice = cam.selfie ? 'Drag to turn' : this.age < 9 ? 'Drag to aim' : 'Take a photo';
    const status =
      this.warn ||
      (safe
        ? commissions[m.id].title + ' in frame'
        : !onJob
          ? advice
          : m?.reason === 'crop'
            ? 'Zoom out a little'
            : m?.reason === 'far'
              ? 'Come closer or zoom in'
              : m?.reason === 'edge'
                ? 'Centre the subject'
                : advice);
    set(this.line, status);
    set(
      this.gauge,
      Math.round(cam.zoom * 27) +
        ' mm  ·  ' +
        (cam.freeze ? 'Held' : stockLabel(cam.stock)) +
        '  ·  ' +
        (cam.ev > 0 ? '+' : '') +
        cam.ev +
        ' EV',
    );
  }
  step(dt: number, controls: Controls, reduced: boolean) {
    if (this.pending || this.cam.fired) return;
    this.age += dt;
    if (this.warn && this.age > 4) this.warn = '';
    const dy = controls.throttle - controls.reverse;
    if (dy || controls.steer)
      this.cam.move((controls.steer * dt * 1.161) / this.cam.zoom, (dy * dt * 0.792) / this.cam.zoom);
    this.w.update(this.cam.freeze ? 0 : dt, reduced);
    this.show();
  }
  act(key: string) {
    const c = this.cam;
    if (c.fired) return;
    if (this.pending) {
      this.decide(key);
      return;
    }
    if (key === 'exit') {
      this.leave('walk');
      return;
    }
    if (key === 'album') {
      this.leave('album');
      return;
    }
    if (key === 'shoot') {
      if (c.job === self && !c.selfie) {
        this.warn = 'Turn the camera round for Nina.';
        this.age = 0;
        return;
      }
      c.fired = true;
      this.sound.play('shutter');
      return;
    }
    this.warn = '';
    if (key === 'more') c.magnify(1.189207);
    if (key === 'less') c.magnify(0.840896);
    if (key === 'turn') c.toggleSelf();
    if (key === 'stock') c.stock = (c.stock + 1) % stocks.length;
    if (key === 'ev') c.ev = c.ev === 2 ? -2 : c.ev + 1;
    if (key === 'freeze') c.freeze = !c.freeze;
    if (key === 'grid') this.grid = !this.grid;
    if (key === 'pose' && c.selfie) c.pose = (c.pose + 1) % feel.length;
    if (key === 'level') c.reset();
    this.sound.play('tick');
    this.show();
  }
  key(code: string) {
    if (this.pending) {
      if (code === 'Escape')
        this.decide(this.host.querySelector('.replace-print') ? 'back' : this.mounted >= 0 ? 'album' : 'again');
      else if (['Space', 'Enter', 'KeyE'].includes(code)) {
        const btn = this.host.querySelector<HTMLButtonElement>('.review-actions .primary:not(:disabled)');
        btn?.click();
      }
      return;
    }
    const codes: Record<string, string> = {
      KeyE: 'shoot',
      Space: 'shoot',
      Enter: 'shoot',
      Escape: 'exit',
      KeyC: 'exit',
      KeyJ: 'album',
      KeyV: 'turn',
      KeyQ: 'pose',
      KeyF: 'freeze',
      KeyR: 'level',
      KeyG: 'grid',
      KeyT: 'stock',
      KeyL: 'ev',
      Equal: 'more',
      NumpadAdd: 'more',
      NumpadSubtract: 'less',
      Minus: 'less',
    };
    if (codes[code]) this.act(codes[code]);
  }
  expose(room?: Darkroom) {
    const c = this.cam;
    if (!c.fired) return;
    c.fired = false;
    this.age = 0;
    try {
      const match = c.check(),
        full = developPrint(this.canvas, c, room);
      if (full) {
        const data = smallPrint(full);
        if (data) {
          const matches = match !== undefined && canHunt(this.w.pass, match) ? match : undefined;
          this.canvas.style.filter = '';
          this.pending = { data: { matches, data, stock: c.stock, town: district(this.w.driver.z) }, full };
          this.showPrint();
          return;
        }
      }
    } catch {
      /* Stay in the viewfinder. Never lose the current roll. */
    }
    this.warn = 'No picture. Try a smaller window.';
  }
  private showPrint() {
    const pending = this.pending;
    if (!pending) return;
    const { data: shot, full } = pending;
    const { matches: k, town } = shot;
    const onCard = k !== undefined;
    const saved = this.mounted >= 0,
      already = onCard && !!this.roll.at(k);
    const crowded = this.roll.firstVacancy === -1;
    const title = onCard ? commissions[k].title : views[town];
    const prompt = saved
      ? this.roll.safe
        ? 'Kept in your album'
        : 'Kept for this session only'
      : this.cam.choice?.reason === 'blocked'
        ? 'Something got in the way.'
        : onCard
          ? 'For Nell'
          : crowded
            ? 'Album full. Choose a print to replace.'
            : 'Loose print';
    const action = saved
      ? onCard && k === self
        ? primary('camera:finish', 'Give to Nina ' + icon('right'))
        : onCard && this.roll.progress === 3 && !this.w.pass.press.reviewed
          ? primary('camera:return', 'Show Nina ' + icon('right'))
          : onCard
            ? primary('camera:album', 'Next picture ' + icon('right'))
            : primary('camera:again', 'Take another')
      : onCard
        ? primary('camera:mount', (already ? 'Replace' : 'Keep') + ' for Nell')
        : crowded
          ? primary('camera:choose', 'Pick a space')
          : primary('camera:keep', 'Keep photo');
    const more = saved
      ? onCard && k !== self && (this.roll.progress < 3 || this.w.pass.press.reviewed)
        ? ''
        : request('camera:album', 'Album', 'text-link')
      : request('camera:again', 'Retake', 'text-link');
    this.host.innerHTML = `<section class="print-review" aria-label="Review photograph"><div class="proof-copy">
      <div class="photo-mount"><div class="photo-window"></div>
      <header><div><small>${prompt}</small><h2>${title}</h2></div>
      <span>${stockLabel(shot.stock)}<br>${full.width} × ${full.height}</span></header></div>
      <footer class="review-actions">${request('camera:exit', saved ? 'Town' : 'Discard', 'text-link')}${more}${saveAction('camera:save')}${action}</footer>
    </div></section>`;
    full.setAttribute('aria-label', title);
    this.host.querySelector('.photo-window')!.append(full);
  }
  private decide(key: string) {
    const pending = this.pending!;
    if (key === 'save') {
      saveCard(
        printJpeg(pending.full, 0.948),
        pending.data.matches !== undefined ? commissions[pending.data.matches].title : views[pending.data.town],
      );
      return;
    }
    if (key === 'exit') {
      this.leave('walk');
      return;
    }
    if (key === 'album') {
      this.leave('album');
      return;
    }
    if (key === 'return' || key === 'finish') {
      this.leave(key);
      return;
    }
    if (key === 'again') {
      this.compose();
      return;
    }
    if (key === 'choose' || key === 'back') {
      if (key === 'back') this.showPrint();
      else
        this.host.innerHTML = `<section class="replace-print" aria-label="Choose a print to replace">
        <div><h2>Which print should this replace?</h2>
          <div class="loose-grid">${Array.from({ length: exposures - firstLoose }, (_, n) => request('camera:replace-' + (n + firstLoose), '<img alt="" src="' + this.roll.at(n + firstLoose)?.data + '"/><span>' + rollTitle(n + firstLoose) + '</span>', 'replace-choice')).join('')}</div>
          ${request('camera:back', 'Back to photo', 'btn secondary')}</div></section>`;
      return;
    }
    let index = -1;
    if (key === 'mount' && pending.data.matches !== undefined) index = pending.data.matches;
    if (key === 'keep') index = this.roll.firstVacancy;
    if (key.startsWith('replace-')) {
      const dest = Number(key.slice(8));
      if (dest >= firstLoose && dest < exposures) index = dest;
    }
    if (index < 0 || !this.roll.mount(index, pending.data)) return;
    this.mounted = index;
    this.sound.fx('stamp');
    this.showPrint();
  }
  release() {
    this.fingers.clear();
  }
  close() {
    this.release();
    this.w.rig = undefined;
    this.pending = undefined;
    this.canvas.style.filter = '';
    requestStop(this.w);
    this.w.set('walk');
    this.w.snap = true;
  }
}
