import * as T from 'three';
import { ratio as steeringRatio } from '../manhattan/column';
import { Builder, enamel } from '../core/builder';
import { plate } from '../core/joinery';
import { brew } from './cabinet';
import { helm, Stalks } from './stalks';
import { RimShade } from './rimShade';
import { ControlReach, ignitionHub } from './controlReach';
import { Swing } from './swing';
import { DialPanel, type MotorReadings } from './dials';
import { treadles } from './treadles';
import { handwheel, type HornStroke } from './handwheel';
import { pack } from './packing';
import type { BusPhysics } from './physics';

// Driver wing targets and the visible wheel share these dimensions.
export { helm };
const ink = '#142323',
  rubber = '#171d22',
  pewter = '#a0987b',
  copper = '#d0934e';
const across: [number, number, number] = [Math.PI / 2, 0, 0];

function column(fixed: Builder, tilt: T.Group, urban: boolean, metal = enamel) {
  const stem = new Builder();
  stem.cyl(0.049, 0.077, 0.481, rubber, [0, 0, -0.265], across, 20);
  for (let n = 0; n < 6; n++)
    stem.cyl(
      0.059 + n * 0.002,
      0.061 + n * 0.002,
      0.018,
      n % 2 ? '#383737' : '#23252a',
      [0, 0, -0.094 - 0.018 * n],
      across,
      18,
    );
  for (const d of [-1, 1]) {
    fixed.box(0.058, 0.052, 0.1, rubber, [d * 0.173, 0.86, -0.947]);
  }
  fixed.cyl(0.068, 0.091, 0.569, ink, [0, 0.285, -0.915], undefined, 16);
  fixed.cyl(0.103, 0.124, 0.059, rubber, [0, 0.029, -0.876]);
  return new Stalks(tilt, stem, urban, metal);
}

function ignition(fixed: Builder) {
  const { x, y, z } = ignitionHub;
  fixed.cyl(0.028, 0.031, 0.021, rubber, [x, y, -0.78], across, 20);
  fixed.cyl(0.025, 0.027, 0.019, '#b09060', [x, y, -0.767], across, 20);
  fixed.cyl(0.019, 0.019, 0.018, '#49372e', [x, y, -0.76], across, 20);
  const bit = new Builder();
  bit.cyl(0.017, 0.017, 0.005, '#876636', [0, 0, -0.036], across, 18);
  bit.box(0.021, 0.004, 0.026, pewter, [0, 0, -0.026]);
  plate(bit, 0.041, ignitionHub.height, 0.028, 0.006, rubber, [0, 0, 0]);
  plate(bit, 0.04, 0.0165, 0.005, 0.006, '#392c28', [0, 0, 0.016]);
  for (let j = 0; j < 3; j++) bit.box(0.0015, 0.011, 0.002, '#b6a888', [0.0115 + 0.0025 * j, 0, 0.019]);
  bit.box(0.008, 0.002, 0.002, '#cea462', [-0.013, 0, 0.019]);
  // The split ring hangs from the far end of the bow, clear of the
  // ribbed end turned between the driver's index finger and thumb.
  const { eye, eyeZ } = ignitionHub;
  plate(bit, 0.017, 0.013, 0.008, 0.004, rubber, [-0.021, 0, 0.002]);
  bit.cyl(0.004, 0.004, 0.014, copper, [eye, 0, 0.007], across, 12);
  bit.cyl(0.006, 0.006, 0.002, pewter, [eye, 0, eyeZ + 0.003], across, 16);
  bit.cyl(0.0035, 0.0035, 0.003, copper, [0, 0, 0.0185], across, 12);
  const barrel = new T.Mesh(pack(bit.geometry()), enamel);
  barrel.name = 'Ignition barrel';
  barrel.position.set(x, y, z);
  const tag = new Builder();
  tag.torus(0.012, 0.0016, pewter, [0, -0.009, 0], [0, 0.194, 0]);
  plate(tag, 0.033, 0.057, 0.006, 0.009, '#67212a', [0, -0.046, 0.002]);
  plate(tag, 0.028, 0.05, 0.003, 0.008, '#bd4931', [0, -0.046, 0.005]);
  tag.cyl(0.004, 0.004, 0.009, copper, [0, -0.024, 0.003], across, 11);
  tag.cyl(0.002, 0.002, 0.011, rubber, [0, -0.024, 0.003], across, 9);
  const stroke = (x: number, y: number, w: number, h: number) => tag.box(w, h, 0.0009, '#f6c671', [x, y, 0.0069]);
  stroke(-0.006, -0.049, 0.003, 0.019);
  stroke(-0.007, -0.041, 0.005, 0.003);
  for (let i = 0; i < 3; i++) stroke(0.005, -0.041 - i * 0.008, 0.008, 0.003);
  stroke(0.009, -0.049, 0.003, 0.018);
  const mesh = new T.Mesh(pack(tag.geometry()), enamel);
  mesh.position.set(x + eye, y, z + eyeZ);
  mesh.name = 'Ignition key';
  return { mesh, barrel };
}

/** Driver instruments and rotating Bakelite wheel. Relative to the
 * centre of the seat, the windscreen is furthest along negative Z. */
export class Instruments {
  readonly root = new T.Group();
  readonly wheel = new T.Group();
  readonly horn: HornStroke;
  readonly gesture = new ControlReach();
  readonly shade?: RimShade;
  readonly stalks: Stalks;
  private movePedals = treadles(this.root);
  readonly panel: DialPanel;
  private key: T.Mesh;
  private barrel: T.Mesh;
  private keySwing = new Swing(157, 4.2, 0.38);
  private keySweep = new Swing(137, 6.4, 1.12);
  private tea = brew();
  private slosh = new Swing(366, 3.93, 0.303);
  constructor(private urban = false) {
    const fixed = new Builder();
    const tilt = new T.Group();
    tilt.position.set(0, helm.height, helm.z);
    tilt.rotation.x = helm.axis;
    if (urban) this.shade = new RimShade(helm, this.root.matrixWorld);
    const metal = this.shade?.contact.receive(enamel) ?? enamel;
    this.horn = handwheel(this.wheel, helm.radius, this.shade);
    tilt.add(this.wheel);
    this.panel = new DialPanel(this.root, fixed, urban, this.shade?.contact);
    const key = ignition(fixed);
    this.key = key.mesh;
    this.barrel = key.barrel;
    this.key.material = this.barrel.material = metal;
    this.root.add(this.barrel);
    this.stalks = column(fixed, tilt, urban, metal);
    this.root.add(tilt, new T.Mesh(pack(fixed.geometry()), metal), this.key, this.tea);
  }

  update(
    dt: number,
    speed: number,
    brake: number,
    throttle: number,
    steer: number,
    doors: number,
    lean: number,
    bus?: BusPhysics,
    reduced = false,
    motor?: MotorReadings,
    waitForGrip = false,
  ) {
    this.wheel.rotation.z = steer * (this.urban ? steeringRatio : 5.5);
    if (this.urban) this.gesture.advance(dt, waitForGrip || this.horn.pending || this.horn.lift > 0, reduced);
    if (this.urban) this.stalks.update(dt, this.gesture, reduced);
    this.horn.update(dt, waitForGrip || this.gesture.busy);
    this.movePedals(brake, throttle);
    const reverse = bus?.backing || (bus?.v ?? 0) < -0.08;
    this.panel.update(dt, speed, brake, throttle * (1 - brake), doors, reverse, !!bus?.locked, motor, this.gesture);
    // Gravity in a pitched and rolling cab, plus acceleration in the
    // body frame. The fob damps on its loop. The tea responds faster.
    const side = (bus?.gLat ?? 0) / 9.81 + lean - (bus?.roll ?? 0);
    const fore = (bus?.gLong ?? 0) / 9.81 + (bus?.dive ?? 0) + (bus?.pitch ?? 0);
    this.keySwing.update(dt, side * 0.43, fore * 0.41, reduced);
    this.barrel.rotation.z = this.gesture.rotation;
    const { x, y, z, eye, eyeZ } = ignitionHub;
    const twist = this.barrel.rotation.z;
    this.key.position.set(x + eye * Math.cos(twist), y + eye * Math.sin(twist), z + eyeZ);
    // The thumb lifts the loose tag to one side. Once released, let
    // it fall back under gravity while keeping the usual chassis sway.
    this.keySweep.update(dt, 0, 0, reduced);
    if (this.gesture.turningKey && !reduced) {
      const swing = (0.88 * twist - 0.08) * Math.min(1, this.gesture.weight * 1.7);
      this.keySweep.pushLeft(swing);
    }
    this.key.rotation.set(-this.keySwing.z, 0, this.keySwing.x + this.keySweep.x);
    // Shear a circular free surface so the meniscus keeps contact all
    // round the cup. The bound leaves over six millimetres of freeboard.
    this.slosh.update(dt, side, fore, reduced);
    this.tea.matrix.elements[1] = this.slosh.x;
    this.tea.matrix.elements[9] = this.slosh.z;
    this.tea.matrixWorldNeedsUpdate = true;
  }
}
