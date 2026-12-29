import * as T from 'three';
import { smooth, lerp } from '../core/math';
import { type Flight, distance } from './courier';
import { vec } from '../inside/art';

export const liftAt = 50;
export const followAt = 41;
const { sin, PI } = Math;
const focus = vec(0, 0, 0),
  eye = vec(0, 0, 0),
  offset = vec(0, 0, 0);
const wide = vec(0, 0, 0),
  load = vec(0, 0, 0);

/** One continuous move from either view. Rise over the saddle, ease to
 * port for a full profile of the approach, then follow the handoff. */
export function landCamera(cam: T.PerspectiveCamera, f: Flight, freight: T.Object3D, still: boolean, seat: boolean) {
  const gap = distance - f.s;
  const approach = smooth(seat ? followAt : 38, 14, gap);
  // Lift clear of the brim before dollying back. Otherwise the first
  // visible frame of the cap covers nearly half a narrow display.
  const lift = seat ? smooth(liftAt, followAt, gap) * (1 - approach) : 0;
  if (approach <= 0 && lift <= 0) return;
  const e = f.end;
  const turn = smooth(17, -1.49, gap - e * 4.51);
  const slim = smooth(1.19, 0.417, cam.aspect);
  const room = smooth(1.076, 1.614, cam.aspect);
  const survey = still ? Number(e >= 3.83) : smooth(0.192, 2.279, e);
  const track = still ? Number(e >= 3.83) : smooth(2.047, 5.383, e);
  const near = still ? 0 : smooth(4.63, 6.829, e);
  const x = still ? -2.72 : -1.72 - turn * 4.76;
  const y = still ? 5.21 : 4.02 + 1.34 * turn;
  const z = (still ? 13.74 : 15.05 - 2.54 * turn) + 6.843 * slim;
  const arc = sin(survey * PI);
  wide.set(x, y, -f.s + z);
  offset.set(-6.926 - 1.432 * slim, 3.67, -f.s - 2.761);
  wide.lerp(offset, survey);
  wide.x -= arc * 2.17;
  wide.y += arc * 0.79;
  const second = sin(PI * track);
  load.copy(freight.position);
  offset.set(-0.328 - 0.116 * near, 1.411 - 0.103 * near, -distance - 3.413 + 0.981 * slim - 0.114 * near);
  wide.lerp(offset, track);
  wide.z += 0.997 * second;
  wide.y += 0.325 * second;
  // Match the current view exactly in position and viewing direction
  // until the very last bend. Keep the pilot's cap out of the lens.
  cam
    .getWorldDirection(eye)
    .multiplyScalar(seat ? 21 : 23)
    .add(cam.position);
  cam.position.lerp(wide, approach);
  if (seat) cam.position.y += lift * 1.527 + sin(PI * approach) * 0.942;
  const wideFov = lerp(54.9, 58.76, turn) + slim * 16.73;
  const arcFov = 49.674 + 11.24 * slim;
  // The moth's outstretched wings and the tea tray span 3.6 m. On a
  // phone hold that width, letting the station fill the space above.
  const handover = 360 / PI * Math.atan((1.798 - 0.104 * near * slim) / ((3.406 + 0.981 * slim) * cam.aspect));
  const closeFov = Math.min(86, Math.max(41.69 - 0.68 * near, handover));
  cam.fov = lerp(cam.fov, lerp(lerp(wideFov, arcFov, survey), closeFov, track), approach);
  focus.set(0.275, f.y + lerp(-0.138, 0.956, turn), -f.s - lerp(10.6, 3.416, turn));
  load.y += 0.428 - 0.184 * track;
  focus.lerp(load, survey);
  focus.x -= (0.299 + 0.062 * room + 0.046 * near * slim) * track;
  focus.y += (0.068 + 0.032 * room + 0.241 * slim) * track;
  cam.lookAt(eye.lerp(focus, approach));
}
