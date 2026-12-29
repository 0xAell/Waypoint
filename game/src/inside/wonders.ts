import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng, smooth } from '../core/math';
import { tooth } from './panels';
import { airlift, project } from './showboat';
import { Paint, beam, curve, sign, star, halo, ink, brass, milk, gold, iron, wood, PI, half } from './art';

const loafPoint = (u: number, v: number, w: number) => {
  const x = 0.681 * u, z = 0.42 * w;
  const offset = x - z * 0.244 - 0.022 * Math.sin(z * 7.6);
  const dx = Math.min(Math.abs(offset), Math.abs(Math.abs(offset) - 0.313));
  const gate = smooth(0.16, 0.56, v) * (1 - smooth(0.174, 0.312, Math.abs(z)));
  const slash = Math.exp(-dx * dx * 573) * gate;
  const lip = Math.exp(-Math.pow(dx - 0.081, 2) * 1007) * gate;
  const blister = Math.sin(27 * x + 36 * z + v) * Math.cos(24 * x - 39 * z);
  const y = 0.391 * v + 0.069 * smooth(-0.467, -1, v) + 0.0064 * blister + 0.021 * lip - 0.043 * slash;
  return { x, y, z, lip, slash, blister };
};

function sourdough(p: Paint) {
  const top = new T.SphereGeometry(1, 64, 31);
  const v = top.attributes.position;
  const rgb = new T.Float32BufferAttribute(new Float32Array(v.count * 3), 3);
  const heel = new T.Color('#93401f'), side = new T.Color('#bd5a25'), crust = new T.Color('#da802a');
  const flour = new T.Color('#ffe0a4'), toasted = new T.Color('#86411e');
  const tint = new T.Color();
  for (let i = 0; i < v.count; i++) {
    const at = loafPoint(v.getX(i), v.getY(i), v.getZ(i));
    const { x, y, z, lip, slash, blister } = at;
    v.setXYZ(i, x, y, z);
    tint.copy(heel).lerp(side, smooth(-0.461, -0.103, y)).lerp(crust, smooth(-0.127, 0.264, y));
    tint.lerp(toasted, lip * 0.64).lerp(flour, Math.min(1, slash * 1.329));
    tint.multiplyScalar(1 + 0.122 * blister);
    rgb.setXYZ(i, tint.r, tint.g, tint.b);
  }
  top.computeVertexNormals();
  top.setAttribute('color', rgb);
  const map = canvasTexture(640, 320, (c, w, h) => {
    const rng = new Rng(721);
    c.fillStyle = '#fff8ed';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1267; i++) {
      c.fillStyle = rng.pick(['#fffad471', '#9938194a', '#3214066b']);
      c.beginPath();
      c.ellipse(rng.next() * w, rng.next() * h, rng.range(0.34, 1.553), rng.range(0.55, 2.107), rng.next() * 4, 0, PI * 2);
      c.fill();
    }
    tooth(c, w, h, 0.596);
  });
  const body = new T.Mesh(top, new T.MeshLambertMaterial({ vertexColors: true, map }));
  body.castShadow = body.receiveShadow = true;
  p.group.add(body);
  const rng = new Rng(622), rotation = new T.Quaternion();
  for (let i = 0; i < 57; i++) {
    const a = rng.range(0, 2 * PI), y = rng.range(0.074, 0.894);
    const r = Math.sqrt(1 - y * y), u = r * Math.sin(a), w = r * Math.cos(a);
    const at = loafPoint(u, y, w);
    if (at.slash > 0.053 || at.lip > 0.35 || Math.abs(at.x) < 0.048) continue;
    const n = new T.Vector3(u / 0.681, y / 0.391, w / 0.42).normalize();
    const axis = new T.Vector3(rng.next() - 0.5, 1, rng.next() - 0.5).cross(n).normalize();
    rotation.setFromUnitVectors(new T.Vector3(0, 1, 0), axis);
    const seed = new T.IcosahedronGeometry(0.011).scale(0.837, rng.range(1.32, 2.183), 0.71);
    p.b.add(seed.applyQuaternion(rotation), rng.pick([milk, '#e9b05e', '#dfba73']),
      [at.x + n.x * 0.004, at.y + n.y * 0.004, at.z + n.z * 0.004]);
  }
}

function ribbon(p: Paint) {
  // The twine follows the same scored surface as the seeds.
  for (const d of [-1, 1]) {
    const points = Array.from({ length: 38 }, (_, k) => {
      const a = k * PI / 19;
      const { y, z } = loafPoint(0.033 * d, Math.cos(a), Math.sin(a));
      return new T.Vector3(0.017 * d, y + Math.cos(a) * 0.017, z + Math.sin(a) * 0.013);
    });
    p.b.add(new T.TubeGeometry(new T.CatmullRomCurve3(points, true), 38, 0.012, 5, true),
      d < 0 ? '#dfab68' : milk);
  }
  p.b.box(0.128, 0.121, 0.036, '#ac2622', [0, -0.042, 0.436], [0, 0, PI / 4]);
  p.b.cyl(0.042, 0.042, 0.031, brass, [0, -0.042, 0.463], [half, 0, 0], 10);
  const hitch = new Paint();
  hitch.b.torus(0.067, 0.013, brass, [0, -0.072, 0]);
  hitch.b.box(0.481, 0.184, 0.022, '#ad7549', [0, -0.205, 0]);
  sign(hitch.group, {
    text: 'FOR NELL',
    bg: '#ffe3a3',
    fg: '#77252c',
    pos: [0, -0.212, 0.018],
    w: 0.617,
    h: 0.234,
    shape: 'ticket',
    light: 1.091,
  });
  const tag = hitch.finish();
  tag.position.set(0, -0.294, 0.219);
  p.group.add(tag);
  return tag;
}

function feathers(d: number) {
  const w = new Paint();
  for (let j = 0; j < 4; j++) {
    const x = 0.748 - j * 0.074, y = 0.643 - j * 0.224;
    const feather = new T.Shape();
    feather.moveTo(0, -0.02);
    feather.bezierCurveTo(d * 0.091, 0.254 - j * 0.073, d * (x - 0.152), y + 0.066, d * x, y);
    feather.bezierCurveTo(d * (x - 0.044), y - 0.229, d * 0.327, -0.043 - j * 0.051, 0, -0.09);
    feather.closePath();
    const z = j * 0.026;
    w.b.extrude(feather, 0.052, j % 2 ? '#fee6b8' : '#fff6d7', [0, 0, z - 0.029], undefined, 0.009, 6);
    curve(w.b, [[d * 0.145, 0.081 - j * 0.039, z + 0.034],
      [d * (0.37 - j * 0.013), 0.215 - j * 0.1, z + 0.034],
      [d * (x - 0.1), y - 0.075, z + 0.035]], 0.007, '#ddad67', 5);
  }
  w.b.ball(0.167, milk, [d * 0.133, 0.054, 0.107], [1.109, 1, 0.586], 9);
  w.b.cyl(0.094, 0.102, 0.047, '#a52e29', [d * 0.119, 0.06, 0.194], [half, 0, 0], 12);
  star(w.l, [d * 0.119, 0.061, 0.222], 0.071, gold, 1.88);
  const wing = w.finish();
  wing.position.set(d * 0.504, 0.069, -0.035);
  wing.scale.setScalar(0.827);
  return wing;
}

// Gus's self-delivering sourdough. The bottom label doubles as a rudder.
export function loaf() {
  const p = new Paint();
  sourdough(p);
  const tag = ribbon(p), left = feathers(-1), right = feathers(1);
  p.group.add(left, right);
  return {
    root: p.finish(true),
    flap(t: number) {
      const z = Math.sin(t * 10.3) * 0.46;
      left.rotation.z = -z;
      right.rotation.z = z;
      tag.rotation.z = 0.144 * Math.sin(t * 4.67);
      tag.rotation.x = 0.073 * Math.cos(t * 5.15);
    },
  };
}

// A river cinema airlifted by its own popcorn. In the travelling ending,
// a little silent short plays on board. Otherwise it sails at canopy height.
export function cinema() {
  const p = new Paint(),
    { b, l, group } = p;
  b.box(6.09, 0.32, 2.42, iron, [0, -0.186, 0]);
  b.box(6.68, 0.151, 2.76, brass, [0, 0.008, 0]);
  b.box(6.02, 3.479, 2.413, '#663747', [0, 1.681, 0]);
  b.box(6.43, 0.381, 2.839, wood, [0, 3.413, 0]);
  b.box(6.681, 0.136, 2.92, brass, [0, 3.603, 0]);
  b.box(6.074, 2.91, 0.113, '#912f31', [0, 1.66, 1.211]);
  b.box(4.67, 2.756, 0.11, brass, [0, 1.644, 1.27]);
  const film = project(group);
  airlift(p);
  b.box(4.592, 2.657, 0.081, ink, [0, 1.643, 1.341]);
  b.box(5.121, 0.961, 0.213, ink, [0, 3.347, 1.487]);
  b.box(5.063, 0.906, 0.079, brass, [0, 3.347, 1.588]);
  sign(group, {
    text: 'ALDERWICK',
    sub: 'TRAVELLING    •    CINEMA',
    pos: [0, 1.731, -1.281],
    rot: [0, PI, 0],
    w: 5.472,
    h: 2.409,
    bg: '#752238',
    fg: milk,
  });
  const reels: T.Group[] = [];
  const props: T.Group[] = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      b.cyl(0.124, 0.116, 2.78, i % 2 ? '#8f2334' : '#b33738', [s * (2.312 + i * 0.162), 1.633, 1.409], undefined, 9);
    for (let i = 0; i < 23; i++) l.add(new T.IcosahedronGeometry(0.044), milk,
      [-2.728 + 0.248 * i, 1.642 + s * 1.452, 1.568], undefined, 1, 3.13);
    b.box(0.662, 0.089, 0.046, brass, [s * 2.637, 1.353, 1.542]);
    b.box(0.202, 0.206, 0.053, '#d18143', [s * 2.623, 1.351, 1.579], [0, 0, PI / 4]);
    star(l, [s * 2.623, 1.351, 1.609], 0.103, milk, 1.821);
    // Lacquered end panels, ventilation slats and the propeller bearings.
    b.box(0.153, 2.585, 2.218, '#351c26', [s * 3.017, 1.672, 0]);
    b.box(0.1, 2.461, 2.096, '#783128', [s * 3.061, 1.672, 0]);
    for (const d of [-1, 1]) {
      b.box(0.069, 2.238, 0.061, brass, [s * 3.119, 1.676, d * 0.914]);
      b.box(0.078, 0.068, 1.894, brass, [s * 3.118, 1.674 + d * 1.092, 0]);
      for (let j = -1; j <= 1; j++) b.box(0.079, 0.084, 1.013 - 0.153 * j, ink,
        [s * 3.116, 1.674 + d * (0.774 + 0.132 * j), 0]);
    }
    b.cyl(0.502, 0.496, 0.091, brass, [s * 3.115, 1.674, 0], [0, 0, half], 16);
    b.cyl(0.438, 0.438, 0.119, ink, [s * 3.116, 1.674, 0], [0, 0, half], 16);
    const roundel = new Paint();
    star(roundel.l, [0, 0, 0], 0.359, gold, 1.94);
    l.merge(roundel.l, [s * 3.183, 1.674, 0], s * half);
    b.cyl(0.173, 0.189, 0.377, brass, [s * 3.111, 0.676, 1.459], [half, 0, 0], 10);
    b.box(0.155, 3.127, 0.178, brass, [s * 3.064, 1.667, 1.394]);
    l.box(0.044, 3.049, 0.034, gold, [s * 3.064, 1.663, 1.482], undefined, 2.68);
    for (let i = 0; i < 2; i++) {
      const h = 3.67 + i * 0.63;
      beam(b, [s * (2.937 - i * 1.61), h - 1.39, -1.07], [s * 2.29, 6.51, -0.921], 0.036, brass);
      beam(b, [s * (2.937 - i * 1.61), h - 1.39, 1.04], [s * 2.29, 6.51, 0.921], 0.036, brass);
    }
    halo(group, [s * 2.149, 4.45, 0], 1.77, gold, 0.48);
    const r = new Paint();
    r.b.cyl(0.528, 0.533, 0.138, brass, [0, 0, 0], [half, 0, 0], 16);
    for (let j = 0; j < 6; j++)
      r.b.cyl(
        0.116,
        0.116,
        0.046,
        ink,
        [0.319 * Math.cos((j * PI) / 3), 0.319 * Math.sin((j * PI) / 3), 0.072],
        [half, 0, 0],
        8,
      );
    r.b.cyl(0.084, 0.084, 0.121, iron, [0, 0, 0.087], [half, 0, 0], 10);
    r.b.add(new T.TorusGeometry(0.505, 0.026, 4, 20), '#77412a', [0, 0, 0.071]);
    r.b.add(new T.TorusGeometry(0.171, 0.022, 4, 15), '#d38742', [0, 0, 0.079]);
    const m = r.finish();
    m.position.set(s * 0.541, 4.065, 1.004);
    group.add(m);
    reels.push(m);
    const rotor = new Paint();
    for (const d of [-1, 1]) rotor.b.ball(0.152, brass, [d * 0.47, 0, 0], [3.34, 0.59, 0.24], 10);
    rotor.b.cyl(0.169, 0.16, 0.27, ink, [0, 0, 0.024], [half, 0, 0], 12);
    rotor.b.cyl(0.113, 0.146, 0.121, brass, [0, 0, 0.194], [half, 0, 0], 10);
    rotor.b.cyl(0.081, 0.081, 0.039, '#9b3727', [0, 0, 0.257], [half, 0, 0], 8);
    const r2 = rotor.finish();
    r2.position.set(s * 3.111, 0.676, 1.661);
    group.add(r2);
    props.push(r2);
  }
  return {
    root: p.finish(true),
    run(t: number) {
      reels.forEach((m, j) => (m.rotation.z = (j ? 1 : -1) * t * 2.46));
      props.forEach((m, j) => (m.rotation.z = (j ? 1 : -1) * t * 9.6));
      film(t);
    },
  };
}
