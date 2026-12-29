import * as T from 'three';
import { Rng, lerp } from '../core/math';
import { canvasTexture } from '../core/builder';
import { Landscape, type Point } from '../core/scenery';
import type { Flight } from './courier';

const { cos, sin, abs } = Math;
const tau = Math.PI * 2, span = 10.93, knot = new T.Vector3(0, -1.07, 2.31);
const colours = [
  ['#aa2e31', '#521731', '#edaa4b', '#20595b', '#18182b'],
  ['#13605f', '#162f42', '#e4ac57', '#be3d30', '#161526'],
];
const linen = '#ffecc5';
// The square of tissue is cut on the bias, with two bowed outriggers.
// Both ribbon knots and each of the three stays must sit on the cloth.
const crown = (u: number) => 5.36 - 5.58 * abs(u) + 0.36*u*u;
const skirt = (u: number) => -5.62 + 5.55 * abs(u) - .36*Math.sin(Math.PI*abs(u))**2;
const surface = (x: number, y: number) => 0.54 - 1.92 * (x / span) ** 2 -
  0.037 * y * y + 0.137 * sin(x * 1.873) ** 2;

// Ink, dyed tissue, bamboo and the pinholes along the paper seams. The
// drawing and the mesh use identical coordinates in metres, right down
// to the scallops between the spars.
function print(index: number) {
  const [red, umber, gold, green, ink] = colours[index];
  const r = new Rng(583 + 431 * index);
  return canvasTexture(1280, 768, (g, w, h) => {
    const k = w / (span * 2);
    g.fillStyle = red;
    g.fillRect(0, 0, w, h);
    g.translate(w * 0.5, h * 0.5);
    g.scale(k, -k);
    g.lineWidth = 0.087;
    g.lineJoin = 'round';
    const dot = (x: number, y: number, a: number, b: number, paint: string, angle = 0) => {
      g.fillStyle = paint;
      g.beginPath();
      g.ellipse(x, y, a, b, angle, 0, tau);
      g.fill();
    };
    const shape = (paint: string, path: number[][]) => {
      g.beginPath();
      path.forEach(([x, y]) => g.lineTo(x, y));
      g.closePath();
      g.fillStyle = paint;
      g.fill();
    };
    // Stitched chevrons echo the carriage moquette. A two-tone compass rose
    // stays legible in silhouette when the viewer is behind the tissue.
    for (const s of [-1,1]) {
      g.save();
      g.scale(s,1);
      shape(umber,[[0,5.4],[span,0],[0,-5.7],[3.9,0]]);
      shape(green,[[2.6,4.1],[span,0],[2.6,-4.6],[5.55,-.12]]);
      for(const [x,wd,paint] of [[2.52,.55,gold],[3.21,.14,linen],[5.74,1.17,red],[7.51,.31,gold]] as const){
        const y=crown(x/span), z=skirt(x/span);
        shape(paint,[[x,y],[x+wd,crown((x+wd)/span)],[x+y*.61+wd,-.13],[x+wd,skirt((x+wd)/span)],[x,z],[x+y*.61,-.13]]);
      }
      for(let j=0;j<3;j++){
        const x=5.41+1.12*j, a=.29-.041*j;
        shape(linen,[[x-a,0],[x,-a*1.53],[x+a,0],[x,a*1.53]]);
      }
      g.restore();
    }
    dot(0,0,3.12,3.12,ink);
    dot(0,0,2.95,2.95,gold);
    dot(0,0,2.8,2.8,umber);
    dot(0,0,2.46,2.46,ink);
    for(let i=0;i<48;i++){
      const a=i*tau/48;
      dot(2.637*cos(a),2.637*sin(a),i%3?.072:.154,.041,linen,a);
    }
    for(let j=1;j>=0;j--) for(let i=0;i<4;i++){
      const angle=(2*i+j)*tau/8, d=j?2.48:(i%2?4.66:4.09);
      g.save();
      g.rotate(angle);
      shape(j?gold:linen,[[0,0],[d,0],[.74,.736]]);
      shape(j?red:gold,[[0,0],[d,0],[.74,-.736]]);
      g.restore();
    }
    dot(0,0,.59,.59,umber);
    dot(0,0,.427,.427,linen);
    dot(0,0,.268,.268,gold);
    for (const edge of [crown, skirt]) {
      const d = edge === crown ? -1 : 1;
      for (const [off, width, colour] of [[0, 0.377, ink], [0.201, 0.158, gold], [0.382, 0.054, linen]] as const) {
        g.beginPath();
        for (let i = -180; i <= 180; i++) {
          const u = i / 180;
          g.lineTo(u * span, edge(u) + d * off);
        }
        g.strokeStyle = colour;
        g.lineWidth = width;
        if (width < 0.1) g.setLineDash([0.088, 0.121]);
        g.stroke();
        g.setLineDash([]);
      }
    }
    for (let i = 0; i < 4117; i++)
      dot(r.range(-span, span), r.range(-6, 5), r.range(0.026, 0.215), 0.011,
        r.chance(0.63) ? '#42192232' : '#fff9d93e', r.range(-0.423, 0.39));
  });
}

function skin(index: number) {
  const map = print(index);
  const g = new T.PlaneGeometry(1, 1, 96, 16);
  const p = g.getAttribute('position'), uv = g.getAttribute('uv');
  const tint = [];
  for (let j = 0; j < p.count; j++) {
    const u = uv.getX(j) * 2 - 1, v = uv.getY(j);
    const x = u * span, y = lerp(skirt(u), crown(u), v);
    const z = surface(x, y);
    p.setXYZ(j, x, y, z);
    uv.setY(j, 0.5 + y * (1280 / 768) / (span * 2));
    const dye = 0.753 + 0.236 * v + 0.102 * sin(x * 1.873) ** 2;
    tint.push(dye, dye, dye);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  g.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({
    map, side: T.DoubleSide, vertexColors: true, emissiveMap: map, emissive: '#f0caac', emissiveIntensity: 0.45,
  });
  return new T.Mesh(g, mat);
}

function frame(index: number) {
  const p = new Landscape(), { b } = p;
  const bamboo = '#92633c';
  const line = (x: number, y: number): Point => [x, y, surface(x, y) - 0.037];
  for (const u of [-0.581, -0.214, 0, 0.214, 0.581]) {
    const x = span * u;
    for (let k = 0; k < 12; k++)
      b.rail(line(x, lerp(skirt(u), crown(u), k / 12)), line(x, lerp(skirt(u), crown(u), (k + 1) / 12)),
        u ? 0.067 : 0.118, bamboo);
  }
  const spar = (u: number) => line(u * span, lerp(skirt(u), crown(u), 0.694));
  for (let k = -23; k < 23; k++) b.rail(spar(k / 23), spar((k + 1) / 23), 0.092, bamboo);
  for (const [x, y] of [[0, -4.783], [-4.32, 0.68], [4.32, 0.68]]) {
    const at: Point = [x, y, surface(x, y) + 0.029];
    b.rail(at, knot.toArray(), 0.053, '#714632');
    b.clump(at, [0.149, 0.158, 0.148], '#e8af4c');
  }
  b.round(knot.toArray(), [0.181, 0.168, 0.152], '#d8a044');
  p.root.add(skin(index));
  const root = p.finish();
  root.name = 'School paper kite';
  return root;
}

function streamer(side: number, index: number) {
  const x0 = side * 2.31, y0 = skirt(x0 / span) + 0.184, z0 = surface(x0, y0) - 0.066;
  const g = new T.PlaneGeometry(1, 1, 3, 42), p = g.getAttribute('position'), uv = g.getAttribute('uv');
  const tint: number[] = [];
  for (let i = 0; i < uv.count; i++) {
    const v = 1 - uv.getY(i);
    const c = new T.Color(v > 0.931 || Math.floor(v * 9) % 3 === 1 ? colours[index][2] : colours[index][0]);
    if (i % 4 === 0 || i % 4 === 3) c.multiplyScalar(0.27);
    tint.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  const mesh = new T.Mesh(g, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    update(t: number, motion: number) {
      let x = x0, y = y0, z = z0;
      // Integrate the tangent along a fixed length of silk. The cloth
      // rolls and twists in each gust without ever stretching.
      for (let row = 0; row <= 42; row++) {
        const depth = row / 42;
        const phase = 12.18 * depth - t * 4.226 - index * 0.727 + side * 0.664;
        const roll = 0.739 * sin(phase * 0.507) * motion;
        if (row) {
          const lift = 0.462 * motion * sin(phase) - 0.675;
          const turn = 0.414 * side + 0.791 * motion * cos(phase * 0.78);
          const step = 14.79 / 42;
          x += step * sin(turn) * cos(lift);
          y += step * sin(lift);
          z -= step * cos(turn) * cos(lift);
        }
        for (let j = 0; j < 4; j++) {
          const i = row * 4 + j;
          const width = (uv.getX(i) - 0.5) * (0.851 - 0.284 * depth);
          p.setXYZ(i, x + width * cos(roll), y, z + width * sin(roll));
        }
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
}

// One end is tied to the basket, the other to the kite's three-point
// bridle. The slight sag varies with the lateral pull on the basket.
function cotton() {
  const g = new T.PlaneGeometry(1, 1, 4, 24), p = g.getAttribute('position'), uv = g.getAttribute('uv');
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#f1d59a', side: T.DoubleSide }));
  mesh.name = 'Basket line';
  mesh.frustumCulled = false;
  const ends = new T.BufferGeometry(), knots = new T.BufferAttribute(new Float32Array(9 * 9), 3);
  const colours: number[] = [];
  for (let j = 0; j < 9; j++) {
    const c = new T.Color(['#d64129', '#fdaf3f', '#246260'][j % 3]);
    for (let k = 0; k < 3; k++) colours.push(c.r, c.g, c.b);
  }
  ends.setAttribute('position', knots);
  ends.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  const tabs = new T.Mesh(ends, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }));
  tabs.frustumCulled = false;
  mesh.add(tabs);
  return {
    mesh,
    set(a: T.Vector3, b: T.Vector3, sag: number, t: number) {
      for (let i = 0; i < p.count; i++) {
        const u = uv.getX(i) * tau, v = uv.getY(i);
        p.setXYZ(i, lerp(a.x, b.x, v) + 0.042 * cos(u), lerp(a.y, b.y, v) - sag * v * (1 - v) + 0.042 * sin(u),
          lerp(a.z, b.z, v));
      }
      for (let j = 0; j < 9; j++) {
        const phase = t * 3.82 + j * 1.57;
        for (let k = 0; k < 3; k++) {
          const v = (j + 1) / 10 + (k - 1) * 0.0127;
          const length = k === 1 ? 1.496 : 0;
          knots.setXYZ(j * 3 + k, lerp(a.x, b.x, v) + length * sin(phase) * 0.454,
            lerp(a.y, b.y, v) - sag * v * (1 - v) - length, lerp(a.z, b.z, v) - 0.46 * length * cos(phase));
        }
      }
      knots.needsUpdate = p.needsUpdate = true;
    },
  };
}

export function schoolKite(basket: T.Group, index: number) {
  const root = new T.Group();
  const kite = frame(index), line = cotton();
  const strips = [-1, 1].map((d) => streamer(d, index));
  const eye = new T.Vector3(), tie = new T.Vector3();
  root.add(kite, line.mesh);
  kite.add(...strips.map((s) => s.mesh));
  return {
    root, kite, basket, line: line.mesh, eye, tie,
    update(t: number, f: Flight, reduced: boolean) {
      const d = index ? -1 : 1;
      const wind = reduced ? 0.237 : 1;
      const lift = 0.677 * t + 2.674 * index;
      const at = index ? 844 : 211;
      root.visible = at - f.s > -31 && at - f.s < 403;
      if (!root.visible) return;
      kite.position.set(d * ((index ? 43.414 : 38.47) + wind * 2.193 * sin(lift)),
        17.147 + wind * 1.63 * sin(lift * 1.047),
        -at + wind * 2.188 * cos(lift));
      kite.rotation.set(0.166 + wind * 0.123 * sin(lift * 0.87),
        -d * 0.384 + wind * 0.164 * sin(lift * 1.58), -d * 0.137 + wind * 0.215 * cos(lift * 2.672));
      kite.localToWorld(tie.copy(knot));
      basket.localToWorld(eye.set(-0.921, -9.174, -d * 0.794));
      line.set(eye, tie, 8.79 + wind * 1.34 * sin(lift), t);
      for (const strip of strips) strip.update(t, wind);
    },
  };
}
