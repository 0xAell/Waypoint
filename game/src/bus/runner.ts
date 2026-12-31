import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { smooth, Rng } from '../core/math';
import { sweep } from '../core/sweep';
import { waypoint } from './waypoint';
import { wool } from './cloth';

const pi = Math.PI;
let moquette: T.MeshLambertMaterial;
// Woven cover for the engine inspection panels. The same dye lot is in
// the street bus and on the long aisle. The outboard stripes stay straight
// in pattern space even as the carpet flares into a shop runner.
function yarn() {
  if (moquette) return moquette;
  const map = canvasTexture(704, 832, (p, w, h) => {
    const rng = new Rng(5712);
    const field = p.createLinearGradient(0, 0, w, 0);
    for (const [t, c] of [
      [0, '#311d24'],
      [0.06, '#673038'],
      [0.1, '#4a2029'],
      [0.2, '#61282e'],
      [0.4, '#763438'],
      [0.5, '#773537'],
      [0.8, '#5f282e'],
      [0.93, '#482029'],
      [1, '#311b22'],
    ] as const)
      field.addColorStop(t, c);
    p.fillStyle = field;
    p.fillRect(0, 0, w, h);
    function diamond(x: number, y: number, rx: number, ry: number, c: string) {
      p.fillStyle = c;
      p.beginPath();
      p.moveTo(x, y - ry);
      p.lineTo(x + rx, y);
      p.lineTo(x, y + ry);
      p.lineTo(x - rx, y);
      p.fill();
    }
    // The woven line matches the roundel on the flank. Restrict the
    // brighter thread to the stops so the distant pile stays maroon.
    for (let row = -1; row <= 8; row++)
      for (let j = 0; j < 6; j++) {
        const x = w * 0.5 + (j - 2.5 + 0.5 * (Math.abs(row) % 2)) * 93,
          y = (row * h) / 8;
        if (x < 95 || x > w - 95) continue;
        p.save();
        p.translate(x, y);
        if (row % 2) p.rotate(pi);
        diamond(0, 0, 42, 47, '#5d2a2e');
        diamond(0, 0, 38, 43, row % 2 ? '#773a39' : '#682d32');
        p.strokeStyle = rng.chance(0.3) ? '#875046' : '#995950';
        p.lineWidth = 3.6;
        p.lineJoin = 'round';
        p.beginPath();
        for (const [x, y] of waypoint.line) p.lineTo((x - 50) * 0.55, (y - 32) * 0.49);
        p.stroke();
        for (const d of [-1, 1]) {
          diamond(23 * d, -11, 3.6, 4.1, '#bd8b64');
          diamond(0, 29 * d, 3.2, 5, '#b65c4d');
        }
        diamond(0, -6, 4.6, 6, '#b47850');
        p.restore();
      }
    for (const d of [-1, 1]) {
      p.save();
      p.translate(d < 0 ? w : 0, 0);
      p.scale(d, 1);
      for (const [x, width, color] of [
        [0, 4, '#331725'],
        [5, 3, '#b1714a'],
        [11, 2, '#c8945f'],
        [18, 42, '#572234'],
        [19, 4, '#99523b'],
        [56, 4, '#ae6741'],
        [65, 2, '#c9925e'],
        [73, 4, '#542039'],
      ] as const) {
        p.fillStyle = color;
        p.fillRect(x, 0, width, h);
      }
      for (let i = -1; i <= 16; i++) {
        const y = (i * h) / 16;
        diamond(39, y, 15, 23, '#b67c59');
        diamond(39, y, 10, 16, '#9e473b');
        diamond(39, y, 5, 8, '#c2a06a');
        diamond(75, y + 26, 3.5, 5, '#c57d53');
        for (let k = 0; k < 5; k++) {
          p.fillStyle = '#9e5a40';
          p.fillRect(3, y + k * 10, 5, 2);
        }
      }
      p.restore();
    }
    // Interrupted pile from traffic down the centre; occasional short fibres.
    for (let i = 0; i < 6500; i++) {
      const x = w * rng.next(),
        y = h * rng.next();
      p.fillStyle = rng.chance(0.55) ? 'rgba(255,199,132,.15)' : 'rgba(44,17,28,.28)';
      p.fillRect(x, y, rng.range(0.5, 1.99), rng.range(1, 5));
    }
    // The two flattened tracks are never quite centred. Light catches
    // their short pile and darkens the upright fibres along the selvage.
    const wear = p.createLinearGradient(0,0,w,0);
    for (const [u, alpha] of [[0,0],[.15,0],[.31,.083],[.48,.012],[.63,.069],[.8,0],[1,0]])
      wear.addColorStop(u,'rgba(217,170,113,' + alpha + ')');
    p.fillStyle = wear;
    p.fillRect(0,0,w,h);
    wool(p, w, h, 91622, 0.87);
  });
  map.wrapT = T.RepeatWrapping;
  map.anisotropy = 12;
  return (moquette = new T.MeshLambertMaterial({ map, vertexColors: true }));
}

// Both meshes use the last tread as the origin of the weave. The
// shop uses the opposite X and Z axes.
const repeat = 1.047;

export function carpet(
  parent: T.Group,
  start: number,
  end: number,
  center: (z: number) => number,
  halfWidth: (z: number) => number,
  y: number,
  join?: { z: number; direction: -1 | 1 },
) {
  const rug = sweep(
    start,
    end,
    Math.ceil((end - start) * 8),
    (z) => {
      const x = center(z),
        r = halfWidth(z);
      return [
        [x - r, y - 0.008, 0, 0.5],
        [x - r + 0.004, y, 0.005, 0.908],
        [x - r * 0.76, y + 0.001, 0.12, 0.956],
        [x, y + 0.001, 0.5],
        [x + r * 0.76, y + 0.001, 0.88, 0.956],
        [x + r - 0.004, y, 0.995, 0.908],
        [x + r, y - 0.008, 1, 0.5],
      ];
    },
    repeat,
  );
  if (join) {
    const { uv, position, color } = rug.attributes;
    const at = uv.getY(uv.count - 1) - (end - join.z) / repeat;
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, (uv.getY(i) - at) * join.direction);
      const distance = join.z - position.getZ(i);
      const taper = smooth(.76, 0, distance);
      const light = color.getX(i) * (1 + (join.direction < 0 ? -.136 : .134) * taper);
      color.setXYZ(i, light, light, light);
      if (join.direction < 0) {
        uv.setX(i, 1 - uv.getX(i));
        // Carry the pile up the very shallow rise in the parquet.
        position.setY(i,position.getY(i)-.010 * taper);
      } else position.setY(i, position.getY(i)+.004*taper);
    }
    rug.computeVertexNormals();
  }
  const m = new T.Mesh(rug, yarn());
  m.receiveShadow = true;
  m.name = 'Alderwick · inspection runner';
  parent.add(m);
}
// Clear the last pair of handles before stepping out around the rear
// wheel. The runner and the passengers both follow this centreline.
export const aisleBends = [2.376, 2.697, 3.788, 4.15] as const;
export const saloonLine = (z: number) =>
  .214 * smooth(aisleBends[0], aisleBends[1], z) * (1 - smooth(aisleBends[2], aisleBends[3], z));
