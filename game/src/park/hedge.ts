import * as T from 'three';
import { Rng } from '../core/math';
import { canvasTexture } from '../core/builder';
import { openSpace, rise, clearGround } from './chart';

// A cut twig with opposing leaves. Distance reduces the number of sprays
// drawn, not the number of plants or their position around the footpath.
function spray(tall: boolean) {
  const r = new Rng(tall ? 9901 : 9932);
  const map = canvasTexture(256, 256, (ctx) => {
    for (let j = 0; j < (tall ? 14 : 27); j++) {
      const u = r.range(-1, 1),
        x = 128 + u * 112,
        y = r.range(12, tall ? 119 : 154) + u * u * 70;
      const bx = 126 + r.range(-22, 22);
      if (!tall) {
        const px = r.range(8, 248);
        ctx.fillStyle = r.pick(['#f9e891', '#abce6f', '#bbad65', '#dce897', '#acb382']);
        ctx.beginPath();
        ctx.moveTo(px, 256);
        ctx.quadraticCurveTo(px, (y + 256) / 2, x, y);
        ctx.quadraticCurveTo(px + 8, (y + 256) / 2, px + 12, 256);
        ctx.fill();
        if (r.next() < 0.17) {
          ctx.fillStyle = '#fef0ac';
          for (let i = 0; i < 6; i++) {
            ctx.beginPath();
            ctx.ellipse(x + (i % 2 ? 4 : -4), y - 5 * i, 6, 3, 0.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        continue;
      }
      ctx.strokeStyle = '#b5a881';
      ctx.lineWidth = 2.21;
      ctx.beginPath();
      ctx.moveTo(bx, 256);
      ctx.lineTo(x, y);
      ctx.stroke();
      const c = Math.atan2(y - 256, x - bx);
      for (let k = 0; k < 11; k++) {
        const t = k * 0.08;
        ctx.save();
        ctx.translate(x + (bx - x) * t, y + (256 - y) * t);
        ctx.rotate(c + (k % 2 ? -1 : 1) * r.range(0.4, 1.52));
        const h = r.range(10, 31);
        ctx.fillStyle = r.pick(['#acb770', '#ebdea1', '#eef8a5', '#88995e', '#c3d596', '#f8ec99']);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(h * 0.29, -h * 0.53, h, 0);
        ctx.quadraticCurveTo(h * 0.52, h * 0.58, 0, 0);
        ctx.fill();
        ctx.fillStyle = '#fff1bb8a';
        ctx.fillRect(0, -0.67, h * 0.87, 1.56);
        ctx.restore();
      }
      if (j % 4 === 0) {
        ctx.fillStyle = '#ffb6a3';
        for (let i = 0; i < 9; i++) {
          ctx.beginPath();
          ctx.arc(x + r.range(-8, 8), y + r.range(-8, 8), 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  });
  map.anisotropy = 2;
  const mat = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.39 });
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;',
    );
  };
  mat.customProgramCacheKey = () => 'viburnum';
  return mat;
}
function patch(tall: boolean, layers: number) {
  const verts: number[] = [],
    norm: number[] = [],
    uv: number[] = [],
    color: number[] = [],
    index: number[] = [];
  const r = new Rng(45);
  for (let i = 0; i < layers; i++) {
    const a = 2.4 * i + 1.32,
      d = tall && i > 3 ? 0.19 + (i % 6) * 0.044 : 0;
    const dx = Math.sin(a),
      dz = Math.cos(a),
      w = tall ? (i < 4 ? 0.73 : r.range(0.42, 0.74)) : 0.727,
      h = r.range(0.73, 1.12);
    const bx = d * dx,
      bz = d * dz;
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const off = (2 * u - 1) * w;
      const roll = (tall ? 0.44 : 0.18) * (v - 0.14);
      verts.push(bx + off * dz + roll * dx, h * v - 0.039, bz - off * dx + roll * dz);
      norm.push(dx * 0.45, 0.83, dz * 0.45);
      const q = (0.41 + v * 0.83) * r.range(0.68, 1.18);
      color.push(q, q, q);
      uv.push(u, v);
    }
    index.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3);
  }
  const geo = new T.BufferGeometry();
  for (const [name, arr] of Object.entries({ position: verts, normal: norm, uv, color }))
    geo.setAttribute(name, new T.Float32BufferAttribute(arr, name === 'uv' ? 2 : 3));
  geo.setIndex(index);
  return geo;
}
interface Spot {
  x: number;
  z: number;
  m: T.Matrix4;
  c: T.Color;
}
export function hedge(scene: T.Scene) {
  const r = new Rng(40251),
    body = new T.Object3D();
  const branch = spray(true),
    herbs = spray(false);
  const grove = new T.InstancedMesh(patch(true, 6), branch, 714);
  const near = new T.InstancedMesh(patch(true, 11), branch, 234);
  const field = new T.InstancedMesh(patch(false, 4), herbs, 2084);
  grove.name = 'Mapleleaf viburnum';
  near.name = 'Berry sprays';
  field.name = 'Bronze sedge';
  const shrubs: Spot[] = [],
    grass: Spot[] = [];
  scene.add(grove, near, field);
  near.castShadow = true;
  for (const m of [grove, near, field]) {
    m.receiveShadow = true;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  function place(spots: Spot[], x: number, z: number, h: number, w: number, ink: string) {
    body.position.set(x, rise(x, z), z);
    body.rotation.y = r.range(0, 6.284);
    body.scale.set(w, h, w * r.range(0.81, 1.12));
    body.updateMatrix();
    spots.push({ x, z, m: body.matrix.clone(), c: new T.Color(ink).multiplyScalar(r.range(0.82, 1.34)) });
  }
  function shrub(x: number, z: number, size: number, color: string) {
    if (!openSpace(x, z, 0.57)) return;
    const wall = x > -16.41;
    const h = wall ? size * 0.97 + 0.31 : size * 0.875;
    place(shrubs, x, z, h, wall ? Math.min(1.46, size) : size * 1.048, color);
    if (wall) shrubs[shrubs.length - 1].m.elements[13] += 0.31;
  }
  for (let i = 0; i < 5300; i++) {
    const x = -r.range(17.2, i % 3 ? 94 : 239),
      z = r.range(-3080, -17);
    if (clearGround(x, z) < -0.68 || !openSpace(x, z, 0.74)) continue;
    if (i % 4 === 2 && x < -24)
      shrub(x, z, r.range(0.57, 1.93), r.pick(['#68752d', '#72652c', '#436547', '#627636', '#a07131']));
    const ink = r.pick(['#87844a', '#818641', '#a49946', '#587546']);
    for (let j = 0; j < 5; j++) {
      const px = x + r.range(-1, 1),
        pz = z + r.range(-1, 1);
      place(grass, px, pz, r.range(0.19, 0.59), r.range(0.49, 0.78), ink);
    }
  }
  function nearby(m: T.InstancedMesh, spots: Spot[], x: number, z: number, range: number) {
    m.count = 0;
    for (const spot of spots) {
      if (
        Math.abs(spot.z - z) > range ||
        Math.abs(spot.x - x) > range ||
        (spot.x - x) ** 2 + (spot.z - z) ** 2 > range ** 2
      )
        continue;
      m.setMatrixAt(m.count, spot.m);
      m.setColorAt(m.count++, spot.c);
      if (m.count === m.instanceMatrix.count) break;
    }
    m.visible = m.count !== 0;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }
  return {
    shrub,
    move(x: number, z: number, small: boolean) {
      nearby(grove, shrubs, x, z, small ? 95 : 175);
      nearby(near, shrubs, x, z, small ? 16 : 47);
      nearby(field, grass, x, z, small ? 24 : 64);
    },
  };
}
