import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng, lerp, smooth } from '../core/math';
import { Landscape, type Point } from '../core/scenery';
import { blur } from '../inside/art';
import type { Flight } from './courier';
import { deckhand, half, sides, cream, gilt, navy, port, tar } from './shipwright';

const { PI, abs, cos, sin, sqrt, pow } = Math;
const tau = PI * 2;
const length = 37.989, beam = 10.281;
const red = '#cc4429', teal = '#20787b', brass = '#b77337', cabin = '#944731';

function livery() {
  const r = new Rng(301873);
  const texture = canvasTexture(1664, 704, (c, w, h) => {
    // Both faces read from left to right. The painted bands are
    // symmetrical about midships so the two halves meet on the keel.
    const cloth = c.createLinearGradient(0, 0, 0, h);
    for (const [k, colour] of [
      [0, '#143060'], [0.209, '#22546b'], [0.456, '#307279'], [0.703, '#145969'], [1, '#11223d'],
    ] as const) cloth.addColorStop(k, colour);
    c.fillStyle = cloth;
    c.fillRect(0, 0, w, h);
    const band = (y: number, h: number, colour: string) => {
      c.fillStyle = colour;
      c.fillRect(0, y, w, h);
    };
    band(142, 7, '#f6b854');
    band(157, 21, '#f79836');
    band(160, 13, '#bf4231');
    band(532, 9, '#ffbf63');
    band(545, 6, '#f1a851');
    band(558, 59, '#aa3525');
    band(611, 8, '#ff963c');
    band(629, 3, '#ffb763');
    const star = (x: number, y: number, width: number, height: number, paint: string) => {
      c.fillStyle = paint;
      c.beginPath();
      for (let j = 0; j < 8; j++) {
        const k = (j % 2 ? 0.263 : 1) * 0.5;
        c.lineTo(x + cos(j * PI / 4) * k * width, y + sin(j * PI / 4) * k * height);
      }
      c.fill();
    };
    for (let j = 0; j < 36; j++) star(w / 36 * (j + 0.5), 585, 26, 39, '#ffde85');
    for (let j = 0; j < 17; j++) star(w / 17 * (j + 0.5), 101, 38, j % 2 ? 36 : 66, '#ffe09a');
    for (const d of sides) {
      c.save();
      if (d > 0) {
        c.translate(w, 0);
        c.scale(-1, 1);
      }
      const border = (width: number, col: string) => {
        c.beginPath();
        c.moveTo(0, 0);
        for (let j = 0; j <= 80; j++) {
          const u = j / 80;
          c.lineTo(width + 37 * sin(u * 2 * PI - 0.87) - 23 * cos(4 * PI * u), h * u);
        }
        c.lineTo(0, h);
        c.closePath();
        c.fillStyle = col;
        c.fill();
      };
      border(235, '#102a45');
      border(223, '#ef9441');
      border(205, '#fbda83');
      border(191, '#a72f28');
      border(126, '#e05425');
      border(111, '#ffcf63');
      border(84, '#9a2f27');
      c.restore();
    }
    // The old stencil has a crescent above a letter and two feathered
    // wings on its sides. The same seal is on the cutters in Saltwind.
    const x = w * 0.5, y = 364;
    c.save();
    c.translate(x, y);
    for (const d of sides) {
      for (let k = 0; k < 4; k++) {
        c.fillStyle = k % 2 ? '#edaa4b' : '#ffe69f';
        c.beginPath();
        const a = 126 - 8 * k, b = 227 - 23 * k;
        const top = -31 + 23 * k;
        c.moveTo(d * a, top);
        c.lineTo(d * b, top - 18);
        c.lineTo(d * (b - 18), top + 2);
        c.lineTo(d * (a - 7), top + 18);
        c.fill();
      }
    }
    const circle = (x: number, y: number, radius: number, col: string) => {
      c.beginPath();
      c.arc(x, y, radius, 0, tau);
      c.fillStyle = col;
      c.fill();
    };
    circle(0, 0, 129, '#193e55');
    circle(0, 0, 120, '#ffca63');
    circle(0, 0, 113, '#a83032');
    circle(0, 0, 104, '#df4928');
    circle(-6, -31, 58, '#fff1af');
    circle(17, -44, 52, '#df4928');
    star(24, -41, 29, 43, '#fff9c5');
    star(46, -23, 11, 14, '#ffdc8b');
    c.fillStyle = '#fff0b8';
    c.fillRect(-60, -4, 120, 67);
    c.strokeStyle = '#a64233';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-61, -4);
    c.lineTo(0, 35);
    c.lineTo(61, -4);
    c.moveTo(-60, 62);
    c.lineTo(-22, 24);
    c.moveTo(60, 62);
    c.lineTo(22, 24);
    c.stroke();
    circle(0, 29, 12, '#d63828');
    c.restore();
    c.font = '900 129px Georgia,serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const d of sides) {
      const tx = x + d * 397;
      const text = d > 0 ? 'POST' : 'MOON';
      c.fillStyle = '#132837';
      c.fillText(text, tx + 5, y + 13, 306);
      c.fillStyle = '#ffe8a3';
      c.fillText(text, tx, y + 5, 306);
      c.fillStyle = '#edaa4b';
      for (const k of [-95, -87, 87]) c.fillRect(tx - 151, y + k, 302, 3);
    }
    // Sewn panels running around each rib, with an irregular brush
    // grain that stays fixed on the canvas as the ship turns.
    for (let j = 0; j < 25; j++) {
      const a = (0.5 - 0.5 * cos(j / 25 * PI)) * w;
      const b = (0.5 - 0.5 * cos((j + 1) / 25 * PI)) * w;
      const fold = c.createLinearGradient(a, 0, b, 0);
      fold.addColorStop(0, '#1b131852');
      fold.addColorStop(0.074, '#7f43311c');
      fold.addColorStop(0.52, '#ffe4bb0b');
      fold.addColorStop(0.881, '#4725200e');
      fold.addColorStop(1, '#140f192b');
      c.fillStyle = fold;
      c.fillRect(a, 0, b - a, h);
      c.fillStyle = '#fff6b646';
      c.fillRect(a + 1, 0, 2, h);
      for (let k = 0; k < h; k += 11) c.fillRect(a + 4, k, 1.3, 5);
    }
    for (let j = 0; j < 16; j++) {
      band(j * 44, 2.8, '#32192148');
      band(j * 44 + 3, 1.7, '#ffe7b369');
    }
    for (let i = 0; i < 28431; i++) {
      c.fillStyle = r.chance(0.512) ? '#fff0d21b' : '#311f2123';
      c.fillRect(r.next() * w, r.next() * h, 1.3, r.range(2, 19));
    }
  });
  texture.anisotropy = 2;
  return texture;
}

function radius(x: number) {
  const u = x / length;
  return beam * pow(Math.max(0, 1 - u * u), 0.433) * (1 + 0.186 * u);
}

// The canvas draws in slightly at the ribs. All stay wires pick up
// their anchors on the same surface used for the visible envelope.
function seam(x: number, latitude: number, d: number, under = 0): Point {
  const r = radius(x) - under;
  return [x, r * sin(latitude), d * r * 0.938 * cos(latitude)];
}

function envelope() {
  const pos: number[] = [], colours: number[] = [], uv: number[] = [], faces: number[] = [];
  const cols = 100, rows = 32;
  for (const d of sides) {
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      for (let k = 0; k <= cols; k++) {
        const alpha = k / cols;
        const u = 0.5 - 0.5 * cos(alpha * PI), x = length * (2 * u - 1);
        const rib = k % 4 === 0 ? 0.064 : -0.047 * sin(k * half) ** 2;
        const [q, y, z] = seam(x, (v - 0.5) * PI, d, rib * sin(alpha * PI));
        const m = pos.length / 3;
        const panel = 0.94 - 0.042 * cos(25 * alpha * tau);
        const light = 0.368 * smooth(0.58, 0.111, v) * smooth(32, 9, abs(x));
        pos.push(q, y, z);
        uv.push(d > 0 ? u : 1 - u, v);
        colours.push(panel + light, panel + 0.507 * light, panel + 0.114 * light);
        if (!j || !k) continue;
        const a = m - cols - 2, b = a + 1;
        if (d > 0) faces.push(a, b, m, a, m, m - 1);
        else faces.push(a, m, b, a, m - 1, m);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(faces);
  g.computeVertexNormals();
  const map = livery();
  const skin = new T.Mesh(g, new T.MeshLambertMaterial({
    map, emissiveMap: map, emissive: '#ffe1a9', emissiveIntensity: 0.439, vertexColors: true,
  }));
  skin.name = 'Moon Post envelope';
  return skin;
}

type Bloom = { at: Point; tint: string };
function lantern(p: Landscape, lamps: Bloom[], at: Point, tint = '#ffcf66', size = 0.19) {
  p.l.round(at, [size, size, size], tint, undefined, 1, 4);
  lamps.push({ at, tint });
}

function lightPool(lamps: Bloom[]) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(lamps.flatMap((v) => v.at), 3));
  g.setAttribute('color', new T.Float32BufferAttribute(lamps.flatMap((v) => new T.Color(v.tint).toArray()), 3));
  return new T.Points(g, new T.PointsMaterial({
    map: blur(), size: 5.717, transparent: true, vertexColors: true, opacity: 0.554,
    blending: T.AdditiveBlending, depthWrite: false,
  }));
}

function tail(p: Landscape, lamps: Bloom[]) {
  const { b } = p;
  const hinge = -35.191;
  const rudder = new Landscape();
  for (let k = 0; k < 4; k++) {
    const vertical = k % 2 === 0;
    const angle = k * half;
    // The smaller vertical fins carry the rudder on the aft spar. The
    // horizontal pair form the fixed tailplane and carry running lamps.
    const height = vertical ? (k ? 11.527 : 14.147) : 15.363;
    p.place([0, 0, 0], [angle, 0, 0], () => {
      const end = (u: number, z: number): Point => [hinge + 0.32, u * height, z];
      const bow = (u: number, z: number): Point => [
        lerp(vertical ? -16.317 : -25.293, -29.295, pow(u, 1.57)), u * height, z,
      ];
      const segments = [0, 0.469, 0.647, 0.696, 0.821, 0.867, 1];
      const stripes = [navy, teal, gilt, red, cream, red];
      for (const d of sides) {
        const z = 0.196 * d;
        for (let j = 0; j < segments.length - 1; j++) {
          const a = segments[j], q = segments[j + 1];
          if (d > 0) b.facet(end(a, z), bow(a, z), bow(q, z), stripes[j], 1, end(q, z));
          else b.facet(end(a, z), end(q, z), bow(q, z), stripes[j], 1, bow(a, z));
          b.rail(bow(a, z), bow(q, z), 0.141, brass);
        }
        b.rail(end(1, z), bow(1, z), 0.269, gilt);
      }
      b.block([hinge + 0.244, height * 0.5, 0], [0.412, height, 0.614], navy);
      for (let j = 0; j < 6; j++) {
        const a = segments[j], q = segments[j + 1];
        b.facet(bow(a, 0.188), bow(a, -0.188), bow(q, -0.188), gilt, 1, bow(q, 0.188));
      }
    });
    if (vertical) {
      const s = rudder.b;
      rudder.place([0, 0, 0], [angle, 0, 0], () => {
        const row = (u: number, z: number): Point => [-6.948 + 2.688 * u * u, u * (height - 0.26), z];
        for (const d of sides) {
          const z = 0.159 * d;
          for (let j = 0; j < 10; j++) {
            const a = j * 0.1, q = a + 0.1;
            const shade = j === 8 ? cream : j % 2 ? port : red;
            const near: Point = [-0.033, row(a, z)[1], z], far: Point = [-0.033, row(q, z)[1], z];
            if (d > 0) s.facet(row(a, z), near, far, shade, 1, row(q, z));
            else s.facet(row(a, z), row(q, z), far, shade, 1, near);
            s.rail(row(a, z), row(q, z), 0.18, gilt);
          }
          s.rail([-0.083, height - 0.26, z], row(1, z), 0.191, gilt);
        }
      });
      b.column([hinge, (k ? -1 : 1) * height * 0.5, 0], 0.237, height, brass, undefined, 7);
    }
    const tip: Point = [-32.618, height * cos(angle), height * sin(angle)];
    b.clump(tip, [0.437, 0.322, 0.377], brass);
    lantern(p, lamps, [tip[0], tip[1] * 1.018, tip[2] * 1.018], vertical ? '#ffb652' : k === 1 ? '#ff613d' : '#50ffb4');
  }
  const fin = rudder.finish();
  fin.position.x = hinge;
  p.root.add(fin);
  return fin;
}

function propeller() {
  const p = new Landscape(), { b } = p;
  for (let i = 0; i < 3; i++) {
    p.place([0, 0, 0], [i * tau / 3, 0, 0], () => {
      // An oval blade with a decreasing pitch, tipped in warning paint.
      for (let j = 0; j < 12; j++) {
        const u = j / 12, v = (j + 1) / 12;
        const skin = (t: number, d: number): Point => {
          const w = sqrt(Math.max(0, 1 - (t * 1.686 - 0.69) ** 2)) * (0.141 + 0.287 * t);
          const a = 0.884 - 0.497 * t;
          return [w * d * sin(a), 0.218 + 3.087 * t, w * d * cos(a) - 0.342 * t * t];
        };
        const colour = j < 8 ? '#865032' : j === 9 ? red : cream;
        b.facet(skin(u, -1), skin(u, 1), skin(v, 1), colour, 1, skin(v, -1));
        b.facet(skin(u, 1), skin(u, -1), skin(v, -1), colour, 1, skin(v, 1));
      }
    });
  }
  b.column([0, 0, 0], 0.446, 1.036, gilt, [0, 0, half], 12);
  b.round([-0.445, 0, 0], [0.444, 0.411, 0.411], port);
  return p.finish();
}

function engines(p: Landscape, lamps: Bloom[]) {
  const { b } = p;
  const source = propeller();
  const ring = new T.TorusGeometry(3.564, 0.092, 5, 38);
  return sides.map((d) => {
    const origin: Point = [-25.418, -7.813, d * 10.835];
    const yaw = d * 0.236;
    p.place(origin, yaw, () => {
      b.add(ring, brass, [0, 0, 0], [0, half, 0]);
      b.column([2.417, 0, 0], 1.062, 3.689, navy, [0, 0, half], 16);
      b.round([4.236, 0, 0], [0.86, 1.068, 1.069], red);
      for (const k of [0.593, 1.116, 3.734, 4.233])
        b.column([k, 0, 0], 1.101, 0.117, gilt, [0, 0, half], 16);
      for (let j = 0; j < 8; j++) {
        const a = j * PI / 4;
        b.rail([0.08, 3.54 * cos(a), 3.54 * sin(a)], [0.984, 0.968 * cos(a), 0.968 * sin(a)], 0.084, brass);
        b.rail([1.273, 1.076 * cos(a), 1.076 * sin(a)], [3.531, 1.076 * cos(a), 1.076 * sin(a)], 0.161, teal);
      }
    });
    const foot: Point = [-23.161, -7.816, d * 10.291];
    for (const x of [-23.976, -19.213]) {
      b.rail(foot, seam(x, -0.654, d, 0.438), 0.519, navy, 7);
      b.rail(foot, seam(x, -0.951, d, 0.437), 0.193, brass, 6);
    }
    lantern(p, lamps, [-23.021, -8.946, d * 10.271], '#ffab3e', 0.245);
    const prop = d > 0 ? source : source.clone();
    prop.position.set(...origin);
    prop.rotation.order = 'YXZ';
    prop.rotation.y = yaw;
    p.root.add(prop);
    return prop;
  });
}

function gondola(p: Landscape, lamps: Bloom[]) {
  const { b, l } = p;
  const rng = new Rng(10294);
  const deck = -14.977, ceiling = -11.467;
  // The fore and aft porches give the loaders somewhere to stand,
  // clear of the letters and closed bags strapped to the lower deck.
  b.block([1.187, deck - 0.176, 0], [34.35, 0.447, 4.821], navy);
  b.block([1.187, deck - 0.519, 0], [33.398, 0.263, 4.626], red);
  b.block([1.187, deck - 0.768, 0], [31.899, 0.257, 4.427], gilt);
  b.block([1.187, deck - 1.082, 0], [29.732, 0.389, 4.089], navy);
  b.block([2.116, -13.361, 0], [25.614, 3.317, 4.429], cabin, undefined, 0.561);
  b.block([2.116, ceiling - 0.249, 0], [26.097, 0.29, 4.971], gilt);
  b.block([2.116, ceiling, 0], [26.391, 0.271, 5.147], navy);
  for (let j = 0; j < 14; j++)
    b.block([-12.858 + 2.146 * j, deck - 1.214, 0], [0.164, 0.226, 4.168], brass);
  for (const d of sides) {
    const side = d * 2.279;
    b.block([2.116, -13.148, side], [25.494, 1.971, 0.137], tar);
    b.block([2.116, -14.156, side], [25.64, 0.178, 0.249], cream);
    b.block([2.116, -12.238, side], [25.84, 0.162, 0.292], cream);
    for (let j = 0; j < 13; j++) {
      const x = -9.617 + j * 1.955;
      const z = d * 2.412;
      const lit = rng.chance(0.838) || j > 9;
      if (lit) {
        l.block([x, -13.188, z], [1.629, 1.524, 0.123], j % 3 ? '#ffad42' : '#ffcb73', undefined, 0.582, 3.618);
        b.block([x, -12.592, z + d * 0.082], [1.656, 0.162, 0.078], port);
      } else b.block([x, -13.188, z], [1.627, 1.571, 0.135], teal, undefined, 0.627);
      b.block([x - 0.951, -13.202, z], [0.178, 1.972, 0.227], cream);
      if (lit && rng.chance(0.439)) {
        const shift = rng.range(-0.369, 0.361);
        b.round([x + shift, -13.671, z + d * 0.096], [0.458, 0.454, 0.091], navy);
        b.clump([x + shift, -13.231, z + d * 0.137], [0.312, 0.294, 0.093], tar);
        b.block([x + shift, -13.046, z + d * 0.121], [0.788, 0.105, 0.109], port);
      }
    }
    for (const x of [-14.894, 1.19, 17.463]) {
      b.rail([x, deck, d * 2.281], [x, deck - 0.598, d * 2.301], 0.101, tar);
      lantern(p, lamps, [x, deck - 0.639, d * 2.324], '#ffbe59', 0.259);
    }
    for (const x of [-15.606, 15.117]) {
      b.rail([x, deck + 0.931, d * 2.261], [x + 3.181, deck + 0.931, d * 2.261], 0.129, gilt);
      for (let j = 0; j < 3; j++) {
        const q = x + 1.591 * j;
        b.rail([q, deck, d * 2.261], [q, deck + 0.931, d * 2.261], 0.109, cream);
      }
    }
    for (let j = 0; j < 4; j++) {
      const x = -10.761 + j * 8.397;
      for (const hand of sides) {
        const anchor = seam(x + 4.731 * hand, -0.831, d, 0.233);
        b.rail([x, ceiling, side], anchor, 0.209, brass, 6);
        b.rail([x, ceiling - 0.283, side], seam(x + 4.731 * hand, -0.717, d, 0.118), 0.056, tar);
      }
    }
    for (const x of [-15.682, 18.103]) {
      const end: Point = [x, deck, d * 2.01];
      b.rail(end, seam(x, -0.838, d, 0.327), 0.169, brass, 6);
      b.rail(end, seam(x + Math.sign(x) * 7.453, -0.464, d, 0.236), 0.073, cream);
    }
    for (let k = 0; k < 2; k++) {
      const x = -14.369 + 2.121 * k;
      b.block([x, deck + 0.731, d * 0.921], [1.836, 1.461, 1.686], k ? teal : red, undefined, 0.581);
      b.block([x, deck + 0.749, d * 0.921], [0.329, 1.514, 1.765], gilt);
      b.block([x, deck + 0.726, d * 0.921], [1.88, 0.218, 1.746], brass);
    }
    p.place([16.531, deck, d * 1.467], -1.451, () => deckhand(p, 0, 0, 0, d < 0 ? red : teal, cream));
  }
  l.block([14.954, -13.154, 0], [0.105, 1.721, 4.071], '#ffca68', undefined, 0.765, 2.94);
  for (const k of [-1, 0, 1]) b.block([15.073, -13.191, k * 1.487], [0.152, 1.919, 0.18], brass);
}

// A lookout sweeps the first bends of the fjord. The scattering fades
// with both distance from the lens and the grazing angle at the rim.
function searchlight(p: Landscape) {
  const housing = new Landscape(), { b, l } = housing;
  const x = 12.683, y = -16.864;
  p.b.column([x, -16.402, 0], 0.919, 0.426, brass, undefined, 16);
  for (const d of sides) {
    p.b.rail([x, -16.329, 0.856 * d], [x, y, 1.063 * d], 0.209, brass);
    p.b.column([x, y, 1.063 * d], 0.291, 0.281, red, [half, 0, 0], 12);
  }
  b.round([0, 0, 0], [0.821, 0.662, 0.862], navy);
  b.column([0, -0.601, 0], 0.936, 1.061, teal, undefined, 16);
  b.column([0, -1.073, 0], 1.131, 0.219, gilt, undefined, 16);
  l.column([0, -1.197, 0], 1.011, 0.126, '#ffeab8', undefined, 16, 4);
  const lamp = housing.finish();
  lamp.position.set(x, y, 0);
  const g = new T.CylinderGeometry(0.996, 10.314, 49, 32, 1, true);
  g.translate(0, -25.701, 0);
  const beam = new T.Mesh(g, new T.ShaderMaterial({
    vertexShader: `
      varying vec3 eye,side;
      varying float k;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=-p.xyz;
        side=normalMatrix*normal;
        k=uv.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 eye,side;
      varying float k;
      void main(){
        float ray=dot(normalize(eye),normalize(side));
        float width=smoothstep(.031,.956,ray);
        float falloff=smoothstep(.0,.62,k)*(.21+.79*k*k);
        float strength=width*falloff*(1.-smoothstep(108.,326.,eye.z));
        gl_FragColor=vec4(1.,.743,.393,.467*strength);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, blending: T.AdditiveBlending, depthWrite: false,
  }));
  beam.renderOrder = -4;
  lamp.add(beam);
  p.root.add(lamp);
  return lamp;
}

export function nightFlight() {
  const p = new Landscape(), lamps: Bloom[] = [];
  p.root.add(envelope());
  const rudder = tail(p, lamps), props = engines(p, lamps);
  gondola(p, lamps);
  const lamp = searchlight(p);
  // Tiny lamps on the inspection walkway make a single continuous
  // line under the nose, where the two sides of the livery meet.
  for (const d of sides) {
    const n = 26;
    for (let j = 0; j < n; j++) {
      const x = lerp(-29.876, 33.412, j / n);
      const z = lerp(-29.876, 33.412, (j + 1) / n);
      const a = seam(x, -1.079, d, -0.073), q = seam(z, -1.079, d, -0.073);
      p.b.rail(a, q, 0.134, gilt);
      if (!(j % 3)) lantern(p, lamps, a, '#ffd484', 0.156);
      else p.l.clump(a, [0.119, 0.119, 0.119], '#ffd363');
    }
  }
  p.b.round([length - 0.133, 0, 0], [0.737, 1.867, 1.783], brass);
  p.b.column([length + 0.611, 0, 0], 0.932, 1.184, port, [0, 0, half], 12);
  lantern(p, lamps, [length + 1.274, 0, 0], '#ffe2a3', 0.538);
  p.root.add(lightPool(lamps));
  const root = p.finish();
  root.name = 'The night shift';
  let way = 1;
  return {
    root, props, lamp,
    choose(visit: number) {
      way = visit % 2 ? -1 : 1;
    },
    update(t: number, f: Flight, reduced: boolean) {
      root.visible = f.s < 366;
      if (!root.visible) return;
      const u = f.s - 142;
      const approach = smooth(42, -8, f.s) * 4.264;
      const drift = t * 0.473;
      root.position.set(way * u * 0.374, 38.473 + 0.537 * sin(drift) + approach, -317.717 + 0.027 * u);
      root.rotation.set(
        0.048 * sin(drift * 0.858),
        -Math.atan2(0.027, 0.374 * way) + 0.029 * sin(drift * 1.17),
        0.013 * cos(drift) + 0.015 * cos(0.041 * u), 'YXZ',
      );
      rudder.rotation.y = 0.178 * cos(drift * 1.17);
      lamp.rotation.z = 0.412 * sin(drift + 1.32) + 0.163;
      for (const [k, prop] of props.entries()) prop.rotation.x = (k ? -1 : 1) * t * (reduced ? 6.257 : 16.915);
    },
  };
}
