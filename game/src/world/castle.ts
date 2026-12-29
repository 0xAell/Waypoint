import * as T from 'three';
import { Builder, glow } from '../core/builder';
import { Rng } from '../core/math';
import { rail, roundHead, type Point } from './craft';

const pi = Math.PI;
const stone = '#767383', ash = '#575563', trim = '#aca69c', tint = '#898292';
const iron = '#253237', slate = '#30334d', gold = '#c38a46', dark = '#1f2534';

const polar = (a: number, y: number, r: number): Point => [Math.sin(a) * r, y, Math.cos(a) * r];

/** Slender mullioned window, set against either a curved wall or a flat
 * elevation. Deep surrounds keep the light seated in the masonry. */
function lancet(
  b: Builder, l: Builder, x: number, y: number, z: number, yaw: number, light: number, scale = 1,
) {
  const surround = new Builder(), glass = new Builder();
  surround.extrude(roundHead(.698, 1.614), .393, tint, [0, -.098, -.285], undefined, 0, 4);
  surround.extrude(roundHead(.534, 1.487), .083, dark, [0, -.021, .076], undefined, 0, 4);
  surround.box(1.593, .143, .552, trim, [0, -.108, -.011]);
  if (light) {
    glass.add(new T.ShapeGeometry(roundHead(.428, 1.376), 4), light < 1 ? '#e79e5d' : '#ffbe66', [0, .063, .176], undefined, 1, light);
    surround.box(.075, 1.77, .074, iron, [0, .952, .199]);
    surround.box(.892, .085, .077, iron, [0, 1.212, .198]);
    l.merge(glass, [x, y, z], yaw, scale);
  }
  b.merge(surround, [x, y, z], yaw, scale);
}

function tower(b: Builder, l: Builder, x: number, z: number, r: number, h: number, seed: number) {
  const section = new Builder(), lamps = new Builder();
  const colour = seed % 2 ? stone : '#696778';
  // Sink a flared plinth below the lowest corner of the knoll.
  section.lathe([
    [r * 1.28,-4.2],[r * 1.255,3.824],[r * 1.206,4.29],[r * 1.131,4.64],[r,h - 2.509],
    [r + .224,h - 2.403],[r + .27,h - 2.033],[r + .14,h - 1.913],[r + .14,h - 1.286],
    [r * 1.299,h - .234],[r * 1.31,h + 1.05],[r * 1.36,h + 1.39],[r,h + 1.39],
  ], colour, undefined, undefined, 16);
  section.cyl(r * 1.237, r * 1.265, .213, tint, [0, 4.183, 0], undefined, 16);
  section.cyl(r * 1.328, r * 1.342, .158, trim, [0, .871 + h, 0], undefined, 16);
  section.cyl(r * 1.319, r * 1.288, .207, ash, [0, h - .184, 0], undefined, 16);
  for (let i = 0; i < 16; i++) {
    const a = i * pi / 8;
    rail(section, polar(a, h - 2.073, r + .032), polar(a, h - .313, r * 1.287), r * .131, tint);
    if (i % 2 === seed % 2) {
      section.box(.376, .602, .158, iron, polar(a, h + .293, r * 1.299), [0, a, 0]);
    }
  }
  const count = h > 30 ? 5 : 3;
  for (let row = 0; row < count; row++) {
    const level = (row + .41) / count;
    const y = 4.783 + level * (h - 8.164);
    const radius = r * (1.131 - .131 * (y - 3.691) / (h - 7.149));
    for (let i = 0; i < 4; i++) {
      const a = pi * (i * .5 + ((row + seed) % 2 ? .069 : -.069));
      const [wx, wy, wz] = polar(a, y, radius);
      const light = [1.86, 0, .724, 1.218, 0, 1.391, 0][(row * 3 + i * 2 + seed) % 7];
      lancet(section, lamps, wx, wy, wz, a, light, r > 4 ? 1.28 : 1);
    }
  }

  // A kicked eave and three slate courses distinguish the roofline from
  // the pines on the hillside, even in silhouette against the moon.
  const cap = h + 1.416, apex = cap + r * 3.38;
  section.lathe([
    [0,cap - .05],[r * 1.426,cap - .05],[r * 1.478,cap + .161],[r * 1.415,cap + .296],
    [r * 1.07,cap + .659 * r],[r * 1.114,cap + .672 * r],
    [r * .737,cap + 1.427 * r],[r * .786,cap + 1.433 * r],
    [r * .361,cap + 2.38 * r],[r * .406,cap + 2.421 * r],[.107,apex],[0,apex],
  ], slate, undefined, undefined, 16);
  for (let i = 0; i < 8; i++) {
    const a = i * pi / 4;
    rail(section, polar(a, cap + .23, r * 1.429), polar(a, cap + .684 * r, r * 1.10), .091, '#55516c');
    rail(section, polar(a, cap + .684 * r, r * 1.10), [0, apex, 0], .093, '#494b5e');
  }
  const pole = seed === 4 ? 3.98 : 1.868;
  section.cyl(.091, .181, pole, gold, [0, apex + pole * .459, 0], undefined, 8);
  section.ball(.231, gold, [0, apex + pole * .946, 0], 1, 8);
  b.merge(section, [x, 0, z]);
  l.merge(lamps, [x, 0, z]);
  return apex + pole * .855;
}

function curtainWall(b: Builder, l: Builder) {
  b.box(30, 17, 24, ash, [0, 4.5, 0]);
  b.box(30.54, .43, 24.54, stone, [0, 11.368, 0]);
  b.box(30.725, .499, 24.739, tint, [0, 12.882, 0]);
  for (const side of [-1, 1]) {
    for (let j = -6; j <= 6; j++) {
      b.box(1.077, 1.251, .923, stone, [j * 1.92, 13.642, side * 11.91]);
      b.box(1.22, .179, 1.056, tint, [j * 1.92, 14.341, side * 11.91]);
    }
    for (let j = -5; j <= 5; j++) b.box(.876, 1.296, 1.127, stone, [side * 14.992, 13.67, j * 1.989]);
    for (const x of [4.685, 8.922]) {
      lancet(b, l, side * x, 7.572, 12.006, 0, x > 6 ? 1.37 : .79, 1.214);
      b.box(.826, 9.114, 1.013, stone, [side * (x + 1.96), 6.768, 12.048]);
    }
  }

  // The gate is uphill from the stop. Its upper fanlight and lanterns
  // pick it out above the crest from the normal driving camera.
  b.extrude(roundHead(3.348, 4.874), .9, tint, [0, 3.135, 11.859]);
  b.extrude(roundHead(2.748, 4.349), .37, iron, [0, 3.946, 12.51]);
  l.add(new T.ShapeGeometry(roundHead(2.36, .028)), '#ffa955', [0, 8.231, 12.923], undefined, 1, 1.814);
  for (let j = 0; j <= 6; j++) {
    const a = j * pi / 6;
    rail(b, [0, 8.291, 12.975], [2.517 * Math.cos(a), 8.291 + 2.517 * Math.sin(a), 12.975], .122, iron);
  }
  for (const d of [-1, 1]) {
    b.box(2.347, 4.071, .17, '#51362d', [d * 1.225, 6.14, 12.914]);
    b.box(.786, 5.318, 1.267, stone, [d * 2.996, 5.911, 12.376]);
    for (const h of [4.474, 7.725, 8.421]) b.box(.984, .307, 1.35, trim, [d * 2.996, h, 12.392]);
    b.cyl(.29, .313, .667, iron, [d * 2.932, 6.389, 13.285], undefined, 8);
    l.cyl(.185, .253, .788, '#ffb764', [d * 2.932, 6.923, 13.288], undefined, 8, 2.429);
  }
  for (let i = 0; i < 5; i++) b.box(5.187 + i * .329, 1.122, .671, stone, [0, 3.462 - i * .156, 13.213 + i * .632]);

  // Raised keep with a hall, parapet, bartizans and a banded roof.
  b.box(16, 22, 14, stone, [2, 11, -2]);
  for (const y of [15.261, 20.519, 21.576]) b.box(16.456, .375, 14.57, tint, [2, y, -2]);
  for (let i = -3; i <= 3; i++) {
    const a = 2 + i * 2.12;
    lancet(b, l, a, 16.563, 5.004, 0, [0, .663, 1.364, 1.97, 0, 1.109, .54][i + 3], 1.429);
    b.box(1.519, 1.211, 1.176, tint, [a, 22.491, 4.593]);
  }
  for (const x of [-5.916, 9.916]) {
    b.cyl(1.339, .818, 6.835, stone, [x, 19.824, 4.91], undefined, 10);
    b.cyl(1.481, 1.376, .462, tint, [x, 23.069, 4.91], undefined, 10);
    b.cone(1.707, 5.161, slate, [x, 25.861, 4.91], undefined, 10);
    b.ball(.197, gold, [x, 28.47, 4.91], 1, 6);
  }
}

function pennant(x: number, y: number, z: number) {
  const geo = new T.PlaneGeometry(5.2, 1.56, 12, 2);
  const { position, uv } = geo.attributes;
  for (let k = 0; k < uv.count; k++) {
    const u = uv.getX(k), v = uv.getY(k);
    const hem = v === .5 ? 3.383 : 5.146;
    position.setXYZ(k, x - u * hem, y - v * (1.59 - u * .37) - .65 * u, z);
  }
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ color: '#9b3d33', side: T.DoubleSide }));
  geo.boundingSphere = new T.Sphere(new T.Vector3(x - 2, y - 1, z), 4.3);
  return { mesh, update(t: number) {
    if (!mesh.parent?.visible) return;
    for (let k = 0; k < uv.count; k++) {
      const u = uv.getX(k);
      position.setZ(k, z + .75 * u * Math.sin(t * 1.729 - 8.384 * u + .384 * uv.getY(k)));
    }
    position.needsUpdate = true;
  }};
}

/** Fourteen independent, scalloped wing silhouettes in one small dynamic buffer. */
function roost(rng: Rng) {
  const birds = Array.from({ length: 14 }, () => ({
    r: rng.range(12, 30), h: rng.range(26, 46), p: rng.range(0, 6.28), v: rng.range(.3, .7),
  }));
  const indices: number[] = [];
  const wing: Point[] = [
    [0, 0, -.267], [.517, .136, -.371], [1, .277, -.178],
    [.62, .177, .056], [.457, .137, .252], [.19, .068, .106], [0, 0, .344],
  ];
  const count = birds.length * 2 * wing.length;
  const vertex = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
  for (let i = 0; i < count; i += wing.length) {
    for (let j = 1; j < wing.length - 1; j++) indices.push(i, i + j, i + j + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', vertex);
  geo.setIndex(indices);
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 36, 0), 37);
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ color: '#0c1018', side: T.DoubleSide }));
  return { mesh, update(t: number) {
    let k = 0;
    for (const bird of birds) {
      const a = bird.p + t * bird.v, c = Math.cos(a), s = Math.sin(a);
      const y = bird.h + Math.sin(t * 1.3 + bird.p) * 2;
      const flap = Math.sin(t * 14 + bird.p) * 1.92;
      for (let side = -1; side <= 1; side += 2) {
        for (const [u, v, w] of wing) {
          const radius = bird.r + u * side;
          vertex.setXYZ(k++, c * radius - s * w, y + flap * v, s * radius + c * w);
        }
      }
    }
    vertex.needsUpdate = true;
  }};
}

export function castleHill(x: number, y: number, z: number, yaw: number, rng: Rng) {
  const fortress = new T.Group();
  fortress.position.set(x, y, z);
  fortress.rotation.y = yaw;
  const b = new Builder(), lights = new Builder();
  curtainWall(b, lights);
  tower(b, lights, -15, 12, 3.4, 24, 0);
  tower(b, lights, 15, 12, 3.4, 20, 1);
  tower(b, lights, -15, -12, 3.6, 30, 2);
  tower(b, lights, 15, -12, 3, 22, 3);
  const peak = tower(b, lights, 3, -4, 4.4, 40, 4);
  const flag = pennant(3, peak, -4), bats = roost(rng);
  const moonlit = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#393b51', emissiveIntensity: .158 });
  fortress.add(b.mesh(moonlit), lights.mesh(glow, false), flag.mesh, bats.mesh);
  return { fortress, update(t: number) {
    if (!fortress.parent?.parent?.visible) return;
    flag.update(t);
    bats.update(t);
  }};
}
