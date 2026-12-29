import * as T from 'three';
import { Builder, canvasTexture } from '../core/builder';
import { bodies } from './chart';

function sloop(index: number) {
  const b = new Builder('indexed');
  const white = '#fcf6df',
    trim = ['#af3226', '#458584', '#2d486e', '#56708e', '#e09f30', '#ac4029', '#486352'][index];
  const wood = '#8b6040';
  b.ball(0.49, trim, [0, 0.024, 0], [1.18, 0.229, 0.29], 12);
  b.ball(0.53, '#f9eac4', [0, 0.094, 0], [1, 0.094, 0.251], 12);
  b.box(0.42, 0.09, 0.228, wood, [-0.129, 0.147, 0]);
  b.box(0.457, 0.021, 0.23, white, [-0.123, 0.192, 0]);
  b.cyl(0.007, 0.013, 1.39, wood, [0.074, 0.807, 0], undefined, 8);
  b.box(0.529, 0.021, 0.018, wood, [-0.173, 0.27, 0]);
  function sail(start: number, h: number, w: number, shade: string) {
    const f = 0.014;
    const s = new T.Shape();
    s.moveTo(0, 0);
    s.lineTo(0, h);
    s.quadraticCurveTo(w * 0.41, h * 0.46, w, 0);
    s.lineTo(0, 0);
    b.extrude(s, 0.007, shade, [start, 0.293, f], [0, w < 0 ? 0.24 : -0.15, 0]);
  }
  sail(0.05, 1.165, -0.484, white);
  sail(0.103, 0.895, 0.398, index % 2 ? '#f4cf8d' : white);
  for (let j = 0; j < 2; j++)
    b.box(0.362 - j * 0.055, 0.056, 0.028, trim, [-0.142 + j * 0.026, 0.483 + j * 0.099, 0.06], [0, 0.24, 0]);
  b.box(0.159, 0.064, 0.018, trim, [0.001, 1.485, 0.006]);
  return b.mesh(undefined, false);
}
function wash() {
  const map = canvasTexture(128, 192, (ctx) => {
    for (let j = 0; j < 128; j++) {
      const y = j / 128;
      ctx.fillStyle = `rgba(244,252,226,${0.45 * (1 - y)})`;
      for (const s of [-1, 1]) {
        const x = 64 + s * (0.49 * j + Math.sin(y * 97) * 2.2);
        ctx.fillRect(x - 2, j * 1.5, 3.85, 2);
        if (Math.cos(y * 88) > 0.2) ctx.fillRect(x - s * 13, j * 1.5 - 11, 4.4, 2.1);
      }
    }
  });
  return new T.MeshBasicMaterial({ map, transparent: true, opacity: 0.65, depthWrite: false });
}
/** Radio-controlled model yachts on separate courses on the same clock as
 * the traffic. A helmsman's change of tack is visible from the promenade. */
export function flotilla(root: T.Group) {
  const basin = bodies[1];
  const paint = wash();
  const trail = new T.PlaneGeometry(1.02, 2.84).rotateX(-Math.PI * 0.5);
  const group = new T.Group();
  group.name = 'Conservatory Water · model yacht club';
  root.add(group);
  const boats = Array.from({ length: 7 }, (_, i) => {
    const boat = sloop(i);
    boat.name = 'Skiff ' + (i + 1);
    group.add(boat);
    const spray = new T.Mesh(trail, paint);
    spray.name = 'Skiff wake';
    group.add(spray);
    const radius = 26 - i * 2.97,
      length = 48 - i * 4.9;
    return { boat, spray, radius, length, offset: 1.592 + i * 2.047 };
  });
  return (z: number, t: number, reduced: boolean) => {
    group.visible = Math.abs(z + 1207) < 217;
    if (!group.visible) return;
    for (const [i, { boat, spray, radius, length, offset }] of boats.entries()) {
      const phase = offset + (reduced ? 0 : t * (0.028 + i * 0.0031));
      const c = Math.cos(phase),
        s = Math.sin(phase);
      const x = -101 + radius * c,
        d = -1206 + length * s;
      const yaw = Math.atan2(-length * c, -radius * s);
      const roll = reduced ? 0 : Math.sin(t * 3.34 + i) * 0.023;
      boat.position.set(x, basin.level + 0.008 + roll * 0.22, d);
      boat.rotation.set(0.136 * c + roll, yaw, -roll * 0.26, 'YXZ');
      spray.position.set(x - Math.cos(yaw) * 1.59, basin.level + 0.009, d + Math.sin(yaw) * 1.59);
      spray.rotation.y = yaw - Math.PI / 2;
      spray.visible = !reduced;
    }
  };
}
