import { walks, type Place } from './outside';
import { lots, type Point } from '../borough/addresses';
import { bounds } from '../borough/streets';
import { bodies, paths } from '../park/chart';
import { streets } from '../manhattan/survey.json';
import { FIFTH, MADISON, latitude } from '../manhattan/line';
import { clamp } from '../core/math';
import type { Duty } from '../manhattan/duty';
import { position, openTask, type Directions } from './directory';
import { cutThrough } from '../manhattan/pavement';

const cream = '#fffbed',
  ink = '#18374a',
  line = '#23627d',
  orange = '#c54421',
  jade = '#16694e';
export const letters = 'ABCDEFGH';
const neutral = (n: number) => ['#cfbb98', '#d4be9e', '#d9c4a9', '#d6b997', '#d6c9ad'][n % 5];
const inside = (x: number, z: number, outline: Point[]) => {
  let a = outline.at(-1)!,
    hit = false;
  for (const b of outline) {
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) hit = !hit;
    a = b;
  }
  return hit;
};

export class Atlas {
  private x = 0;
  private z = 0;
  private scale = 1;
  private w = 0;
  private h = 0;
  private observe: ResizeObserver;
  private raf = 0;
  private marks: { x: number; y: number; r: number; place: Place }[] = [];
  private picked?: Directions;
  private entries: Place[] = [];
  private auto = true;
  constructor(
    private d: Duty,
    private el: HTMLCanvasElement,
    select: (entry: Place) => void,
  ) {
    let grip: { id: number; x: number; y: number; left: number; top: number; moved: boolean } | undefined;
    el.onpointerdown = (e) => {
      if (grip || e.button) return;
      grip = { id: e.pointerId, x: e.clientX, y: e.clientY, left: this.x, top: this.z, moved: false };
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (!grip || e.pointerId !== grip.id) return;
      const x = grip.x - e.clientX,
        y = grip.y - e.clientY;
      if (!grip.moved && Math.hypot(x, y) < 4) return;
      grip.moved = true;
      this.goto(grip.left + x / this.scale, grip.top + y / this.scale);
    };
    el.onpointerup = (e) => {
      if (!grip || e.pointerId !== grip.id) return;
      const tap = !grip.moved;
      grip = undefined;
      if (!tap) return;
      const p = el.getBoundingClientRect(),
        x = e.clientX - p.left,
        y = e.clientY - p.top;
      const mark = [...this.marks].reverse().find((m) => Math.hypot(m.x - x, m.y - y) < m.r + 5);
      const entry = mark?.place ?? this.pick(x, y);
      if (entry) select(entry);
    };
    el.onlostpointercapture = el.onpointercancel = () => {
      grip = undefined;
    };
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (e.deltaY) this.zoom(Math.exp(-clamp(e.deltaY, -200, 200) * 0.003), e.offsetX, e.offsetY);
      },
      { passive: false },
    );
    this.observe = new ResizeObserver(() => this.size());
    this.observe.observe(el);
    this.size();
  }
  private size() {
    this.w = this.el.clientWidth;
    this.h = this.el.clientHeight;
    if (!this.w || !this.h) return;
    const px = Math.min(2, Math.max(1, devicePixelRatio));
    this.el.width = Math.round(this.w * px);
    this.el.height = Math.round(this.h * px);
    if (this.auto) this.frame();
    else this.queue();
  }
  private pick(x: number, y: number) {
    if (this.scale < 0.42) return;
    const wx = this.x + (x - this.w * 0.5) / this.scale,
      wz = this.z + (y - this.h * 0.5) / this.scale;
    const stroll = walks.find((e) => Math.hypot(wx - e.x, wz - e.z) * this.scale < 7);
    if (stroll) return stroll;
    const lot = lots.find((l) => Math.abs(l.x - wx) < 200 && Math.abs(l.z - wz) < 210 && inside(wx, wz, l.outline));
    return lot?.entry;
  }
  show(rows: Place[], picked?: Directions) {
    this.entries = rows;
    this.picked = picked;
    this.frame();
  }
  private goto(x: number, z: number) {
    this.x = clamp(x, bounds.west, bounds.east);
    this.z = clamp(z, bounds.north, bounds.south);
    this.auto = false;
    this.queue();
  }
  near() {
    const origin = position(this.d);
    this.scale = Math.max(this.scale, 1.95);
    this.goto(origin.x, origin.z);
  }
  zoom(factor: number, px = this.w / 2, py = this.h / 2) {
    const s = clamp(this.scale * factor, 0.05, 12);
    const delta = 1 / this.scale - 1 / s;
    this.scale = s;
    this.goto(this.x + (px - this.w / 2) * delta, this.z + (py - this.h / 2) * delta);
  }
  frame(full = false) {
    const start = position(this.d);
    const pts: Point[] = [...(this.picked?.steps ?? [])];
    if (this.picked) pts.push(this.picked.entry);
    if (full || !pts.length || Math.hypot(pts[0].x - start.x, pts[0].z - start.z) < 310) pts.push(start);
    const xs = pts.map((p) => p.x),
      zs = pts.map((p) => p.z);
    const a = Math.min(...xs),
      b = Math.max(...xs),
      c = Math.min(...zs),
      d = Math.max(...zs);
    this.scale = clamp(
      Math.min((this.w - 100) / (b - a + 24), (this.h - 76) / (d - c + 24), Math.max(1.24, this.h / 236)),
      0.05,
      4.5,
    );
    this.goto((a + b) / 2 + 12 / this.scale, (c + d) / 2 - 4 / this.scale);
    this.auto = true;
  }
  private queue() {
    if (!this.raf)
      this.raf = requestAnimationFrame(() => {
        this.raf = 0;
        this.paint();
      });
  }
  dispose() {
    this.observe.disconnect();
    cancelAnimationFrame(this.raf);
  }
  private paint() {
    const c = this.el.getContext('2d');
    if (!c || !this.w || !this.h) return;
    const { w, h, scale: k, d, entries, picked } = this;
    const x = (u: number) => w * 0.5 + (u - this.x) * k,
      y = (v: number) => h * 0.5 + (v - this.z) * k;
    const shown = (u: number, v: number, r = 24) => u >= -r && u <= w + r && v >= -r && v <= h + r;
    c.setTransform(this.el.width / w, 0, 0, this.el.height / h, 0, 0);
    c.fillStyle = '#eee6cd';
    c.fillRect(0, 0, w, h);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const rect = (u: number, v: number, r: number, l: number, color: string) => {
      c.fillStyle = color;
      c.fillRect(x(u), y(v), r * k, l * k);
    };
    const stroke = (color: string, l: number) => {
      c.strokeStyle = color;
      c.lineWidth = l;
      c.stroke();
    };
    const circle = (u: number, v: number, r: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(u, v, r, 0, 2 * Math.PI);
      c.fill();
    };
    const print = (msg: string, u: number, v: number, color: string, size = 12, back = '', angle = 0) => {
      c.save();
      c.translate(u, v);
      c.rotate(angle);
      c.font = '700 ' + size + 'px "Atkinson Next", sans-serif';
      if (back) {
        c.lineWidth = 3;
        c.strokeStyle = back;
        c.strokeText(msg, 0, 0.75);
      }
      c.fillStyle = color;
      c.fillText(msg, 0, 0.75);
      c.restore();
    };
    const route = (color: string, r: number, pts: Point[]) => {
      c.beginPath();
      for (const p of pts) c.lineTo(x(p.x), y(p.z));
      stroke(color, r);
    };
    const parkEdge = latitude(59) - 5;
    rect(-800, -3680, 793.9, 3680 + parkEdge, '#bdd1ad');
    for (const t of paths) {
      c.beginPath();
      for (const [u, v] of t.points) c.lineTo(x(u), y(v));
      stroke(t.radius > 4 ? '#99b491' : '#e7e6bf', Math.max(1, t.radius * 1.7 * k));
    }
    for (const b of bodies) {
      c.beginPath();
      for (const [u, v] of b.points) c.lineTo(x(u), y(v));
      c.closePath();
      c.fillStyle = '#8fc4c6';
      c.fill();
      stroke('#689da5', 1);
    }
    c.save();
    c.beginPath();
    c.rect(x(bounds.west), y(bounds.north), (bounds.east - bounds.west) * k, (bounds.south - bounds.north) * k);
    c.clip();
    for (const [i, [z, width]] of streets.entries()) {
      const start = cutThrough(i + 57) ? -230 : -6.1;
      rect(start, z - width / 2, 400 - start, width, cream);
    }
    rect(FIFTH - 7, -3700, 14, 3970, cream);
    rect(MADISON - 8, -3700, 16, 3970, cream);
    const visitor = d.foot.walk;
    for (const l of lots) {
      const e = l.entry;
      if (!shown(x(l.x), y(l.z), (e.landmark ? 205 : 90) * k)) continue;
      const tagged = e.id === picked?.entry.id,
        help = visitor.journal.helped(e.id);
      c.beginPath();
      for (const p of l.outline) c.lineTo(x(p.x), y(p.z));
      c.closePath();
      c.fillStyle = tagged
        ? '#f2a562'
        : help
          ? '#5a9982'
          : visitor.journal.visited(e.id)
            ? '#90b494'
            : e.landmark
              ? '#d39964'
              : neutral(e.id);
      c.fill();
      if (k > 0.5 || tagged) stroke(tagged ? orange : '#f6eedc', tagged ? 1.65 : 0.7);
      if (k > 2) circle(x(e.x), y(e.z), 1.55, openTask(d, e.id) ? orange : '#867054');
    }
    c.restore();
    // Hatch the continuation streets beyond the walkable district.
    c.save();
    c.beginPath();
    c.rect(0, 0, w, h);
    c.rect(x(bounds.west), y(bounds.north), (bounds.east - bounds.west) * k, (bounds.south - bounds.north) * k);
    c.clip('evenodd');
    c.fillStyle = '#f4edd9bc';
    c.fillRect(0, 0, w, h);
    c.beginPath();
    for (let i = -h; i < w; i += 7) {
      c.moveTo(i, h);
      c.lineTo(i + h, 0);
    }
    stroke('#c4b69544', 0.86);
    c.restore();
    if (k > 0.6)
      for (const body of bodies) {
        const v = y((body.south + body.north) / 2),
          u = x(Math.max(bounds.west + 20, (body.west + body.east) * 0.5));
        if (shown(u, v)) print(body.name, u, v, '#20556b', 12, '#a0cfd0');
      }
    const points = [];
    for (let i = 0; i < d.route.length; i += 5) points.push(d.route.at(i));
    points.push(points[0]);
    const width = clamp(2.7 * k, 2.3, 6);
    route(cream, width + 3, points);
    route(line, width, points);
    for (const s of d.route.stops) {
      const at = d.route.at(s),
        u = x(at.x),
        v = y(at.z);
      if (shown(u, v)) {
        circle(u, v, width + 0.75, line);
        circle(u, v, width * 0.62, cream);
      }
    }
    if (k > 0.5) {
      for (const [i, [z]] of streets.entries()) {
        const v = y(z);
        if (v < 12 || v > h - 12) continue;
        const cx = x(79) < 43 ? x(217) : x(79) > w - 43 ? (x(-70) > 50 ? x(-70) : w / 2) : x(79);
        if (cx < x(FIFTH) && !cutThrough(i + 57)) continue;
        print('E ' + (i + 57) + ' ST', cx, v, '#716248', k > 1.2 ? 12 : 10, cream);
      }
      for (const [name, u] of [
        ['FIFTH AVE   ↓', FIFTH],
        ['MADISON AVE   ↑', MADISON],
      ] as const) {
        const a = x(u) - 11,
          v = y(Math.round(this.z / 126) * 126);
        if (shown(a, h / 2))
          print(name, a, clamp(v, Math.min(69, h / 2), Math.max(h * 0.5, h - 69)), line, 11, cream, -Math.PI / 2);
      }
      if (x(-64) > 88 && this.z < parkEdge - 50 && k < 3.8)
        print('C E N T R A L   P A R K', Math.min(w * 0.5, x(-79)), h * 0.58, '#456345', 12, '#c8d7b4');
    }
    if (k >= 0.42)
      for (const e of walks) {
        if (!shown(x(e.x), y(e.z)) || entries.includes(e)) continue;
        circle(x(e.x), y(e.z), 5.5, cream);
        circle(x(e.x), y(e.z), 4, jade);
      }
    if (picked && picked.steps.length) {
      route('#fff9df', 6, picked.steps);
      c.setLineDash([4, 5]);
      route(orange, 3.4, picked.steps);
      c.setLineDash([]);
      const a = picked.steps[0];
      if (!visitor.active) {
        circle(x(a.x), y(a.z), 7, cream);
        circle(x(a.x), y(a.z), 4, orange);
      }
    }
    this.marks = [];
    const mark = (place: Place, i: number) => {
      const u = x(place.x),
        v = y(place.z),
        primary = place.id === picked?.entry.id;
      if (!shown(u, v) || (!primary && this.marks.some((m) => Math.hypot(m.x - u, m.y - v) < 21))) return;
      const r = primary ? 13 : 10;
      if (!primary && Math.hypot(u - x(picked?.entry.x ?? 0), v - y(picked?.entry.z ?? 0)) < 27) return;
      c.beginPath();
      c.moveTo(u, v);
      c.lineTo(u - 6, v - 10);
      c.lineTo(u + 6, v - 10);
      c.closePath();
      const color = primary ? orange : place.kind === 'walk' || visitor.journal.visited(place.id) ? jade : ink;
      c.fillStyle = color;
      c.fill();
      const ly = v - r - 6;
      circle(u, ly, r + 1.8, cream);
      circle(u, ly, r, color);
      print(letters[i] ?? '•', u, ly, cream, primary ? 15 : 12);
      this.marks.push({ x: u, y: ly, r, place });
    };
    for (let i = entries.length - 1; i >= 0; i--) if (entries[i] !== picked?.entry) mark(entries[i], i);
    if (picked) mark(picked.entry, entries.indexOf(picked.entry));
    const bus = d.bus;
    if (visitor.active && Math.hypot(bus.x - visitor.x, bus.z - visitor.z) * k > 28 && shown(x(bus.x), y(bus.z))) {
      const u = x(bus.x),
        v = y(bus.z);
      c.beginPath();
      c.roundRect(u - 18, v - 10, 36, 20, 4);
      c.fillStyle = ink;
      c.fill();
      stroke(cream, 2);
      print(d.line.code, u, v, cream, 12);
    }
    const me = position(d),
      u = x(me.x),
      v = y(me.z);
    if (shown(u, v)) {
      c.save();
      c.translate(u, v);
      c.rotate(-me.yaw);
      circle(0, 0, 18, '#136da632');
      circle(0, 0, 11, cream);
      circle(0, 0, 9, '#10649a');
      c.beginPath();
      c.moveTo(0, -6);
      c.lineTo(5, 5);
      c.lineTo(0, 2.5);
      c.lineTo(-5, 5);
      c.closePath();
      c.fillStyle = 'white';
      c.fill();
      c.restore();
    }
    // Printed gauge, scaled with the actual town projection.
    const length =
      [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].filter((n) => n * k <= Math.min(88, w * 0.26)).at(-1) ?? 1;
    const span = Math.ceil(length * k),
      a = h - 16;
    c.fillStyle = '#fffcecdb';
    c.fillRect(11, a - 22, span + 12, 28);
    print(length + ' m', 17 + span / 2, a - 13, ink, 11);
    c.fillStyle = ink;
    c.fillRect(17, a - 2, span, 2);
    c.fillRect(17, a - 5, 2, 5);
    c.fillRect(15 + span, a - 5, 2, 5);
  }
}
