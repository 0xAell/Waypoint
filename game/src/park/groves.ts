import * as T from 'three';
import { Rng } from '../core/math';
import { Builder } from '../core/builder';
import type { Sky } from '../world/sky';
import type { Colliders } from '../world/colliders';
import { clearGround, openSpace, rise } from './chart';

import { latitude, width } from '../manhattan/line';
const openings = [65, 79, 97].map((n) => ({ z: latitude(n), gap: width(n) + 3 }));
function span(x: number, z: number) {
  return x >= -241 && openings.some((p) => Math.abs(p.z - z) < p.gap);
}

export function interiorTrees(trees: { tree(x: number, z: number, r: number): void }, col: Colliders) {
  const r = new Rng(18223);
  // Retain a clear foreground along the promenade and the full width
  // of each drive. Clumps at the opposite bank anchor the model boats.
  for (let i = 0; i < 3420; i++) {
    const x = r.range(-223, -128),
      z = r.range(-3082, -6);
    const size = r.range(1.05, 3.47);
    if (Math.sin(0.19 * x + z * 0.027) + Math.cos(z * 0.063 - x * 0.14) + r.next() * 0.61 < -0.52) continue;
    if (span(x, z) || !openSpace(x, z, 1.41) || clearGround(x, z) < 1.2 || col.circle(x, z, 1.87)) continue;
    trees.tree(x, z, size);
    col.post(x, z, 0.167 * size, 'timber');
  }
}

/** Low-cost crowns beyond the walking boundary. The large areas of open
 * water need parallax on the opposite bank even at several hundred metres. */
export function groves(root: T.Group, sky: Sky) {
  const r = new Rng(78641),
    b = new Builder('indexed');
  b.cyl(0.25, 0.48, 4.41, '#765335', [0, 1.5, 0], undefined, 5);
  for (const [x, y, z, k] of [
    [0.04, 5.49, 0.02, 2.64],
    [-1.64, 4.42, -0.87, 1.94],
    [1.4, 4.31, -0.74, 2.35],
    [0.21, 4.87, 1.47, 2.39],
  ])
    b.add(
      new T.IcosahedronGeometry(k),
      r.pick(['#91a585', '#aea671', '#c4c678']),
      [x, y, z],
      [0.56, r.next() * 6, 0.25],
      [1, 0.93, 1],
    );
  const template = b.geometry();
  const atmosphere = { value: 0 };
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  mat.customProgramCacheKey = () => 'west-weather';
  mat.onBeforeCompile = (s) => {
    s.uniforms.dampness = atmosphere;
    s.fragmentShader =
      'uniform float dampness;\n' +
      s.fragmentShader.replace(
        '#include <fog_fragment>',
        `
     #ifdef USE_FOG
       float amount=clamp(1.-exp(-vFogDepth*(.00146+.00066*dampness)),0.,1.);
       gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,amount);
     #endif
   `,
      );
  };
  const t = new T.Object3D();
  const patches: { m: T.InstancedMesh; z: number; x: number }[] = [];
  for (let a = 0; a < 13; a++)
    for (let i = 0; i < 3; i++) {
      const dx = -224 - i * 213,
        dz = -a * 280;
      const m = new T.InstancedMesh(template, mat, 408);
      m.count = 0;
      m.name = 'Woodland · ' + a + '/' + i;
      const foreground = i === 0;
      const attempts = foreground ? 616 : 176;
      for (let j = 0; j < attempts && m.count < 408; j++) {
        const x = dx - r.next() * 213,
          z = dz - r.next() * 280;
        if (z > -9 || span(x, z) || !openSpace(x, z, 2.45)) continue;
        const s = 1.5 + r.next() * 1.7 + (foreground ? 0 : 0.65);
        const crest = Math.cos(z * 0.035) + Math.sin(z * 0.067 - x * 0.15) * 0.78;
        const h = rise(x, z) + 0.94 * crest;
        t.position.set(x, h, z);
        t.scale.set(s * 1.56, s + crest * 0.34, s * 1.45);
        t.rotation.y = 6.28 * r.next();
        t.updateMatrix();
        m.setMatrixAt(m.count, t.matrix);
        const ink = new T.Color(r.pick(['#829446', '#d49750', '#667742', '#cad565', '#98ad78', '#bf6a45', '#ae583d']));
        m.setColorAt(m.count++, ink.multiplyScalar(r.range(0.41, 1.33)));
      }
      if (!m.count) continue;
      m.computeBoundingSphere();
      patches.push({ m, x: dx - 106, z: dz - 140 });
      root.add(m);
    }
  return (z: number, small: boolean) => {
    atmosphere.value = sky.night;
    for (const p of patches) p.m.visible = Math.abs(z - p.z) < (small ? 580 : p.x < -520 ? 990 : 740);
  };
}
