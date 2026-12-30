import { printJpeg } from '../core/print';
import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { smooth, clamp } from '../core/math';
import type { Passage } from '../story/route';
import { STOPS } from '../world/route';
import { firstRow, rowSpacing, aisleX } from './layout';
import { paper } from './printshop';
import { printBlock } from '../ui/printBlocks';
import { messages, frontage, type Chapter } from './waterfront';

const z = firstRow - 4 * rowSpacing;
export const paperSpot = { x: aisleX(z), z };
const ink = '#203c42',
  red = '#a73e27',
  white = '#ffe9bd',
  gold = '#df9c4d';
const top = 217,
  step = 64,
  W = 768,
  H = 1024;
type Pen = CanvasRenderingContext2D;
const faces = [...STOPS.slice(1), STOPS[0]];
const fonts = {
  label: (px: number) => `600 ${px}px "Barlow Condensed", sans-serif`,
  route: (px: number) => `770 ${px}px Fraunces, Georgia, serif`,
  heading: (px: number) => `700 ${px}px Fraunces, Georgia, serif`,
  stop: (px: number) => `650 ${px}px "Atkinson Next", sans-serif`,
  handwriting: (px: number) => `italic ${px}px Georgia,serif`,
};
function type(
  g: Pen,
  txt: string,
  x: number,
  y: number,
  px: number,
  color = ink,
  align: CanvasTextAlign = 'left',
  font: keyof typeof fonts = 'label',
) {
  g.fillStyle = color;
  g.textAlign = align;
  g.font = fonts[font](px);
  g.fillText(txt, x, y);
}
function disk(g: Pen, x: number, y: number, r: number, c: string) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 2 * Math.PI);
  g.fill();
}
function marks(g: Pen) {
  g.fillStyle = '#6c403410';
  for (const h of [H * 0.338, H * 0.675]) {
    g.fillStyle = '#7a50391e';
    g.fillRect(0, h, W, 3);
    g.fillStyle = '#ffffee63';
    g.fillRect(0, h - 5, W, 4);
    const fold = g.createLinearGradient(0, h - 26, 0, h + 20);
    fold.addColorStop(0, '#88492700');
    fold.addColorStop(0.49, '#88492713');
    fold.addColorStop(0.5, '#ffffff20');
    fold.addColorStop(1, '#ffffff00');
    g.fillStyle = fold;
    g.fillRect(0, h - 26, W, 46);
  }
}
const allCalls = (1 << faces.length) - 1;

function table(g: Pen, picked: number, calls: number) {
  paper(g, W, H);
  g.save();
  g.lineWidth = 4;
  g.strokeStyle = ink;
  g.strokeRect(21, 20, 726, 982);
  g.strokeStyle = red;
  g.lineWidth = 1.7;
  g.strokeRect(26, 25, 716, 972);
  g.fillStyle = ink;
  g.fillRect(34, 33, 700, 113);
  g.fillStyle = red;
  g.fillRect(34, 33, 123, 113);
  type(g, '13', 93, 122, 96, white, 'center', 'route');
  type(g, 'Waypoint', 181, 111, 69, white, 'left', 'heading');
  type(g, 'NIGHT', 711, 83, 35, white, 'right');
  type(g, 'SERVICE', 711, 120, 35, white, 'right');
  type(g, 'VIA', 50, 194, 31, red);
  type(g, 'CENTRAL  •  WORKING TIMETABLE', 197, 194, 30, red);
  type(g, 'DUE', 694, 194, 31, red, 'right');
  g.fillStyle = ink;
  g.fillRect(71, top + step * 0.5, 5, step * 10);
  faces.forEach((stop, i) => {
    const h = top + i * step,
      called = calls & (1 << i);
    if (i === picked) {
      g.fillStyle = '#e69640b0';
      g.fillRect(35, h, 698, step);
      g.fillStyle = red;
      g.fillRect(35, h, 7, step);
    }
    g.fillStyle = '#24494252';
    g.fillRect(104, h, 608, 1.7);
    disk(g, 73.5, h + 32, 15.5, called || i === picked ? red : ink);
    disk(g, 73.5, h + 32, 9.9, i === picked ? gold : white);
    if (called) {
      // A punched row stays marked when the pointer moves away.
      disk(g, 73.5, h + 32, 7, red);
      g.strokeStyle = red;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(73.5, h + 32, 21.5, 0, Math.PI * 2);
      g.stroke();
    }
    printBlock(g, (i + 1) % faces.length, 102, h + 3, 76);
    type(g, stop.name, 194, h + 45, 41, i === picked ? red : ink, 'left', 'stop');
    const minute = [1, 2, 3, 5, 6, 7, 8, 9, 10, 12, 13][i];
    type(g, '00.' + String(minute).padStart(2, '0'), 704, h + 46, 42, i === picked ? red : ink, 'right');
  });
  g.fillStyle = ink;
  g.fillRect(35, top + step * 11, 698, 4);
  type(g, 'RETAIN ON VEHICLE', 55, 971, 29);
  type(g, 'DRIVER  /  001', 713, 973, 34, red, 'right');
  if (calls === allCalls) {
    g.save();
    g.translate(391, 959);
    g.rotate(-0.071);
    g.lineWidth = 3;
    g.strokeStyle = red;
    g.strokeRect(-101, -23, 202, 46);
    type(g, 'ALL 11 CALLED', 0, 12, 30, red, 'center');
    g.restore();
  }
  marks(g);
  g.restore();
}

function postcard(g: Pen, k: Chapter) {
  paper(g, W, H);
  g.save();
  g.translate(34, 31);
  frontage(g, k);
  g.strokeStyle = ink;
  g.lineWidth = 3.3;
  g.strokeRect(0, 0, 700, 434);
  g.restore();
  type(g, 'ALDERWICK', 45, 527, 44);
  type(g, 'HARBOUR   •   No. 13', 716, 523, 29, red, 'right');
  g.fillStyle = ink;
  g.fillRect(39, 550, 690, 3);
  g.save();
  g.translate(49, 572);
  g.rotate(-0.028);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = '#4f699041';
    g.fillRect(0, 86 + i * 77, 663, 2);
  }
  messages[k].forEach((line, i) => type(g, line, 8, 76 + i * 77, 42, '#274664', 'left', 'handwriting'));
  type(g, '— 001', 604, 318, 47, '#274664', 'right', 'handwriting');
  g.restore();
  g.save();
  g.translate(178, 929);
  g.rotate(0.103);
  g.strokeStyle = red;
  g.lineWidth = 4;
  g.strokeRect(-121, -32, 242, 60);
  type(g, 'STAFF COPY', 0, 14, 38, red, 'center');
  g.restore();
  marks(g);
}

const PI = Math.PI;
const tilt = 0.6;
export class Timetable {
  private root = new T.Group();
  private hinge = new T.Group();
  private face = canvasTexture(W, H, (g) => table(g, -1, 0));
  private note = canvasTexture(W, H, (g) => postcard(g, 'night'));
  private ink = new T.Mesh(new T.PlaneGeometry(0.36, 0.48, 24, 12), new T.MeshBasicMaterial({ map: this.face }));
  private bend = 0;
  private resting = this.ink.geometry.getAttribute('position').clone();
  private open = 0;
  private turn = 0;
  private ray = new T.Raycaster();
  private chapter: Chapter = 'night';
  private record?: Passage;
  private printed = 0;
  picked = -1;
  back = false;
  constructor(parent: T.Group) {
    parent.add(this.root);
    this.root.add(this.hinge);
    this.note.repeat.x = -1;
    this.note.offset.x = 1;
    const flip = new T.Mesh(this.ink.geometry, new T.MeshBasicMaterial({ map: this.note, side: T.BackSide }));
    this.hinge.add(this.ink, flip);
    this.update(0, false, true);
  }
  get message() {
    return messages[this.chapter].join(' ');
  }
  private paint(t: T.CanvasTexture, draw: (g: Pen) => void) {
    draw((t.image as HTMLCanvasElement).getContext('2d')!);
    t.needsUpdate = true;
  }
  show(p: Passage) {
    this.record = p;
    this.select(-1);
    this.turn = 0;
    this.back = false;
    const k = p.last ?? (['night', 'pier', 'press', 'home'] as const)[p.stage];
    if (k !== this.chapter) {
      this.chapter = k;
      this.paint(this.note, (g) => postcard(g, k));
    }
  }
  select(n: number) {
    const entry = this.record;
    if (n >= 0 && n < faces.length && entry && !(entry.calls & (1 << n))) {
      entry.calls |= 1 << n;
      // Free drive can inspect the timetable without starting a story.
      if (entry.boarded) entry.save();
    }
    const calls = entry?.calls ?? 0;
    if (n === this.picked && calls === this.printed) return;
    this.picked = n;
    this.printed = calls;
    this.paint(this.face, (g) => table(g, n, calls));
  }
  get count() {
    return this.record?.callCount ?? 0;
  }
  /** A fold-and-cut copy at twice the density of the in-world sheet.
   * A printer gets both sides, even when the browser is offline. */
  print() {
    const sheet = document.createElement('canvas');
    sheet.width = W * 4;
    sheet.height = H * 2;
    const g = sheet.getContext('2d')!;
    g.scale(2, 2);
    table(g, -1, this.printed);
    g.translate(W, 0);
    postcard(g, this.chapter);
    g.setLineDash([5, 7]);
    g.strokeStyle = '#40241987';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, H);
    g.stroke();
    return printJpeg(sheet, 0.93);
  }
  hit(x: number, y: number, c: T.PerspectiveCamera) {
    if (this.back || this.turn > 0.2) return -1;
    this.ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), c);
    const uv = this.ray.intersectObject(this.ink)[0]?.uv;
    if (!uv) return -1;
    const n = Math.floor(((1 - uv.y) * H - top) / step);
    return n >= 0 && n < faces.length ? n : -1;
  }
  update(dt: number, active: boolean, reduced: boolean) {
    this.open = clamp(this.open + (active ? 1 : -1) * (reduced ? 1 : dt * 2.52), 0, 1);
    this.turn = clamp(this.turn + (this.back ? 1 : -1) * (reduced ? 1 : dt * 1.98), 0, 1);
    const t = smooth(0, 1, this.open);
    this.root.rotation.set(-Math.PI / 2 + t * tilt, Math.PI / 2, 0, 'YXZ');
    this.root.position.set(paperSpot.x - 0.841 + t * 0.132, 0.625 + t * 0.382, z);
    const phase = smooth(0, 1, this.turn);
    this.hinge.rotation.y = Math.PI * phase;
    // A flexible sheet. Each strip pivots at the preceding one so even
    // the outside corner keeps its paper length during a fast turn.
    const curl = reduced ? 0 : Math.sin(PI * phase) * 0.84 + Math.sin(PI * t) * 0.31;
    if (Math.abs(curl - this.bend) > 0.00001 || (!curl && this.bend)) {
      this.bend = curl;
      const p = this.ink.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const u = this.resting.getX(i),
          v = this.resting.getY(i);
        const roll = (curl * (1 + v * 0.94)) / 0.18;
        p.setXYZ(
          i,
          roll > 0.0001 ? Math.sin(roll * u) / roll : u,
          v,
          roll > 0.0001 ? (1 - Math.cos(roll * u)) / roll : 0,
        );
      }
      // Fixed maximum radius, common to both faces even during a curl.
      this.ink.geometry.boundingSphere ??= new T.Sphere(new T.Vector3(), 0.323);
      p.needsUpdate = true;
    }
  }
  frame(cam: T.Vector3, aim: T.Vector3, aspect: number) {
    const side = aspect >= 1.04;
    // A paper shelf beside a compact desk, or directly above it in
    // portrait. The vertical gap leaves room to tap the last line.
    const w = innerWidth,
      h = innerHeight;
    const desk = side ? Math.min(w * 0.447, 438) : Math.min(h * (h <= 555 ? 0.52 : 0.445), 322);
    const gap = Math.max(12, Math.min(28, w * 0.017));
    const freeW = side ? w - desk - gap * 3 : w - gap * 2;
    const freeH = side ? h - gap * 2 : h - desk - gap * 3;
    const pixels = Math.max(111, Math.min(freeW / 0.75, freeH, h * 0.884));
    const height = (0.48 * h) / pixels;
    const dx = side ? ((desk + gap) * height) / (2 * h) : 0;
    const dy = side ? 0 : (-(desk + gap) * height) / (2 * h);
    const sn = Math.sin(tilt),
      cs = Math.cos(tilt);
    aim.copy(this.root.position);
    aim.x -= cs * dy;
    aim.y += sn * dy;
    aim.z -= dx;
    cam.copy(aim);
    cam.x += sn * 0.83;
    cam.y += cs * 0.83;
    return (2 * Math.atan(height / 1.66) * 180) / Math.PI;
  }
}
