import * as T from 'three';

import type { Builder } from '../core/builder';
import { tailor } from '../inside/tailoring';

// Length of the uniform pattern before and after fitting the articulated
// driver. A metal watch case must stay round when the cloth is stretched.
export const sleeveCut = 0.237,
  armLength = 0.314;
const dialY = sleeveCut / armLength,
  dialX = -0.003,
  center = 0.208;
const steel = '#bda989',
  gold = '#f2c373',
  blue = '#192f4a',
  ink = '#111b28';
export function cabSleeve(b: Builder, d: number) {
  // A pleat below the elbow and two folds as the wool meets the braid.
  tailor(
    b,
    [
      [-0.012, 0.04, 0.044],
      [0, 0.056, 0.058],
      [0.032, 0.059, 0.057],
      [0.064, 0.057, 0.055],
      [0.09, 0.054, 0.053, 0, 0.004],
      [0.101, 0.055, 0.054, 0.001, 0.005],
      [0.11, 0.05, 0.051, 0.001, 0.004],
      [0.115, 0.052, 0.051, 0.001, 0.003],
      [0.135, 0.048, 0.049, 0, -0.003],
      [0.142, 0.05, 0.051, 0, -0.003],
      [0.151, 0.045, 0.046],
      [0.159, 0.048, 0.048],
      [0.167, 0.043, 0.043],
      [0.179, 0.042, 0.041],
      [0.194, 0.036, 0.036],
    ],
    '#1e354b',
  );
  tailor(
    b,
    [
      [0.153, 0.046, 0.046],
      [0.156, 0.049, 0.049],
      [0.176, 0.047, 0.047],
      [0.182, 0.045, 0.045],
      [0.182, 0.041, 0.041],
    ],
    blue,
  );
  for (const y of [0.162, 0.17]) {
    const r = y < 0.168 ? 0.049 : 0.0482;
    tailor(
      b,
      [
        [y - 0.001, r - 0.002, r - 0.002],
        [y, r, r],
        [y + 0.0024, r - 0.0002, r - 0.0002],
        [y + 0.003, r - 0.002, r - 0.002],
      ],
      gold,
    );
  }
  tailor(
    b,
    [
      [0.179, 0.042, 0.042],
      [0.182, 0.044, 0.044],
      [0.187, 0.043, 0.043],
      [0.188, 0.036, 0.036],
    ],
    '#49728a',
  );
  tailor(
    b,
    [
      [0.18, 0.037, 0.037],
      [0.193, 0.038, 0.038],
      [0.219, 0.036, 0.036],
      [0.229, 0.037, 0.037],
      [0.241, 0.036, 0.036],
      [0.247, 0.026, 0.026],
      [0.251, 0.002, 0.002],
    ],
    '#633b31',
  );
  if (d > 0) {
    tailor(
      b,
      [
        [0.201, 0.037, 0.037],
        [0.202, 0.039, 0.039],
        [0.216, 0.039, 0.039],
        [0.218, 0.036, 0.036],
      ],
      '#482c27',
    );
    b.cyl(0.004, 0.004, 0.003, gold, [0.013, 0.209, 0.037], [Math.PI / 2, 0.32, 0], 12);
    return;
  }
  tailor(
    b,
    [
      [0.199, 0.037, 0.037],
      [0.2, 0.04, 0.04],
      [0.216, 0.039, 0.039],
      [0.217, 0.036, 0.036],
    ],
    ink,
  );
  for (const sign of [-1, 1]) b.box(0.017, 0.006, 0.004, steel, [dialX + sign * 0.021, center, 0.0355]);
  // All of the fixed case, bezel, minute track and hands share an axis.
  const disk = (radius: number, depth: number, z: number, colour: string) => {
    b.add(
      new T.CylinderGeometry(radius, radius, depth, 44).rotateX(Math.PI / 2),
      colour,
      [dialX, center, z],
      undefined,
      [1, dialY, 1],
    );
  };
  disk(0.0228, 0.007, 0.0401, steel);
  disk(0.0217, 0.002, 0.044, gold);
  disk(0.0204, 0.001, 0.045, ink);
  disk(0.0187, 0.001, 0.0453, '#0e2932');
  disk(0.0015, 0.002, 0.0465, gold);
  b.cyl(0.0024, 0.0024, 0.004, gold, [0.021, center, 0.041], [0, 0, Math.PI / 2], 12);
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30,
      s = Math.sin(a),
      c = Math.cos(a);
    if (i % 5 === 0)
      b.ball(
        i % 15 === 0 ? 0.00125 : 0.00081,
        i % 15 === 0 ? gold : '#fff2da',
        [dialX + 0.016 * s, center + 0.016 * dialY * c, 0.04595],
        [1, dialY, 0.54],
        6,
      );
    else b.box(0.00036, 0.0007, 0.0003, steel, [dialX + 0.018 * s, center + 0.018 * dialY * c, 0.046], [0, 0, -a]);
  }
}

// A common spindle on the left cuff. Use indexed kites with real depth
// between the hands, also when the uniform gets the relief driver's material.
const hands = [
  [43200, 0.011, 0.00171, '#ffe5a1'],
  [3600, 0.015, 0.00119, '#fcf3dc'],
  [60, 0.018, 0.00058, '#ff8960'],
] as const;

export class ServiceWatch {
  private tick = -1;
  private position = new T.BufferAttribute(new Float32Array(36), 3).setUsage(T.DynamicDrawUsage);
  constructor(arm: T.Object3D, driving = false) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', this.position);
    const colour = [],
      normal = [],
      index = [];
    for (const [i, hand] of hands.entries()) {
      const c = new T.Color(hand[3]);
      for (let j = 0; j < 4; j++) {
        colour.push(c.r, c.g, c.b);
        normal.push(0, 0, 1);
      }
      const v = i * 4;
      index.push(v, v + 1, v + 2, v + 2, v + 3, v);
    }
    g.setIndex(index);
    g.setAttribute('color', new T.Float32BufferAttribute(colour, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
    g.boundingSphere = new T.Sphere(new T.Vector3(), 0.021);
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true }));
    if (driving) {
      mesh.scale.y = dialY;
      mesh.position.set(dialX, center, 0.04645);
    } else mesh.position.set(-0.009, 0.211, 0.052);
    mesh.name = 'Service watch';
    arm.add(mesh);
    this.set(0);
  }
  set(clock: number) {
    const tick = Math.floor(clock);
    if (this.tick === tick) return;
    this.tick = tick;
    for (let i = 0; i < hands.length; i++) {
      const [period, length, r] = hands[i];
      const a = (tick * Math.PI * 2) / period,
        x = Math.sin(a),
        y = Math.cos(a),
        z = 0.00045 * i;
      const h = this.position,
        k = i * 4;
      h.setXYZ(k, -0.003 * x, -0.003 * y, z);
      h.setXYZ(k + 1, y * r + 0.002 * x, -x * r + 0.002 * y, z);
      h.setXYZ(k + 2, length * x, length * y, z);
      h.setXYZ(k + 3, -y * r + 0.002 * x, x * r + 0.002 * y, z);
    }
    this.position.needsUpdate = true;
  }
}
