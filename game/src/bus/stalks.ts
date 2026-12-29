import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { approach } from '../core/math';
import { Builder, enamel } from '../core/builder';
import { pack } from './packing';
import type { ControlReach } from './controlReach';

// Both stalks are fixed to the tilted column. All of these measurements
// live behind the wheel, independent of the angle of the steering box.
export const helm = { axis: -0.914, height: 0.849, z: -0.611, radius: 0.23 };
export const indicator = 12;
export const detent = 0.14;
const angle = 1.37,
  plane = -0.104,
  cap = 0.271;
const axis = new T.Vector3(1, 0, 0);
export function flick(turn: number, direction: number, goal: T.Vector3, normal: T.Vector3) {
  const a = Math.PI * 0.5 - angle + turn * detent,
    s = Math.sin(a),
    c = Math.cos(a);
  const push = Math.sign(direction) || 1;
  normal.set(-0.5 * s * push, -0.5 * c * push, Math.sqrt(0.75));
  goal
    .set(-cap * c, cap * s, plane)
    .addScaledVector(normal, 0.017)
    .applyAxisAngle(axis, helm.axis);
  goal.y += helm.height;
  goal.z += helm.z;
  normal.applyAxisAngle(axis, helm.axis);
}

function lever(d: number, urban: boolean) {
  const b = new Builder();
  const rod: [number, number, number] = [0, 0, -d * angle];
  const pin = (span: number, r: number, h: number, color: string) =>
    b.cyl(r, r, h, color, [d * Math.sin(angle) * span, Math.cos(angle) * span, plane], rod, 12);
  const add = urban && d < 0 ? 0.028 : 0;
  pin(0.126, 0.007, 0.185, '#a0987b');
  pin(0.061, 0.014, 0.036, '#171d22');
  pin(0.222 + add / 2, 0.017, 0.073 + add, '#20292b');
  pin(0.199, 0.018, 0.006, '#d0934e');
  for (let i = 0; i < 6; i++) pin(0.223 + i * 0.005, 0.018, 0.002, '#42413c');
  if (add) pin(0.255, 0.0175, 0.003, '#ae8e5b');
  pin(0.257 + add, 0.014, 0.005, '#a8885c');
  return pack(b.geometry());
}

// One draw for the column and both levers. Rotate from the original
// coordinates on every change to avoid accumulating floating point drift.
export class Stalks {
  left = 0;
  right = 0;
  private cast: T.BufferGeometry;
  private spans: { start: number; end: number }[];
  private original: Float32Array[];
  constructor(tilt: T.Group, stem: Builder, urban: boolean, metal = enamel) {
    const segments = [lever(-1, urban), lever(1, urban), pack(stem.geometry())];
    this.cast = mergeGeometries(segments);
    let offset = 0;
    this.spans = segments.slice(0, 2).map((g) => {
      const start = offset;
      offset += g.attributes.position.count;
      return { start, end: offset };
    });
    this.original = [this.cast.attributes.position, this.cast.attributes.normal].map((a) => {
      const attribute = a as T.BufferAttribute;
      attribute.setUsage(T.DynamicDrawUsage);
      return new Float32Array(a.array.subarray(0, offset * 3));
    });
    for (const s of segments) s.dispose();
    this.cast.boundingSphere = new T.Sphere(new T.Vector3(0, 0, -0.19), 0.393);
    const obj = new T.Mesh(this.cast, metal);
    obj.name = 'Indicator and retarder';
    tilt.add(obj);
  }
  update(dt: number, state: ControlReach, quick: boolean) {
    const target = -detent * state.indication(indicator, state.turn);
    const left = quick || state.moving(indicator) ? target : approach(this.left, target, dt * 2.3);
    const right = -0.115 * state.indication(3, state.retarder);
    if (this.left !== left) this.rotate(0, left);
    if (this.right !== right) this.rotate(1, right);
    this.left = left;
    this.right = right;
  }
  private rotate(i: number, a: number) {
    const s = Math.sin(a),
      c = Math.cos(a),
      { start, end } = this.spans[i];
    for (let k = 0; k < 2; k++) {
      const source = this.original[k],
        field = this.cast.attributes[k ? 'normal' : 'position'] as T.BufferAttribute;
      for (let j = start; j < end; j++) {
        const x = source[j * 3],
          y = source[j * 3 + 1];
        field.setXY(j, x * c - y * s, x * s + y * c);
      }
      field.needsUpdate = true;
    }
  }
}
