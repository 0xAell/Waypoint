import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, canvasTexture, glow, matte } from '../core/builder';
import type { Box } from './colliders';
import { grain, masonry, nearby, rail, roundHead, wash } from './craft';

const stone = '#d5b997';
const shade = '#99785c';
const iron = '#2c3c3d';
const deep = '#182428';
const brass = '#d4a456';
const copper = '#407068';
const pi = Math.PI;

function plaque() {
  const print = canvasTexture(768, 174, (g, w, h) => {
    g.fillStyle = '#263736';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c59f63';
    g.lineWidth = 5;
    g.strokeRect(11, 11, w - 22, h - 22);
    g.textAlign = 'center';
    g.fillStyle = '#ffd78e';
    g.letterSpacing = '6px';
    g.font = '700 88px "Barlow Condensed"';
    g.fillText('CLOCKTOWER', w / 2, 103);
    g.font = '700 41px "Barlow Condensed"';
    g.fillText('SQUARE', w / 2, 146);
    for (const x of [105, w - 225]) g.fillRect(x, 129, 120, 3);
    wash(g, w / 2, -65, 396, 204, '#ffcf7219');
    grain(g, 9, 4702);
  });
  const board = new T.Mesh(new T.PlaneGeometry(2.2, .51), new T.MeshBasicMaterial({ map: print }));
  board.position.set(0, 5.13, 5.06);
  return board;
}

/** A glazed entrance to the stair. A single brass fan spans both leaves.
 * Keep the doors at the back of the reveal so that the piers read in profile. */
function entry(b: Builder, l: Builder) {
  b.extrude(roundHead(1.51, 2.43), .14, shade, [0, .54, 4.48]);
  b.extrude(roundHead(1.22, 2.43), .08, iron, [0, .54, 4.57]);
  l.extrude(roundHead(1.107, 1.69), .032, '#eaa35e', [0, 1.27, 4.653]);
  for (const side of [-1, 1]) {
    const x = side * .571;
    b.box(.275, 2.42, .46, stone, [side * 1.37, 1.77, 4.699]);
    b.box(.356, .183, .49, '#eee1bf', [side * 1.37, 2.934, 4.693]);
    b.box(.362, .333, .49, shade, [side * 1.37, .711, 4.693]);
    b.box(1.113, .89, .105, copper, [x, 1.005, 4.684]);
    b.box(.913, .633, .056, deep, [x, 1.025, 4.733]);
    b.box(.851, .55, .057, '#405854', [x, 1.025, 4.748]);
    b.box(.048, 1.56, .073, iron, [x, 2.145, 4.702]);
    b.box(.068, .39, .078, brass, [side * .18, 1.419, 4.78]);
    for (const h of [2.19, 2.578]) b.box(1.13, .053, .074, iron, [x, h, 4.699]);
    for (const sign of [-1, 1]) b.box(.093, 2.38, .09, iron, [x + sign * .541, 1.76, 4.703]);

    const j = side * 2.52;
    b.box(.259, .57, .131, iron, [j, 2.62, 4.519]);
    rail(b, [j, 2.45, 4.55], [j, 2.75, 4.871], .073, brass);
    b.cyl(.174, .202, .07, iron, [j, 2.668, 4.879], undefined, 8);
    l.cyl(.2, .156, .51, '#ffd493', [j, 2.95, 4.879], undefined, 8, 2.55);
    b.cyl(.076, .268, .17, '#346059', [j, 3.279, 4.879], undefined, 8);
    for (const dx of [-.174, .174]) b.box(.032, .532, .031, iron, [j + dx, 2.96, 4.936]);
  }
  b.box(2.31, .13, .103, iron, [0, 2.958, 4.722]);
  b.box(2.31, .045, .016, brass, [0, 2.96, 4.778]);
  for (let k = 0; k < 13; k++) {
    const a = (k + .5) * pi / 13;
    const key = k === 6;
    b.box(.304, key ? .545 : .332, key ? .366 : .288, key ? '#e6cc91' : k % 2 ? stone : '#c6a480',
      [Math.cos(a) * 1.374, 2.962 + Math.sin(a) * 1.374, 4.735], [0, 0, a - pi / 2]);
  }
  for (let k = 1; k < 8; k++) {
    const a = k * pi / 8;
    rail(b, [0, 2.974, 4.72], [Math.cos(a) * 1.116, 2.967 + Math.sin(a) * 1.116, 4.72], .039, iron);
  }
  b.add(new T.TorusGeometry(.433, .042, 4, 14, pi), brass, [0, 2.984, 4.746]);
}

/** The square shaft is independent of the figures and aircraft above it.
 * Clock dials share one draw and the same time texture as Central. */
export function clocktower(plot: Box, clock: T.Material, bricks: T.Material) {
  const place = new T.Group();
  place.position.set(plot.x, 1.7, plot.z);
  place.rotation.y = plot.yaw;
  const main = new Builder(), fine = new Builder(), lit = new Builder(), brick = new Builder();
  const band = (y: number, w: number, h: number, c: string) => main.box(w, h, w, c, [0, y, 0]);
  main.box(12.9, .55, 13.82, '#7d7a71', [0, .011, 1.23]);
  main.box(10, .42, 10, shade, [0, .323, 0]);
  brick.box(9, 4.39, 9, '#ffffff', [0, 2.652, 0]);
  fine.box(3.7, .117, .42, '#baac91', [0, .313, 5.427]);
  fine.box(3.45, .205, .466, '#b3a08a', [0, .377, 5.036]);
  for (let j = 0; j < 19; j++) fine.box(.023, .012, 2.96, '#555957', [j * .656 - 5.9, .292, 6.514]);
  for (const side of [-1, 1]) {
    for (const dir of [-1, 1]) {
      const x = side * 4.04, z = dir * 4.04;
      main.box(1.12, 4.23, 1.12, stone, [x, 2.602, z]);
      main.box(1.311, .485, 1.311, shade, [x, .795, z]);
      for (let j = 0; j < 7; j++) fine.box(1.161, .056, 1.161, '#ab8d6e', [x, 1.34 + .456 * j, z]);
      const xx = side * 3.19, zz = dir * 3.19;
      main.box(.985, 21, .985, stone, [xx, 15.72, zz]);
      for (const y of [6.14, 12.018, 17.232, 22.446, 25.061]) {
        main.box(1.11, .26, 1.11, '#bea485', [xx, y, zz]);
      }
      main.box(.654, 6.64, .654, stone, [side * 3.462, 29.978, dir * 3.462]);
      rail(main, [side * 4.13, 33.963, dir * 4.13], [0, 44.92, 0], .16, '#769084');
    }
  }
  band(4.706, 9.27, .25, stone);
  band(5.07, 9.58, .58, '#c3a381');
  band(5.39, 9.98, .189, '#dcc09d');
  band(5.553, 10.03, .144, copper);
  band(5.842, 8.45, .451, shade);
  fine.box(2.39, .609, .28, brass, [0, 5.13, 4.915]);
  brick.box(7, 20.9, 7, '#ffffff', [0, 15.77, 0]);
  for (const y of [6.343, 11.954, 17.18, 22.39, 25.143]) band(y, 7.33, .194, shade);
  band(25.539, 7.93, .304, shade);
  band(26.035, 8.302, .676, stone);
  band(26.483, 8.641, .225, copper);
  band(26.642, 8.667, .104, brass);
  band(30, 7.4, 6.72, '#33514e');
  band(33.317, 8.21, .334, stone);
  band(33.57, 8.529, .214, brass);
  band(33.769, 8.902, .277, '#32564f');
  main.cone(5.9, 11, '#34504e', [0, 39.4, 0], [0, pi / 4, 0], 4);
  main.cyl(.076, .091, 3, brass, [0, 46, 0], undefined, 6);
  main.ball(.356, brass, [0, 45.16, 0], 1, 7);

  const face = new Builder(), trim = new Builder();
  const dials: T.BufferGeometry[] = [];
  for (const y of [8.89, 14.104, 19.318, 23.893]) {
    const last = y > 23;
    const h = last ? 1.41 : 2.535;
    const low = y - h * .5;
    face.box(3.52, .183, .313, stone, [0, low - .104, 3.58]);
    for (const x of [-.75, .75]) {
      face.extrude(roundHead(.666, h - .561), .136, '#c9a474', [x, low, 3.466], undefined, 0, 5);
      face.extrude(roundHead(.521, h - .595), .11, deep, [x, low, 3.515], undefined, 0, 5);
      trim.box(.051, h - .41, .065, iron, [x, low + (h - .41) * .5, 3.684]);
      trim.box(.91, .074, .091, iron, [x, low + h - .591, 3.674]);
      if (!last) trim.box(.91, .047, .074, iron, [x, low + .92, 3.681]);
    }
  }
  face.add(new T.TorusGeometry(2.731, .122, 5, 36), brass, [0, 30, 3.709]);
  face.add(new T.TorusGeometry(2.913, .079, 4, 34), '#718678', [0, 30, 3.727]);
  for (const side of [-1, 1]) {
    for (const y of [27.53, 32.47]) face.box(.478, .478, .158, brass, [side * 2.492, y, 3.692], [0, 0, pi / 4]);
    for (let j = 0; j < 6; j++) trim.box(.392, .362, .329, '#e4be8f', [side * (j * .598 + .32), 25.835, 4.076]);
  }

  for (let k = 0; k < 4; k++) {
    const a = k * pi / 2;
    main.merge(face, [0, 0, 0], a);
    fine.merge(trim, [0, 0, 0], a);
    const panes = new Builder();
    for (const y of [8.89, 14.104, 19.318, 23.893]) {
      const h = y > 23 ? 1.41 : 2.535;
      for (const x of [-.75, .75]) {
        const awake = k === 0 || (k + (x > 0 ? 1 : 0) + Math.round(y)) % 4 !== 1;
        panes.extrude(roundHead(.44, h - .61), .027, awake ? '#ffbf72' : '#475661', [x, y - h * .5, 3.633], undefined, 0, 5);
      }
    }
    lit.merge(panes, [0, 0, 0], a);
    const dial = new T.CircleGeometry(2.701, 56);
    dial.translate(0, 30, 3.777);
    dial.rotateY(a);
    dials.push(dial);
  }
  entry(fine, lit);
  const close = fine.mesh(matte, false);
  close.receiveShadow = true;
  place.add(masonry(brick, bricks), main.mesh(matte), lit.mesh(glow, false), new T.Mesh(mergeGeometries(dials), clock));
  place.add(nearby(141, close, plaque()));
  dials.forEach(g => g.dispose());
  return place;
}
