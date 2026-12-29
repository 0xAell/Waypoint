import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { Paint, brass, curve, gold, half, ink, iron, PI } from './art';
import { endBoard, gauge, rail, sidings } from './dispatch';
import { bridgeRail, crossings, obstacles, waterside } from './quays';
import { disc, inset, nearby, Panels, planks, region, repetitions, tooth, type Brush } from './panels';

const bronze = '#ae7148', tar = '#20242c', patina = '#32615f', rim = '#d79c5c';
const sides = [-1, 1];
const circle = PI * 2;

function compass(c: Brush) {
  const rng = new Rng(713);
  c.translate(384, 384);
  const ring = (r: number, color: string, width: number) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.arc(0, 0, r, 0, circle);
    c.stroke();
  };
  disc(c, 0, 0, 374, '#192534');
  for (let i = 0; i < 64; i++) {
    c.rotate(circle / 64);
    c.strokeStyle = rng.pick(['#516465', '#3e5457', '#446169', '#3e555c', '#6f6356']);
    c.lineWidth = 44;
    c.beginPath();
    c.arc(0, 0, 347, 0.004, circle / 64 - 0.004);
    c.stroke();
    c.lineWidth = 5;
    c.strokeStyle = '#96815e';
    c.stroke();
    if (i % 4 === 0) {
      disc(c, 17, 345, 7, '#162d39');
      disc(c, 17, 345, 5, '#c08651');
    }
  }
  disc(c, 0, 0, 317, '#2b4550');
  disc(c, 0, 0, 261, '#1d353e');
  for (const r of [320, 293, 264, 169, 102]) ring(r, '#b88957', r === 320 ? 7 : 3.3);
  ring(308, '#d5a464', 1.9);
  for (let i = 0; i < 96; i++) {
    c.rotate(circle / 96);
    c.fillStyle = i % 6 ? '#b49168' : '#d8aa68';
    c.fillRect(i % 6 ? -1.1 : -2.4, 268, i % 6 ? 2.2 : 4.8, i % 6 ? 11 : 21);
  }
  for (let i = 0; i < 16; i++) {
    const l = i % 2 ? 151 : i % 4 ? 214 : i === 0 ? 306 : 268;
    for (const d of sides) {
      c.beginPath();
      c.moveTo(0, -l);
      c.lineTo(37 * d, -71);
      c.lineTo(0, -86);
      c.closePath();
      c.fillStyle = d > 0 ? '#427171' : '#bc9255';
      c.fill();
      c.lineWidth = 2.3;
      c.strokeStyle = '#c99352';
      c.stroke();
    }
    c.rotate(PI / 8);
  }
  disc(c, 0, 0, 92, '#254153');
  ring(84, '#d6a95b', 4.1);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 93px Georgia, "Times New Roman", serif';
  c.fillStyle = '#cb9b59';
  c.fillText('13', 0, 4);
  // Flecks and fine, broken scratches take the polish off the brass.
  c.beginPath();
  c.arc(0, 0, 371, 0, circle);
  c.clip();
  c.translate(-384, -384);
  for (let i = 0; i < 1911; i++) {
    c.fillStyle = rng.chance(0.55) ? '#c9b39739' : '#261a233e';
    c.fillRect(rng.range(0, 762), rng.range(0, 768), rng.range(1, 10), rng.range(0.6, 2));
  }
  tooth(c, 768, 768, 0.656);
}

function grate(c: Brush) {
  c.translate(128, 128);
  disc(c, 0, 0, 125, '#171d24');
  disc(c, 0, 0, 121, '#79512f');
  disc(c, 0, 0, 115, '#b78046');
  disc(c, 0, 0, 107, '#594443');
  disc(c, 0, 0, 101, '#13202a');
  for (let i = -6; i <= 6; i++) {
    const v = Math.sqrt(104 * 104 - 15 * 15 * i * i);
    c.fillStyle = '#845a32';
    c.fillRect(i * 15 - 5, -v, 9, v * 2);
    c.fillStyle = '#c79055';
    c.fillRect(i * 15 - 5, -v, 3, v * 2);
  }
  for (let i = 0; i < 8; i++) {
    c.rotate(PI / 4);
    disc(c, 0, 112, 5.2, '#33201b');
    disc(c, 0, 111, 3.8, '#eab879');
  }
  c.translate(-128, -128);
  c.beginPath();
  c.arc(128, 128, 123, 0, circle);
  c.clip();
  tooth(c, 256, 256, 0.48);
}

function fittings() {
  const map = canvasTexture(1024, 768, (c) => {
    inset(c, 0, 0, 768, 768, () => compass(c));
    inset(c, 768, 0, 256, 256, () => grate(c));
    for (let i = 0; i < 5; i++) {
      inset(c, 768, 256 + i * 96, 256, 96, () => {
        c.fillStyle = '#1d3439';
        c.fillRect(0, 0, 256, 96);
        c.lineWidth = 4;
        c.strokeStyle = '#e1b573';
        c.strokeRect(5, 5, 246, 86);
        for (const x of [19, 237]) disc(c, x, 48, 5, '#e0b26d');
        c.font = '700 63px "Barlow Condensed", sans-serif';
        c.textBaseline = 'middle';
        c.textAlign = 'center';
        c.fillStyle = '#ffda9a';
        c.fillText(['I', 'II', 'III', 'IV', 'V'][i], 128, 48);
        tooth(c, 256, 96, 0.324);
      });
    }
  });
  return new T.MeshLambertMaterial({ vertexColors: true, map, alphaTest: 0.49 });
}

function brasswork(scene: T.Scene) {
  const cuts = new Panels();
  const fittingsMap = fittings();
  const rose = region(0, 0, 768, 768, 1024, 768);
  cuts.floor(0, 0.007, 3.341, 4.523, 4.523, '#f9f7ed', rose);
  cuts.floor(0, 0.006, -57.587, 5.7, 5.7, '#ffeddf', rose);
  const strips = new Panels();
  const grille = region(768, 0, 256, 256, 1024, 768);
  for (const s of sides) {
    for (const z of [0.617, -5.341, -17.15, -27.41, -35.847, -46.77, -55.231])
      cuts.floor(s * 5.704, 0.012, z, 0.632, 0.632, '#eedabe', grille);
    // Two narrow, blackened tracks line up with the luggage trolley's wheels.
    for (const d of sides) {
      const x=rail*s+d*gauge;
      const mid=(sidings[0]+sidings[1])*.5;
      const span=sidings[1]-sidings[0]+2*endBoard;
      strips.floor(x,.003,mid,.17,span,tar);
      strips.floor(x,.005,mid,.121,span-.043,'#775342');
      strips.floor(x-d*.021,.007,mid,.049,span-.067,'#daa765');
      for(let j=0;j<40;j++){
        const z=mid+(j-19.5)*span/40;
        strips.floor(x,.011,z,.243,.096,bronze);
        for(const k of sides)strips.floor(x+.088*k,.014,z,.031,.034,ink);
      }
    }
    for(const z of sidings){
      const at = z + Math.sign(z)*endBoard;
      strips.floor(s*rail,.012,at,.91,.17,tar);
      strips.floor(s*rail,.015,at,.855,.05,bronze);
    }
    // The bank edge is a ribbon of slate with brass ties. Small numbered
    // plaques identify the five crossings without floating UI labels.
    strips.floor(s * 4.863, 0.005, -26.02, 0.341, 61.71, '#223640');
    for (const d of sides) strips.floor(s * 4.863 + 0.139 * d, 0.008, -26.02, 0.032, 61.669, bronze);
    for (let i = 0; i < 103; i++) {
      const z = -56.595 + i * 0.599;
      strips.floor(s * 4.863, 0.009, z, 0.218, 0.544, i % 3 ? '#475354' : '#624e47');
      if (i % 3 === 0) strips.floor(s * 4.863, 0.013, z, 0.13, 0.054, '#d6a66e');
    }
    crossings.forEach((z, i) => {
      const x = 4.861 * s;
      const plate = region(770, 258 + i * 96, 252, 92, 1024, 768);
      cuts.floor(x, 0.024, z + 0.83, 0.791, 0.307, 0xffffff, plate);
    });
  }
  for (const { x, z, r } of obstacles) {
    const wide = r > 1;
    const n = wide ? 16 : 12, rad = wide ? 0.982 : 0.524;
    for (let j = 0; j < n; j++) {
      const a = j * circle / n;
      const pt = (radius: number, angle: number): [number, number, number] =>
        [x + radius * Math.sin(angle), 0.016, z + radius * Math.cos(angle)];
      const b = a + circle / n - 0.039;
      strips.quad(pt(rad * 0.513, a), pt(rad, a), pt(rad, b), pt(rad * 0.513, b), j % 2 ? '#55413a' : '#463732');
    }
  }
  cuts.hang(scene, fittingsMap).receiveShadow = true;
  strips.hang(scene).receiveShadow = true;
}

function planking(oak: Panels, pins: Panels, z: number, i: number) {
  const rng = new Rng(65 + i);
  const stain = ['#a56843', '#9a6445', '#946043', '#a36543', '#895137', '#b17450'];
  for (let j = -6; j <= 6; j++) {
    const dx = rng.range(0.14, 0.464), dz = rng.range(0.1, 0.821);
    oak.floor(0, 0.008, z + j * 0.25, 6.421, 0.239, rng.pick(stain), [dx, dz, 1.96, 0.178]);
    for (const s of sides) {
      for (const x of [1.747, 2.912]) {
        pins.floor(s * x, 0.012, z + j * 0.25 + 0.015, 0.056, 0.056, '#523629');
        pins.floor(s * x, 0.013, z + j * 0.25 + 0.014, 0.037, 0.038, bronze);
      }
    }
  }
}

function bridge() {
  const p = new Paint(), { b, l } = p;
  b.box(6.412, 0.158, 3.291, tar, [0, -0.084, 0]);
  for (const s of sides) {
    b.box(6.437, 0.286, 0.113, ink, [0, -0.102, s * 1.621]);
    b.box(6.298, 0.018, 0.082, bronze, [0, 0.044, s * 1.622]);
    b.box(6.26, 0.037, 0.086, bronze, [0, -0.199, s * 1.678]);
    for (let j = -5; j <= 5; j++) {
      b.box(0.082, 0.224, 0.051, patina, [j * 0.536, -0.089, s * 1.691]);
      if (j % 2 === 0) l.box(0.274, 0.045, 0.034, '#ffbb62', [j * 0.536, -0.074, s * 1.692], undefined, 1.66);
    }
    for (const d of sides) {
      for (const u of [bridgeRail.a, bridgeRail.b]) {
        const x = u * d, pos = s * bridgeRail.z;
        b.cyl(0.062, 0.099, 0.487, ink, [x, 0.251, pos], undefined, 7);
        b.cyl(0.122, 0.145, 0.111, iron, [x, 0.073, pos], undefined, 7);
        b.cyl(0.117, 0.101, 0.064, brass, [x, 0.403, pos], undefined, 7);
        b.cyl(0.054, 0.125, 0.081, patina, [x, 0.597, pos], undefined, 7);
        l.cyl(0.093, 0.101, 0.134, gold, [x, 0.498, pos], undefined, 7, 1.986);
      }
      curve(b, [[d * 1.967, 0.376, s * 1.573], [d * 2.47, 0.244, s * 1.587], [d * 3.002, 0.376, s * 1.57]],
        0.031, '#a47045', 6);
    }
    b.box(0.079, 0.017, 3.061, bronze, [s * 3.061, 0.014, 0]);
  }
  return p.finish(true);
}

/** Dressed limestone on timber fenders. Everything which projects beyond
 * the old coping projects inwards, over the water. */
function banks(scene: T.Scene) {
  const p = new Paint();
  const { b, l } = p;
  const rng = new Rng(782);
  for (const s of sides) {
    b.box(0.21, 0.947, 52.12, '#333539', [s * 3.219, -0.527, -28.05]);
    for (let i = 0; i < 53; i++) {
      const z = -2.494 - i * 0.983;
      if (crossings.some((v) => Math.abs(z - v) < 1.658)) continue;
      const stone = rng.pick(['#675447', '#826859', '#8f7161', '#886449', '#635756']);
      const x = s * (waterside + 0.102);
      b.box(0.322, 0.146, 0.972, stone, [x, -0.042, z]);
      b.box(0.183, 0.212, 0.969, '#354348', [s * 3.196, -0.227, z]);
      if (i % 2 === 1) {
        b.box(0.114, 0.139, 0.642, ink, [s * 3.068, -0.194, z]);
        b.box(0.068, 0.031, 0.716, bronze, [s * 3.016, -0.118, z]);
        l.box(0.031, 0.052, 0.51, '#69e3c8', [s * 3.009, -0.187, z], undefined, 1.18);
      } else {
        b.box(0.094, 0.279, 0.161, tar, [s * 3.076, -0.221, z + 0.16]);
        b.box(0.075, 0.071, 0.079, rim, [s * 3.034, -0.184, z + 0.16]);
      }
    }
  }
  for (const z of [-54.1, -2]) {
    b.box(6.29, 0.526, 0.086, '#31363f', [0, -0.265, z]);
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.874;
      b.box(0.857, 0.118, 0.233, j % 2 ? '#936d50' : '#775a4d', [x, -0.037, z]);
      b.box(0.687, 0.164, 0.16, ink, [x, -0.2, z]);
      if (j) l.box(0.284, 0.028, 0.185, gold, [x, -0.185, z], undefined, 0.949);
    }
  }
  for (const { x, z, r } of obstacles) {
    if (r > 1 || z > 0 || z < -54) continue;
    const rings = new Paint();
    rings.b.add(new T.TorusGeometry(0.114, 0.021, 5, 11), bronze, [0, -0.215, 0], [0, half, 0]);
    rings.b.cyl(0.038, 0.044, 0.125, brass, [0, -0.112, 0], undefined, 6);
    const detail = rings.finish();
    detail.position.set(Math.sign(x) * 3.002, 0, z + 0.331);
    nearby(scene, detail, 13, detail.position.toArray());
  }
  const edge = p.finish();
  edge.name = 'Coping';
  scene.add(edge);
}

export function quayside(scene: T.Scene) {
  brasswork(scene);
  const oak = new Panels(), pins = new Panels();
  crossings.forEach((z, i) => planking(oak, pins, z, i));
  oak.hang(scene, planks()).receiveShadow = true;
  pins.hang(scene);
  repetitions(scene, bridge(), crossings, 3, 'Crossing');
  banks(scene);
}
