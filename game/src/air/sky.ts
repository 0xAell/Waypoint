import * as T from 'three';
import { smooth, lerp } from '../core/math';
import { vec, half } from '../inside/art';
import { Whale } from '../inside/pod';
import { firstFlight } from './assembly';
import { Tack, saddle } from './tack';
import { dialCentre } from './instruments';
import { distance, Flight } from './courier';
import { Wake } from './wake';
import { geography, surveyBanks } from './islets';

import { horizon, daylight } from './horizon';
import { condensate } from './vapour';
import { Weather } from './weather';
import { Flocks } from './flocks';
import { Encounters } from './encounters';

import { destination } from './terminals';
import { Dispatch, piers, launchCamera } from './dispatch';
import { escort } from './convoy';
import { Markers } from './markers';

import { landCamera, liftAt, followAt } from './docking';
import { Hoist, deck, fittings } from './hoist';
import { Reception } from './recipients';
import { buildWharf } from './wharf';

function* airframe() {
  const scene = new T.Scene();
  const dome = horizon();
  yield;
  const hero = new Whale(0);
  yield;
  const tack = new Tack(hero, yield* saddle(hero));
  yield;
  // Only the flight escorts stay at least 18 m ahead. Their lighter
  // skin has the same bones, fin contacts and distinguishing markings.
  const pod = [new Whale(1, true)];
  yield;
  pod.push(new Whale(2, true));
  yield;
  const dispatch = new Dispatch(yield* piers());
  yield;
  const markers = new Markers(scene);
  yield;
  const landscape = geography(yield* surveyBanks());
  yield;
  const hoist = new Hoist(yield* fittings());
  yield;
  const quay = yield* buildWharf();
  yield;
  const weather = new Weather(), birds = new Flocks();
  const reception = new Reception();
  const encounters = new Encounters(landscape);
  const stations: ReturnType<typeof destination>[] = [];
  function station(index: number) {
    if (stations[index]) return;
    const port = destination(index);
    port.root.position.set(0, deck, -distance - 23.126);
    scene.add(port.root);
    stations[index] = port;
  }
  return {
    scene, dome, hero, tack, pod, dispatch, markers, landscape, hoist, quay,
    weather, birds, reception, encounters, stations, station,
    // Only prepare the suggested letter after everything shared is
    // ready. No journey, visit counters or animation clocks start here.
    *route(index: number) {
      yield* landscape.prepare(index);
      yield;
      dispatch.prepare(index);
      yield;
      reception.prepare(index);
      yield;
      station(index);
      yield;
      encounters.prepare(index);
    },
  };
}
const first = firstFlight(airframe);
export const prepareFlight = first.prepare;

export class HighRoad {
  private frame = first.take();
  readonly scene = this.frame.scene;
  readonly camera = new T.PerspectiveCamera(61, 1, 0.13, 800);
  readonly flight = new Flight();
  private dome = this.frame.dome;
  private sun = new T.DirectionalLight('#ffcf8c', 2.62);
  private rim = new T.DirectionalLight('#ffd997', 2.88);
  private hemi = new T.HemisphereLight('#bedcff', '#c17e65', 1.277);
  private fog = new T.FogExp2('#ffcbad', 0.0056);
  private vapour = condensate();
  private weather = this.frame.weather;
  private birds = this.frame.birds;
  private rain = new T.Color('#517494');
  private clear = new T.Color();
  private visits = [0, 0, 0];
  private pilot = new T.Group();
  private hero = this.frame.hero;
  private tack = this.frame.tack;
  private rider = this.tack.pip;
  private pod = this.frame.pod;
  private dispatch = this.frame.dispatch;
  private markers = this.frame.markers;
  private stations = this.frame.stations;
  private landscape = this.frame.landscape;
  private encounters = this.frame.encounters;
  readonly hoist = this.frame.hoist;
  readonly reception = this.frame.reception;
  private wake = new Wake(this.hero, this.pod);
  private firstPerson = false;
  readonly capOnScreen = vec(0, 0, 0);
  private scratch = vec(0, 0, 0);
  constructor() {
    const { scene, hero, pilot } = this;
    scene.background = new T.Color('#18294e');
    scene.fog = this.fog;
    scene.add(
      this.dome.sphere,
      this.dome.stars,
      this.dome.water,
      this.dome.shafts,
      this.sun,
      this.rim,
      this.hemi,
      pilot,
      this.hoist.group,
      this.hoist.freight.root,
      this.wake.root,
    );
    this.sun.position.set(-4, 10, -6);
    this.rim.position.set(7, 4, 7);
    scene.add(this.vapour.sheet, this.weather.root, this.birds.root);
    this.hoist.group.add(this.frame.quay, this.reception.root, this.reception.trays);
    scene.add(this.landscape.root, this.encounters.root);
    hero.root.rotation.y = half;
    pilot.add(hero.root);
    for (const w of this.pod) scene.add(w.root);
    scene.add(this.dispatch.root);
  }
  reset(index: number, assist: boolean) {
    this.flight.reset(index, assist);
    this.firstPerson = false;
    this.markers.set(index);
    this.wake.reset(index);
    this.landscape.choose(index);
    this.dispatch.reset(index);
    this.hoist.reset(index);
    this.reception.reset(index);
    this.frame.station(index);
    this.stations.forEach((m, i) => (m.root.visible = i === index));
    const visit = this.visits[index]++;
    const squall = this.weather.choose(index, visit);
    this.dome.choose(index, this.landscape.shoals, squall);
    this.birds.choose(index, visit);
    this.encounters.choose(index, visit);
    this.vapour.choose(index, visit, squall);
    const p = daylight[index];
    this.hemi.color.set(p.skyFill);
    this.hemi.groundColor.set(p.bounce);
    this.hemi.intensity = p.powers[1];
    this.sun.position.copy(p.light).multiplyScalar(14);
    this.sun.position.y += 3.6;
    this.sun.intensity = p.powers[0];
    this.rim.position.set(-p.light.x * 12, 7.23, 8.24);
    this.rim.intensity = p.powers[2];
    this.rim.color.set(p.edge);
    this.sun.color.set(p.sun);
    this.clear.set(p.mist);
    this.fog.color.copy(this.clear);
    this.fog.density = p.fog;
  }
  uniform(wings: boolean, cap: boolean, press=false) {
    this.rider.dress(wings, cap, press);
  }
  switchView() {
    if (this.flight.s < distance - liftAt) this.firstPerson = !this.firstPerson;
  }
  update(time: number, reduced: boolean) {
    const { camera: cam, pilot, flight: f } = this;
    const t = time * (reduced ? 0.36 : 1);
    const stop = smooth(16.3, -1.93, distance - f.s - f.end * 4.674);
    this.dispatch.update(f, reduced);
    const station = this.stations[f.course];
    station.root.visible = distance - f.s < 776;
    if (station.root.visible) station.update(t, distance - f.s);
    const cover = this.weather.update(t, f, reduced);
    this.birds.update(t, f, reduced);
    if (f.course === 1) {
      const p = daylight[1];
      this.sun.intensity = p.powers[0] * (1 - 0.683 * cover);
      this.rim.intensity = p.powers[2] * (1 - 0.386 * cover);
      this.fog.color.copy(this.clear).lerp(this.rain, cover);
      this.fog.density = p.fog + cover * 0.00067;
    }
    this.vapour.update(t, cover, this.fog.color);
    this.landscape.update(t, f.s);
    this.encounters.update(t, f, reduced);
    this.markers.update(f, t, reduced);
    const bob = Math.sin(t * 1.93) * (0.226 - 0.167 * stop);
    pilot.position.set(f.x, f.y + bob, -f.s);
    pilot.rotation.order = 'YXZ';
    pilot.rotation.set(f.pitch, -f.vx * 0.016 + 1.507 * stop, f.bank, 'YXZ');
    // Part of the stroke is distance-driven. The fins work harder into
    // a climb, trail back at speed, then open to brake at the wharf.
    const stroke = t * 0.676 + f.s * (reduced ? 0.0055 : 0.0153);
    this.hero.swim(stroke, 0, true, stop);
    if (!reduced) {
      const { fins } = this.hero.body;
      const fold = 0.131 * f.boost * smooth(14, 48, distance - f.s) - 0.126 * stop;
      for (let i = 0; i < 2; i++) {
        const d = i ? 1 : -1;
        fins[i].rotation.y -= d * fold;
        fins[i].rotation.x += d * (0.071 * f.boost + 0.25 * stop) + 0.18 * f.bank;
        fins[i].rotation.z += 0.29 * f.pitch;
      }
    }
    this.tack.update(t, f, stop, reduced);
    this.pod.forEach((w, i) => {
      escort(w.root, f, i);
      w.swim(stroke, reduced ? 0 : 0.063 * Math.sin(0.811 * t + i * 4));
    });
    this.hoist.update(t, f, this.tack.cradle, reduced);
    this.reception.update(f, time, reduced, this.hoist.freight.root);
    this.hoist.group.visible = distance - f.s < 247;
    this.wake.update(f, reduced);
    const first = this.firstPerson && distance - f.s > 14;
    // With the camera at eye level the near plane slices through the
    // cap, shoulder and scarf on a dive. Reveal the pilot as one piece
    // after lifting clear of the saddle on the approach.
    this.rider.root.visible = this.rider.head.visible = !first || distance - f.s <= followAt;
    if (first) {
      // Look into the turn with the damped bank. Using the side speed
      // here makes the view snap back when the pilot reaches the rail.
      const narrow = smooth(0.875, 0.38, cam.aspect);
      const room = smooth(1.2, 0.75, cam.aspect);
      const pitch = -0.061 - 0.044 * narrow + f.pitch * (reduced ? 0.318 : 0.45);
      const yaw = f.bank * (reduced ? 0.133 : 0.351 - 0.073 * narrow);
      cam.fov = 67 + 11 * room + (reduced ? 0 : 3.34 * f.boost);
      cam.rotation.set(pitch, yaw, reduced ? 0 : f.bank * 0.45, 'YXZ');
      // Measure back from the dials along the line of sight. In a hard
      // turn sit back a little, especially with a level horizon. This
      // also keeps the cap and Pip's occasional glances out of the way.
      const turn = Math.hypot(0.11, f.bank) - 0.11;
      const back = 0.901 + 0.36 * narrow + 0.04 * room + (reduced ? 0.576 : 0.286) * turn * (1 - room * 0.68);
      // On an upright display, leave the bottom corners for the wind
      // indicator and the pilot's thumbs, including on the low wing.
      const lift = 0.391 + 0.091 * narrow - 0.022 * room - (0.024 + room * 0.08) * turn;
      this.tack.frame.localToWorld(cam.position.set(...dialCentre));
      cam.position.add(this.scratch.set(0, lift, back).applyQuaternion(cam.quaternion).multiplyScalar(this.hero.root.scale.x));
    } else {
      // Follow the centre of the flight corridor, with extra room for
      // the downward tail stroke on a steep climb. Keep side-to-side
      // movement legible against the registration marks.
      const slim = smooth(1.173, 0.43, cam.aspect);
      const rise = smooth(-0.07, 0.29, f.pitch);
      const flying = smooth(14, 41, f.s) * smooth(33, 69, distance - f.s);
      const lead = 15.77 + slim * 5.93 + 1.33 * rise;
      const z = lead;
      const headroom = flying * (0.87 - 0.52 * rise);
      const height = 4.67 - 1.63 * rise + slim * 1.09 + headroom;
      // Stay between the rails until the lens has cleared the pier.
      const lag = reduced ? 0 : f.bank * flying;
      const lateral = f.x * 0.944 + lag * 4.4;
      const beyond = smooth(-4.7, -12.8, z - f.s);
      const cross = lerp(5.311 * Math.tanh(lateral / 5.311), lateral, beyond);
      cam.position.set(cross, f.y + height, -f.s + z);
      cam.fov = 53.5 + slim * 17.5 + f.boost * (reduced ? 0 : 4.17);
      cam.lookAt(this.scratch.set(f.x * 0.962 + f.vx * 0.029 - lag,
        f.y - 1.09 - 0.68 * rise + headroom * 1.11, -f.s - 15));
      if (!reduced) cam.rotateZ(f.bank * 0.13);
      launchCamera(cam, f, reduced);
    }
    landCamera(cam, f, this.hoist.freight.root, reduced, first);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    if (first) this.capOnScreen.set(10, 10, 10);
    else this.rider.head.localToWorld(this.capOnScreen.set(0, 0.12, 0)).project(cam);
    this.dome.update(t, cam, cover, reduced, this.fog.color);
  }
}
