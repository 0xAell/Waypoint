import * as T from 'three';
import { saloon } from './saloon';
import { gallery } from './arcade';
import { Rng } from '../core/math';
import { Paint, PI } from './art';
import { boarding } from './boarding';
import { Geranium } from '../tin/cutting';
import { VisorCard } from '../bus/postcard';
import { stand } from './stand';
import { aisleX, lastRow, frontWall } from './layout';
import { parcels, seats } from './seats';
import { sundries } from './pantry';
import { Timetable } from './timetable';
import { Reader } from './reader';
import { Buckle } from './buckle';
import { lostScarf } from './wool';

/** A single continuous walk from an eleven-row bus into an arcade by the sea. */
export function* vestibule(parent: T.Scene) {
  const root = new T.Group();
  const scarf = lostScarf();
  const buckle = new Buckle();
  yield 'buckle';
  const reader = new Reader(root);
  yield 'library';
  const timetable = new Timetable(root);
  const postcard = new VisorCard();
  const cutting = new Geranium();
  yield 'timetable';
  // The long saloon is only 2.5 metres across, but the bounding sphere
  // of a single batch from station to harbour intersects almost every view.
  const coach = new Paint(),
    cab = new Paint(),
    luggage = new Paint(),
    arcade = new Paint();
  const rng = new Rng(43837);
  const outside = new Paint();
  const forecourt = yield* stand(outside);
  const station = outside.finish();
  root.add(station);
  saloon(coach, rng);
  yield 'saloon';
  const doors = boarding(cab, postcard);
  cutting.root.rotation.y = PI;
  // Same 45 cm to the right of the mug on both coach interiors.
  cutting.root.position.set(aisleX(frontWall) - 0.362, 0.914, frontWall - 0.102);
  root.add(cutting.root);
  const stepLight = new T.PointLight('#ffda94', 3.78, 4.28, 1.57);
  stepLight.position.set(aisleX(frontWall) - 2.32, 2.18, 25.83);
  station.add(stepLight);
  yield 'driver';
  seats(coach);
  parcels(luggage);
  yield 'seat frames';
  gallery(arcade, coach);
  yield 'arcade';
  const fruit = sundries(arcade, rng);
  const wool = scarf.parcel;
  wool.position.set(aisleX(lastRow) + 0.831, 0.604, lastRow + 0.084);
  wool.rotation.y = -0.097;
  const batches = [station, coach.finish(), cab.finish(), luggage.finish(), arcade.finish()];
  root.add(wool, buckle.root, ...batches.slice(1));
  for (const z of [11.14, 16.53, 20.41, 24.21]) {
    const light = new T.PointLight('#ffcb86', 3.74, 4.34, 1.64);
    light.position.set(aisleX(z), 2.132, z);
    root.add(light);
  }
  parent.add(root);
  let sneeze = 0;
  return {
    root,
    station,
    batches,
    forecourt,
    scarf,
    buckle,
    reader,
    timetable,
    doors,
    postcard,
    cutting,
    sniff() {
      sneeze = 0.79;
    },
    update(t: number, taken: boolean, dt: number, reduced: boolean) {
      fruit(t);
      sneeze = Math.max(0, sneeze - dt);
      scarf.parcel.visible = !taken;
      const twitch = reduced ? 0 : Math.sin(sneeze * 13.69) * Math.sin((sneeze * PI) / 0.79);
      scarf.parcel.position.y = 0.604 + Math.max(0, twitch) * 0.059;
      scarf.tail.rotation.x = 0.035 + (reduced ? 0 : 0.021) * Math.sin(t * 2.39) + twitch * 0.173;
      scarf.parcel.scale.y = 1 + (reduced ? 0 : 0.017) * Math.sin(t * 2.57) - 0.061 * twitch;
    },
  };
}
