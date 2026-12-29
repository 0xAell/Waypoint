import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { beam, brass, half, halo, ink, iron, milk, Paint, PI } from '../inside/art';
import { Rng, clamp, smooth } from '../core/math';
import { silk } from './aerostat';
import { crosswind, type Flight, waypoint } from './courier';

const cherry: [string, string, string] = ['#ce4025', '#983331', '#ffb957'];
const fir: [string, string, string] = ['#138b83', '#10516b', '#ffba4e'];

/** The inner edge stays sewn to the spar. Farther from the spar the wind
 * lifts the fly, folds ripple down the sail and expose its reverse. */
function sail(side: number, palette: typeof fir) {
  const [main, lining, trim] = palette;
  const map = canvasTexture(256, 1024, (c, w, h) => {
    c.fillStyle = main;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const y = i * 128 + 105 + (i > 2 ? 177 : 0);
      c.fillStyle = milk;
      c.beginPath();
      c.moveTo(0, y - 48);
      c.lineTo(w, y - 7);
      c.lineTo(w, y + 66);
      c.lineTo(0, y + 25);
      c.closePath();
      c.fill();
    }
    c.fillStyle = lining;
    c.fillRect(0, 383, w, 255);
    c.beginPath();
    c.arc(128, 512, 94, 0, 2 * PI);
    c.strokeStyle = trim;
    c.lineWidth = 6;
    c.stroke();
    c.fillStyle = milk;
    c.fillRect(60, 468, 136, 85);
    c.lineWidth = 6;
    c.strokeStyle = lining;
    c.beginPath();
    c.moveTo(56, 469);
    c.lineTo(128, 517);
    c.lineTo(200, 469);
    c.moveTo(60, 552);
    c.lineTo(109, 507);
    c.moveTo(197, 552);
    c.lineTo(147, 507);
    c.stroke();
    c.fillStyle = trim;
    c.beginPath();
    c.arc(128, 514, 11, 0, 2 * PI);
    c.fill();
    c.fillStyle = trim;
    c.fillRect(0, 0, 12, h);
    c.fillRect(w - 11, 0, 11, h);
    c.fillRect(0, 0, w, 15);
    c.fillRect(0, h - 15, w, 15);
    c.setLineDash([7, 4]);
    c.lineWidth = 2;
    c.strokeStyle = trim;
    c.strokeRect(17, 23, w - 34, h - 46);
    c.setLineDash([]);
    const fold = c.createLinearGradient(0, 0, w, 0);
    fold.addColorStop(0, '#1b152b7a');
    fold.addColorStop(0.1, '#1b152b25');
    fold.addColorStop(0.31, '#ffecd81a');
    fold.addColorStop(0.69, '#20081b10');
    fold.addColorStop(0.92, '#ffdda71a');
    fold.addColorStop(1, '#31192c42');
    c.fillStyle = fold;
    c.fillRect(0, 0, w, h);
    // Weft threads and irregular flecks in the canvas. The decorative
    // seam is stitched through both dyes and survives the mip levels.
    const seed = new Rng(85);
    for (let j = 0; j < h; j += 3) {
      c.fillStyle = j % 2 ? '#fdf1ca21' : '#491f281c';
      c.fillRect(0, j, w, 1);
    }
    for (let i = 0; i < 2900; i++) {
      c.fillStyle = seed.chance(0.5) ? '#f8db9a25' : '#25182b24';
      c.fillRect(seed.next() * w, seed.next() * h, 2 + 7 * seed.next(), 1);
    }
    for (const y of [382, 638]) {
      c.fillStyle = trim;
      c.fillRect(0, y - 3, w, 6);
      c.fillStyle = '#2a152b7a';
      c.fillRect(0, y + 3, w, 2);
    }
  });
  const geometry = new T.PlaneGeometry(1, 1, 13, 36);
  const uv = geometry.getAttribute('uv'),
    a = geometry.getAttribute('position');
  const flutter = (t: number, wind = 0) => {
    for (let i = 0; i < a.count; i++) {
      const x = uv.getX(i),
        y = uv.getY(i);
      const w = 1.917 - 0.433 * Math.pow(Math.abs(2 * y - 1), 2.16);
      const k = 1.02 * Math.sin(15 * y + t * 2.35 + side * 0.48);
      const h = t * 4.534 + 7.422 * x + k;
      const z = x * (0.282 * Math.sin(h) + 0.114 * Math.sin(13 * y - t * 3.75) +
        0.309 * Math.cos(t * 1.733 + y) + 0.055 * side * wind);
      const u = 0.051 + w * x * (0.952 + 0.034 * Math.cos(h));
      a.setXYZ(i, u * side, 7.827 * (y - 0.5) + x * (0.283 * Math.sin(h * 0.47) + 0.235 * y - 0.145), z);
    }
    a.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  flutter(0);
  const cloth = new T.Mesh(
    geometry,
    new T.MeshLambertMaterial({ side: T.DoubleSide, map, emissive: main, emissiveIntensity: 0.155 }),
  );
  return { cloth, flutter };
}
function marker(side: number, reuse?: ReturnType<typeof sail>) {
  const p = new Paint(),
    { b, l } = p;
  const colours = side < 0 ? fir : cherry;
  silk(p, 6.568, 1.167, colours, false, !!reuse);
  b.cyl(0.059, 0.072, 9.97, '#795041', [0, 0.001, 0]);
  const vane = reuse ?? sail(side, colours);
  p.group.add(reuse ? vane.cloth.clone() : vane.cloth);
  if (reuse) {
    // Distant floats share their animated cloth and livery. Once a
    // buckle covers less than one pixel only its silhouette matters.
    for (const y of [-4.425, 4.425]) {
      b.cyl(0.204, 0.192, 0.168, brass, [0, y - 0.216, 0], undefined, 6);
      b.cyl(0.118, 0.213, 0.242, brass, [0, y + 0.291, 0], undefined, 6);
      l.cyl(0.173, 0.175, 0.375, '#ffd071', [0, y + 0.034, 0], undefined, 6, 3.65);
    }
    b.cyl(0.317, 0.401, 1.026, '#c58d4e', [0, -5.505, 0], undefined, 7);
    b.cyl(0.42, 0.428, 0.084, colours[1], [0, -5.455, 0], undefined, 7);
    return { root: p.finish(), cloth: vane.cloth, flutter: vane.flutter };
  }
  for (let i = 0; i < 11; i++) {
    const y = (i - 5) * 0.774;
    b.cyl(0.092, 0.092, 0.108, brass, [0, y, 0]);
    b.torus(0.085, 0.021, brass, [side * 0.07, y, 0], [half, 0, 0]);
  }
  for (const d of [-1, 1]) {
    const y = d * 4.425;
    b.cyl(0.192, 0.198, 0.133, iron, [0, y - 0.233, 0]);
    b.cyl(0.246, 0.246, 0.064, brass, [0, y - 0.179, 0]);
    b.cyl(0.153, 0.261, 0.163, brass, [0, y + 0.254, 0]);
    b.cyl(0.102, 0.154, 0.137, iron, [0, y + 0.372, 0]);
    l.cyl(0.173, 0.175, 0.375, '#ffd071', [0, y + 0.034, 0], undefined, 12, 3.65);
    for (let j = 0; j < 5; j++) {
      const a = j * PI * 0.4;
      b.cyl(0.017, 0.017, 0.423, ink, [0.189 * Math.sin(a), y, 0.189 * Math.cos(a)], undefined, 5);
    }
  }
  // Hemp tie-downs, a canvas sandbag and a buckled yoke.
  b.lathe(
    [
      [0.001, -6.047],
      [0.263, -6.007],
      [0.377, -5.84],
      [0.407, -5.41],
      [0.21, -5.239],
      [0.195, -5.101],
      [0.255, -5.061],
      [0.169, -5.032],
      [0.001, -5.046],
    ],
    '#c58d4e',
  );
  for (const y of [-5.91, -5.455, -5.194])
    b.cyl(
      y < -5.7 ? 0.344 : y > -5.3 ? 0.244 : 0.42,
      y < -5.7 ? 0.318 : y > -5.3 ? 0.245 : 0.411,
      0.078,
      colours[1],
      [0, y, 0],
    );
  for (const d of [-1, 1]) {
    beam(b, [0, -4.662, 0], [0.371 * d, -5.407, 0.122], 0.034, milk);
    beam(b, [0, -4.662, 0], [0.371 * d, -5.407, -0.122], 0.034, '#c59a55');
  }
  b.torus(0.137, 0.035, brass, [0, -4.983, 0]);
  b.box(0.141, 0.123, 0.067, brass, [0, -5.437, 0.393]);
  return { root: p.finish(), cloth: vane.cloth, flutter: vane.flutter };
}

export class Markers {
  readonly poles: T.Group[][] = [];
  private pattern = [marker(-1), marker(1)];
  private lights: T.Sprite[][][] = [];
  // Only one pair is ever between the pilot and the chase lens. Share
  // one set of optical fades across all the markers, keeping the rest
  // opaque for correct depth and contact shading.
  private after = this.pattern.map((vane, index) => {
    const far = marker(index ? 1 : -1, vane);
    return vane.root.children.map((piece, j) => {
      const base = (piece as T.Mesh<T.BufferGeometry, T.Material>).material;
      const translucent = base.clone();
      translucent.transparent = true;
      translucent.depthWrite = false;
      translucent.forceSinglePass = true;
      return { base, translucent, near: (piece as T.Mesh).geometry, far: (far.root.children[j] as T.Mesh).geometry };
    });
  });
  constructor(parent: T.Object3D) {
    // A single copy of each fabric is animated for the entire course.
    for (let i = 0; i < 13; i++) {
      const pair = this.pattern.map((v) => v.root.clone());
      this.poles.push(pair);
      this.lights.push(pair.map((m) =>
        [-1, 1].map((d) => halo(m, [0, d * 4.425 + 0.034, 0.222], 2.04))));
      parent.add(...pair);
    }
  }
  set(index: number) {
    this.poles.forEach((pair, i) => {
      const g = waypoint(index, i);
      pair.forEach((m, k) => {
        m.position.set(g.x + (2 * k - 1) * g.radius, g.y, -g.s);
        m.scale.setScalar(g.radius / 5.13);
        m.userData.anchor = m.position.x;
      });
    });
  }
  update(f: Flight, t: number, still: boolean) {
    const breeze = still ? 0 : crosswind(f.course, f.t);
    for (const pattern of this.pattern) pattern.flutter(t, breeze);
    this.poles.forEach((pair, i) => {
      const d = -pair[0].position.z - f.s;
      const dx = f.x - (pair[0].userData.anchor + pair[1].userData.anchor) * 0.5;
      const dy = f.y - pair[0].position.y;
      const near = Math.max(Math.abs(dx), Math.abs(dy)) / pair[0].scale.x;
      const opacity = smooth(-14, -10.47, d);
      const hit = f.marks[i];
      const colour = hit === 'edge' || hit === 'miss' ? '#ff7453' :
        hit || near < 1.85 ? '#7dffca' : '#ffbb59';
      for (let k = 0; k < 2; k++) {
        const m = pair[k],
          line = f.wake.lines[i][k];
        m.visible = d > -14 && d < 403;
        if (!m.visible) continue;
        const a = t * 0.938 + i * 4.736 + k * 2.567;
        m.position.x = m.userData.anchor + line.slide;
        m.rotation.z = clamp(-line.drift * 0.0062, -0.029, 0.029) +
          (still ? 0 : Math.cos(a) * 0.018 - 0.004 * breeze);
        m.rotation.y = (still ? 0 : 0.173 * Math.sin(a * 1.31)) - 0.097 * line.side;
        m.rotation.x = still ? 0 : Math.sin(a * 0.67) * 0.032;
        for (const lamp of this.lights[i][k]) {
          lamp.visible = d < 110;
          if (!lamp.visible) continue;
          const scale = 2.32 + 2.22 * smooth(13, 69, d);
          lamp.scale.setScalar(scale);
          lamp.material.color.set(colour);
          lamp.material.opacity = opacity * smooth(110, 77, d) * smooth(-13, 5, d) * 0.726;
        }
        for (let j = 0; j < this.after[k].length; j++) {
          const mtl = this.after[k][j],
            piece = m.children[j] as T.Mesh;
          piece.material = opacity < 1 ? mtl.translucent : mtl.base;
          piece.geometry = d < 116 ? mtl.near : mtl.far;
          if (opacity < 1) mtl.translucent.opacity = opacity;
        }
      }
    });
  }
}
