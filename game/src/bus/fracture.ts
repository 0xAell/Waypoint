import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng, clamp } from '../core/math';

type Point = [number, number];
const tau = 2 * Math.PI;
const onRay = (x: number, y: number, r: number, a: number): Point => [x + Math.cos(a) * r, y + Math.sin(a) * r];

/** A low, laminated star fracture. Clip against the actual rubber edges
 * of each sheet. Hairlines may approach the driver's view from below,
 * but keep the road vanishing point clear even after several impacts. */
export function laminate(g: CanvasRenderingContext2D, x: number, size: number, seed: number) {
  const rng = new Rng(seed * 341 + Math.round(x * 1471)), left = x < 0;
  const cx = 512 + (left ? -1 : 1) * clamp(Math.abs(x) * 434 + rng.range(-28, 28), 109, 426);
  const low = 241 + Math.sqrt(Math.max(0, 158 ** 2 - (cx - 193) ** 2));
  const cy = Math.max(low, rng.range(left ? 286 : 237, 441));
  const count = rng.int(8, 12);
  const inner: Point[] = [], outer: Point[] = [];
  g.save();
  g.beginPath();
  g.roundRect(12, 8, 1000, 496, 86);
  g.clip();
  g.beginPath();
  g.rect(left ? 0 : 528, 0, 496, 512);
  g.clip();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const phase = rng.next() * tau;
  for (let i = 0; i < count; i++) {
    const angle = phase + (i + rng.range(-.18, .18)) * tau / count;
    const radius = rng.range(37, i % 3 ? 101 : 158) * size;
    const start = onRay(cx, cy, size * rng.range(4, 9), angle);
    const next = onRay(cx, cy, size * rng.range(15, 27), angle + rng.range(-.13, .13));
    inner.push(start);
    outer.push(next);
    const ray = new Path2D();
    ray.moveTo(cx, cy);
    ray.lineTo(...start);
    ray.lineTo(...next);
    let [px, py] = next;
    for (let j = 0; j < 9; j++) {
      const heading = angle + rng.range(-.37, .37);
      const [u, v] = onRay(px, py, radius / 9, heading);
      if (left && Math.hypot(u - 193, v - 241) < 92) break;
      ray.lineTo(u, v);
      if (j < 7 && rng.chance(.13)) {
        const branch = heading + (rng.chance(.5) ? 1 : -1) * .764;
        const [a, b] = onRay(u, v, rng.range(4, 12), branch);
        ray.lineTo(a, b);
        ray.lineTo(...onRay(a, b, rng.range(5, 17), branch - .32));
        ray.moveTo(u, v);
      }
      px = u;
      py = v;
    }
    g.strokeStyle = '#0b263057';
    g.lineWidth = 2.28;
    g.stroke(ray);
    const fade = g.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(cx - px, cy - py) + 4);
    fade.addColorStop(0, '#f4fffdde');
    fade.addColorStop(.68, '#e2f8f9bf');
    fade.addColorStop(1, '#edfcff1d');
    g.strokeStyle = fade;
    g.lineWidth = rng.range(.78, 1.26);
    g.stroke(ray);
  }
  for (const ring of [inner, outer]) {
    g.beginPath();
    for (let i = 0; i < count; i++) {
      if (ring === outer && rng.chance(.38)) continue;
      g.moveTo(...ring[i]);
      g.lineTo(...ring[(i + 1) % count]);
    }
    g.lineWidth = ring === outer ? .84 : 1.1;
    g.strokeStyle = '#edffff9e';
    g.stroke();
  }
  g.restore();
}

/** Only the rim of a broken sealed beam retains fluted glass. Cut holes
 * right through the texture onto the existing metal reflector behind it. */
export function chippedLens(side: number) {
  const rng = new Rng(831 + side);
  const map = canvasTexture(256, 256, g => {
    const x = side ? 136 : 115, y = side ? 119 : 138;
    const bulb = g.createRadialGradient(128, 134, 0, 128, 128, 130);
    bulb.addColorStop(0, '#1b1a1b');
    bulb.addColorStop(.68, '#3d4045');
    bulb.addColorStop(.81, '#2b3236');
    bulb.addColorStop(.92, '#596064');
    bulb.addColorStop(1, '#171e24');
    g.fillStyle = bulb;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 25; i++) {
      g.fillStyle = '#c0d5e440';
      g.fillRect(i * 11, 0, 2, 256);
      g.fillStyle = '#13161976';
      g.fillRect(i * 11 + 3, 0, 3, 256);
    }
    const count = 19;
    const corners: Point[] = [];
    for (let i = 0; i < count; i++) {
      const angle = (i + rng.range(-.16, .16)) * tau / count;
      const r = rng.range(35, i % 4 ? 92 : 143);
      const a = onRay(x, y, r, angle);
      const b = onRay(x, y, r + rng.range(9, 24), angle - .09);
      corners.push(a);
      g.beginPath();
      g.moveTo(...a);
      g.lineTo(...b);
      g.lineTo(...onRay(x, y, 158, angle + .097));
      g.lineTo(...onRay(x, y, 158, angle + rng.range(.12, .41)));
      g.lineTo(...a);
      g.fillStyle = i % 3 ? '#09101947' : '#d1e6ef52';
      g.fill();
      g.strokeStyle = '#151820bf';
      g.lineWidth = 2.4;
      g.stroke();
      g.strokeStyle = '#b6c3c7ae';
      g.lineWidth = 1.1;
      g.stroke();
    }
    g.beginPath();
    for (const p of corners) g.lineTo(...p);
    g.closePath();
    g.strokeStyle = '#a7b7be';
    g.lineWidth = 2.6;
    g.stroke();
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000';
    g.fill();
  });
  return new T.MeshBasicMaterial({ map, alphaTest: .5 });
}
