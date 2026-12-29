import * as T from 'three';
import { Builder, enamel } from '../core/builder';
import { ease } from '../core/joinery';
import { beam, type XYZ } from '../inside/art';
import { pack } from './packing';

// The axle, rubber tread and Pip's boots share one moving frame. Both
// original pedals have a bolted extension so he can see over the dash.
export const pad = { y: .319 - .053, z: -.348 + .719, pitch: -.217 };
const across: XYZ = [0, 0, Math.PI / 2];
const black = '#162029', iron = '#5f5d55', brass = '#a27b45';
export const spindle = (d: number): XYZ => [d * .116, .053, -.719];
export const pressAngle = (side: number, pressure: number) => (side < 0 ? .103 : .133) * pressure;

export function pedalBox(b: Builder, s: Builder) {
  // Sole plate over the floorboards and two clevises on each stub axle.
  ease(b, .429, .011, .181, .004, black, [0, .006, -.719]);
  for (const side of [-1, 1]) {
    const [cx, y, z] = spindle(side);
    s.cyl(.013, .013, .112, iron, [cx, y, z], across, 10);
    for (const d of [-1, 1]) {
      const x = cx + d * .037;
      s.box(.015, .042, .053, iron, [x, .031, z]);
      s.cyl(.027, .026, .018, iron, [x, y, z], across, 12);
      s.cyl(.016, .016, .011, brass, [x + d * .014, y, z], across, 6);
      for (const end of [-1, 1])
        s.cyl(.009, .009, .006, brass, [cx + d * .061, .013, z + end * .063], undefined, 6);
    }
  }
}

function extension() {
  const b = new Builder();
  b.cyl(.023, .023, .056, black, [0, 0, 0], across, 14);
  beam(b, [0, 0, 0], [0, .138, .131], .014, '#977850', 1, 10);
  ease(b, .087, .129, .021, .008, black, [0, .136, .131], [-.43, 0, 0]);
  for (const d of [-1, 1]) {
    const x = d * .028;
    beam(b, [x, .149, .136], [x, .222, .288], .012, '#80705c', 1, 9);
  }
  b.cyl(.009, .009, .107, brass, [0, .149, .136], across, 8);
  beam(b, [0, .103, .153], [0, .211, .245], .009, iron, 1, 8);
  const tilt: XYZ = [pad.pitch, 0, 0];
  const at = (height: number, depth: number): XYZ => [0,
    pad.y + Math.cos(pad.pitch) * height - Math.sin(pad.pitch) * depth,
    pad.z + Math.cos(pad.pitch) * depth + Math.sin(pad.pitch) * height];
  ease(b, .148, .019, .164, .008, iron, at(-.028, -.067), tilt);
  ease(b, .183, .021, .232, .009, black, at(-.011, -.071), tilt);
  for (let i = -5; i <= 4; i++)
    b.box(.161, .004, .009, '#433f3a', at(.001, -.061 + i * .022), tilt);
  return pack(b.geometry());
}

let pair: T.BufferGeometry | undefined;
export function treadles(root: T.Group) {
  const controls = new T.InstancedMesh(pair ??= extension(), enamel, 2);
  controls.name = 'Pedal extensions';
  controls.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(controls);
  const matrix = new T.Matrix4();
  const left = spindle(-1), right = spindle(1);
  let previous = -1, last = -1;
  function move(brake: number, throttle: number) {
    if (brake === previous && throttle === last) return;
    controls.setMatrixAt(0, matrix.makeRotationX(pressAngle(-1, brake)).setPosition(...left));
    controls.setMatrixAt(1, matrix.makeRotationX(pressAngle(1, throttle)).setPosition(...right));
    controls.instanceMatrix.needsUpdate = true;
    previous = brake;
    last = throttle;
  }
  move(0, 0);
  return move;
}
