import type { Builder } from '../../../core/builder';
import { surface, rod } from '../forms';
import {
  apron,
  bay,
  desk,
  entry,
  front,
  planks,
  rail,
  rear,
  sill,
  slope,
  wing,
} from './grounds';
import { brass, cream, fir, forest, gold, pitch, plum, rust, tea } from './paint';

const trim = entry - desk;
const door = front - apron;
const reach = front - slope;

// Actual plank ends sit on the graded sleepers. A shared plane under the
// cracks keeps the depth test and the footprint of the ramp continuous.
function ramp(b: Builder) {
  const level = (x: number, z: number) => planks(desk + x, front - z) - sill;
  const length = apron - slope;
  const run = (start: number, end: number, height: number, paint: number) =>
    surface(b, paint, 1, 1, (u, v) => {
      const x = trim + (u * 2 - 1) * rail,
        z = end - (end - start) * v;
      return [x, level(x, z) + height, z];
    });
  run(door, reach, -0.013, pitch);
  for (let i = 0; i < 18; i++) {
    const z = door + (i * length) / 18;
    run(
      z + 0.003,
      z + length / 18 - 0.003,
      0,
      [0xae7556, 0x9c634a, 0xb17659, 0x97593e, 0xa56542][i % 5],
    );
    for (const side of [-1, 1]) {
      const x = trim + side * 1.34,
        zz = z + 0.072;
      b.cyl(0.014, 0.014, 0.006, 0x30252a, [x, level(x, zz), zz], undefined, 6);
    }
  }
  for (const side of [-1, 1]) {
    const x = trim + side * rail,
      pitch = Math.atan((level(x, door) - level(x, reach)) / length);
    for (const y of [-0.16, 0.132, 0.88, 0.979]) {
      const width = y < 0 ? 0.168 : y > 0.97 ? 0.086 : 0.059;
      b.box(
        width,
        y < 0 ? 0.38 : 0.083,
        length / Math.cos(pitch),
        y > 0.97 ? brass : forest,
        [x, y + level(x, reach) * 0.5, (door + reach) / 2],
        [pitch, 0, 0],
      );
    }
    for (let i = 0; i <= 12; i++) {
      const z = door + (length * i) / 12,
        y = level(x, z);
      if (i % 6 === 0) post(b, x, y, z, i === 0 ? 3.16 : 1.09);
      else spindle(b, x, y, z);
    }
  }
}
function spindle(b: Builder, x: number, y: number, z: number) {
  b.box(0.044, 0.78, 0.044, fir, [x, y + 0.53, z]);
  for (const h of [0.31, 0.72])
    b.cyl(0.045, 0.048, 0.086, brass, [x, h + y, z], undefined, 6);
  b.cyl(0.056, 0.031, 0.17, fir, [x, 0.46 + y, z], undefined, 8);
  b.cyl(0.031, 0.056, 0.088, fir, [x, 0.589 + y, z], undefined, 8);
}
function post(b: Builder, x: number, y: number, z: number, h: number) {
  b.box(0.178, h + 0.12, 0.178, forest, [x, y + h / 2 - 0.06, z]);
  for (const height of [0.12, 0.21, 0.88, 1.067]) {
    const r = height === 0.21 ? 0.206 : 0.23;
    b.box(r, height === 0.12 ? 0.216 : 0.046, r, height === 0.12 ? fir : gold, [
      x,
      y + height,
      z,
    ]);
  }
  if (h < 2) b.ball(0.087, brass, [x, y + 1.15, z], 1, 9);
  else {
    b.box(0.126, 1.18, 0.187, fir, [x, y + 1.832, z]);
    b.box(0.024, 1.08, 0.192, brass, [x, y + 1.83, z]);
    for (const [ht, rise, r, tint] of [
      [2.56, 0.045, 0.212, gold],
      [2.68, 0.155, 0.236, fir],
      [2.84, 0.172, 0.277, forest],
      [2.945, 0.052, 0.3, cream],
      [3.078, 0.18, 0.34, fir],
    ]) {
      b.box(r, rise, r, tint, [x, y + ht, z]);
    }
    for (const s of [1, -1]) {
      if (Math.abs(x + s * 0.707) > bay + 0.03) continue;
      rod(b, [x + s * 0.058, 2.45, z], [x + s * 0.707, 3.12, z], 0.081, forest, 8);
      rod(b, [x + s * 0.15, 2.844, z], [x + s * 0.351, 3.138, z], 0.038, cream, 7);
    }
    rod(b, [x, 2.45, z - 0.07], [x, 3.12, z - 0.89], 0.079, forest);
  }
}
export function decking(b: Builder) {
  b.box(2 * bay, 0.69, door + 0.12, 0x452e2b, [0, -0.364, door / 2]);
  b.box(10.18, 0.76, rear - front, 0x482a2a, [0, -0.395, -(rear - front) / 2]);
  // Pine porch and inside tongue-and-groove boards.
  for (let i = 0; i < 66; i++) {
    const width = (2 * bay) / 66,
      x = -bay + (i + 0.5) * width;
    b.box(
      width - 0.006,
      0.056,
      door,
      [0x996246, 0xae7555, 0x9c6549, 0xa96d4d, 0xa36d53][i % 5],
      [x, -0.028, door / 2],
    );
  }
  for (let i = 0; i < 52; i++) {
    const x = (i - 25.5) * 0.1924;
    for (let j = 0; j < 3; j++) {
      const bottom = j === 0 ? 0 : j * 2.1 + Math.cos(i * 2.6 + j) * 0.76;
      const end =
        j === 2 ? rear - front : (j + 1) * 2.1 + Math.cos(i * 2.6 + j + 1) * 0.76;
      b.box(
        0.188,
        0.052,
        end - bottom - 0.003,
        [0xc18352, 0xab6337, 0xaa663f, 0xb77646, 0xd38c52][(i + j * 2) % 5],
        [x, -0.026, -(bottom + end) * 0.5],
      );
    }
  }
  b.box(wing * 2 + 0.124, 0.031, 0.268, brass, [trim, -0.002, 0]);
  const baluster = (x1: number, x2: number, z1: number, z2: number) => {
    const length = Math.hypot(x2 - x1, z2 - z1),
      angle = Math.atan2(z1 - z2, x2 - x1);
    for (const [y, h, r, color] of [
      [0.127, 0.113, 0.127, fir],
      [0.86, 0.086, 0.114, fir],
      [0.964, 0.126, 0.136, forest],
      [1.023, 0.034, 0.163, brass],
    ]) {
      b.box(length, h, r, color, [(x1 + x2) / 2, y, (z1 + z2) / 2], [0, angle, 0]);
    }
    const count = Math.ceil(length / 0.27);
    for (let i = 1; i < count; i++)
      spindle(b, x1 + ((x2 - x1) * i) / count, 0, z1 + ((z2 - z1) * i) / count);
  };
  for (const side of [-1, 1]) {
    const x = bay * side;
    baluster(x, trim + side * rail, door, door);
    baluster(x, x, door, 0);
    baluster(x, 5 * side, 0, 0);
    post(b, x, 0, 0, 3.17);
    post(b, x, 0, door, 3.17);
  }
  post(b, -3.08, 0, door, 3.17);
  ramp(b);
  b.box(2 * bay + 0.36, 0.185, 0.23, plum, [0, 3.123, door + 0.02]);
  for (const [y, h, t] of [
    [3.065, 0.061, rust],
    [3.009, 0.053, cream],
    [3.209, 0.039, brass],
    [3.264, 0.086, tea],
  ]) {
    b.box(2 * bay + 0.35, h, 0.279, t, [0, y, door + 0.025]);
  }
}
