import * as T from 'three';
import { Builder, canvasTexture, glow, matte } from '../core/builder';
import { Rng } from '../core/math';
import type { Box } from './colliders';
import { amberBounce, grain, masonry, nearby, rail, wash } from './craft';

const steel = '#263c41', verdigris = '#356363', iron = '#22282c';
const brass = '#c58e4c', sand = '#bca681', slate = '#35474b';
const pi = Math.PI;
const quay=1.7, deck=.379, slab=.337;
export const warehouseFloor = quay + deck + slab / 2;

function hoarding() {
  const map = canvasTexture(2048, 144, (g, w, h) => {
    const coat = g.createLinearGradient(0, 0, 0, h);
    coat.addColorStop(0, '#142935');
    coat.addColorStop(.31, '#30525a');
    coat.addColorStop(1, '#18323c');
    g.fillStyle = coat;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9a257';
    g.lineWidth = 4;
    g.strokeRect(9, 8, w - 18, h - 16);
    for (const x of [49, w - 49]) {
      g.fillStyle = '#dba861';
      g.beginPath();
      g.arc(x, h / 2, 13, 0, 7);
      g.fill();
      g.fillStyle = '#21393c';
      g.fillRect(x - 6, h / 2 - 2, 12, 4);
    }
    g.letterSpacing = '9px';
    g.font = '800 101px "Barlow Condensed"';
    g.textAlign = 'center';
    g.fillStyle = '#fbdc9d';
    g.fillText('DAVY JONES LOCKERS   ·   24H STORAGE', w / 2, 107, w - 216);
    for (const x of [268, 1024, w - 268]) wash(g, x, 1, 397, 183, '#ffd07839');
    grain(g, 11, 613);
  });
  const sign = new T.Mesh(new T.PlaneGeometry(17, 1.1), new T.MeshBasicMaterial({ map }));
  sign.position.set(0, 6.43, 8.513);
  return sign;
}

function portSeal() {
  const map = canvasTexture(512, 512, (g, w, h) => {
    g.translate(w / 2, h / 2);
    const stock = '#dbc095', line = '#17313d';
    function rim(r: number, ink: string) {
      g.fillStyle = ink;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.fill();
    }
    rim(255, line); rim(242, stock); rim(234, line); rim(221, stock); rim(213, '#2b4651');
    g.strokeStyle = stock;
    g.lineWidth = 16;
    g.beginPath();
    g.arc(0, -54, 24, 0, 7);
    g.stroke();
    g.stroke(new Path2D('M0 -31L0 115M-62 -13L62 -13M-97 53 Q0 162 97 53'));
    g.fillStyle = stock;
    g.fill(new Path2D('M-100 62L-116 22L-71 43M100 62L116 22L71 43M-12 109L0 134L12 109'));
    g.textAlign = 'center';
    g.font = '800 47px "Barlow Condensed"';
    g.letterSpacing = '5px';
    g.fillText('ALDERWICK', 0, -108, 262);
    g.font = '600 35px "Barlow Condensed"';
    g.fillText('HARBOUR', 0, 172, 215);
    grain(g, 18, 835);
  });
  const roundel = new T.Mesh(new T.CircleGeometry(2.185, 42), new T.MeshBasicMaterial({ map }));
  roundel.material.color.setScalar(.46);
  roundel.rotation.y = pi / 2;
  roundel.position.set(14.442, 6.63, 0);
  return roundel;
}

function upperWindow(b: Builder, l: Builder, x: number, y: number, z: number, awake: boolean) {
  b.box(2.912, 1.077, .116, sand, [x, y, z]);
  b.box(2.782, .908, .133, steel, [x, y, z + .037]);
  l.box(2.626, .774, .036, awake ? '#ffbd6f' : '#243849', [x, y, z + .12], undefined, awake ? 1.05 : .74);
  for (let k = -2; k <= 2; k++) b.box(.044, .826, .049, steel, [x + k * .443, y, z + .141]);
  b.box(2.7, .047, .043, steel, [x, y + .098, z + .149]);
  b.box(3.064, .099, .221, '#d4b98d', [x, y - .509, z + .071]);
}

function doors(b: Builder, u: Builder, x: number, paint: string) {
  for (const side of [-1, 1]) {
    const center = x + side * .872;
    b.box(1.704, 3.973, .113, paint, [center, 2.377, 8.106]);
    for (let j = 0; j < 7; j++) {
      const ink = new T.Color(paint).multiplyScalar([.92, .81, 1.08][j % 3]);
      u.box(.22, 3.716, .04, ink, [center + (j - 3) * .239, 2.37, 8.165]);
    }
    for (const y of [.636, 2.188, 4.025]) {
      u.box(1.613, .138, .114, '#42706b', [center, y, 8.195]);
      u.box(.51, .073, .069, iron, [center + side * .564, y, 8.25]);
    }
    for (const h of [.714, 2.263]) {
      rail(u, [center + side * .716, h, 8.199], [center - side * .716, h + 1.372, 8.199], .136, paint);
    }
    u.box(.09, 3.605, .086, iron, [center + side * .81, 2.363, 8.174]);
    u.box(.088, .311, .133, brass, [center - side * .706, 1.806, 8.218]);
  }
  u.box(.482, .149, .105, iron, [x, 1.52, 8.263]);
  u.box(.138, .177, .091, brass, [x, 1.448, 8.341]);
}

function storeRoom(b: Builder, l: Builder) {
  const rng = new Rng(8613);
  b.box(3.5, .46, 5.65, '#7b6552', [0, .231, 5.472]);
  b.box(3.46, 3.9, .185, '#462d25', [0, 2.391, 2.785]);
  const carton = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    b.box(w, h, d, rng.pick(['#d5985c', '#b68553', '#a87140', '#deae71']), [x, y + h * .5, z]);
    b.box(.095, h + .007, d + .01, '#edc796', [x, y + h * .5, z]);
    b.box(w * .23, .115, .012, '#f8e1b9', [x + w * .24, y + h * .717, z + d * .5 + .008]);
  };
  for (const x of [-1.49, -.519, .519, 1.49]) b.box(.073, 3.19, .093, iron, [x, 2.029, 3.907]);
  for (let row = 0; row < 4; row++) {
    const h = .57 + .731 * row;
    b.box(3.143, .085, .983, '#355759', [0, h, 3.49]);
    for (const dx of [-1, 0, 1]) carton(dx, h + .046, 3.519, .84, rng.range(.35, .62), .73);
  }
  for (const x of [-1.18, .99]) {
    const n = x < 0 ? 2 : 3;
    for (let j = 0; j < n; j++) carton(x + rng.range(-.064, .064), .461 + j * .579, x < 0 ? 6.68 : 5.768, .84, .575, .778);
  }
  for (let i = 0; i < 7; i++) b.box(3.5, .178, .15, i % 2 === 0 ? verdigris : '#3f716f', [0, 4.323 - i * .184, 8.112]);
  b.box(3.508, .103, .185, steel, [0, 3.1, 8.12]);
  b.box(1.802, .091, .333, steel, [0, 3.694, 5.82]);
  l.box(1.705, .066, .235, '#ffdc99', [0, 3.621, 5.82], undefined, 2);
  for (const x of [-.616, .616]) b.box(.037, .824, .038, iron, [x, 4.078, 5.82]);
}

export function warehouse(plot: Box, bricks: T.Material) {
  const place = new T.Group();
  place.position.set(plot.x, quay, plot.z);
  place.rotation.y = plot.yaw;
  const walls = new Builder(), b = new Builder(), u = new Builder(), room = new Builder(), l = new Builder();
  // The centre bay is a real recess with the rolling shutter half raised.
  walls.box(28, 7, 10.695, '#ffffff', [0, 3.5, -2.653]);
  walls.box(3.438, 2.61, 5.307, '#ffffff', [0, 5.695, 5.347]);
  for (const side of [-1, 1]) walls.box(12.281, 7, 5.307, '#ffffff', [side * 7.861, 3.5, 5.347]);
  b.box(28.331, .436, 16.757, '#827161', [0, .149, .134]);
  b.box(28.142, slab, 16.429, '#735b47', [0, deck, .062]);
  b.cyl(2.24, 2.24, .461, '#ae8356', [14.203, 6.63, 0], [0, 0, -pi / 2], 36);
  const roof = new T.Shape();
  roof.moveTo(-8.469, 0);
  roof.lineTo(8.469, 0);
  roof.lineTo(0, 4.122);
  b.extrude(roof, 28.684, slate, [-14.342, 7, 0], [0, pi / 2, 0]);
  b.box(28.795, .158, .334, '#737e7d', [0, 11.127, 0]);
  for (const side of [-1, 1]) {
    const end = new Builder(), panels = new Builder();
    for (const x of [-5.154, 5.154]) {
      for (const h of [2.671, 5.166]) upperWindow(end, panels, x, h, 14.048, side * x > 0 || h > 4);
    }
    for (const x of [-7.768, -2.65, 2.65, 7.768]) end.box(.576, 6.651, .31, '#905641', [x, 3.539, 14.108]);
    for (const x of [-8.234, 8.234]) rail(end, [x, 7.109, 14.384], [0, 11.106, 14.384], .147, sand);
    b.merge(end, [0, 0, 0], side * pi / 2);
    l.merge(panels, [0, 0, 0], side * pi / 2);
    b.box(28.744, .148, .189, steel, [0, 7.012, side * 8.405]);
    b.box(28.331, .086, .092, brass, [0, 6.873, side * 8.105]);
    b.cyl(.081, .083, 7.163, steel, [side * 13.482, 3.497, 8.287], undefined, 8);
    for (const x of [-9.65, -2.9, 3.16, 10.6]) {
      b.cyl(.212, .231, 1.362, '#687475', [x, 10.051, side * 3.16], undefined, 8);
      b.cyl(.106, .345, .234, '#829495', [x, 10.786, side * 3.16], undefined, 8);
    }
    for (let k = -7; k <= 7; k++) rail(u, [k * 1.908, 7.057, side * 8.433], [k * 1.908, 11.143, 0], .081, '#66777a');
  }

  for (let k = -2; k <= 2; k++) {
    const x = k * 5.2;
    if (k) doors(b, u, x, k % 2 ? '#356465' : '#335461');
    for (const side of [-1, 1]) {
      b.box(.151, 3.981, .23, steel, [x + side * 1.799, 2.368, 8.141]);
      u.box(.176, .458, .248, brass, [x + side * 1.799, .781, 8.149]);
    }
    b.box(4.202, .132, .283, iron, [x, 4.39, 8.173]);
    upperWindow(b, l, x, 5.193, 8.015, k !== 1);
  }
  for (let i = -3; i < 3; i++) {
    const x = (i + .5) * 5.2;
    b.box(.569, 6.509, .274, '#9d6048', [x, 3.58, 8.085]);
    b.box(.683, .309, .359, sand, [x, .685, 8.126]);
    b.box(.674, .218, .356, sand, [x, 5.721, 8.126]);
    rail(u, [x, 3.753, 8.23], [x, 4.006, 8.652], .064, iron);
    u.cyl(.077, .294, .213, steel, [x, 3.963, 8.615], undefined, 8);
    l.cyl(.132, .113, .198, '#ffd190', [x, 3.792, 8.615], undefined, 8, 2.23);
  }
  b.box(17.247, 1.178, .218, '#76583d', [0, 6.432, 8.387]);
  for (const x of [-6.236, 0, 6.236]) {
    rail(u, [x, 7.051, 8.289], [x, 7.259, 8.868], .076, steel);
    u.cyl(.137, .283, .177, steel, [x, 7.21, 8.875], undefined, 8);
    l.cyl(.176, .138, .092, '#ffd599', [x, 7.076, 8.875], undefined, 8, 1.94);
  }
  storeRoom(room, l);
  const close = u.mesh(matte, false);
  close.receiveShadow = true;
  place.add(masonry(walls, bricks), b.mesh(matte), l.mesh(glow, false), hoarding(), portSeal(),
    nearby(128, close, room.mesh(amberBounce(.291), false)));
  return place;
}
