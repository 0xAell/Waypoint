import * as T from 'three';
import { Builder, enamel } from '../core/builder';
import { dressPanel, veneer } from './cabFinish';
import { ease, plate } from '../core/joinery';
import { Instruments } from './instruments';
import { pedalBox } from './treadles';
import { cabinet } from './cabinet';
import { stock, paperStock } from './stock';
import { pack } from './packing';

const black = '#19242a',
  blue = '#2b3738',
  walnut = '#5f3b31',
  hide = '#482329',
  light = '#805144',
  brass = '#b19060',
  trim = '#947a5b',
  silver = '#838689',
  navy = '#283b3b';
const ax: [number, number, number] = [1.571, 0, 0];

export const pilot = { x: -0.712, z: -4.207 };
export const roofEye = { x: pilot.x + 0.006, y: 1.843, z: pilot.z + 0.004 };

function chair(b: Builder, s: Builder) {
  // Rails, suspension and a split cushion. Leave a hand's width between
  // the wheel at full lock and the front of the cushion.
  for (const d of [-1, 1]) {
    b.box(0.049, 0.039, 0.534, black, [d * 0.172, 0.033, 0.016]);
    for (const n of [-1, 1]) s.cyl(0.015, 0.018, 0.021, trim, [d * 0.172, 0.049, 0.012 + n * 0.236], undefined, 6);
  }
  s.cyl(0.159, 0.214, 0.059, black, [0, 0.072, 0.018], undefined, 16);
  for (let i = 0; i < 6; i++)
    b.cyl(0.125, 0.147, 0.042, i % 2 ? '#333338' : '#292c30', [0, 0.118 + 0.042 * i, 0.017], undefined, 18);
  b.box(0.478, 0.065, 0.457, black, [0, 0.369, 0.013]);
  ease(b, 0.518, 0.121, 0.489, 0.054, hide, [0, 0.442, -0.009]);
  ease(b, 0.424, 0.105, 0.423, 0.047, '#5c3432', [0, 0.455, -0.041]);
  for (let i = 0; i < 5; i++) b.box(0.338, 0.002, 0.006, hide, [0, 0.508, 0.112 - i * 0.074]);
  for (const d of [-1, 1]) {
    ease(b, 0.056, 0.109, 0.448, 0.027, '#52282c', [d * 0.229, 0.473, -0.004]);
    s.cyl(0.019, 0.021, 0.086, silver, [d * 0.178, 0.412, 0.239]);
    s.cyl(0.022, 0.024, 0.273, trim, [d * 0.222, 0.518, 0.212], [0.137, 0, 0]);
    b.cyl(0.004, 0.004, 0.426, light, [d * 0.198, 0.51, -0.013], ax, 7);
  }
  const board = new Builder();
  const recline = 0.118;
  plate(board, 0.484, 0.632, 0.106, 0.113, '#31272b', [0, 0.807, 0.245], [recline, 0, 0], 0.013);
  plate(board, 0.451, 0.592, 0.124, 0.095, hide, [0, 0.824, 0.215], [recline, 0, 0], 0.011);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.058;
    plate(
      b,
      0.063,
      0.509,
      0.054,
      0.031,
      i === 0 || i === 5 ? '#4a2929' : '#633532',
      [x, 0.824, 0.161],
      [recline, 0, 0],
      0.007,
    );
  }
  for (const d of [-1, 1]) {
    b.cyl(0.004, 0.005, 0.465, light, [d * 0.168, 0.823, 0.132], [recline, 0, 0], 7);
    s.cyl(0.011, 0.01, 0.22, silver, [d * 0.112, 1.125, 0.283], [recline, 0, 0]);
    s.cyl(0.016, 0.018, 0.043, black, [d * 0.112, 1.121, 0.274], [recline, 0, 0]);
  }
  plate(b, 0.344, 0.191, 0.121, 0.059, hide, [0, 1.271, 0.296], undefined, 0.014);
  plate(b, 0.321, 0.172, 0.059, 0.053, '#532e2c', [0, 1.265, 0.249], undefined, 0.009);
  b.merge(board);
  // The back is more prominent than the seat in the opening.
  plate(b, 0.383, 0.202, 0.027, 0.027, '#29272a', [0, 0.791, 0.308], [recline, 0, 0]);
  b.box(0.316, 0.177, 0.011, '#916344', [0, 0.835, 0.323], [recline, 0, 0]);
  b.box(0.249, 0.157, 0.004, '#d1ad72', [-0.02, 0.866, 0.331], [0.128, 0, 0.053]);
  b.box(0.294, 0.021, 0.005, navy, [0, 0.901, 0.336], [recline, 0, 0]);
  plate(b, 0.378, 0.123, 0.027, 0.023, hide, [0, 0.762, 0.332], [recline, 0, 0]);
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 18; i++) {
      const x = -0.156 + i * 0.018;
      b.box(0.01, 0.0017, 0.002, '#aa7544', [x, row ? 0.714 : 0.809, row ? 0.342 : 0.352], [recline, 0, 0]);
    }
}
function dash(b: Builder, s: Builder, lip: number) {
  const centre = lip * 0.5 - 0.14;
  const span = 0.277 + lip;
  // Front bulkhead and heaters. Both sit underneath the windscreen.
  b.box(span, 0.689, 0.155, navy, [centre, 0.345, -1.038]);
  b.box(span, 0.09, 0.324, black, [centre, 0.691, -0.959]);
  ease(b, span, 0.101, 0.36, 0.027, blue, [centre, 0.777, -0.96]);
  // Continuous walnut cap with a darkened front arris and an exposed
  // nickel edge. The pad and ticket stock retain their original heights.
  ease(b, span, 0.031, 0.371, 0.014, walnut, [centre, 0.83, -0.96], undefined, 2);
  b.box(span - .03, .004, .003, '#39211d', [centre, .822, -.775]);
  s.box(span - .035, .002, .002, trim, [centre, .8245, -.774]);
  for (const d of [-1, 1]) {
    // Slim crush beads at the junction with the two end stops.
    b.box(.003, .0005, .32, '#382621', [centre + d * (span * .5 - .036), .84542, -.96]);
  }
  b.box(span, 0.019, 0.008, '#573830', [centre, 0.734, -0.775]);
  s.box(span, 0.006, 0.008, brass, [centre, 0.745, -0.773]);
  for (let n = 0; n < 12; n++) b.box(0.33, 0.011, 0.008, black, [0.515, 0.271 + n * 0.017, -0.958]);
  // Heating vents and pedal box below the instrument panel.
  for (const d of [-1, 1]) {
    for (let n = 0; n < 7; n++) b.box(0.104, 0.016, 0.009, black, [d * 0.204, 0.529 + n * 0.019, -0.959]);
  }
  pedalBox(b, s);
  cabinet(b, s);
}
let shared: [T.BufferGeometry, T.BufferGeometry, T.Mesh] | undefined;
/** One fixture, fitted to the real road chassis and the long interior.
 * The chair pivot is at zero. Access is from the driver's right. */
export function cockpit(urban=false) {
  const instruments = new Instruments(urban);
  const room = instruments.root;
  room.name = 'Driver station';
  if (!shared) {
    const b = new Builder(),
      s = new Builder();
    chair(b, s);
    dash(b, s, 0.914);
    shared = [dressPanel(pack(b.geometry()), 'walnut', [walnut, '#573830', '#70402b']), pack(s.geometry()), stock()];
  }
  const ordinary = new T.Mesh(shared[0], veneer());
  ordinary.receiveShadow = true;
  const paper = shared[2].clone();
  // Depot, historic saloon and city can coexist. Only the city copy is reprinted.
  if (urban) paper.material = paperStock(true);
  room.add(ordinary, new T.Mesh(shared[1], enamel), paper);
  return instruments;
}
