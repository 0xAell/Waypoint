import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, softenHeadlights } from '../core/builder';
import { Rng } from '../core/math';
import { STOPS } from '../world/route';

const tau = Math.PI * 2;
const paper = '#f9e6b7', green = '#104245', red = '#a43f26';
const width = 1024, height = 768;
const sheet = [8, 8, 640, 450] as const;
const ticket = (i: number) => [660, 8 + i * 230, 352, 220] as const;
const mug = [12, 476, 1000, 280] as const;
type Rect = readonly [number, number, number, number];
type Ink = CanvasRenderingContext2D;

function dot(g: Ink, x: number, y: number, r: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fill();
}

function letter(g: Ink, x: number, y: number, text: string, size: number, color: string,
  align: CanvasTextAlign = 'center', figures = false, span?: number) {
  g.font = '700 ' + size + (figures ? 'px "Overpass Mono", monospace' : 'px "Barlow Condensed", sans-serif');
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = color;
  if (span) g.fillText(text, x, y, span);
  else g.fillText(text, x, y);
}

function lineCard(g: Ink) {
  g.fillStyle = paper;
  g.fillRect(-6, -6, 652, 462);
  g.strokeStyle = '#ab8350';
  g.lineWidth = 3;
  g.strokeRect(15, 15, 610, 420);
  g.fillStyle = green;
  g.fillRect(23, 110, 594, 5);
  dot(g, 67, 68, 36, red);
  letter(g, 67, 69, '13', 54, paper);
  letter(g, 119, 73, 'WAYPOINT', 58, green, 'left', false, 190);
  letter(g, 607, 79, 'CENTRAL STATION LOOP', 31, green, 'right', false, 268);
  // Schematic bends and a wash of harbour blue. Use exactly the stop
  // names, order and numbers on the driver's route page.
  g.save();
  g.translate(179, 291);
  g.scale(.31, .31);
  g.fillStyle = '#a2c5bd';
  g.beginPath();
  g.moveTo(250, 63);
  g.bezierCurveTo(142, -76, -123, -114, -50, -290);
  g.lineTo(425, -320);
  g.lineTo(425, 63);
  g.fill();
  g.lineWidth = 16;
  g.lineJoin = 'round';
  g.strokeStyle = red;
  g.beginPath();
  STOPS.forEach(({ at: [x, y] }, i) => {
    if (i === 1) g.lineTo(x, STOPS[0].at[1]);
    if (i === 2) g.lineTo(STOPS[1].at[0], y);
    if (i === 4) g.lineTo(x, STOPS[3].at[1]);
    if (i === 5) g.lineTo(STOPS[4].at[0], y + 40);
    g.lineTo(x, y);
  });
  g.lineTo(-400, STOPS[0].at[1]);
  g.closePath();
  g.stroke();
  STOPS.forEach(({ at: [x, y] }, i) => {
    dot(g, x, y, 43, green);
    dot(g, x, y, 34, i ? paper : '#f2b24d');
    letter(g, x, y + 3, String(i || STOPS.length), 58, green);
  });
  g.restore();
  g.fillStyle = '#b99258';
  g.fillRect(331, 127, 2, 291);
  for (let i = 1; i <= STOPS.length; i++) {
    const y = 114 + 26.5 * i;
    if (!(i % 2)) {
      g.fillStyle = '#e8d29e';
      g.fillRect(341, y - 13, 272, 26);
    }
    letter(g, 369, y + 1, String(i).padStart(2, '0'), 20, red, 'center', true);
    letter(g, 400, y, STOPS[i % STOPS.length].name, 24, green, 'left', false, 206);
  }
  const shade = g.createLinearGradient(0, 0, 0, 65);
  shade.addColorStop(0, '#6b412f86');
  shade.addColorStop(1, '#6b412f00');
  g.fillStyle = shade;
  g.fillRect(201, 0, 238, 65);
}

function coupon(g: Ink, i: number, city=false) {
  const color = i ? green : '#843225';
  const stock = i ? paper : '#ffbf90';
  g.fillStyle = stock;
  g.fillRect(-6, -6, 364, 232);
  g.fillStyle = color;
  g.fillRect(0, 9, 352, 6);
  g.fillRect(0, 205, 352, 6);
  for (let k = 0; k < 14; k++) dot(g, 8, 19 + 14 * k, 3.4, '#856444');
  g.lineWidth = 4;
  g.strokeStyle = color;
  g.strokeRect(42, 30, 277, 159);
  g.fillRect(43, 30, 274, 46);
  letter(g, 180, 53, city?'MANHATTAN • LINE 13':'ALDERWICK TRANSIT', city?26:31, stock);
  letter(g, 88, 114, '13', 68, color);
  letter(g, 218, 112, 'SINGLE', 55, color);
  g.fillStyle = color;
  g.fillRect(134, 76, 3, 70);
  g.fillRect(43, 146, 274, 3);
  letter(g, 180, 169, i ? 'A  031497' : 'B  016852', 26, color, 'center', true);
}

function transfer(g: Ink) {
  g.fillStyle = '#fff0cd';
  g.fillRect(-7, -7, 1014, 294);
  g.fillStyle = green;
  for (const h of [21, 252]) g.fillRect(0, h, 1000, 6);
  const glaze = g.createLinearGradient(0, 0, 0, 280);
  glaze.addColorStop(0, '#94554048');
  glaze.addColorStop(.21, '#efcda500');
  glaze.addColorStop(.79, '#efcda500');
  glaze.addColorStop(1, '#84401b60');
  g.fillStyle = glaze;
  g.fillRect(0, 0, 1000, 280);
  for (const side of [-1, 1]) {
    g.save();
    g.translate(500, 141);
    g.scale(side, 1);
    for (let i = 0; i < 4; i++) {
      const x = 176 - 19 * i, y = 22 * i - 41;
      g.fillStyle = green;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 12, y + 15);
      g.lineTo(67, y + 15);
      g.lineTo(67, y);
      g.fill();
    }
    g.restore();
  }
  dot(g, 500, 140, 90, green);
  dot(g, 500, 140, 81, '#efd898');
  dot(g, 500, 140, 75, green);
  letter(g, 500, 144, '13', 120, '#fff3ca');
  const random = new Rng(846);
  for (let i = 0; i < 41; i++)
    dot(g, random.next() * 1000, (i % 2 ? 8 : 252) + random.next() * 16, 1 + 4 * random.next(), '#9a744a78');
}

export function paperStock(city=false) {
  const map = canvasTexture(width, height, g => {
    g.fillStyle = paper;
    g.fillRect(0, 0, width, height);
    const press = ([x, y]: Rect, image: (g: Ink) => void) => {
      g.save();
      g.translate(x, y);
      image(g);
      g.restore();
    };
    press(sheet, lineCard);
    for (let i = 0; i < 2; i++) press(ticket(i), g => coupon(g, i, city));
    press(mug, transfer);
    const random = new Rng(1313);
    g.fillStyle = '#6d351712';
    for (let n = 0; n < 2300; n++) g.fillRect(random.next() * width, random.next() * 466, 4, 2);
  });
  const surface = new T.MeshStandardMaterial({ map, roughness: .54 });
  softenHeadlights(surface);
  return surface;
}

export const board = { x: .421, z: -.951, w: .204, d: .144 };
export const cup = { x: .806, z: -.945, y: .898 };
export const roll = { x: .642, z: -.944, y: .876, h: .065, r: .05 };

/** The glazed transfer, two spools of coupons and the top leaf of
 * the duty book share one atlas and one draw in either cab. */
export function stock() {
  const pieces: T.BufferGeometry[] = [];
  const piece = (p: T.BufferGeometry, [x, y, w, h]: Rect) => {
    const uv = p.getAttribute('uv');
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (x + w * uv.getX(i)) / width, 1 - (y + h * (1 - uv.getY(i))) / height);
    pieces.push(p);
  };
  piece(new T.PlaneGeometry(board.w, board.d).rotateX(-tau / 4)
    .translate(board.x, .8702, board.z), sheet);
  for (let i = 0; i < 2; i++) {
    const y = roll.y + (i + .5) * roll.h;
    for (let n = -1; n <= 1; n++) {
      const start = -.5 + .32 * i + (n - .5) * tau / 3;
      piece(new T.CylinderGeometry(roll.r, roll.r, roll.h, 14, 1, true, start, tau / 3)
        .translate(roll.x, y, roll.z), ticket(i));
    }
  }
  piece(new T.CylinderGeometry(.053, .051, .088, 40, 1, true, -.56 - tau / 2)
    .translate(cup.x, cup.y + .053, cup.z), mug);
  const geometry = mergeGeometries(pieces);
  for (const p of pieces) p.dispose();
  const mesh = new T.Mesh(geometry, paperStock());
  mesh.name = 'Line card, ticket stock and mug';
  mesh.receiveShadow = true;
  return mesh;
}
