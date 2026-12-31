import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, canvasTexture, enamel } from '../core/builder';
import { ease, plate } from '../core/joinery';
import { pack } from '../bus/packing';
import type { ContactShade } from '../bus/contactShade';
import { mount, pivot as center } from '../bus/controlReach';
import { damp } from '../core/math';
import type { Duty } from './duty';

type XYZ = [number, number, number];
type Knob = {
  key: string;
  legend: string;
  stops?: string;
  read: (d: Duty) => number;
  manual?: boolean;
};
const controls: Knob[] = [
  { key: 'beam', legend: 'HEADLAMPS', stops: 'ALH0', read: d => d.operation.beam },
  { key: 'wiper', legend: 'WIPERS', stops: '0AIF', read: d => d.operation.wiper },
  { key: 'vent', legend: 'CAB AIR', stops: 'AFH0D', read: d => d.operation.mode },
  { key: 'retard', legend: 'RETARDER', stops: '012', read: d => d.gear.retarder },
  { key: 'lights', legend: 'SALOON', read: d => +d.model.cabinLight },
  { key: 'hazards', legend: 'HAZARD', read: d => +d.operation.hazards },
  { key: 'knee', legend: 'KNEEL', manual: true, read: d => +d.operation.down },
  { key: 'ramp', legend: 'PLATE', manual: true, read: d => +d.operation.extended },
  { key: 'panelPark', legend: 'PARK', read: d => +d.setBrake },
  {
    key: 'doors',
    legend: 'BOTH',
    read: d => (d.model.stepwells.frontTarget + d.model.stepwells.rearTarget) * 0.5,
  },
  { key: 'frontDoor', legend: 'FRONT', read: d => d.model.stepwells.frontTarget },
  { key: 'rearDoor', legend: 'REAR', read: d => d.model.stepwells.rearTarget },
];
const colour = [
  '#272d32',
  '#24272a',
  '#262629',
  '#2e2b28',
  '#f6e8c7',
  '#ce3d2c',
  '#62615b',
  '#50575a',
  '#fdad28',
  '#32534f',
  '#73ac92',
  '#73ac92',
];
const dial = (n: number, total: number) => 1.27 - (2.54 * n) / (total - 1);
const stem: XYZ = [Math.PI / 2, 0, 0];
const brass = '#b59662',
  ebony = '#151e24',
  silver = '#908774';
// Scale the artwork in millimetres. The silk screen, switch pivots and
// pointer targets share their origins so a click follows the actual part.
function printKeys(g: CanvasRenderingContext2D, keys: Knob[]) {
  g.save();
  g.scale(4, 4);
  g.translate(102, 186);
  g.fillStyle = '#173438';
  g.fillRect(-103, -187, 206, 374);
  for (let i = -186; i <= 186; i += 2) {
    g.fillStyle = i % 6 ? '#bcd2bd08' : '#00181914';
    g.fillRect(-102, i, 204, 0.4);
  }
  g.strokeStyle = '#b59562';
  g.lineWidth = 0.55;
  g.strokeRect(-99, -183, 198, 366);
  g.fillStyle = '#c099637b';
  g.fillRect(-0.3, -177, 0.6, 354);
  for (const x of [-47, 47]) g.fillRect(x - 0.25, 108, 0.5, 69);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const letter = (t: string, x: number, y: number, h: number, max: number, ink = '#f9e8bc') => {
    g.fillStyle = ink;
    g.font = '700 ' + h + 'px "Barlow Condensed",sans-serif';
    g.fillText(t, x, y, max);
  };
  keys.forEach(({ stops, legend }, i) => {
    const [x, y] = center(i);
    g.save();
    g.translate(x * 1000, -y * 1000);
    if (i < 8) {
      g.fillStyle = '#b5956288';
      g.fillRect(-39, 34, 78, 0.52);
    }
    if (stops) {
      [...stops].forEach((c, n) => {
        const a = dial(n, stops.length);
        letter(c, -Math.sin(a) * 29, -Math.cos(a) * 29, 9, 10, '#ffc774');
        g.save();
        g.rotate(-a);
        g.fillRect(-0.65, -24, 1.3, 4.5);
        g.restore();
      });
    } else if (i < 8) {
      g.fillStyle = '#ffe4af';
      g.fillRect(-25, -15, 3, 7);
      g.strokeStyle = '#e5ccb5';
      g.lineWidth = 1.7;
      g.beginPath();
      g.arc(-23.5, 9, 3.2, 0, Math.PI * 2);
      g.stroke();
    }
    letter(legend, 0, i >= 8 ? 28.5 : i >= 4 ? 28 : 26, i >= 8 ? 10.5 : 11, i >= 8 ? 41 : 79);
    g.restore();
  });
  g.restore();
}
function legends() {
  const map = canvasTexture(816, 1488, g => printKeys(g, controls));
  return new T.Mesh(
    new T.PlaneGeometry(0.204, 0.372),
    new T.MeshStandardMaterial({
      map,
      roughness: 0.44,
      emissiveMap: map,
      emissive: new T.Color(0.34, 0.295, 0.212),
    }),
  );
}

function actuator(i: number) {
  const b = new Builder();
  if (i < 4) {
    b.cyl(0.016, 0.0175, 0.016, colour[i], [0, 0, 0.008], stem, 24);
    for (let k = 0; k < 20; k++) {
      const a = (k * Math.PI) / 10;
      b.box(0.0023, 0.0016, 0.013, '#42423e', [Math.sin(a) * 0.0163, Math.cos(a) * 0.0163, 0.009], [0, 0, -a]);
    }
    b.cyl(0.014, 0.016, 0.004, ebony, [0, 0, 0.0175], stem, 28);
    ease(b, 0.009, 0.034, 0.007, 0.003, '#292d30', [0, 0.002, 0.021]);
    b.box(0.003, 0.019, 0.0015, '#ffe6b3', [0, 0.01, 0.025]);
  } else if (i < 8) {
    ease(b, 0.029, 0.032, 0.011, 0.003, colour[i], [0, 0, 0.005]);
    for (let y = -2; y < 3; y++) b.box(0.021, 0.0014, 0.002, colour[i], [0, y * 0.003, 0.011]);
    if (i === 5) {
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3;
        b.box(
          0.013,
          0.0014,
          0.0008,
          '#ffe7cc',
          [Math.sin(a) * 0.0036, Math.cos(a) * 0.0036, 0.0124],
          [0, 0, -a],
        );
      }
    } else b.box(0.011, 0.002, 0.002, '#ffd489', [0, 0.011, 0.011]);
  } else if (i === 8) {
    b.cyl(0.006, 0.006, 0.021, silver, [0, 0, 0.007], stem);
    plate(b, 0.031, 0.031, 0.017, 0.005, colour[i], [0, 0, 0.019], [0, 0, Math.PI / 4]);
    b.cyl(0.009, 0.01, 0.001, '#613312', [0, 0, 0.0276], stem, 18);
    b.box(0.011, 0.002, 0.001, '#ffd77b', [0, 0, 0.0282]);
  } else {
    b.cyl(0.013, 0.015, 0.016, ebony, [0, 0, 0.011], stem);
    ease(b, 0.05, 0.013, 0.012, 0.004, brass, [0, 0, 0.02]);
    ease(b, 0.051, 0.011, 0.011, 0.004, colour[i], [0, 0, 0.023]);
    b.box(0.014, 0.003, 0.001, '#fff1c2', [0.015, 0, 0.0288]);
  }
  return pack(b.geometry());
}

// A single set of vertex buffers for every moving part. Refresh only the
// section that turns. The entire console goes to sleep between clicks.
function mechanism(group: T.Group) {
  const parts = controls.map((_, i) => {
    const part = actuator(i);
    return i >= 8 ? part.scale(0.73, 0.73, 1) : part;
  });
  const shape = mergeGeometries(parts);
  const p = shape.getAttribute('position') as T.BufferAttribute,
    n = shape.getAttribute('normal') as T.BufferAttribute;
  const mesh = new T.Mesh(shape, enamel);
  mesh.name = 'Rotaries, guarded rockers and air valves';
  group.add(mesh);
  let offset = 0;
  const arms = parts.map((g, i) => {
    const pos = g.getAttribute('position'),
      norm = g.getAttribute('normal');
    const first = offset;
    offset += pos.count;
    const axis = new T.Vector3(...center(i));
    let value = -100;
    const delta = new T.Vector3(),
      matrix = new T.Matrix4();
    return (dt: number, want: number, quick: boolean) => {
      if (value === want) return;
      value = value === -100 || quick || Math.abs(want - value) < 0.003 ? want : damp(value, want, 32, dt);
      const mark = controls[i];
      if (mark.stops) matrix.makeRotationZ(dial(value, mark.stops.length));
      else if (i < 8) matrix.makeRotationX(value ? 0.27 - value * 0.54 : 0.27);
      else matrix.makeRotationZ(i === 8 ? 0 : -1.17 * value);
      matrix.setPosition(
        axis.x,
        axis.y + (i >= 8 ? 0.006 : 0),
        axis.z + (i === 8 ? 0.015 * value : i >= 4 && i < 8 ? 0.003 : 0),
      );
      for (let k = 0; k < pos.count; k++) {
        delta.fromBufferAttribute(pos, k).applyMatrix4(matrix);
        p.setXYZ(first + k, delta.x, delta.y, delta.z);
        delta.fromBufferAttribute(norm, k).transformDirection(matrix);
        n.setXYZ(first + k, delta.x, delta.y, delta.z);
      }
      p.needsUpdate = n.needsUpdate = true;
    };
  });
  shape.boundingSphere = new T.Sphere(new T.Vector3(), 0.274);
  return (d: Duty, dt: number, reduced: boolean, keys: Knob[]) => {
    const motion = d.model.gesture;
    for (let i = 0; i < controls.length; i++)
      arms[i](dt, motion.indication(i, keys[i].read(d)), reduced || motion.moving(i));
  };
}
function casing(group: T.Group) {
  const b = new Builder();
  plate(b, 0.224, 0.392, 0.067, 0.017, '#152c30', [0, 0, -0.036]);
  plate(b, 0.217, 0.385, 0.008, 0.01, brass, [0, 0, -0.005]);
  plate(b, 0.213, 0.381, 0.006, 0.008, ebony, [0, 0, -0.003]);
  for (const dx of [-1, 1])
    for (const dy of [-1, 1]) {
      b.cyl(0.0032, 0.004, 0.003, brass, [dx * 0.093, dy * 0.177, 0.0014], stem);
      b.box(0.005, 0.0007, 0.0007, ebony, [dx * 0.093, dy * 0.177, 0.00295], [0, 0, 0.71 * dx - 0.343 * dy]);
    }
  for (let i = 0; i < controls.length; i++) {
    const [x, y, z] = center(i);
    if (i < 4 || i >= 8) {
      const radius = i >= 8 ? 0.016 : 0.022;
      b.cyl(radius - 0.001, radius, 0.004, ebony, [x, y + (i >= 8 ? 0.006 : 0), z - 0.002], stem, 30);
      b.cyl(radius - 0.003, radius - 0.002, 0.003, silver, [x, y + (i >= 8 ? 0.006 : 0), z - 0.001], stem, 30);
    } else {
      ease(b, 0.038, 0.045, 0.007, 0.003, silver, [x, y, z - 0.001]);
      ease(b, 0.035, 0.042, 0.008, 0.003, ebony, [x, y, z]);
    }
  }
  const mesh = new T.Mesh(pack(b.geometry()), enamel);
  mesh.name = 'Outboard switch box';
  const lettering = legends();
  lettering.position.z = 0.00035;
  group.add(mesh, lettering);
  const lens = new T.InstancedMesh(
    new T.CircleGeometry(0.0039, 10),
    new T.MeshBasicMaterial(),
    controls.length,
  );
  lens.name = 'Breaker lamps';
  const m = new T.Matrix4();
  for (let i = 0; i < controls.length; i++) {
    const [x, y] = center(i);
    lens.setMatrixAt(
      i,
      m.makeTranslation(x + (i >= 8 ? 0.017 : 0.038), y + (i >= 8 ? 0.025 : i < 4 ? -0.006 : 0.012), 0.001),
    );
  }
  group.add(lens);
  return { lens, lettering };
}

export class SwitchRack {
  readonly group = new T.Group();
  private route = false;
  private wheel = false;
  private pedal = false;
  // On the through service the coach operates the kneeling suspension
  // and bridge plate itself. Those two switches are free for the driver.
  private assisted: Knob[] = controls.map((k, i) =>
    i === 6
      ? { key: 'assist', legend: 'STEER AID', read: () => +this.wheel }
      : i === 7
        ? { key: 'course', legend: 'PEDAL AID', read: () => +this.pedal }
        : k,
  );
  get keys() {
    return this.route ? this.assisted : controls;
  }
  get through() {
    return this.route;
  }
  private turn = mechanism(this.group);
  private panel = casing(this.group);
  private lenses = this.panel.lens;
  private colours = new Array<number>(controls.length);
  private ink = new T.Color();
  constructor(cab: T.Object3D, contact?: ContactShade) {
    // The little status lamps emit their own light.
    if (contact)
      for (const part of this.group.children)
        if (part instanceof T.Mesh && part !== this.lenses) part.material = contact.receive(part.material);
    this.group.position.set(mount.x, mount.y, mount.z);
    this.group.rotation.x = mount.tilt;
    this.group.scale.set(mount.width, mount.length, 1);
    this.group.name = 'Auxiliary controls';
    cab.add(this.group);
    const b = new Builder();
    ease(b, 0.154, 0.801, 0.274, 0.014, '#202728', [-0.383, 0.409, -0.878]);
    b.box(0.037, 0.109, 0.156, '#1d3136', [-0.414, 0.841, -0.93]);
    for (let i = 0; i < 2; i++) {
      b.box(0.016, 0.127, 0.06, ebony, [-0.343, 0.824, -0.802 - i * 0.142], [0.226, 0, 0]);
      b.cyl(0.008, 0.008, 0.02, brass, [-0.343, 0.851, -0.798 - i * 0.142], [0, 0, Math.PI * 0.5]);
    }
    cab.add(new T.Mesh(pack(b.geometry()), enamel));
  }
  point(i: number) {
    const [x, y] = center(i);
    return new T.Vector3(x, y + (i >= 8 ? 0.006 : 0), i >= 8 ? 0.033 : i < 4 ? 0.028 : 0.017).applyMatrix4(
      this.group.matrixWorld,
    );
  }
  private values = new Float64Array(controls.length);
  private start = false;
  private gear = 'auto';
  // Only physical changes produce a reach. This includes doors operated
  // by March or by a deferred close, and excludes refused controls.
  follow(d: Duty, reset: boolean, aids?: { steering: boolean; training: boolean }) {
    const through = !!aids && d.circulate && !d.operation.detailed;
    if (through !== this.route) {
      this.route = through;
      const map = this.panel.lettering.material.map!;
      printKeys((map.image as HTMLCanvasElement).getContext('2d')!, this.keys);
      map.needsUpdate = true;
      reset = true;
    }
    if (aids) {
      this.wheel = aids.steering;
      this.pedal = aids.training;
    }
    const motion = d.model.gesture;
    if (reset) motion.clear();
    const range = d.gear.range;
    const started = d.gear.engine || d.operation.cranking > 0;
    motion.ignition = started;
    motion.turn = d.turn;
    motion.retarder = d.gear.retarder;
    let changed = -1,
      before = 0;
    // A master lever can change two leaves in one tick. If only one
    // travels, the hand belongs at its individual valve.
    let front = false,
      rear = false,
      both = 0;
    for (let i = 0; i < controls.length; i++) {
      const old = this.values[i],
        v = this.keys[i].read(d);
      if (old === v) continue;
      this.values[i] = v;
      if (i === 9) {
        both = old;
        continue;
      }
      if (i === 10) front = true;
      if (i === 11) rear = true;
      changed = i;
      before = old;
    }
    if (!reset) {
      // The right-hand push cap actuates the same valves. A direct
      // stroke there must not make the other hand repeat the motion.
      if ((front || rear) && motion.doorButton) changed = -1;
      if (front && rear && !motion.doorButton) motion.ask('doors', 9, both, this.values[9]);
      else if (changed >= 0) motion.ask(this.keys[changed].key, changed, before, this.values[changed]);
      else if (d.operation.detailed && started !== this.start)
        motion.ask('starter', -1, +this.start, +started, 1);
      else if (d.operation.detailed && this.gear !== range && range !== 'auto') {
        const at = ['R', 'N', 'D'].indexOf(range);
        if (at >= 0) motion.ask('select' + range, at, 0, 1, 1, ['R', 'N', 'D'].indexOf(this.gear));
      }
    }
    this.gear = range;
    this.start = started;
  }
  update(d: Duty, dt: number, reduced: boolean) {
    this.turn(d, dt, reduced, this.keys);
    for (let i = 0; i < controls.length; i++) {
      const key = this.keys[i],
        v = key.read(d);
      const on = i === 5 ? d.operation.hazard : i === 0 ? v !== 3 : i === 2 ? v !== 3 : v > 0;
      const step = i === 10 ? 'front' : i === 11 ? 'rear' : undefined;
      const request = step && d.lockedStep === step;
      const col = request
        ? 0xff5e30
        : step && on
          ? 0x67ffb6
          : on
            ? i === 5
              ? 0xff532b
              : i >= 8 || i === 3
                ? 0xffba46
                : 0x89fcd5
            : 0x0b1717;
      if (this.colours[i] === col) continue;
      this.colours[i] = col;
      this.lenses.setColorAt(i, this.ink.setHex(col));
      this.lenses.instanceColor!.needsUpdate = true;
    }
  }
}
