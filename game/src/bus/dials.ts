import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, canvasTexture, glow } from '../core/builder';
import { dressPanel, rubbedMetal } from './cabFinish';
import { plate } from '../core/joinery';
import { clamp, damp } from '../core/math';
import { hood, printStrip, stripPlanes, stripUpdater } from './strip';
import { pack } from './packing';
import type { ContactShade } from './contactShade';
import {selectorX as keyX, keyStroke, selectorY, keyZ, type ControlReach} from './controlReach';

const ink = '#192527', rubber = '#171d22', pewter = '#aba799', brass = '#b28f5c';
const ivory = '#fbecc6', orange = '#ff9556', gold = '#ffcb66';
const tau = Math.PI * 2;
const across: [number, number, number] = [Math.PI / 2, 0, 0];
/** The city bus has a calibrated air reservoir and engine tachometer.
 * The original coach keeps the two pedal-demand scales. */
export type MotorReadings = { readonly psi: number; readonly rearPsi?:number; readonly pedal?:number; readonly rpm: number; readonly range?: 'auto'|'N'|'D'|'R' };
const cityNames = ['Reservoir psi', 'mph', 'Engine rpm'];
const dials = [
  { x: -.167, r: .065, unit: 'BRAKE' },
  { x: 0, r: .085, unit: 'km/h' },
  { x: .167, r: .065, unit: 'POWER' },
] as const;
const lamps = [
  [-.101,  .069, '#ff482c', '#4c231e'],
  [ .101,  .069, '#87f6c9', '#0d302f'],
  [-.101, -.069, '#ffb036', '#553220'],
  [ .101, -.069, '#fff9c6', '#403d34'],
] as const;
const legends = [
  ['SHUT', '#1a5350', '#9fe4be'], ['OPEN', '#813220', '#ffce6c'],
  ['REV', '#873523', ivory], ['HOLD', '#655123', '#ffdc89'], ['DRIVE', '#1a5350', '#d2f9c7'],
] as const;
const angle = (v: number) => Math.PI * (.72 - v * 1.44);
const width = 1152, height = 576;


function face(g: CanvasRenderingContext2D, i: number, miles:boolean) {
  g.save();
  g.translate((i + .5) * 384, 192);
  const speed = i === 1;
  const plate = g.createRadialGradient(0, 33, 16, 0, 0, 192);
  plate.addColorStop(0, '#192c2d');
  plate.addColorStop(.71, '#132629');
  plate.addColorStop(.96, '#0f1e23');
  plate.addColorStop(1, '#070e16');
  g.fillStyle = plate;
  g.beginPath();
  g.arc(0, 0, 192, 0, tau);
  g.fill();
  const arc = (radius: number, from: number, to: number, w: number, tint: string) => {
    g.beginPath();
    g.arc(0, 0, radius, -angle(from) - tau / 4, -angle(to) - tau / 4);
    g.lineWidth = w;
    g.strokeStyle = tint;
    g.stroke();
  };
  arc(180, 0, 1, 2.3, '#ae8d54');
  const supply = miles && i === 0;
  const tach = miles && i === 2;
  const full = supply ? 150 : tach ? 30 : speed && miles ? 60 : 100;
  if (supply) {
    arc(179, 0, 76 / full, 6, '#ed684d');
    arc(179, 101 / full, 124 / full, 6, '#78d3a2');
  } else arc(179, speed ? .9 : .8, 1, 6, '#c9663c');
  arc(86, 0, 1, 1.5, '#87ac9280');
  // The brass stud at 50 and the blue one at 88 match the road dial.
  const ticks = speed ? miles ? 60 : 50 : miles ? 30 : 20;
  for (let j = 0; j <= ticks; j++) {
    const v = j / ticks;
    const major = j % 5 === 0;
    const figure = speed ? j % 10 === 0 || j === 25 : major;
    const marker = speed && (j === 25 || !miles && j === 44);
    g.save();
    g.rotate(-angle(v));
    g.fillStyle = marker ? j === 25 ? gold : '#84e3fb' : (supply ? v < 76 / full : v > .87) ? orange : major ? ivory : '#ddc181';
    g.fillRect(major ? -4.6 : -2.1, -174, major ? 9.2 : 4.2, major ? 26 : 12);
    if (marker) {
      g.beginPath();
      g.arc(0, -171, 8, 0, tau);
      g.fill();
      g.fillRect(-3, -165, 6, 18);
    }
    if (figure) {
      // At 25 mph the regular numerals are only half a division apart.
      // Stagger the smaller gold index, preserving its calibrated angle.
      const limit = miles && marker;
      g.translate(0, limit ? -126 : -116);
      g.rotate(angle(v));
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const size = limit ? 32 : supply ? 34 : miles && speed ? 39 : 42;
      g.font = '700 ' + size + 'px "Barlow Condensed", sans-serif';
      g.fillText(String(Math.round(full * v)), 0, 1);
    }
    g.restore();
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 41px "Barlow Condensed", sans-serif';
  g.fillStyle = gold;
  g.fillText(miles ? ['AIR', 'mph', 'RPM'][i] : dials[i].unit, 0, 57);
  if (speed) {
    g.font = '700 22px "Barlow Condensed", sans-serif';
    g.fillStyle = '#dbc888';
    g.fillText('WAYPOINT', 0, miles ? 111 : -54);
    if (miles) {
      g.fillStyle = '#b18c53';
      g.fillRect(-68, -83, 136, 54);
      g.fillStyle = '#0d191d';
      g.fillRect(-66, -81, 132, 50);
      g.fillStyle = ivory;
      g.fillRect(-3, -44, 6, 7);
    } else {
      g.fillStyle = '#ae8953';
      g.fillRect(-46, 91, 92, 44);
      g.fillStyle = '#0a1118';
      g.fillRect(-44, 93, 88, 40);
      g.font = '700 29px "Overpass Mono", monospace';
      for (let i = -1; i <= 1; i++) {
        g.fillStyle = '#202329';
        g.fillRect(i * 26 - 12, 95, 24, 36);
        g.fillStyle = ivory;
        g.fillText('013'[i + 1], i * 26, 116);
      }
    }
  } else {
    g.font = '700 32px "Barlow Condensed", sans-serif';
    g.fillStyle = '#c0c6a4';
    g.fillText(supply ? 'psi' : tach ? '×100' : '%', 0, 107);
  }
  // Stationary washer under the pivot. The hands are independent meshes
  // immediately in front of the print and can travel over the entire scale.
  const shadow = g.createRadialGradient(0, 5, 16, 0, 4, 42);
  shadow.addColorStop(0, '#020608dc');
  shadow.addColorStop(1, '#02060800');
  g.fillStyle = shadow;
  g.fillRect(-44, -39, 88, 88);
  for (const side of [-1,1]) {
    g.save();
    g.translate(side * 65, 135);
    const steel = g.createLinearGradient(-5,-7,3,8);
    steel.addColorStop(0,'#c2b39a');
    steel.addColorStop(.37,'#786f5e');
    steel.addColorStop(.45,'#4f493f');
    steel.addColorStop(1,'#443e38');
    g.fillStyle = steel;
    g.strokeStyle = '#080d13';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0,0,6.3,0,tau);
    g.fill();
    g.stroke();
    g.rotate(.67 * i + side * .71);
    g.fillStyle = '#181818';
    g.fillRect(-4.8,-1.2,9.6,2.4);
    g.restore();
  }
  // Curved crystal picks up one pale strip of light from the windscreen.
  // It fades into the case well before the lower telltales.
  arc(187, .077, .464, 2.5, '#e7edf063');
  arc(186, .526, .941, 2, '#b18b594c');
  arc(183, .638, .772, 1.25, '#fff5dc44');
  // Soft reflections of the windscreen and the brass inner lip.
  const sheen = g.createLinearGradient(-41, -185, 0, -54);
  sheen.addColorStop(0, '#f6deba23');
  sheen.addColorStop(.82, '#ebffff0b');
  sheen.addColorStop(1, '#e2fcff00');
  g.fillStyle = sheen;
  g.beginPath();
  g.arc(0, 0, 184, 0, tau);
  g.fill();
  g.restore();
}

const prints:T.MeshBasicMaterial[]=[];
function dialPaint(miles=false) {
  if (prints[+miles]) return prints[+miles];
  const map = canvasTexture(width, height, g => {
    g.fillStyle = ink;
    g.fillRect(0, 0, width, height);
    for (let i = 0; i < 3; i++) face(g, i,miles);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [i, [text, background, foreground]] of legends.entries()) {
      const x = 226 * i + 6;
      g.fillStyle = '#111a20';
      g.fillRect(x, 388, 216, 70);
      g.fillStyle = background;
      g.fillRect(x + 5, 393, 206, 60);
      g.fillStyle = '#ffe9aa29';
      for (let j = 0; j < 40; j++) g.fillRect(x + 8 + 5 * j, 395, 1, 56);
      g.fillStyle = foreground;
      g.font = '700 57px "Barlow Condensed", sans-serif';
      g.fillText(text, x + 108, 424);
    }
    for (let i = 0; i < 3; i++) {
      const x = i * 110 + 56;
      const enamel = g.createRadialGradient(x, 511, 0, x, 522, 46);
      enamel.addColorStop(0, ['#a94230', '#604830', '#2f6760'][i]);
      enamel.addColorStop(.86, ['#672720', '#392824', '#153832'][i]);
      enamel.addColorStop(.93, '#c7a366');
      enamel.addColorStop(1, '#0b171a');
      g.fillStyle = enamel;
      g.fillRect(x - 50, 472, 100, 100);
      g.fillStyle = ivory;
      g.font = '700 65px "Barlow Condensed", sans-serif';
      g.fillText('RND'[i], x, 526);
    }
    if (miles) printStrip(g);
  });
  map.anisotropy = 4;
  return prints[+miles] = new T.MeshBasicMaterial({ map });
}

/** Two small illuminated legends and the three printed dials share
 * one material. Shift only four UVs when the transmission changes. */
function faces(box: T.Group, miles:boolean) {
  const planes: T.BufferGeometry[] = [];
  for (const [i, { x, r }] of dials.entries()) {
    const g = new T.CircleGeometry(r, 48);
    g.translate(x, 0, .032);
    const uv = g.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j,
      (i + uv.getX(j)) / 3, 1 - (1 - uv.getY(j)) * 384 / height);
    planes.push(g);
  }
  const first = planes.reduce((sum, p) => sum + p.attributes.position.count, 0);
  for (const d of [-1, 1]) {
    const g = new T.PlaneGeometry(.063, .02);
    g.translate(.175 * d, -.083, .026);
    planes.push(g);
  }
  if (miles) stripPlanes(planes);
  const geometry = mergeGeometries(planes);
  for (const g of planes) g.dispose();
  const glass = new T.Mesh(geometry, dialPaint(miles));
  glass.name = 'Instruments and telltales';
  box.add(glass);
  const uv = geometry.getAttribute('uv');
  const last = [-1, -1];
  const strip = miles ? stripUpdater(uv,first+8,width,height) : undefined;
  strip?.();
  const label = (side: number, tag: number) => {
    if (last[side] === tag) return;
    last[side] = tag;
    for (let i = 0; i < 4; i++)
      uv.setXY(first + side * 4 + i, (226 * tag + 6 + i % 2 * 216) / width, 1 - (i < 2 ? 388 : 458) / height);
    uv.needsUpdate = true;
  };
  return {label,strip};
}

function transmission(root: T.Group, column: Builder, contact?: ContactShade) {
  plate(column, .174, .061, .017, .009, '#253637', [.428, .783, -.778]);
  const caps: T.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const x = keyX(i);
    column.cyl(.022, .024, .027, '#a88b61', [x, .783, -.76], across, 18);
    column.cyl(.018, .019, .012, rubber, [x, .783, -.747], across, 18);
    const g = new T.CylinderGeometry(.016, .016, .027, 20);
    g.rotateX(Math.PI / 2);
    const { uv, position: p, normal } = g.attributes;
    for (let j = 0; j < p.count; j++) {
      const u = normal.getZ(j) > .5 ? p.getX(j) * 2875 : -44;
      const v = normal.getZ(j) > .5 ? p.getY(j) * 2875 : 0;
      uv.setXY(j, (i * 110 + 56 + u) / width, 1 - (522 - v) / height);
    }
    g.translate(x, selectorY, keyZ-.0135);
    caps.push(g);
  }
  const geometry = mergeGeometries(caps);
  for (const g of caps) g.dispose();
  const paint = dialPaint();
  const cap = new T.Mesh(geometry, contact?.receive(paint) ?? paint);
  cap.name = 'Transmission keys';
  root.add(cap);
  const p = geometry.getAttribute('position') as T.BufferAttribute;
  p.setUsage(T.DynamicDrawUsage);
  const rest = p.array.slice(), n = p.count / 3;
  const travel = [-1, -1, -1];
  return (gear: number, gesture?:ControlReach) => {
    for (let i = 0; i < 3; i++) {
      const step = gesture?gesture.depth(i,i===gear):i===gear?keyStroke:0;
      if (step === travel[i]) continue;
      for (let j = i * n; j < i * n + n; j++) p.setZ(j, rest[3 * j + 2] - step);
      p.needsUpdate = true;
      travel[i] = step;
    }
  };
}

function pointer(radius: number,secondary=false) {
  const b = new Builder();
  const point = new T.Shape();
  point.moveTo(-.0028, -.21 * radius);
  point.lineTo(.0028, -.21 * radius);
  point.lineTo(.00083, .903 * radius);
  point.lineTo(-.00083, .903 * radius);
  point.closePath();
  b.add(new T.ShapeGeometry(point), secondary?'#98f8f2':'#f85837', undefined, undefined, 1, 1.48);
  b.box(.0023, .16 * radius, .0008, '#ffe696', [0, .82 * radius, .0006], undefined, 1.92);
  return b.mesh(glow, false);
}

export class DialPanel {
  readonly cluster = new T.Group();
  private needles: T.Mesh[] = [];
  private tell: ReturnType<typeof faces>;
  private select: ReturnType<typeof transmission>;
  private lens = new T.InstancedMesh(new T.SphereGeometry(.0079, 14, 8), new T.MeshBasicMaterial(), 4);
  private tint = new T.Color();
  private status = -1;
  private pressure = 0;
  private secondary?: T.Mesh;
  private power = 0;
  constructor(root: T.Group, column: Builder, private miles=false, contact?: ContactShade) {
    const fixed = new Builder();
    const box = this.cluster;
    box.name = 'Instrument cluster';
    box.position.set(0, .978, -.949);
    box.rotation.x = -.57;
    root.add(box);
    plate(fixed, .543, .217, .137, .051, rubber, [0, 0, -.064], undefined, .006);
    plate(fixed, .533, .21, .018, .044, pewter, [0, 0, .003]);
    plate(fixed, .526, .203, .015, .041, '#253130', [0, 0, .01]);
    for (const side of [-1, 1]) {
      for (const d of [-1, 1]) {
        fixed.cyl(.004, .006, .005, brass, [side * .236, .072 * d, .019], across, 8);
        fixed.box(.006, .0015, .001, rubber, [side * .236, .072 * d, .0215], [0, 0, .61 * side]);
      }
      fixed.box(.068, .024, .012, brass, [side * .175, -.083, .019]);
    }
    this.lens.name = 'Pilot lamps';
    for (const [i, [x, y]] of lamps.entries()) {
      fixed.cyl(.011, .012, .011, '#927046', [x, y, .02], across, 16);
      this.lens.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y, .023));
    }
    box.add(this.lens);
    for (const { x, r, unit } of dials) {
      fixed.cyl(r + .008, r + .011, .017, '#10191c', [x, 0, .023], across, 40);
      fixed.add(new T.TorusGeometry(r + .003, .004, 8, 52), pewter, [x, 0, .033]);
      // A narrow, slightly recessed seating face inside the nickel ring.
      fixed.add(new T.TorusGeometry(r + .0003, .00098, 5, 52), '#92704d', [x, 0, .0358]);
      fixed.cyl(.008, .011, .01, ink, [x, 0, .037], across, 18);
      fixed.cyl(.005, .006, .005, brass, [x, 0, .042], across, 16);
      const needle = pointer(r);
      needle.name = miles ? cityNames[this.needles.length] : unit;
      needle.position.set(x, 0, .035);
      box.add(needle);
      this.needles.push(needle);
    }
    if(miles){
      hood(fixed);
      this.secondary = pointer(dials[0].r*.7,true);
      this.secondary.name='Rear reservoir psi';
      this.secondary.position.set(dials[0].x,0,.037);
      box.add(this.secondary);
    }
    const surround = new T.Mesh(dressPanel(pack(fixed.geometry()), 'brushed'), rubbedMetal());
    surround.name = 'Instrument bezels';
    box.add(surround);
    this.tell = faces(box,miles);
    this.select = transmission(root, column, contact);
    this.update(0, 0, 0, 0, 0, false, true);
  }

  get strip() {return this.tell.strip;}

  update(dt: number, kmh: number, brake: number, power: number, doors: number, backing: boolean, locked: boolean, motor?: MotorReadings, gesture?:ControlReach) {
    this.power = damp(this.power, power, 12, dt);
    this.pressure = damp(this.pressure, brake, 18, dt);
    const gauges = this.miles && motor;
    this.needles[0].rotation.z = angle(clamp(gauges ? gauges.psi / 150 : this.pressure, 0, 1));
    if(this.secondary) this.secondary.rotation.z=angle(clamp(gauges?(gauges.rearPsi??gauges.psi)/150:0,0,1))
    this.needles[1].rotation.z = angle(clamp(kmh / (this.miles ? 60 * 1.609344 : 100), 0, 1));
    this.needles[2].rotation.z = angle(clamp(gauges ? gauges.rpm / 3000 : this.power, 0, 1));
    const open = doors > .02, selected=motor?.range;
    const gear = selected && selected!=='auto'?['R','N','D'].indexOf(selected):locked || open ? 1 : backing ? 0 : 2;
    this.tell.label(0, open ? 1 : 0);
    this.tell.label(1, 2 + gear);
    this.select(gear,gesture);
    const state = +(brake > .1) | (+(power > .03) << 1) | (+open << 2) | (+(gear === 0) << 3);
    if (this.status === state) return;
    this.status = state;
    for (const [i, [, , on, off]] of lamps.entries()) {
      const lit = !!(state & (1 << i));
      this.lens.setColorAt(i, this.tint.set(lit ? on : off).multiplyScalar(lit ? 1.85 : 1));
    }
    this.lens.instanceColor!.needsUpdate = true;
  }
}
