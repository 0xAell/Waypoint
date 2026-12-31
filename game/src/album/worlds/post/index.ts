import * as T from 'three';
import { Occluders } from '../../../core/occluders';
import { Landscape } from '../../../core/scenery';
import { handcart, mailbags } from '../../../air/handcart';
import { kilim } from './kilim';
import { panorama } from './panorama';
import { reply } from './reply';
import { signs } from './lettering';
import { warmth } from './warmth';
import type { World, Pin } from '../world';
import { coords, type NightOffice } from './grounds';
import { postPin, timber } from './paint';
import { gableRoof } from './roof';
import { parcels } from './bureau';
import { calendar, daybook } from './almanac';
import { decking } from './porch';
import { cart, Fixtures } from './items';
import { yardLights } from './yard';
import { shutters } from './sash';

export function clearForOffice(pin: Pin) {
  const m = pin.matrix.elements;
  const { u, d } = coords({ x: m[12], z: m[14] });
  // Keep the surrounding neighbourhood on its original random stream.
  return d < 5.5 || d > 38 || u < -0.5 || u > 15.5;
}

export function* station(w: World, office: NightOffice) {
  office.items = new Fixtures(office);
  office.souvenir = () => (office.items?.day === 31 ? reply() : undefined);
  const wood = timber(w, office.items);
  w.piece('Post · approach', [postPin()], decking, { far: 111, pigment: wood });
  yield;
  shutters(w, office, wood);
  yield;
  gableRoof(w, wood);
  yardLights(w);
  // A pole in front of the coach is not an invitation to board. Use
  // the actual slats and uprights so the view between them stays open.
  const sight = new Occluders(
    w.site.root.children.filter(
      (o): o is T.Mesh => (o.name.startsWith('Post · ') || o.name.startsWith('Garden · ')) && o instanceof T.Mesh,
    ),
  );
  office.obscures = (ray, reach) =>
    office.contains(ray.origin) && (Boolean(office.place(ray.origin)) || sight.blocks(ray, reach));
  signs(w, wood);
  w.piece('Post · almanac', [postPin()], daybook, { far: 36, pigment: wood });
  calendar(w, office.items);
  yield;
  panorama(w, wood);
  kilim(w);
  parcels(w, office.items, wood);
  warmth(w, office.items, wood);
  yield;
  // The mail car on the viaduct and the waiting room run the same stock.
  const trolley = new Landscape();
  handcart(trolley);
  mailbags(trolley);
  const bag = trolley.b.finish(w.site.root, wood)!;
  bag.name = 'Post · inbound mail';
  postPin(cart.x, 0, cart.z).matrix.decompose(bag.position, bag.quaternion, bag.scale);
  w.site.move.push(() => {
    bag.visible = w.site.focus.distanceToSquared(bag.position) < 45 * 45;
  });
}
