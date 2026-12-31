import * as T from 'three';
import { dressPanel, gloveLeather } from './cabFinish';
import { clamp, smooth } from '../core/math';

// Wheel space, in millimetres. The thumb is on the near face (+Z), the
// four distal pads on the far face. +X is away from the hub for either
// glove. Mirroring includes winding, curl, stitching and the horn target.
type Point = [number, number, number];
type Section = [number, number, number, number, number];
type Piece = [name: string, from: number, to: number];
const names = ['index', 'middle', 'ring', 'little'];
const cocoa = new T.Color('#412527'),
  hide = new T.Color('#804539');
const shadow = new T.Color('#2f2122'),
  seam = new T.Color('#bf9167'),
  piping = new T.Color('#5d3230');
const n = 16;
// Rings are fitted over the individual joints. The palm has an asymmetric
// heel, wider at the thumb, and a soft fold at the top of the cuff.
type Shape = 'wrap' | 'point' | 'pinch' | 'openThumb';
function make(side: number, release: number, mode: Shape = 'wrap', straight = false) {
  const press = mode !== 'wrap',
    openThumb = mode === 'openThumb',
    pinch = openThumb || mode === 'pinch';
  const vertices: number[] = [],
    tint: number[] = [],
    indices: number[] = [],
    pieces: Piece[] = [];
  const point = (x: number, y: number, z: number, tone: T.Color, gain: number) => {
    // Bend each section to the radius of the Bakelite. The fingertips
    // contact the same cylinder at the index and the little finger.
    const r = 230 + x;
    vertices.push(side * (straight ? x : Math.sqrt(r * r - y * y) - 230) * 0.001, y * 0.001, z * 0.001);
    // Contact darkens the underside of a curled finger. On release the
    // shading peels away with the moving knuckles, even with shadows off.
    const shadow = 1 - 0.36 * (1 - release) * (1 - smooth(18, 32, Math.hypot(x, z)));
    const wash = gain * shadow * (1 + 0.024 * Math.sin(0.94 * x + 0.37 * z) * Math.cos(0.59 * y - 0.21 * z));
    tint.push(tone.r * wash, tone.g * wash, tone.b * wash);
  };
  function strip(count: number, rings: number, reverse: boolean) {
    const start = vertices.length / 3 - count * rings;
    for (let v = 0; v < rings - 1; v++)
      for (let k = 0; k < count; k++) {
        const a = start + v * count + k,
          b = start + v * count + ((k + 1) % count);
        if (reverse === side > 0) indices.push(a, a + count, b, b, a + count, b + count);
        else indices.push(a, b, a + count, b, b + count, a + count);
      }
  }
  function seal(count: number, reverse: boolean) {
    const start = vertices.length / 3 - count;
    for (let k = 1; k < count - 1; k++) {
      if (reverse === side > 0) indices.push(start, start + k + 1, start + k);
      else indices.push(start, start + k, start + k + 1);
    }
  }
  const palm: Section[] = [
    [40, -42, 111, 14, 14],
    [40, -40, 101, 30, 31],
    [39, -37, 91, 32, 35],
    [39, -29, 80, 32.7, 35],
    [38, -27, 77, 30, 34],
    [37, -23, 71, 31, 35],
    [35, -17, 62, 29.7, 38],
    [34, -12, 52, 27.1, 42],
    [34, -9, 42, 24, 44],
    [35, -6, 33, 21.4, 45],
    [36, -3, 24, 19.3, 46],
    [37, -2, 17, 18.4, 46],
    [38, -1, 10, 17.6, 45],
    [38, -0.7, 5, 16.9, 43],
    [38, -1, 0, 14.9, 42],
    [38, -1, -5, 11, 39],
    [38, -1, -8.4, 6, 34],
    [38, -1, -10, 0.45, 29],
  ];
  const tone = new T.Color();
  for (let i = 0; i < palm.length; i++) {
    const [x, y, z, width, depth] = palm[i];
    for (let j = 0; j < 28; j++) {
      const theta = (j * Math.PI) / 14,
        a = Math.cos(theta),
        b = Math.sin(theta);
      const flare = Math.min(1, Math.max(0, (65 - z) / 50));
      const tendon = (0.51 + 0.49 * Math.cos((b * depth + 0.3) * 0.29)) * Math.max(a, 0) * flare;
      const slip = release * flare;
      const pressure = Math.exp(-((z - 3) ** 2) / 180) * 3.86;
      const inner = x + a * (width + tendon * 2 + pressure) + slip * 4;
      const crease = 0.94 + 0.12 * tendon + 0.04 * a - 0.065 * b * b;
      tone
        .copy(cocoa)
        .lerp(hide, 0.48 + 0.25 * a + 0.18 * tendon)
        .lerp(shadow, i > 14 ? 0.32 : i === 4 ? 0.24 : 0);
      point(inner, y + b * depth, z + b * b * flare * 3.5, tone, crease * (i < 3 ? 0.77 : 1));
    }
  }
  strip(28, palm.length, true);
  seal(28, true);
  pieces.push(['palm', 0, vertices.length / 3]);

  // Three narrow raised seams across the back of a dress glove. Sample
  // each seam on the current section of the hand, after mirroring and
  // curling it around the moulding. They share the palm's draw and pose.
  function ridge(j: number) {
    const sample = (ring: number, i: number) =>
      new T.Vector3().fromArray(vertices, (ring * 28 + ((i + 28) % 28)) * 3);
    const first = vertices.length / 3;
    for (let i = 5; i <= 12; i++) {
      const center = sample(i, j);
      const across = sample(i, j + 1)
        .sub(sample(i, j - 1))
        .normalize();
      const normal = center
        .clone()
        .sub(sample(i, j + 14))
        .normalize();
      const k = Math.min(1, (i - 5) * 0.57, (12 - i) * 0.71);
      for (const [w, h, col] of [
        [-1.2, -0.25, shadow],
        [-0.78, 0.34, piping],
        [0.07, 0.77, seam],
        [0.62, 0.48, hide],
        [1.24, -0.3, shadow],
      ] as const) {
        const p = center
          .clone()
          .addScaledVector(across, 0.001 * w * (0.26 + 0.74 * k))
          .addScaledVector(normal, (k * h - 0.1) * 0.001);
        vertices.push(p.x, p.y, p.z);
        const strength = col === seam ? 0.66 : 1;
        tint.push(col.r * strength, col.g * strength, col.b * strength);
      }
      if (i > 5)
        for (let l = 0; l < 4; l++) {
          const a = first + (i - 6) * 5 + l;
          if (side > 0) indices.push(a, a + 5, a + 1, a + 1, a + 5, a + 6);
          else indices.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
        }
    }
  }
  for (const j of [-2, 0, 2]) ridge(j);

  // A swept elliptical section follows the flexion of each digit. The
  // seams and knuckle folds use the same stations as the leather shell.
  function digit(name: string, rings: Section[], thumb = false) {
    const begin = vertices.length / 3;
    const t = new T.Vector3(),
      u = new T.Vector3(),
      v = new T.Vector3();
    const reference = thumb ? new T.Vector3(1, 0, -0.55) : new T.Vector3(0, 1, 0);
    const edge: Section[] = [];
    for (let i = 0; i < rings.length; i++) {
      const [x, y, z, w, h] = rings[i],
        l = rings[Math.max(0, i - 1)],
        r = rings[Math.min(rings.length - 1, i + 1)];
      t.set(r[0] - l[0], r[1] - l[1], r[2] - l[2]).normalize();
      u.copy(reference).addScaledVector(t, -reference.dot(t)).normalize();
      v.crossVectors(t, u);
      // The two pieces of the thumb are joined by a narrow rolled seam.
      // Follow the moving loft so it cannot hang in air during a transfer.
      if (thumb && i >= 2 && i <= 13) {
        const width = 0.64 * Math.min(1, (i - 1) / 2, (14 - i) / 2);
        edge.push([
          x - v.x * h,
          y - v.y * h,
          z - v.z * h - 0.96 * smooth(1, 6, i) * (1 - release),
          width,
          width,
        ]);
      }
      for (let j = 0; j < n; j++) {
        const a = Math.cos((j * 2 * Math.PI) / n),
          b = Math.sin((j * 2 * Math.PI) / n);
        const q = thumb ? Math.abs(b) : Math.abs(a);
        const crease = thumb ? i === 5 || i === 9 : i === 4 || i === 8;
        tone
          .copy(hide)
          .lerp(cocoa, 0.24 + 0.38 * q)
          .lerp(shadow, crease ? 0.23 : q > 0.98 ? 0.26 : 0);
        if (thumb && i >= 2 && i <= 13) {
          tone.lerp(shadow, a < 0 ? 0.26 : 0.03);
          if (j === 13 || j === 11) tone.lerp(seam, i % 2 ? 0.46 : 0.18);
        }
        if (!thumb && (j === 0 || j === 8) && i >= 4 && i <= 13) tone.lerp(piping, 0.47);
        const dx = u.x * a * w + v.x * b * h,
          dy = u.y * a * w + v.y * b * h,
          dz = u.z * a * w + v.z * b * h;
        const compression = thumb ? -0.96 * smooth(1, 6, i) * (1 - release) : 0;
        point(
          x + dx,
          y + dy,
          z + dz + compression,
          tone,
          (0.92 + (0.09 * dx) / h + (0.03 * dz) / h) * (i > rings.length - 4 ? 0.9 : 1),
        );
      }
    }
    strip(n, rings.length, false);
    seal(n, false);
    pieces.push([name, begin, vertices.length / 3]);
    if (thumb) {
      for (let i = 0; i < edge.length; i++) {
        const [x, y, z, r] = edge[i];
        const a = edge[Math.max(0, i - 1)],
          b = edge[Math.min(edge.length - 1, i + 1)];
        t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
        u.copy(reference).addScaledVector(t, -reference.dot(t)).normalize();
        v.crossVectors(t, u);
        for (let j = 0; j < 6; j++) {
          const c = r * Math.cos((j * Math.PI) / 3),
            s = r * Math.sin((j * Math.PI) / 3);
          point(x + c * u.x + s * v.x, y + c * u.y + s * v.y, z + c * u.z + s * v.z, piping, 1.22);
        }
      }
      strip(6, edge.length, false);
    }
  }
  for (let k = 0; k < 4; k++) {
    const y = [31.6, 9.95, -11.8, -32.25][k];
    const reach = [0.958, 1, 0.974, 0.885][k],
      w = [10.6, 11.13, 10.8, 9.58][k];
    const flare = [4, 1, -2, -6][k],
      low = [1.5, 0, 0.1, 3.4][k];
    // Let the little finger peel away first and settle last.
    const curl = pinch ? 0.17 - 0.024 * k : 0.54 - 0.077 * k;
    const f = press ? (k === 0 ? 1 : curl) : Math.pow(release, 1.22 - 0.13 * k);
    const s = press && k === 0;
    const shape: Section[] = [
      [39, y - 4, 24, 0.66, 0.83],
      [39, y - 2, 14, 1, 1.2],
      [36.5, y, 5, 1.05, 1.25],
      [33.1, y, -3.2, 1.02, 1.08],
      [30.7, y, -8.1, 0.94, 0.995],
      [27.95, y, -14.4, 1, 1.07],
      [22.8, y, -21.45, 1, 1.03],
      [15.4, y, -27.52, 0.957, 0.96],
      [10.3, y, -29.1, 0.89, 0.9],
      [4.1, y, -30.45, 0.954, 0.97],
      [-4.8, y, -30.53, 0.943, 0.95],
      [-12.9, y, -27.27, 0.886, 0.884],
      [-18.8, y, -23.7, 0.79, 0.81],
      [-22.3, y, -19.6, 0.62, 0.67],
      [-23.6, y, -16.92, 0.35, 0.42],
      [-24.3, y, -15.83, 0.09, 0.105],
    ];
    const open: Point[] = [
      [39, -4, 24],
      [41, -2, 14],
      [40, 0, 5],
      [39, 0, -5],
      [38, 0, -11.5],
      [36.4, 0, -18.2],
      [34.5, 0, -26.7],
      [32.1, 0, -34.1],
      [30.7, 0, -39.25],
      [28, 0, -45.1],
      [25.3, 0, -51.65],
      [22.4, 0, -58.2],
      [20, 0, -63.25],
      [18.03, 0, -67.04],
      [17, 0, -69.02],
      [16.8, 0, -70.16],
    ];
    for (let i = 0; i < shape.length; i++) {
      const a = shape[i],
        q = open[i],
        dist = i / (shape.length - 1);
      const c = s ? 1 : f;
      // Curl around the outside of the rim before drawing the fingers
      // out. Interpolating straight through the rim would cut off a tip.
      a[0] += (q[0] + (s ? -18 : 0) * dist * dist - a[0]) * c + 4 * Math.sin(c * Math.PI) * dist;
      a[1] += flare * dist * (0.29 + f * 0.71);
      a[2] += (q[2] - (s ? 7 : 0) * dist - a[2]) * c;
      if (a[2] < 0) a[2] *= 1 - f * (1 - reach);
      a[2] += low * (1 - c) * smooth(10, 15, i);
      a[2] += [0.34, 0, 0.23, -0.39][k] * (1 - c) * smooth(3, 8, i);
      // The outer two pads reach back up underneath the thumb.
      a[2] += [3.6, 3.4, 2.15, 1.4][k] * (1 - c) * smooth(11, 15, i);
      a[0] += (1 - reach) * 55 * (1 - c) * smooth(9, 15, i);
      // Fold the other three fingers back into the palm, clear of R.
      if (pinch && k) {
        const f = smooth(1, 10, i);
        a[0] -= f * 3.4;
        a[1] -= f * 10;
        a[2] += f * 27;
      }
      a[3] *= w;
      a[4] *= w;
    }
    if (pinch && k === 0) {
      // Reach over the bow of the key with the top pad. The fingertip
      // folds back towards the thumb rather than pointing into the dash.
      const hook: Point[] = [
        [39, 28, 24],
        [41, 30, 14],
        [40, 32, 5],
        [39, 34, -5],
        [38, 35, -11.5],
        [36, 36, -18.2],
        [33, 37, -25],
        [29, 38, -30.1],
        [25, 38, -33.7],
        [20, 38, -36],
        [15.5, 37, -37.7],
        [11, 36.6, -38.7],
        [7.55, 36.3, -38.9],
        [5.8, 36, -38],
        [4.3, 35.7, -37],
        [3.7, 35, -36.3],
      ];
      for (let i = 0; i < shape.length; i++) {
        const [x, y, z] = hook[i],
          c = smooth(3, 11, i);
        shape[i][0] = x;
        shape[i][1] = y;
        shape[i][2] = z + 7 * c;
      }
    }
    digit(names[k], shape);
  }
  const thumb: Section[] = [
    [39, -18, 71, 11, 12],
    [31, -11, 60, 18, 19],
    [24, -3, 51, 22, 21],
    [18, 5, 44.1, 21.3, 20],
    [10, 11, 39.3, 18.6, 17.9],
    [3, 16.6, 35.7, 15.1, 15.6],
    [-3, 21.1, 33.75, 14.3, 14.8],
    [-10, 26, 32, 14.25, 14.4],
    [-15, 30, 30.35, 13, 13.2],
    [-19, 36, 27.95, 13.5, 14.15],
    [-21.3, 42, 25.6, 12.6, 13.1],
    [-22.15, 48.5, 23.25, 11.9, 12.4],
    [-21.8, 54, 21, 10.3, 10.8],
    [-20.5, 57.4, 17.7, 7.4, 8.6],
    [-19, 59.5, 16.1, 4.27, 5.4],
    [-18, 60.3, 15.1, 0.68, 0.8],
  ];
  // When pointing, the thumb flexes below the index and draws back
  // towards the middle finger. Retain the same knuckle sections so it
  // can unfold onto the near side of the wheel on the return stroke.
  const tucked: Point[] = [
    [18, 4, 44],
    [11, 9, 39],
    [5, 14, 34],
    [-0.5, 17, 29],
    [-5, 19.5, 24],
    [-9, 21, 19],
    [-12.5, 22, 13],
    [-14.5, 22.5, 6],
    [-15.25, 21.9, 0],
    [-15.2, 20, -6],
    [-14, 19, -11],
    [-12, 18, -14],
    [-11, 17.6, -15.5],
  ];
  // Align the thumb under the moulded lip. It closes last and opens
  // first, giving the index time to hook over the key.
  const opposing: Point[] = [
    [-1, 14, 27],
    [-7, 14.6, 22],
    [-12, 14.9, 16],
    [-15.6, 14.7, 9],
    [-17.2, 14.6, 2],
    [-17, 14.5, -5],
    [-16.4, 14.5, -11],
    [-15.6, 14.4, -16],
    [-15.2, 14.3, -19.3],
    [-15, 14.2, -21],
    [-14.9, 14, -21.6],
  ];
  for (let i = 0; i < thumb.length; i++) {
    if (press) {
      if (i >= 3) {
        const [x, y, z] = pinch && i >= 6 ? opposing[i - 6] : tucked[i - 3],
          c = pinch ? smooth(3, 13, i) : 0;
        thumb[i][0] = x + (openThumb ? -12.6 : 0.44) * c;
        thumb[i][1] = y - (openThumb ? 6 : 1) * c;
        thumb[i][2] = z - (openThumb ? 6 : 8) * c;
      }
      continue;
    }
    const g = release * smooth(1, 15, i);
    thumb[i][0] -= g * 8;
    thumb[i][1] -= g;
    thumb[i][2] += g * 10.25;
  }
  digit('thumb', thumb, true);
  // A turned leather binding where the palm meets the gauntlet. The
  // slim ochre welt follows its slope, without loose ends or decals.
  function welt(from: number, width: number, col: T.Color) {
    for (let i = 0; i < 4; i++) {
      const thick = i === 0 || i === 3 ? -1 : col === seam ? 1.65 : 1.05;
      const z = from + (i >= 2 ? width : 0);
      // Follow the sloping dress seam at the wrist, including the
      // shallow crease in the leather between sections three and five.
      const row = palm.findIndex(section => section[2] <= z);
      const l = palm[row - 1],
        r = palm[row];
      const at = (key: number) => l[key] + ((r[key] - l[key]) * (l[2] - z)) / (l[2] - r[2]);
      for (let j = 0; j < 28; j++) {
        const theta = (j * Math.PI) / 14,
          a = Math.cos(theta),
          b = Math.sin(theta);
        point(at(0) + a * (at(3) + thick), at(1) + b * (at(4) + thick), z, col, 0.96 + 0.055 * a);
      }
    }
    strip(28, 4, false);
  }
  welt(71.5, 8.3, piping);
  welt(73, 0.85, seam);
  welt(78.22, 0.66, seam);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return { g, pieces };
}

type Skin = ReturnType<typeof make>;
const patterns = new Map<number, Skin[]>();
function cut(side: number, straight: boolean) {
  const key = straight ? 2 * side : side;
  let poses = patterns.get(key);
  if (!poses) {
    // A vertical stanchion has the same section as the steering rim.
    // Flatten the cut along its axis, including the seams and thumb.
    poses = [0, 0.54, 1].map(open => make(side, open, 'wrap', straight));
    poses.push(straight ? poses[2] : make(side, 1, 'point'));
    // Only the right hand turns the key.
    if (!straight && side === 1) poses.push(make(1, 1, 'pinch'), make(1, 1, 'openThumb'));
    patterns.set(key, poses);
  }
  return poses;
}

export class DrivingHand {
  readonly root = new T.Group();
  readonly press = new T.Vector3();
  readonly pieces: Piece[];
  private geometry: T.BufferGeometry;
  private skins: Skin[];
  private last = -1;
  private stroke = -1;
  private clasp = -1;
  constructor(side: number, straight = false) {
    const skins = (this.skins = cut(side, straight));
    this.pieces = skins[0].pieces;
    const g = (this.geometry = skins[0].g.clone());
    for (const key of ['position', 'normal', 'color'])
      (g.attributes[key] as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
    // Include the outstretched index finger in all frustum tests.
    g.boundingSphere = new T.Sphere(new T.Vector3(), 0.169);
    // The rest cut supplies UVs for all flexed poses. The pores move with
    // the sewn leather and stay fixed on each finger during a release.
    const model = new T.Mesh(dressPanel(g, 'hide'), gloveLeather());
    model.name = side < 0 ? 'Left driving glove' : 'Right driving glove';
    model.castShadow = model.receiveShadow = true;
    this.root.add(model);
    const p = skins[3].g.attributes.position;
    for (let i = this.pieces[1][1]; i < this.pieces[1][2]; i++)
      if (p.getZ(i) < this.press.z) this.press.fromBufferAttribute(p, i);
    this.pose(0, 0);
  }
  // The contact patch rolls across the index as the wrist inclines.
  // Use the actual posed leather and a soft centroid over the last mm,
  // avoiding a jump when two adjacent vertices exchange places.
  fingertip(direction: T.Vector3, pad: T.Vector3, key = false) {
    const p = this.skins[key ? 4 : 3].g.attributes.position.array;
    const [, from, to] = this.pieces[1];
    let depth = Infinity,
      total = 0;
    const { x, y, z } = direction;
    for (let j = from * 3; j < to * 3; j += 3) depth = Math.min(depth, x * p[j] + y * p[j + 1] + z * p[j + 2]);
    pad.set(0, 0, 0);
    for (let j = from * 3; j < to * 3; j += 3) {
      const span = depth + 0.00125 - (x * p[j] + y * p[j + 1] + z * p[j + 2]);
      if (span <= 0) continue;
      const area = span * span;
      pad.x += p[j] * area;
      pad.y += p[j + 1] * area;
      pad.z += p[j + 2] * area;
      total += area;
    }
    pad.divideScalar(total);
    pad.addScaledVector(direction, depth - direction.dot(pad));
  }

  // Two keyed intervals put the first knuckles outside the moulding
  // before the tips extend. Cache the settled pose for ordinary driving.
  // A negative clasp uses a pointing index. Otherwise the two key
  // shapes share the index and interpolate the thumb alone.
  pose(release: number, horn: number, clasp = -1) {
    release = clamp(release, 0, 1);
    horn = clamp(horn, 0, 1);
    if (this.last === release && this.stroke === horn && this.clasp === clasp) return;
    this.clasp = clasp;
    this.last = release;
    this.stroke = horn;
    const w = Math.min(1, release / 0.54),
      v = Math.max(0, (release - 0.54) / 0.46);
    const before = 1 - horn;
    const a = (1 - w) * before,
      b = (w - v) * before,
      c = v * before;
    for (const key of ['position', 'normal', 'color']) {
      const target = this.geometry.attributes[key],
        p = target.array;
      const x = this.skins[0].g.attributes[key].array,
        y = this.skins[1].g.attributes[key].array;
      const z = this.skins[2].g.attributes[key].array,
        t = this.skins[this.clasp < 0 ? 3 : 4].g.attributes[key].array;
      if (this.clasp >= 0 && this.clasp < 1) {
        const open = this.skins[5].g.attributes[key].array;
        for (let i = 0; i < p.length; i++)
          p[i] = x[i] * a + y[i] * b + z[i] * c + (open[i] + this.clasp * (t[i] - open[i])) * horn;
      } else if (a === 1) p.set(x);
      else for (let i = 0; i < p.length; i++) p[i] = x[i] * a + y[i] * b + z[i] * c + t[i] * horn;
      target.needsUpdate = true;
    }
  }
}
