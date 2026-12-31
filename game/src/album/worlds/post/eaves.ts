import { rod, wire } from '../forms';
import { tilt, type Pin, type World } from '../world';
import { pigment } from '../pigment';

const ecru = 0xf4e1b4,
  copper = 0xa66941,
  gilt = 0xe7aa65,
  frost = 0xe4f2ff,
  cord = 0x392f32;
const lamps = [0xffdc9e, 0xf9bd73, 0xffe1ae, 0xdf6640, 0xffcc88, 0xe5edc9, 0xee984f];

/** The line of light is supported by four cup hooks per bargeboard.
 * On the return the cord sags in two bays below the snow. Nothing flashes. */
export function decemberEaves(w: World, houses: Pin[], power: (w: World) => number) {
  const circuit = w.lens(power);
  w.piece(
    'December eaves',
    houses,
    (b, l) => {
      for (const sign of [-1, 1]) {
        // Copper cowl, milk glass and a lip that keeps water off the socket.
        const x = sign * 1.114,
          z = 3.756;
        b.box(0.148, 0.42, 0.104, copper, [x, 2.118, 3.484]);
        rod(b, [x, 2.209, 3.508], [x, 2.379, z], 0.036, copper, 5);
        b.cyl(0.061, 0.185, 0.163, cord, [x, 2.331, z], undefined, 6);
        b.cyl(0.194, 0.192, 0.026, gilt, [x, 2.243, z], undefined, 6);
        l.cyl(0.127, 0.096, 0.325, 0xffd39c, [x, 2.071, z], undefined, 6, 2.32);
        b.cyl(0.127, 0.031, 0.109, copper, [x, 1.865, z], undefined, 6);
        b.box(0.094, 2.68, 0.113, copper, [sign * 0.769, 1.755, 3.548]);
        b.box(0.056, 2.24, 0.02, gilt, [sign * 0.731, 1.665, 3.608]);
        b.box(1.681, 0.091, 0.242, frost, [sign * 2.44, 1.319, 3.553]);

        const x1 = sign * 4.36;
        b.box(0.174, 0.128, 7.72, copper, [x1, 3.223, 0]);
        b.box(0.216, 0.1, 7.721, frost, [x1, 3.33, 0]);
        for (const t of [-1, 1]) {
          const bulb = 0xffaf66;
          const bx = sign * 4.124,
            bz = t * 1.79;
          b.box(0.084, 0.079, 1.41, ecru, [bx, 2.284, bz]);
          b.box(0.226, 0.131, 1.611, copper, [bx, 1.337, bz]);
          b.box(0.251, 0.088, 1.633, frost, [bx, 1.438, bz]);
          for (const i of [-1, 1]) {
            b.box(0.125, 1.506, 0.167, copper, [bx, 2.057, bz + i * 0.666]);
          }
          const end = t * 3.62;
          wire(b, [x1, 3.21, 0], [x1, 3.21, end], 0.018, cord, 0.165, 5);
          for (let i = 0; i < 6; i++) {
            const f = (i + 0.5) / 6;
            l.box(
              0.093,
              0.116,
              0.093,
              i % 3 ? bulb : 0xffedc6,
              [x1, 3.143 - 0.66 * f * (1 - f), end * f],
              tilt(0.34 * t),
              1.63,
            );
          }
        }
        // Each little return board below the eave has one line of edge light.
        b.box(5.583, 0.071, 0.192, copper, [2.218 * sign, 4.812, 3.875], tilt(-sign * Math.atan2(3, 4)));
        for (let i = 0; i < 3; i++) {
          const start = i * 1.42,
            end = start + 1.42,
            height = 6.39 - 0.75 * start;
          b.box(0.071, 0.25, 0.082, copper, [start * sign, height + 0.121, 3.949]);
          wire(b, [start * sign, height, 3.966], [end * sign, height - 1.065, 3.966], 0.018, cord, 0.11, 5);
          for (let j = 0; j < 4; j++) {
            const f = (j + 0.5) * 0.25,
              bulb = lamps[(i * 4 + j + (sign < 0 ? 1 : 4)) % lamps.length];
            l.box(
              0.103,
              0.135,
              0.103,
              bulb,
              [sign * (start + 1.42 * f), height - 1.065 * f - 0.44 * f * (1 - f) - 0.056, 3.966],
              tilt(0.29 * sign),
              1.87,
            );
          }
        }
        b.box(0.071, 0.25, 0.082, copper, [sign * 4.26, 3.316, 3.949]);
      }
      b.box(1.829, 0.193, 0.275, ecru, [0, 3.052, 3.536]);
      b.box(1.916, 0.108, 0.318, frost, [0, 3.181, 3.553]);
      b.box(1.226, 0.25, 0.03, copper, [0, 0.655, 3.598]);
      b.box(0.37, 0.115, 0.028, gilt, [0, 1.411, 3.599]);
      b.box(0.301, 0.043, 0.035, cord, [0, 1.419, 3.613]);
      // Narrow caps sit on the treads rather than burying the front steps.
      for (let i = 0; i < 3; i++)
        for (const sign of [-1, 1]) {
          b.box(0.267, 0.059, 0.31, frost, [(0.956 - i * 0.064) * sign, 0.174 + 0.164 * i, 4.396 - i * 0.28]);
        }
    },
    { far: 129, cast: false, emission: circuit, pigment: pigment(w, 'wood') },
  );
}
