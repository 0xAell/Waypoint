import * as T from 'three';
import { Builder, canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { elevation } from '../manhattan/line';
import type { Colliders } from '../world/colliders';
import { bodies, gates } from './chart';

export function railings(root: T.Group, col: Colliders) {
  const r = new Rng(8765);
  const lumps: { mesh: T.Mesh; z: number }[] = [];
  for (const [k, body] of bodies.entries()) {
    const { points, level: y } = body;
    const blocks = new Map<number, Builder>();
    for (const [i, [x, z]] of points.entries()) {
      const [u, v] = points[(i + 1) % points.length];
      const dx = u - x,
        dz = v - z,
        d = Math.hypot(dx, dz),
        yaw = Math.atan2(-dz, dx);
      if (d < 0.001 || Math.max(x, u) < -473) continue;
      const a = (x + u) / 2,
        c = (z + v) / 2;
      const cell = Math.floor(c / 122);
      const b = blocks.get(cell) ?? new Builder('indexed');
      blocks.set(cell, b);
      if (Math.max(x, u) > -248)
        col.add({
          x: a,
          z: c,
          yaw,
          hx: d * 0.5 + 0.03,
          hz: k === 2 ? 0.38 : 0.22,
          surface: k === 0 ? 'rail' : 'masonry',
        });
      if (k === 2) {
        const n = Math.ceil(d / 0.94);
        for (let j = 0; j < n; j++) {
          const t = j / n;
          b.add(
            new T.IcosahedronGeometry(0.754, 0),
            r.pick(['#5a5b4e', '#70665d', '#656559', '#777064', '#574e4c']),
            [x + t * dx, y + 0.049, z + t * dz],
            [r.range(-0.17, 0.17), yaw, 0.05],
            [1.33, r.range(0.65, 1.15), r.range(0.55, 0.99)],
          );
        }
        continue;
      }
      b.box(d + 0.091, 0.73, 0.471, '#746e61', [a, y + 0.069, c], [0, yaw, 0]);
      b.box(d + 0.08, 0.18, 0.58, i % 6 ? '#b3a890' : '#bdb7a6', [a, y + 0.39, c], [0, yaw, 0]);
      if (k === 0) {
        b.box(d + 0.046, 0.048, 0.061, '#273336', [a, y + 1.496, c], [0, yaw, 0]);
        b.box(d + 0.05, 0.048, 0.061, '#36382f', [a, y + 0.62, c], [0, yaw, 0]);
        const n = Math.ceil(d / 2.8);
        for (let j = 0; j < n; j++) {
          const t = j / n;
          b.cyl(0.059, 0.075, 1.28, '#243735', [x + t * dx, y + 1.04, z + t * dz], undefined, 6);
          for (let q = 1; q < 11; q++) {
            const s = (j + q / 11) / n;
            b.box(0.023, 1.01, 0.023, '#354442', [x + s * dx, y + 1.048, z + s * dz], [0, yaw, 0]);
          }
        }
      }
    }
    for (const [j, b] of blocks) {
      const mesh = b.mesh(undefined, false);
      mesh.name = body.name + ' · bank';
      root.add(mesh);
      lumps.push({ mesh, z: (j + 0.5) * 122 });
    }
  }
  const plaques = canvasTexture(640, 2048, (ctx) => {
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i],
        y = i * 222;
      ctx.fillStyle = '#193935';
      ctx.fillRect(0, y, 640, 214);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#d4c39a';
      ctx.strokeRect(11, y + 11, 618, 192);
      ctx.fillStyle = '#d6c99d';
      ctx.font = '600 35px "Barlow Condensed",serif';
      ctx.textAlign = 'center';
      ctx.fillText('C E N T R A L   P A R K', 320, y + 69);
      ctx.font = 'bold 69px Georgia,serif';
      ctx.fillStyle = '#fff8d9';
      ctx.fillText(g.name, 320, y + 159, 560);
    }
  });
  const ink = new T.MeshLambertMaterial({ map: plaques });
  for (const [i, q] of gates.entries()) {
    const sign = new T.PlaneGeometry(1.861, 0.621);
    const uv = sign.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setY(j, 1 - (i * 222 + 214 * (1 - uv.getY(j))) / 2048);
    const mesh = new T.Mesh(sign, ink);
    const z = q.z - 6.922;
    mesh.position.set(-12.397, elevation(z) + 0.776, z);
    mesh.rotation.y = Math.PI * 0.5;
    mesh.name = q.name;
    root.add(mesh);
  }
  return (z: number, small: boolean) => {
    for (const t of lumps) t.mesh.visible = Math.abs(t.z - z) < (small ? 260 : 422);
  };
}
