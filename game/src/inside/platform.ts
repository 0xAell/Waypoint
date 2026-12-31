import * as T from 'three';
import type { BusPhysics } from '../bus/physics';
import { clamp } from '../core/math';
import { ticketWindow, travellingCase, trunkHeight } from './trunk';
import { Pip } from './pip';

const flight = -2.55;
const back = 14.5;

/** A proscenium only at the terminus. The case and Pip sit on the asphalt,
 * take real headlight spill and reflect in the road. Their mark is measured
 * from the stationary lens and never follows the breathing of the camera. */
export class Platform {
  readonly group = new T.Group();
  readonly pip = new Pip(this.group);
  readonly trunk = travellingCase();
  private button?: HTMLElement;
  private sw = 0;
  private sh = 0;
  private x = 0.765;
  private y = 0.674;
  private span = 20;
  private side = -1;
  private calledAt = -50;
  private lastClick = -50;
  private raised = false;
  private then = -1;

  constructor(scene: T.Scene) {
    this.group.name = 'At the terminus';
    this.group.visible = false;
    this.group.add(this.trunk);
    this.pip.root.position.y = trunkHeight;
    this.pip.shadow.position.set(0, trunkHeight + 0.001, 0);
    this.pip.shadow.scale.set(0.75, 0.53, 1);
    ticketWindow(this.group);
    scene.add(this.group);
  }

  call(time: number) {
    if (time - this.lastClick < 0.85) return false;
    this.lastClick = time;
    this.calledAt = this.then;
    this.raised = !this.raised;
    return true;
  }

  private place(bus: BusPhysics, screen: HTMLElement) {
    if (this.button?.isConnected && this.sw === innerWidth && this.sh === innerHeight) return;
    const target = screen.querySelector<HTMLElement>('.say-hello, .wp-arrival');
    if (!target) return;
    this.button = target;
    this.sw = innerWidth;
    this.sh = innerHeight;
    const arrival = target.classList.contains('wp-arrival');
    const aspect = this.sw / this.sh;
    const portrait = aspect <= 1.1;
    this.pip.root.visible = this.pip.shadow.visible = this.trunk.visible = !arrival;
    if (arrival) {
      // Match the three photographic plates in index.html. Leave the
      // light from the waiting room reflected in the street. The trunk
      // and its courier still have their own place on the story card.
      if (portrait) {
        const tablet = aspect > 2/3;
        this.x = tablet ? .597 : .641;
        this.y = tablet ? .767 : .689;
        this.span = tablet ? Math.max(13, aspect * 17.04) : Math.max(12.86, aspect * 23.4);
      } else {
        this.x = .748;
        this.y = .693;
        this.span = Math.max(18.65, aspect * 11.25);
      }
      return;
    }
    const offer = screen.querySelector<HTMLElement>('.wpt-boardings')!.getBoundingClientRect();
    this.side = portrait ? 1 : -1;
    let px = 0;
    let unit = 0;
    if (portrait) {
      // Fit both actors between the actual copy and fare stub. Some phones
      // have an extra night selector here. The HUD defines the safe area.
      const first = screen.querySelector<HTMLElement>('.t-tag')!.getBoundingClientRect().bottom / this.sh;
      const space = clamp(offer.top / this.sh - first, 0.24, 0.68);
      this.y = first + 0.56 * space;
      this.x = 0.583;
      this.span = Math.max(11.69, aspect * Math.max(14.66, 5.25 / space));
      unit = Math.max(4.5 / aspect, 2.95 / space);
      px = 0.793;
    } else {
      const left = offer.right / this.sw;
      unit = clamp(8.13 / aspect, 4.26, 6.91);
      px = Math.max(0.402, left + 0.558 / (unit * aspect));
      this.x = 0.771 + Math.max(0, px - 0.415) * 0.65;
      this.y = 0.669;
      this.span = clamp(aspect * 11.56, 18.65, 28);
      if (px > 0.455) this.span = Math.max(this.span, 21.7);
    }

    // At the neutral pose the horizontal distance covered at bus centre
    // is span. Invert that projection to get a fixed spot for the case.
    const f = -Math.sin(flight),
      t = -Math.cos(flight);
    const z = (unit * back * aspect) / this.span;
    const dx = (px - this.x) * unit * aspect;
    const point = bus.toWorld(f * (z - back) - t * dx, 0, t * (z - back) + f * dx);
    this.group.position.set(point.x, point.y, point.z);
    const angle = bus.yaw + Math.atan2(f * z - t * dx, t * z + f * dx);
    this.group.rotation.y = angle;
    this.trunk.rotation.y = portrait ? -0.204 : 0.189;
    this.pip.root.rotation.y = -this.side * 0.149;
    const size = this.sh / unit;
    const py = this.y + (1.66 - trunkHeight - 0.74) / unit;
    target.style.cssText =
      'left:' +
      px * 100 +
      '%;top:' +
      py * 100 +
      '%;width:' +
      Math.max(38, size * 0.89) +
      'px;height:' +
      Math.max(41, size * 1.39) +
      'px';
    target.hidden = false;
  }

  frame(
    camera: T.PerspectiveCamera,
    pos: T.Vector3,
    eye: T.Vector3,
    bus: BusPhysics,
    time: number,
    reduced: boolean,
    screen: HTMLElement,
  ) {
    this.place(bus, screen);
    const step = reduced ? 0 : Math.sin(time * 0.118);
    const angle = bus.yaw + flight + step * 0.014;
    const range = back + step * 0.146;
    const dt = clamp(time - this.then, 0, 0.08);
    if (time < this.then) {
      this.calledAt = -50;
      this.raised = false;
    }
    this.then = time;
    this.pip.onPlatform(
      reduced ? 0 : time,
      dt,
      reduced ? (this.raised ? 1 : 40) : time - this.calledAt,
      reduced,
      this.side,
    );
    pos.set(bus.x + Math.sin(angle) * range, bus.y + 1.66 + step * 0.051, bus.z + Math.cos(angle) * range);
    eye.set(bus.x, bus.y + 1.66, bus.z);
    camera.setViewOffset(camera.aspect, 1, camera.aspect * (0.5 - this.x), 0.5 - this.y, camera.aspect, 1);
    return (Math.atan(this.span / (2 * range * camera.aspect)) * 360) / Math.PI;
  }
}
