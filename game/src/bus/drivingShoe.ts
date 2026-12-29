import * as T from 'three';
import { Paint, curve, type XYZ } from '../inside/art';
import { felt, tailor } from '../inside/tailoring';

// Last measured along the treadle in mm. The inner arch pulls in and the
// cap lifts at the toe. The heel and the ball rest on the raised ribs.
type Section = [z: number, width: number, height: number, arch: number, centre: number];
const last: Section[] = [
  [-164, 1, 31, 7, -6],
  [-161, 16, 47, 6, -6],
  [-154, 31, 56, 4, -6],
  [-141, 44, 60, 2, -5],
  [-127, 51, 62, 1, -4],
  [-111, 55, 63, 0, -3],
  [-100, 56, 64, 0, -2],
  [-88, 56, 68, 0, 0],
  [-75, 55, 74, 0, 0],
  [-61, 54, 80, 0, 1],
  [-47, 52, 86, 1, 2],
  [-33, 50, 94, 4, 3],
  [-19, 48, 103, 6, 4],
  [-6, 47, 112, 5, 4],
  [6, 47, 123, 3, 3],
  [15, 47, 129, 0, 2],
  [27, 47, 131, 0, 1],
  [45, 46, 126, 0, 0],
  [58, 41, 117, 0, 0],
  [69, 31, 98, 0, 0],
  [76, 16, 66, 0, 0],
  [79, 1, 29, 1, 0],
];

export function drivingShoe(side: number) {
  const p = new Paint(),
    b = p.b;
  // Each section is a rounded rectangle. Short strips above the rubber
  // keep the welt visible in the shade without an extra pass or light.
  function shell(layer: 0 | 1 | 2, color: string) {
    const geometry = new T.BufferGeometry(),
      positions: number[] = [],
      triangles: number[] = [];
    const n = 20;
    for (let i = 0; i < last.length; i++) {
      const [z, width, rise, arch, offset] = last[i];
      const low = layer === 0 ? 3 + arch : layer === 1 ? 16 : 18;
      const top = layer === 0 ? 17 : layer === 1 ? 21 : rise;
      const radius = Math.max(1, width + (layer === 0 ? 2 : layer === 1 ? 2.3 : -1));
      for (let j = 0; j < n; j++) {
        const a = (j * Math.PI * 2) / n,
          cn = Math.cos(a),
          sn = Math.sin(a);
        const power = layer === 2 ? 0.85 : 0.38;
        const u = Math.sign(cn) * Math.abs(cn) ** power;
        const v = Math.sign(sn) * Math.abs(sn) ** power;
        const heel = (top - low) * 0.5;
        // Flatten the lower part of the upper so it meets the sole.
        const y = layer === 2 ? low + (top - low) * Math.max(0, v) : low + heel * (1 + v);
        const x = offset * side + radius * u * (layer === 2 ? 1 - 0.26 * Math.max(0, v) : 1);
        positions.push(x * 0.001, y * 0.001, z * 0.001);
        if (i) {
          const k = (i - 1) * n + j,
            l = (i - 1) * n + ((j + 1) % n);
          triangles.push(k, l, k + n, k + n, l, l + n);
        }
      }
    }
    for (let j = 1; j < n - 1; j++) {
      const end = n * (last.length - 1);
      triangles.push(0, j + 1, j, end, end + j, end + j + 1);
    }
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setIndex(triangles);
    geometry.computeVertexNormals();
    b.add(geometry, color);
  }
  shell(0, '#24212a');
  shell(1, '#966347');
  shell(2, '#4c3534');
  // Scuffed cap seam, eyelets and two crossed waxed laces. The same
  // measured quarters are used for both feet.
  const cap: XYZ[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = (Math.PI * i) / 12;
    const h = Math.sin(a) ** 0.85;
    cap.push([
      0.055 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.85 * (1 - 0.26 * h) - 0.002 * side,
      0.019 + 0.046 * h,
      -0.101 - 0.004 * h,
    ]);
  }
  curve(b, cap, 0.0015, '#966347', 16);
  const eye = (d: number, i: number): XYZ => {
    const [, w, h, , offset] = last[8 + i];
    return [(offset * side + d * w * 0.39) * 0.001, (h - (h - 18) * 0.115 + 1) * 0.001, last[i + 8][0] * 0.001];
  };
  for (let i = 0; i < 5; i++)
    for (const d of [-1, 1]) {
      const e = eye(d, i);
      b.cyl(0.0045, 0.0045, 0.0035, '#b78955', e, [-0.49, 0, -d * 0.29], 8);
      if (i === 4) continue;
      const f = eye(-d, i + 1);
      const peak: XYZ = [
        (e[0] + f[0]) * 0.5,
        0.001 * (last[i + 8][2] + last[i + 9][2]) * 0.5 + 0.003 + d * 0.0018,
        (e[2] + f[2]) * 0.5,
      ];
      curve(b, [e, peak, f], 0.0018, '#a27753', 6);
    }
  tailor(
    b,
    [
      [0, 0.042, 0.041],
      [0.023, 0.046, 0.048],
      [0.072, 0.047, 0.051],
      [0.078, 0.056, 0.06],
      [0.086, 0.058, 0.062],
      [0.096, 0.056, 0.059],
      [0.112, 0.054, 0.06],
      [0.125, 0.062, 0.064],
      [0.149, 0.063, 0.063],
      [0.175, 0.068, 0.07],
    ],
    '#253f56',
    [0, 0.075, 0.025],
    [0.28, 0, 0],
    16,
  );
  return felt(p);
}
