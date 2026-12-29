import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng, smooth } from '../core/math';
import { Paint, PI, half, brass, ink, beam, curve, type XYZ } from './art';
import { tooth } from './panels';

const moss = '#337e57',
  pine = '#124d42',
  fir = '#226949',
  thread = '#e9b962',
  cream = '#f5e2ad',
  red = '#b33e27';
let cashmere: T.MeshLambertMaterial;

// Yarn has its own scale. Knit rows travel around the folds and stay in
// register when the long end of the scarf swings from the satchel.
function knit() {
  if (cashmere) return cashmere;
  const map = canvasTexture(448, 448, (c, w, h) => {
    const rng = new Rng(341);
    c.fillStyle = pine;
    c.fillRect(0, 0, w, h);
    const size = 14;
    for (let j = -2; j < 34; j++) {
      for (let i = 0; i < 32; i++) {
        const x = (i + 0.5) * size,
          y = j * size,
          d = Math.min(i, 31 - i);
        const diamond = Math.abs(((j + 5) % 16) - 8) + Math.abs(15.5 - i);
        const band = d === 2 || d === 6;
        const purl = d === 4 || d === 8 || d === 14;
        const wool = band
          ? thread
          : d === 3 || d === 5
            ? pine
            : d < 2
              ? fir
              : Math.abs(diamond - 5) < 0.64
                ? '#84ab62'
                : purl
                  ? '#3d9870'
                  : d === 15 && j % 8 === 3
                    ? '#b9ad60'
                    : moss;
        c.lineCap = 'round';
        for (const d of [-1, 1]) {
          const u = purl ? -1 : 1;
          c.beginPath();
          c.moveTo(x + 1.3 * d, y + 8 * u);
          c.quadraticCurveTo(x + 5.7 * d, y - 2 * u, x + 4.65 * d, y - 7 * u);
          c.strokeStyle = '#102b29';
          c.lineWidth = 7.11;
          c.stroke();
          c.lineWidth = 5.89;
          c.strokeStyle = wool;
          c.stroke();
          c.lineWidth = 2.07;
          c.strokeStyle = rng.chance(0.54) ? '#ffeab54c' : '#ffffec30';
          c.stroke();
          c.strokeStyle = '#071b303d';
          c.lineWidth = 1.75;
          c.beginPath();
          c.moveTo(x + 3.53 * d, y - 5.18 * u);
          c.lineTo(x + 1.74 * d, y + 2 * u);
          c.stroke();
        }
        if (rng.chance(0.26)) {
          c.strokeStyle = '#fdecb556';
          c.lineWidth = rng.range(0.35, 1.4);
          c.beginPath();
          c.moveTo(x - 5, y);
          c.quadraticCurveTo(x + rng.range(-16, 14), y + 3, x + 6, y + 10);
          c.stroke();
        }
      }
    }
    tooth(c, w, h, 0.55);
  });
  map.wrapT = T.RepeatWrapping;
  map.anisotropy = 12;
  return (cashmere = new T.MeshLambertMaterial({ map, vertexColors: true }));
}

type Ribbon = (s: number) => T.Vector3;
// Closed lenticular section. Put the loft axis across the knitting and
// keep its leading strands parallel, including where the fabric doubles
// back on itself. The seam along a selvedge is concealed by the purl row.
function lace(
  parent: T.Group,
  trail: Ribbon,
  sections: number,
  across: XYZ,
  width: number,
  loft: number,
  phase = 0,
  shake = 0.003,
) {
  const pos: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    tri: number[] = [],
    tint: number[] = [];
  const edges = 52,
    delta = 0.018 / sections;
  let distance = phase,
    previous = trail(0);
  for (let j = 0; j <= sections; j++) {
    const s = j / sections,
      o = trail(s),
      next = trail(Math.min(1, s + delta)),
      last = trail(Math.max(0, s - delta));
    const vec = next.sub(last).normalize();
    const third = vec
      .clone()
      .cross(new T.Vector3(...across))
      .normalize();
    const broad = third.clone().cross(vec);
    const seam = (s: number) => Math.sqrt(Math.max(0, 1 - Math.abs(s) ** 12));
    if (j) distance += o.distanceTo(previous);
    previous = o;
    for (let k = 0; k < edges; k++) {
      const a = (k * PI * 2) / edges;
      const u = -Math.cos(a),
        f = k > edges / 2 ? -1 : 1;
      const tone = 0.84 + 0.16 * (1 - u ** 4) + 0.064 * Math.sin(PI * 13 * u);
      const r = 0.018 * Math.sin(5.1 * s) + 0.016 * Math.sin(36 * distance + u * 4.2) + 1;
      const x = 0.5 * width * u * r;
      const y =
        shake *
          (0.52 * Math.sin(u * 7 + distance * 6.12) +
            0.31 * Math.sin(u * 13 - distance * 7.73) +
            0.43 * Math.cos(u * 19.62 + distance)) +
        f * seam(u) * loft * (0.94 + 0.08 * Math.sin(s * 17 + u * 6));
      const h = o.clone().addScaledVector(broad, x).addScaledVector(third, y);
      const n = third
        .clone()
        .multiplyScalar(f * seam(u))
        .addScaledVector(broad, Math.sign(u) * Math.abs(u) ** 8)
        .normalize();
      pos.push(h.x, h.y, h.z);
      normal.push(n.x, n.y, n.z);
      tint.push(tone, tone, tone);
      uv.push((u + 1) / 2, distance / Math.max(width, 0.108));
      if (j < sections) {
        const i = j * edges + k,
          m = j * edges + ((k + 1) % edges);
        tri.push(i, i + edges, m, m, i + edges, m + edges);
      }
    }
  }
  for (let i = 1; i < edges / 2; i++) {
    const top = sections * edges;
    const lb = i,
      rb = edges - i,
      lt = i + 1,
      rt = edges - 1 - i;
    tri.push(lb, rt, lt, lb, rb, rt, top + lb, top + lt, top + rt, top + lb, top + rt, top + rb);
    if (i === 1) tri.push(0, rb, lb, top, top + lb, top + rb);
  }
  const g = new T.BufferGeometry();
  for (const [key, arr, stride] of [
    ['position', pos, 3],
    ['normal', normal, 3],
    ['color', tint, 3],
    ['uv', uv, 2],
  ] as const)
    g.setAttribute(key, new T.Float32BufferAttribute(arr, stride));
  g.setIndex(tri);
  const m = new T.Mesh(g, knit());
  m.receiveShadow = true;
  m.name = 'Hand knit · long thread';
  parent.add(m);
}

// Two short stitches and one long stitch. Tock recognises the pattern
// before he recognises the face of the clock.
function embroidery(p: Paint, length: number) {
  const b = p.b,
    y = 0.122 - length;
  b.cyl(0.057, 0.054, 0.011, pine, [0, y, 0.013], [half, 0, 0], 32);
  b.cyl(0.048, 0.048, 0.014, cream, [0, y, 0.017], [half, 0, 0], 30);
  b.torus(0.053, 0.0048, thread, [0, y, 0.023]);
  b.torus(0.042, 0.0018, red, [0, y, 0.024]);
  for (let j = 0; j < 24; j++) {
    const a = (j * PI) / 12,
      x = Math.sin(a),
      dy = Math.cos(a);
    b.box(0.0023, 0.007, 0.002, j % 2 ? '#ffe8b4' : '#aa704c', [x * 0.052, y + dy * 0.052, 0.027], [0, 0, -a - 0.31]);
    if (j % 2 === 0)
      b.box(j % 6 === 0 ? 0.0055 : 0.0039, 0.009, 0.003, ink, [x * 0.035, y + dy * 0.035, 0.025], [0, 0, -a]);
  }
  for (const [x, v] of [
    [-0.019, 0.013],
    [0.001, 0.032],
  ]) {
    beam(b, [0, y, 0.027], [x, y + v, 0.027], 0.0029, ink);
    b.ball(0.0037, ink, [x, y + v, 0.027], 1, 6);
  }
  b.ball(0.0047, red, [0, y, 0.029], 1, 7);
  b.cyl(0.008, 0.008, 0.006, brass, [0, y + 0.059, 0.018], undefined, 9);
  for (const u of [-1, 1]) {
    curve(
      b,
      [
        [u * 0.026, y + 0.048, 0.018],
        [u * 0.048, y + 0.083, 0.016],
        [u * 0.066, y + 0.091, 0.014],
      ],
      0.0019,
      thread,
      5,
    );
    for (let j = 0; j < 3; j++) {
      const dx = u * (0.038 + 0.013 * j),
        dy = y + 0.069 + 0.011 * j;
      b.box(0.006, 0.013, 0.004, j === 1 ? thread : cream, [dx, dy, 0.017], [0, 0, -u * (j === 1 ? -0.36 : 1.07)]);
    }
  }
}
function fringe(length: number, clock: boolean) {
  const p = new Paint(),
    b = p.b;
  const trail = (s: number) =>
    new T.Vector3(
      -0.007 * Math.sin(s * 6.71),
      -length * s,
      0.005 * s + 0.013 * Math.sin(s * 2 * PI) * smooth(0.7, 0.22, s),
    );
  lace(p.group, trail, 18, [1, 0, 0], 0.171, 0.013, 0, 0.0037);
  for (const v of [0.017, 0.044]) {
    const mark: XYZ[] = [];
    for (let j = -5; j <= 5; j++)
      mark.push([0.0157 * j, -length + v + 0.002 * Math.cos(j * 1.4), 0.018 - 0.0056 * (j / 5) ** 8]);
    curve(b, mark, v < 0.021 ? 0.003 : 0.0024, thread, 13);
  }
  for (const [x, len] of [
    [-0.055, 0.014],
    [-0.023, 0.014],
    [0.034, 0.062],
  ])
    b.box(len, 0.004, 0.003, cream, [x, 0.031 - length, 0.019]);
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.0126,
      y = -length + 0.009,
      colour = i % 3 === 0 ? fir : i % 2 ? pine : moss;
    const end = y - 0.053 + 0.007 * Math.sin(i * 4.3);
    b.ball(0.0073, colour, [x, y, 0.005], [0.897, 1.38, 1], 7);
    curve(
      b,
      [
        [x, y, 0.005],
        [x * 1.027 + 0.002, y - 0.018, 0.004],
        [x * 1.075, end + 0.014, 0.009 * Math.cos(i)],
        [x * 1.122, end, 0.004],
      ],
      0.0049,
      colour,
      5,
    );
    if (i % 2) b.cyl(0.0058, 0.005, 0.006, thread, [x * 1.024 + 0.002, y - 0.012, 0.004], undefined, 6);
  }
  if (clock) embroidery(p, length);
  return p.finish();
}
export function lostScarf() {
  const p = new Paint();
  // The lower layers have been pressed flat. The fourth fold runs off
  // the cushion and slips down the wooden side of the seat.
  const path: XYZ[] = [
    [-0.163, 0.017, 0.006],
    [0.027, 0.018, -0.003],
    [0.148, 0.016, -0.004],
    [0.193, 0.021, 0.006],
    [0.202, 0.038, 0.009],
    [0.19, 0.051, 0.012],
    [0.144, 0.052, 0.018],
    [-0.019, 0.048, 0.026],
    [-0.154, 0.053, 0.012],
    [-0.196, 0.062, 0.008],
    [-0.202, 0.078, 0.011],
    [-0.189, 0.084, 0.013],
    [-0.139, 0.085, 0.021],
    [0.03, 0.086, 0.024],
    [0.163, 0.091, 0.017],
    [0.203, 0.097, 0.015],
    [0.208, 0.108, 0.013],
    [0.198, 0.122, 0.008],
    [0.152, 0.13, 0.013],
    [-0.019, 0.124, 0.019],
    [-0.171, 0.119, 0.042],
    [-0.23, 0.111, 0.048],
    [-0.283, 0.081, 0.061],
    [-0.319, 0.062, 0.059],
    [-0.341, 0.031, 0.052],
    [-0.345, 0.007, 0.053],
  ];
  const line = new T.CatmullRomCurve3(path.map((q) => new T.Vector3(...q)));
  lace(p.group, (s) => line.getPoint(s), 105, [0, 0, 1], 0.201, 0.017, 0, 0.004);
  const tail = fringe(0.445, true);
  tail.position.set(-0.344, 0.021, 0.053);
  tail.rotation.set(0, -1.368, -0.035, 'YXZ');
  p.group.add(tail);
  return { parcel: p.finish(), tail };
}

export function carriedScarf() {
  const tail = fringe(0.243, true);
  tail.position.set(0.092, 0.15, 0.107);
  tail.rotation.set(-0.163, 0.315, 0.281);
  tail.scale.setScalar(0.798);
  return tail;
}
export function returnedScarf() {
  const p = new Paint();
  // End the wrap over the lapel. His beard, glasses chain, pocket watch
  // and bow are on their own moving joints.
  for (const j of [0, 1]) {
    const winding = (s: number) => {
      const a = 2 * PI * s + PI;
      const dr = 0.008 * Math.cos(3 * a + 0.4);
      return new T.Vector3(
        -Math.sin(a) * (0.197 - 0.023 * j + dr),
        0.499 + 0.053 * j - 0.018 * Math.cos(a) + 0.017 * Math.sin(a + 1.73 * j),
        -0.028 - (0.196 - 0.023 * j + dr) * Math.cos(a),
      );
    };
    lace(p.group, winding, 48, [0, 1, 0], j ? 0.079 : 0.085, 0.029, 0.041 * j, 0.0023);
  }
  const long = fringe(0.438, true),
    short = fringe(0.237, false);
  long.position.set(0.087, 0.493, -0.211);
  long.rotation.set(0.039, PI - 0.276, -0.087, 'YXZ');
  long.scale.set(0.938, 0.976, 1);
  // Curl the other end out past the ticking hand on his waistcoat.
  short.position.set(-0.067, 0.507, -0.231);
  short.rotation.set(-0.014, PI + 0.137, 0.176, 'YXZ');
  short.scale.set(0.873, 1, 1);
  p.group.add(long, short);
  return p.finish();
}
