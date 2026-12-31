import type { World, Pin } from '../world';
import { coords, type NightOffice } from './grounds';
import { postPin, timber } from './paint';
import { gableRoof } from './roof';
import { decking } from './porch';
import { yardLights } from './yard';
import { shutters } from './sash';

export function clearForOffice(pin: Pin) {
  const m = pin.matrix.elements;
  const { u, d } = coords({ x: m[12], z: m[14] });
  // Keep the surrounding neighbourhood on its original random stream.
  return d < 5.5 || d > 38 || u < -0.5 || u > 15.5;
}

export function* station(w: World, office: NightOffice) {
  const wood = timber(w);
  w.piece('Post · approach', [postPin()], decking, { far: 111, pigment: wood });
  yield;
  shutters(w, office, wood);
  yield;
  gableRoof(w, wood);
  yardLights(w);
}
