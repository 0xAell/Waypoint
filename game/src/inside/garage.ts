import * as T from 'three';
import { block, shop } from './frontage';
import { Panels } from './panels';
import { poster, signs, title } from './insignia';
import { shopSheets } from './shops';
import { Paint, beam, star, halo, ink, gold, brass, rust, jade, milk, wood, PI } from './art';
import { clockFace } from './terminus';

// The city end of the arcade. Seen through the aisle camera from one
// side and across the water from the other, so leave a real hole in it.
export function garage(scene: T.Scene) {
  const front = new T.Group();
  front.name = 'Row Twelve';
  const shops: T.Group[] = [];
  const back = new Panels(), atlas = shopSheets();
  front.position.z = 8.42;
  front.rotation.y = PI;
  scene.add(front);
  const p = new Paint(),
    { b, l, group } = p;
  const drives: T.Group[] = [];
  // Leave the outside platform exposed beyond world z = 14.02.
  b.box(42, 1, 7.9, ink, [0, -0.538, -1.65]);
  b.box(8.03, 8.17, 3.7, '#435261', [0, 7.13, -2.22]);
  b.box(7.8, 5.01, 1.34, '#143843', [0, 5.832, -0.727]);
  b.box(7.34, 0.226, 0.539, brass, [0, 7.31, 0.024]);
  b.box(8.363, 0.263, 4.34, ink, [0, 11.263, -2.1]);
  b.box(8.643, 0.123, 4.58, brass, [0, 11.456, -2.11]);
  b.cone(5.72, 4.63, '#80434a', [0, 13.836, -2.1], [0, PI / 4, 0], 4);
  b.box(3.76, 0.22, 1.31, ink, [0, 2.979, -0.033]);
  b.box(3.74, 0.069, 0.98, brass, [0, 2.896, 0.052]);
  for (const s of [-1,1]) l.box(0.57,0.041,0.25, milk, [s*0.89,2.84,0.51],undefined,1.47);
  b.torus(1.714, 0.194, brass, [0, 5.164, 0.08]);
  b.torus(1.823, 0.047, wood, [0, 5.164, 0.044]);
  l.torus(1.531, 0.04, gold, [0, 5.164, 0.23], undefined, PI * 2, 2.54);
  const big = clockFace(1.533);
  big.hour.position.set(0, 5.164, 0.061);
  group.add(big.hour);
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12;
    l.ball(0.053, gold, [Math.sin(a) * 1.699, 5.164 + Math.cos(a) * 1.699, 0.27], 1, 6, 3.09);
  }
  const enamel = new Panels();
  b.box(6.877, 1.394, 0.357, ink, [0, 7.945, 0.044]);
  b.box(6.737, 1.321, 0.213, brass, [0, 7.945, 0.173]);
  enamel.front(0, 7.945, 0.288, 6.64, 1.26, '#ffefe5', title(3), 1.351);
  for (const side of [-1, 1]) {
    b.box(2.61, 5.744, 0.45, '#243856', [side * 2.62, 2.831, -0.338]);
    b.box(2.588, 3.2, 0.47, wood, [side * 2.623, 1.55, -0.264]);
    b.box(0.193, 3.11, 0.57, brass, [side * 1.398, 1.566, 0.086]);
    b.box(0.047, 2.85, 0.08, wood, [side * 1.383, 1.473, 0.391]);
    b.box(1.86, 2.26, 0.182, '#1c3f43', [side * 2.621, 1.63, 0.08]);
    back.front(side * 2.621, 1.621, 0.179, 1.799, 1.961, '#ffebde', atlas.room(side > 0 ? 20 : 23), 1.16);
    for (const y of [0.672, 1.923, 2.563]) b.box(1.864, 0.063, 0.131, ink, [side * 2.622, y, 0.211]);
    for (const d of [-1, 1]) b.box(0.053, 1.942, 0.092, ink, [side * (2.621 + d * 0.314), 1.603, 0.224]);
    for (let k = 0; k < 4; k++) {
      const x = side * (1.966 + k * 0.428);
      const h = [0.481, 0.634, 0.421, 0.514][k];
      const color = [rust, jade, wood, ink][k];
      b.box(0.351, h, 0.261, color, [x, 0.688 + h / 2, 0.31]);
      for (const d of [-1, 1]) b.box(0.027, h, 0.27, brass, [x + d * 0.096, 0.688 + h / 2, 0.311]);
      b.add(new T.TorusGeometry(0.068, 0.019, 5, 9, PI), brass, [x, 0.692 + h, 0.309]);
      b.box(0.074, 0.072, 0.028, milk, [x, 0.592 + h, 0.442], [0, 0, 0.185]);
    }
    b.box(2.038, 0.129, 0.492, brass, [side * 2.623, 0.619, 0.207]);
    const x = side * 3.901;
    b.cyl(0.277, 0.3, 8.976, ink, [x, 4.46, -0.018], undefined, 12);
    for (const y of [0.21, 0.54, 2.897, 5.25, 7.28, 8.51])
      b.cyl(0.328, 0.346, 0.136, brass, [x, y, -0.026], undefined, 12);
    for (const h of [3.86, 6.52]) star(l, [side * 2.813, h, 0.146], 0.364, milk, 2.38);
    for (let k = 0; k < 4; k++) b.box(1.32, 0.084, 0.108, brass, [side * 2.84, 4.829 + k * 0.193, 0.129]);
    // The exposed winding gears turn in opposite directions.
    const gear = new Paint(),
      arm = gear.b;
    arm.torus(1, 0.134, brass);
    arm.torus(0.28, 0.083, brass);
    for (let i = 0; i < 21; i++) {
      const a = (i * 2 * PI) / 21;
      arm.box(0.179, 0.25, 0.123, brass, [Math.sin(a) * 1.181, Math.cos(a) * 1.181, 0], [0, 0, -a]);
      if (i % 3 === 0) beam(arm, [0, 0, 0], [Math.sin(a), Math.cos(a), 0], 0.053, brass);
    }
    l.ball(0.153, gold, [side * 1.48, 9.932, 0.071], 1, 10, 2.42);
    const m = gear.finish();
    m.position.set(side * 1.48, 9.932, -0.139);
    drives.push(m);
    group.add(m);
    for (let j = 0; j < 2; j++) {
      const bay = shop(scene, side < 0 ? 23 - j : 24 + j, true);
      bay.scale.set(0.892, 1, 0.805);
      bay.position.set(side * (6.802 + j * 5.34), 0, -0.767);
      shops.push(bay);
    }
    // The angled corner joins the last awning to the side arcade.
    b.box(6.52, 8.59, 5.7, ink, [side * 17.275, 4.29, -2.521]);
    b.box(0.85, 8.635, 1.823, '#2b4754', [side * 14.33, 4.296, 0.899]);
    for (const y of [0.211, 0.482, 3.06, 3.294, 6.834])
      b.box(0.936, 0.088, 1.947, brass, [side * 14.344, y, 0.936]);
    const wall = side * 13.823;
    b.box(0.116, 1.733, 1.391, wood, [side * 13.89, 1.863, 0.866]);
    b.box(0.048, 1.679, 1.31, brass, [side * 13.854, 1.863, 0.866]);
    const a = 0.866 - side * 0.612, c = 0.866 + side * 0.612;
    enamel.quad([wall, 1.069, a], [wall, 1.069, c], [wall, 2.657, c], [wall, 2.657, a],
      '#f5dfbf', poster(side === 1 ? 1 : 0));
    for (let k = 0; k < 12; k++) {
      const x = side * (4.47 + k * 0.81);
      const y = 7.632 - 1.105 * Math.sin(k * PI / 11);
      l.add(new T.IcosahedronGeometry(0.065), gold, [x, y - 0.11, 0.264], undefined, 1, 2.538);
      if (k < 11) beam(b, [x, y, 0.264], [x + 0.811 * side, 7.632 - 1.105 * Math.sin((k + 1) * PI / 11), 0.264], 0.016, ink);
    }
    b.box(0.043, 0.016, 3.046, gold, [side * 1.606, 0.015, 1.916]);
    for (let k = 0; k < 4; k++)
      b.box(0.318, 0.012, 0.112, brass, [side * 1.44, 0.017, 1.71 + k * 0.472], [0, side * 0.372, 0]);
    halo(group, [side * 1.421, 1.32, 0.51], 2.95, '#e98243', 0.241);
  }
  // Worn runner continues the bus aisle onto the pavement.
  b.box(2.25, 0.012, 2.94, '#643b3a', [0, 0.009, 1.28]);
  for (const x of [-1.028,1.028]) b.box(0.031,0.009,2.89,brass,[x,0.016,1.28]);
  for (let j = 0; j < 3; j++) b.box(2.11, 0.01, 0.022, brass, [0, 0.017, 2.59 - j * 0.054]);
  const mat = p.finish();
  enamel.hang(front, signs());
  back.hang(front, atlas.inside);
  front.add(mat, block(shops));
  return {
    front,
    update: (time: number) => {
      big.hand.rotation.z = -time * 0.119;
      drives.forEach((mesh, i) => (mesh.rotation.z = time * (i ? 1 : -1) * 0.32));
    },
  };
}
