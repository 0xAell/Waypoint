import * as T from 'three';
import { Builder, canvasTexture, glow, matte } from '../core/builder';
export { Paving } from './setts';

export const PI = Math.PI,
  half = PI / 2,
  brass = '#d39a52',
  gold = '#ffcf78',
  ink = '#142735',
  iron = '#284551',
  wood = '#86483b',
  milk = '#ffedbd',
  jade = '#277776',
  rust = '#ad4539';
export type XYZ = [number, number, number];
export const v3 = (x: number, y: number, z: number): XYZ => [x, y, z];
export const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

export class Paint {
  b = new Builder('indexed');
  l = new Builder('indexed');
  group = new T.Group();
  finish(shadow = false) {
    if (!this.b.empty) this.group.add(this.b.mesh(matte, shadow));
    if (!this.l.empty) this.group.add(this.l.mesh(glow, false));
    return this.group;
  }
}

export function beam(b: Builder, a: XYZ, end: XYZ, r: number, color: string, k = 1, sides = 6) {
  const start = vec(...a),
    dest = vec(...end),
    d = dest.clone().sub(start);
  const g = new T.CylinderGeometry(r, r, d.length(), sides);
  const q = new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), d.normalize());
  g.applyQuaternion(q);
  b.add(g, color, start.lerp(dest, 0.5).toArray() as XYZ, undefined, 1, k);
}
export function curve(b: Builder, points: XYZ[], r: number, color: string, n = 16, k = 1) {
  b.add(
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => vec(...p))), n, r, 5, false),
    color,
    undefined,
    undefined,
    1,
    k,
  );
}

export function star(b: Builder, pos: XYZ, r: number, color = gold, k = 2, angle = 0) {
  const s = new T.Shape();
  for (let i = 0; i < 8; i++) {
    const d = i % 2 ? 0.26 * r : r,
      a = i * PI * 0.25;
    const x = Math.sin(a) * d * 0.72,
      y = Math.cos(a) * d;
    if (i) s.lineTo(x, y);
    else s.moveTo(x, y);
  }
  s.closePath();
  b.add(new T.ExtrudeGeometry(s, { depth: r * 0.13, bevelEnabled: false }), color, pos, [0, 0, angle], 1, k);
}

type Label = {
  text: string;
  w: number;
  h: number;
  pos: XYZ;
  rot?: XYZ;
  bg?: string;
  fg?: string;
  sub?: string;
  shape?: 'rect' | 'round' | 'ticket';
  light?: number;
};
export function sign(parent: T.Object3D, o: Label) {
  const w = 512,
    h = Math.max(72, Math.round((512 * o.h) / o.w)),
    bg = o.bg ?? '#122f34',
    fg = o.fg ?? '#ffdd9b';
  const map = canvasTexture(w, h, (c, w, h) => {
    c.fillStyle = bg;
    const edge = (offset: number) => {
      c.beginPath();
      c.roundRect(
        offset,
        offset,
        w - offset * 2,
        h - offset * 2,
        o.shape === 'round' ? h / 2 : o.shape === 'ticket' ? 0 : Math.min(h * 0.17, 20),
      );
    };
    edge(2);
    c.fill();
    c.strokeStyle = fg;
    c.lineWidth = 3;
    edge(8);
    c.stroke();
    if (o.shape === 'ticket') {
      c.globalCompositeOperation = 'destination-out';
      for (let i = 0; i <= h; i += h / 12)
        for (const x of [0, w]) {
          c.beginPath();
          c.arc(x, i, h / 38, 0, PI * 2);
          c.fill();
        }
      c.globalCompositeOperation = 'source-over';
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = fg;
    c.font = `800 ${Math.floor(h * (o.sub ? 0.57 : 0.69))}px "Barlow Condensed", sans-serif`;
    c.fillText(o.text, w / 2, h * (o.sub ? 0.42 : 0.53), w * 0.86);
    if (o.sub) {
      c.font = `600 ${Math.floor(h * 0.17)}px "Overpass Mono",monospace`;
      c.fillText(o.sub, w / 2, h * 0.79, w * 0.76);
    }
  });
  const mesh = new T.Mesh(
    new T.PlaneGeometry(o.w, o.h),
    new T.MeshBasicMaterial({ map, alphaTest: 0.35, color: new T.Color(1, 1, 1).multiplyScalar(o.light ?? 1.48) }),
  );
  mesh.position.set(...o.pos);
  mesh.rotation.set(...(o.rot ?? [0, 0, 0]));
  parent.add(mesh);
  return mesh;
}

let spotMap: T.Texture | undefined;
export function blur() {
  return (spotMap ??= canvasTexture(128, 128, (c) => {
    const ramp = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [a, b] of [
      [0, 1],
      [0.22, 0.69],
      [0.49, 0.28],
      [0.75, 0.076],
      [1, 0],
    ])
      ramp.addColorStop(a, `rgba(255,255,255,${b})`);
    c.fillStyle = ramp;
    c.fillRect(0, 0, 128, 128);
  }));
}
export function pool(
  parent: T.Object3D,
  x: number,
  z: number,
  sx: number,
  sz: number,
  color = '#100e1a',
  alpha = 0.77,
  y = 0.012,
  add = false,
) {
  const m = new T.Mesh(
    new T.PlaneGeometry(sx, sz),
    new T.MeshBasicMaterial({
      map: blur(),
      transparent: true,
      color,
      depthWrite: false,
      blending: add ? T.AdditiveBlending : T.NormalBlending,
      opacity: alpha,
    }),
  );
  m.rotation.x = -half;
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
export function halo(parent: T.Object3D, pos: XYZ, size: number, color = gold, opacity = 0.36) {
  const f = new T.Sprite(
    new T.SpriteMaterial({
      map: blur(),
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  f.scale.setScalar(size);
  f.position.set(...pos);
  parent.add(f);
  return f;
}
