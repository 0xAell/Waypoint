import * as T from 'three';
import { canvasTexture } from '../core/builder';
import type { Placement } from './cloth';
import { paintWaypoint, waypoint } from './waypoint';

type Pen = CanvasRenderingContext2D;
const { ivory, gold, navy, bottle } = waypoint;
const park = '#06684e', mile = '#1b5383', through = '#be4627';
const paper = '#f8e8c4';

// A little cut-paper panorama. West is up on the strip map, so the Plaza
// is on the left and the Fifth Avenue bus runs from right to left.
function avenue(c: Pen) {
  function rect(x: number, y: number, w: number, h: number, ink: string) {
    c.fillStyle = ink;
    c.fillRect(x, y, w, h);
  }
  function disc(x: number, y: number, r: number, ink: string) {
    c.fillStyle = ink;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  }
  function shape(ink: string, ...xy: number[]) {
    c.beginPath();
    c.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    c.fillStyle = ink;
    c.fill();
  }
  const teal = '#285f59', jade = '#639780', copper = '#dc7b46';
  const dusk = c.createLinearGradient(0, 16, 0, 202);
  dusk.addColorStop(0, navy);
  dusk.addColorStop(.55, '#16444c');
  dusk.addColorStop(1, '#719986');
  c.fillStyle = dusk;
  c.fillRect(16, 16, 864, 186);
  disc(597, 96, 49, gold);
  disc(597, 96, 43, ivory);
  for (const [x, y] of [[405, 49], [480, 73], [544, 43], [691, 99], [813, 98]]) {
    shape(gold, x, y - 9, x + 2, y - 2, x + 8, y, x + 2, y + 2, x, y + 9, x - 2, y + 2, x - 8, y, x - 2, y - 2);
  }
  // Upper East Side roofline, water tanks, and a few windows still lit.
  for (let i = 0; i < 27; i++) {
    const x = 16 + 32 * i, y = 112 + i * 23 % 43;
    rect(x, y, 32, 202 - y, teal);
    rect(x + 5, y - 5, 20, 6, teal);
    if (i % 6 === 1) {
      rect(x + 8, y - 24, 16, 20, teal);
      shape(teal, x + 5, y - 24, x + 16, y - 33, x + 27, y - 24);
    }
    for (let j = 0; j < 3; j++)
      rect(x + 4 + j * 9, y + 8 + 11 * ((i + j) % 2), 4, 6, (i + j) % 5 ? jade : gold);
  }
  // Mansards and flags above Grand Army Plaza.
  rect(32, 142, 83, 60, gold);
  for (const x of [35, 59, 91]) {
    const y = x === 59 ? 117 : 128;
    rect(x, y + 16, 21, 64, paper);
    shape(navy, x - 3, y + 16, x + 3, y, x + 18, y, x + 24, y + 16);
    for (let j = 0; j < 4; j++) rect(x + 6, y + 21 + 11 * j, 8, 7, copper);
  }
  rect(68, 100, 2, 18, paper);
  shape(copper, 70, 100, 91, 105, 70, 111);
  // Park wall and the low Frick mansion.
  rect(236, 157, 104, 45, gold);
  rect(241, 149, 94, 8, through);
  rect(263, 143, 50, 47, paper);
  for (let x = 243; x < 336; x += 12) rect(x, 165, 6, 24, teal);
  // The three entrance arches, paired columns and broad steps of the Met.
  rect(464, 150, 159, 46, copper);
  rect(485, 135, 117, 54, gold);
  rect(480, 130, 127, 8, ivory);
  for (const x of [505, 544, 583]) {
    disc(x, 158, 11, navy);
    rect(x - 11, 158, 22, 33, navy);
    for (const dx of [-18, 14]) rect(x + dx, 141, 5, 49, ivory);
    rect(x - 12, 120, 24, 10, gold);
  }
  for (let i = 0; i < 3; i++) rect(488 - 8 * i, 187 + 5 * i, 111 + 16 * i, 4, ivory);
  // The Guggenheim's ascending ribbon.
  rect(711, 122, 36, 78, copper);
  rect(657, 167, 74, 35, paper);
  for (let i = 0; i < 4; i++) {
    const x = 652 - i * 5, y = 170 - i * 13;
    shape(ivory, x, y, 1386 - x, y - 7, 1382 - x, y + 3, x + 6, y + 10);
  }
  for (const [x, r] of [[31, 14], [128, 18], [176, 34], [218, 27], [354, 21], [398, 37], [445, 30],
    [466, 15], [624, 20], [750, 23], [795, 36], [837, 28], [865, 14]]) {
    const y = 188 - r;
    rect(x - 3, y, 6, 202 - y, navy);
    disc(x, y - 4, r, jade);
    disc(x - 1, y, r, bottle);
    disc(x - r * .4, y + r * .5, r * .59, navy);
  }
  rect(16, 196, 864, 6, navy);
}

function imprint(c: Pen, tucked=true) {
  c.fillStyle = paper;
  c.fillRect(0, 0, 896, 672);
  avenue(c);
  function label(value: string, x: number, y: number, size: number, colour: string, width: number,
    align: CanvasTextAlign = 'center', weight = 700) {
    c.fillStyle = colour;
    c.textAlign = align;
    c.font = `${weight} ${size}px "Barlow Condensed",sans-serif`;
    c.fillText(value, x, y, width);
  }
  label('MANHATTAN', 35, 90, 76, ivory, 354, 'left', 800);
  label('WAYPOINT', 775, 68, 35, gold, 120, 'right');
  c.fillStyle = through;
  c.fillRect(790, 16, 70, 68);
  label('13', 825, 69, 54, ivory, 58);
  const loop = (x: number, y: number, w: number, h: number, radius: number, ink: string) => {
    c.strokeStyle = ink;
    c.lineWidth = 11;
    c.beginPath();
    c.roundRect(x, y, w, h, radius);
    c.stroke();
  };
  // The long run continues across 79th Street. Both shorter loops turn.
  loop(36, 258, 824, 140, 43, through);
  loop(54, 276, 416, 104, 25, park);
  loop(488, 276, 354, 104, 25, mile);
  for (const [name, x] of [['Plaza', 74], ['Zoo', 169], ['Frick', 288], ['The Met', 544], ['Guggenheim', 693]] as const) {
    label(name, x, 239, 33, navy, name === 'Guggenheim' ? 178 : 92);
    c.strokeStyle = navy;
    c.lineWidth = 4;
    c.fillStyle = ivory;
    c.beginPath();
    c.roundRect(x - 8, 250, 16, 34, 8);
    c.fill();
    c.stroke();
  }
  for (const [x, n] of [[111, 59], [479, 79], [789, 96]]) {
    c.fillStyle = paper;
    c.fillRect(x - 43, 297, 86, 62);
    label(n + ' ST', x, 340, 36, navy, 78);
  }
  for (const [x, top, bottom, offset] of [[292, 'Fifth Avenue', 'Madison Avenue', 131],
    [632, 'Downtown', 'Uptown', 95]] as const) {
    label(top, x + 15, 321, 35, navy, 2 * offset - 58);
    label(bottom, x - 15, 364, 35, navy, 2 * offset - 58);
    for (const d of [-1, 1]) {
      const tip = x + d * offset, y = 331 + d * 21;
      c.fillStyle = bottle;
      c.fillRect(tip - d * 35, y - 3, d * 20, 6);
      c.beginPath();
      c.moveTo(tip, y);
      c.lineTo(tip - d * 18, y - 11);
      c.lineTo(tip - d * 18, y + 11);
      c.fill();
    }
  }
  for (const [x, code, name, ink] of [[37, '13P', 'Park & Plaza', park], [326, '13L', 'The long run', through],
    [611, '13M', 'Museum Mile', mile]] as const) {
    c.fillStyle = ink;
    c.beginPath();
    c.roundRect(x, 423, 75, 56, 7);
    c.fill();
    label(code, x + 37, 465, 42, ivory, 64);
    label(name, x + 87, 463, 37, navy, 172, 'left');
  }

  // Two destinations that don't appear on any street sign.
  c.fillStyle = navy;
  c.fillRect(16, 502, 864, 107);
  c.fillStyle = gold;
  c.fillRect(16, 502, 864, 4);
  label('ROW 12', 41, 542, 27, gold, 205, 'left');
  label('The Long Aisle', 40, 586, 43, ivory, 338, 'left');
  label('89 PLACES', 854, 542, 27, gold, 205, 'right');
  label('Songs Between Stops', 855, 586, 43, ivory, 338, 'right');
  paintWaypoint(c, 394, 524, 108);

  // Ink wear along the actual centre fold and shadow inside the leather lip.
  const fold = c.createLinearGradient(429, 0, 467, 0);
  fold.addColorStop(0, '#421f1200');
  fold.addColorStop(.46, '#421f1226');
  fold.addColorStop(.5, '#fff6d860');
  fold.addColorStop(1, '#fff6d800');
  c.fillStyle = fold;
  c.fillRect(429, 0, 38, 672);
  if(!tucked){
    label('Turn over for transfers   →', 448, 650, 31, bottle, 430);
    return;
  }
  const sill = c.createLinearGradient(0, 591, 0, 651);
  sill.addColorStop(0, '#381a1000');
  sill.addColorStop(1, '#381a10b8');
  c.fillStyle = sill;
  c.fillRect(0, 591, 896, 81);
}

export function unfolded(c:Pen) {imprint(c,false);}

let print: T.MeshLambertMaterial | undefined;

/** Four folded guides tucked into the existing .306 m pockets. The bottom
 * of each sheet is inside the lip. The spine rises just above the inset,
 * always behind the outer edge of the lip, out of the next rider's lap. */
export function routeCards(parent: T.Group, seats: Placement[], bench: readonly number[]) {
  const p: number[] = [], uv: number[] = [], index: number[] = [];
  const pockets: {center:T.Vector3;begin:number;end:number}[] = [];
  const cols = [0, .019, .25, .49, .5, .51, .75, .981, 1];
  const rows = [0, .25, .6, .976, 1];
  for (const [row, side, shift, slant] of [[1, -1, -.004, .005], [3, -1, .003, -.003],
    [5, 1, -.002, -.005], [9, -1, .005, .002]]) {
    const window = row === 3 || row === 5;
    const seat = seats.find(s => s.z === bench[row] && s.x * side > 0 && (Math.abs(s.x) > .7) === window);
    if (!seat) continue;
    const start = p.length / 3;
    const begin=index.length;
    for (const v of rows) {
      // The pocket pushes the bottom out. Above it the paper relaxes
      // back against the varnished seat, stiffer at the centre fold.
      const bow = Math.max(0, (v - .25) / .75);
      for (const u of cols) {
        const k = p.length / 3;
        const edge = u === 0 || u === 1;
        const x = (u - .5) * .274 + shift - v * slant * .75;
        const h = .789 + .2055 * v + (u - .5) * slant - (v === 1 && edge ? .004 : 0);
        const spine = .5 - Math.abs(u - .5);
        const z = .306 + (h - .8) * .068 + (.002 + v * .007) * spine - .0186 * bow * bow;
        p.push(seat.x + x, seat.y + h, seat.z + z);
        uv.push(u, v);
        if (u && v) {
          const a = k - cols.length - 1;
          index.push(a, a + 1, k, a, k, k - 1);
        }
      }
    }
    // A separate edge, 1.6 mm deep, catches the light from the aisle.
    // Its UVs use the unprinted margin and the shadow just inside the lip.
    const left = rows.map((_, i) => start + i * cols.length);
    const top = cols.map((_, i) => left[left.length - 1] + i);
    const right = left.map(i => i + cols.length - 1).reverse();
    const rim = [...left.slice(0, -1), ...top, ...right.slice(1)];
    rim.forEach((face, i) => {
      const j = 3 * face, k = p.length / 3;
      p.push(p[j], p[j + 1], p[j + 2], p[j], p[j + 1], p[j + 2] - .0016);
      uv.push(.01, .1, .01, .06);
      if (i) index.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
    });
    pockets.push({center:new T.Vector3(seat.x+shift,seat.y+.89175,seat.z+.311),begin,end:index.length});
  }
  if (!p.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  print ??= new T.MeshLambertMaterial({ map: canvasTexture(896, 672, g=>imprint(g)) });
  const guides = new T.Mesh(g, print);
  guides.name = 'Manhattan pocket guides';
  guides.receiveShadow = true;
  parent.add(guides);
  return {guides,pockets};
}
