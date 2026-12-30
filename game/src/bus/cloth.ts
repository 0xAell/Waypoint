import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture } from '../core/builder';
import { streetLit } from './passingLamps';
import { Rng } from '../core/math';

type Drawing = CanvasRenderingContext2D;
const clothCache = new Map<string, T.MeshLambertMaterial>();

// Draw the pattern into the yarn. Keeping variation in the tile and out of
// screen space preserves the direction of the nap all the way through a turn.
export function wool(c: Drawing, w: number, h: number, seed: number, amount = 1) {
  const rng = new Rng(seed);
  const pixels = c.getImageData(0, 0, w, h),
    data = pixels.data;
  const yarn = Array.from({ length: w }, () => rng.range(-0.047, 0.06));
  for (let y = 0; y < h; y++) {
    const course = rng.range(-0.055, 0.045);
    let loop = 0;
    for (let x = 0; x < w; x++) {
      if ((x + (y % 2)) % 2 === 0) loop = rng.range(-0.145, 0.151);
      const i = 4 * (y * w + x);
      const tuck =
        ((x + Math.floor(y / 3) * 2) % 4 === 0 ? -0.119 : 0.029) + ((y + (x % 2)) % 3 === 0 ? 0.067 : -0.041);
      const t = 1 + (course + yarn[x] + loop + tuck) * amount;
      const k = rng.range(-4, 5) * amount;
      data[i] = data[i] * t + k;
      data[i + 1] = data[i + 1] * t + k;
      data[i + 2] = data[i + 2] * t + k;
    }
  }
  c.putImageData(pixels, 0, 0);
}

function jacquard(claret: boolean, road = false): T.MeshLambertMaterial {
  const key = (claret ? 'currant' : 'tide') + (road ? '-road' : '');
  if (clothCache.has(key)) return clothCache.get(key)!;
  if (road) {
    const stock = jacquard(claret);
    const fabric = stock.clone();
    fabric.onBeforeCompile = (shader, renderer) => {
      stock.onBeforeCompile(shader, renderer);
      // The hip presses into the top cushion, the shoulder into the
      // back. Keep the welt in place. The occlusion follows the body
      // across the weave even while it rocks on a bend.
      shader.vertexShader = 'attribute vec2 panel; attribute vec3 pressure;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', `
          #include <begin_vertex>
          bool pan = panel.y < 1.5;
          vec2 p = panel - vec2(0., pan ? 0. : 3.);
          vec2 d = (p - vec2(pressure.z, pan ? -.12 : -.24)) * vec2(1., .79);
          float shade = (pan ? pressure.x : pressure.y) * (1. - smoothstep(.08, 1.52, dot(d,d)));
          float indent = shade * (1. - p.x*p.x) * (1. - p.y*p.y);
          transformed += indent * (pan ? vec3(0., -.012, 0.) : vec3(0., 0., .009));
          vColor.rgb *= 1. - shade * .73;
        `);
    };
    fabric.customProgramCacheKey = () => 'service-moquette';
    streetLit(fabric, 'seats');
    clothCache.set(key, fabric);
    return fabric;
  }
  const colours = claret
    ? ['#47242d', '#623039', '#743939', '#854838', '#936052', '#bf905c', '#cba978', '#9e5241']
    : ['#172e32', '#243d40', '#305051', '#365856', '#52716a', '#a18053', '#c6ad81', '#934b38'];
  const rng = new Rng(6414);
  const map = canvasTexture(576, 576, (c, w, h) => {
    const draw = (color: number) => colours[color];
    c.fillStyle = draw(1);
    c.fillRect(0, 0, w, h);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (let j = -1; j <= 8; j++)
      for (let i = -1; i <= 6; i++) {
        c.save();
        const alt = (j + 2 * i + 12) % 4;
        c.translate(96 * i + (j % 2 ? 48 : 0), 72 * j);
        // Three arches repeat the bridge on the Central Station line.
        // The lower courses meet the next row like a reflection in water.
        c.beginPath();
        c.moveTo(-44, 4);
        c.bezierCurveTo(-40, -53, 40, -53, 44, 4);
        c.bezierCurveTo(32, 6, 17, 20, 0, 39);
        c.bezierCurveTo(-17, 20, -32, 6, -44, 4);
        c.fillStyle = draw(alt === 0 ? 2 : 0);
        c.fill();
        for (let k = 0; k < 3; k++) {
          const r = 18 + 7 * k;
          c.beginPath();
          c.arc(0, 3, r, Math.PI, 2 * Math.PI);
          c.lineWidth = k === 1 ? 3 : 4;
          c.strokeStyle = draw(k === 1 ? (alt === 2 ? 5 : 4) : (k === 2 && !alt ? 1 : 3));
          c.stroke();
        }
        for (let k = 0; k < 4; k++) {
          const r = 28 - k * 7;
          c.fillStyle = draw(k === 0 ? 3 : k === 2 && alt === 1 ? 6 : 2);
          c.fillRect(-r, 5 + k * 6, 2 * r, 3);
        }
        for (const d of [-1, 1]) {
          c.fillStyle = draw(2);
          for (let k = 0; k < 3; k++) c.fillRect(d * (40 - 5 * k) - 1.5, 19 + 6 * k, 3, 3);
        }
        c.fillStyle = draw(alt === 2 ? 7 : 5);
        c.beginPath();
        c.moveTo(0, -12);
        c.lineTo(5, -5);
        c.lineTo(0, 2);
        c.lineTo(-5, -5);
        c.fill();
        // Quiet herringbone in the darker part of the repeat. Its
        // direction switches at each course, like the twill on real seats.
        c.strokeStyle = alt % 2 ? '#f4d39d13' : '#050e191b';
        c.lineWidth = 1.1;
        c.beginPath();
        for (let k = -32; k < 32; k += 6) {
          c.moveTo(k, -12);
          c.lineTo(k + 4, -6);
          c.lineTo(k, 0);
        }
        c.stroke();
        c.restore();
      }
    // A few displaced loops keep a whole carriage from looking freshly printed.
    for (let n = 0; n < 1720; n++) {
      c.fillStyle = rng.chance(0.48) ? '#080d1d26' : '#eac89520';
      c.fillRect(rng.range(0, w), rng.range(0, h), 1.5, rng.range(1, 4));
    }
    wool(c, w, h, 72819, .93);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 6;
  const fabric = new T.MeshLambertMaterial({ map, vertexColors: true });
  fabric.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float sheen=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=sheen*sheen*vec3(.043,.055,.067)*(.65+outgoingLight);
      #include <opaque_fragment>`,
    );
  };
  fabric.customProgramCacheKey = () => 'seat-nap-1';
  clothCache.set(key, fabric);
  return fabric;
}

// Rounded pillow with a tucked double seam. A grid in cloth space is bent
// around all four edges. Motifs have the same size on a back and a seat.
function cushion(w: number, h: number, thickness: number, base: boolean, road: boolean) {
  const point: number[] = [],
    panel: number[] = [],
    tone: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  // Keep the double tuck and rounded edge but remove the extra courses
  // across the broad middle of the smaller cushions on the road.
  const axis = road ? [
    -1, -.958, -.861, -.828, -.787, -.46, 0, .46, .787, .828, .861, .958, 1,
  ] : [
    -1, -0.975, -0.926, -0.861, -0.828, -0.787, -0.57, -0.24, 0, 0.24, 0.57, 0.787, 0.828, 0.861, 0.926, 0.975, 1,
  ];
  const spine = road ? [-1, -.969, -.916, -.854, -.51, 0, .51, .854, .916, .969, 1]
    : [-1, -0.979, -0.928, -0.891, -0.854, -0.69, -0.33, 0, 0.33, 0.69, 0.854, 0.891, 0.928, 0.979, 1];
  const nx = axis.length,
    ny = spine.length;
  const radius = Math.min(0.054, w * 0.109, h * 0.096);
  const sq = (k: number) => k * k;
  for (let v = 0; v < ny; v++)
    for (let u = 0; u < nx; u++) {
      const i = v * nx + u;
      const ax = axis[u],
        ay = spine[v],
        x = (w / 2) * ax,
        y = (h / 2) * ay;
      const a = Math.abs(ax),
        b = Math.abs(ay);
      const ex = Math.max(0, Math.abs(x) - w / 2 + radius),
        ey = Math.max(0, Math.abs(y) - h / 2 + radius);
      const corner = 1 - 1 / Math.max(1, Math.sqrt(sq(ex) + sq(ey)) / radius);
      const d = Math.min(w * 0.5 * (1 - a), h * 0.5 * (1 - b));
      const half = thickness * 0.48;
      const round = half * Math.sqrt(1 - sq(Math.max(0, 1 - d / half)));
      const tuck = (a === 0.828 ? 1 : 0) * (1 - b ** 10);
      const contour = base ? 0.0018 : -0.003;
      const pressed = (1 - a * a) * (1 - b * b);
      const z = round + 0.0025 * (a ** 3 + b ** 3) - tuck * 0.004 + pressed * contour;
      point.push(x - Math.sign(ax) * ex * corner, y - Math.sign(ay) * ey * corner, z);
      if (road) panel.push(-ax, ay + (base ? 0 : 3));
      // The top corners and the edge of the cushion take the traffic.
      // A pale outer cord and a shadow share the existing tucked rings.
      const worn = base ? b ** 4 * (ay < 0 ? .26 : 1) : b ** 4 * (ay > 0 ? 1 : .24);
      const piping = (a === .861 ? .137 : a === .787 ? .066 : 0) * (1 - b ** 8);
      const shade =
        0.968 + piping + .112 * worn -
        0.407 * tuck -
        0.22 * (d < 0.005 ? 1 : 0) -
        0.19 * b ** 12 -
        0.13 * (1 - a ** 3) * Math.max(0, base ? ay : -ay);
      tone.push(shade + worn * .074, shade * 0.99, shade * 0.98 - worn * .044);
      // Match the repeats on the two cuts, including the turn over the
      // frame. Offset the cushion half a repeat from its back panel.
      const repeat = .456;
      uv.push(0.5 + (x + ax * (half - round) * 0.54) / repeat,
        0.5 + (base ? 1/16 : 0) + (y + ay * (half - round) * 0.54) / repeat);
      if (u && v) index.push(i - nx - 1, i - nx, i, i - nx - 1, i, i - 1);
    }
  // Turn the pile over the frame so the hidden side terminates on wood.
  const edge = [
    ...Array.from({ length: nx }, (_, i) => i),
    ...Array.from({ length: ny - 1 }, (_, i) => (i + 2) * nx - 1),
    ...Array.from({ length: nx - 1 }, (_, i) => ny * nx - 2 - i),
    ...Array.from({ length: ny - 2 }, (_, i) => (ny - 2 - i) * nx),
  ];
  const n = nx * ny;
  for (let k = 0; k < edge.length; k++) {
    const j = edge[k],
      l = (k + 1) % edge.length;
    point.push(point[3 * j] * 0.959, point[3 * j + 1] * 0.956, -thickness * 0.51);
    if (road) panel.push(panel[2 * j], panel[2 * j + 1]);
    tone.push(0.58, 0.54, 0.59);
    uv.push(0.5 + (uv[2 * j] - 0.5) * 1.071, 0.5 + (uv[2 * j + 1] - 0.5) * 1.071);
    index.push(j, n + k, n + l, j, n + l, edge[l]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(point, 3));
  if (road) g.setAttribute('panel', new T.Float32BufferAttribute(panel, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(tone, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export type Placement = { x: number; y: number; z: number; vip?: boolean; narrow?: boolean };
const loads = new WeakMap<Placement, { data: T.InstancedBufferAttribute; index: number }>();

// The single seats over the front axle are 395 mm wide. Fit the
// upholstery and the frame to the same pair of mounting points.
export function seatMatrix(out: T.Matrix4, seat: Placement, reverse = false) {
  const sign = reverse ? -1 : 1;
  return out.makeScale(sign * (seat.narrow ? .928 : 1), 1, sign).setPosition(seat.x, seat.y, seat.z);
}

/** Three numbers per chair, updated in the existing fabric draw. */
export function settle(place: Placement, pan = 0, back = 0, shift = 0) {
  const seat = loads.get(place);
  if (!seat) return;
  const { data, index } = seat;
  if (Math.fround(pan) === data.getX(index) && Math.abs(back - data.getY(index)) < .003 &&
    Math.abs(shift - data.getZ(index)) < .002) return;
  data.setXYZ(index, pan, back, shift);
  data.needsUpdate = true;
}

export function cushions(parent: T.Group, seats: Placement[], road: boolean) {
  // The normal chassis has pairs. Inside, the two columns are generous singles.
  const w = road ? 0.406 : 0.606;
  const back = cushion(w, road ? 0.588 : 0.68, road ? 0.084 : 0.139, false, road);
  back.rotateX(road ? -.068 : .08);
  back.translate(0, road ? 0.757 : 0.884, road ? -0.208 : -0.282);
  const seat = cushion(w, road ? .379 : .563, road ? .092 : .123, true, road);
  seat.rotateX(-Math.PI / 2 + 0.018);
  seat.translate(0, road ? .439 : .54, road ? -.015 : -.004);
  const all = mergeGeometries([back, seat]);
  back.dispose();
  seat.dispose();
  if (!all) throw new Error('Seat geometry');
  if (road) all.rotateY(Math.PI);
  let standard:T.InstancedMesh|undefined;
  for (const group of [false, true]) {
    const rows = seats.filter((p) => !!p.vip === group);
    if (!rows.length) continue;
    const unit = new T.InstancedMesh(road && group ? all.clone() : all, jacquard(group, road), rows.length);
    if (road) {
      const data = new T.InstancedBufferAttribute(new Float32Array(rows.length * 3), 3).setUsage(T.DynamicDrawUsage);
      unit.geometry.setAttribute('pressure', data);
      rows.forEach((s, index) => loads.set(s, { data, index }));
    }
    unit.name = group ? 'Moquette · front bays' : 'Moquette · standard';
    if (!group) standard=unit;
    unit.receiveShadow = true;
    const at = new T.Matrix4();
    const tint = new T.Color();
    rows.forEach((s, i) => {
      unit.setMatrixAt(i, seatMatrix(at, s));
      // Window seats fade a little faster, with one dye lot per pair.
      const dye = .984 + .033 * Math.sin(s.z * 7.938);
      const sun = Math.abs(s.x) > .71 ? .062 : 0;
      unit.setColorAt(i, tint.setRGB(dye + sun * 1.6, dye + sun, dye + sun * .67));
    });
    parent.add(unit);
  }
  return standard;
}
