import * as T from 'three';
import { Rng } from '../core/math';
import { ease, plate } from '../core/joinery';
import { brass, ink, iron, Paint, half, beam, type XYZ, curve } from './art';
import { aisleX, firstRow, rowSpacing, frontWall, boardingEdge } from './layout';
import { bendStart as start } from './arcade';

const paint = '#80332d',
  skin = '#c9b48c',
  edge = '#462e27',
  ceiling = '#d5c59e';
const rail = '#bf8947',
  rubber = '#1c2224',
  ox = '#643724',
  nickel = '#a9977b',
  cherry = '#613731';
const across: XYZ = [0, 0, half],
  along: XYZ = [half, 0, 0];
const x0 = aisleX(frontWall),
  span = frontWall - start,
  middle = (frontWall + start) * 0.5;

function glazing(p: Paint, d: number, len: number, center: number) {
  const { b } = p,
    x = x0 + d * 1.236;
  b.box(0.081, 0.961, len, paint, [x, 0.422, center]);
  b.box(0.137, 0.311, len, skin, [x, 2.277, center]);
  b.box(0.213, 0.196, len, ceiling, [x - d * 0.127, 2.318, center], [0, 0, d * 0.62]);
  for (const y of [0.156, 0.751, 0.883, 1.763, 2.082, 2.162]) {
    b.box(0.112, 0.051, len, y === 1.763 ? rubber : edge, [x - d * 0.027, y, center]);
    b.box(0.028, 0.015, len, rail, [x - d * 0.08, y + 0.009, center]);
  }
  b.box(0.164, 0.043, len, '#875437', [x - d * 0.067, 0.874, center]);
  b.box(0.021, 0.016, len, '#c59554', [x - d * 0.146, 0.889, center]);
  b.box(0.014, 0.046, len, ink, [x - d * 0.046, 0.037, center]);
  for (const y of [0.902, 1.721, 1.797, 2.061]) {
    b.box(0.058, 0.019, len, rubber, [x - d * 0.025, y, center]);
    b.box(0.027, 0.008, len, '#706957', [x - d * 0.056, y + 0.004, center]);
  }
  // The pane sits between two compressed glazing beads. Its only effect
  // is an ordinary grey tint on the scenery behind it.
  const pane = new T.Mesh(
    new T.PlaneGeometry(len, 1.205),
    new T.MeshBasicMaterial({
      color: '#486873',
      transparent: true,
      opacity: 0.079,
      depthWrite: false,
    }),
  );
  pane.position.set(x, 1.503, center);
  pane.rotation.y = -d * half;
  p.group.add(pane);
  const step = len / 6;
  for (let i = 0; i <= 6; i++) {
    const z = start + i * step;
    b.box(0.162, 1.462, 0.148, skin, [x, 1.495, z]);
    b.box(0.102, 1.281, 0.091, edge, [x - d * 0.071, 1.511, z]);
    b.box(0.013, 1.308, 0.019, rail, [x - d * 0.122, 1.51, z]);
    b.box(0.044, 0.16, 0.167, ox, [x - d * 0.103, 0.89, z]);
    for (const y of [0.928, 1.712, 1.887]) {
      b.cyl(0.009, 0.009, 0.019, brass, [x - d * 0.129, y, z], across, 8);
    }
    for (const s of [-1, 1]) {
      b.box(0.063, 1.188, 0.017, rubber, [x - d * 0.031, 1.49, z + s * 0.079]);
      b.box(0.021, 1.195, 0.009, brass, [x - d * 0.067, 1.49, z + s * 0.081]);
      if ((i === 0 && s < 0) || (i === 6 && s > 0)) continue;
      // Little gasket radii where the uprights meet the lower sill.
      for (const h of [-1, 1]) {
        const yy = h > 0 ? 1.719 : 0.904;
        const pt = (a: number): XYZ => [
          x - d * 0.042,
          yy - h * 0.084 * (1 - Math.cos(a)),
          z + s * (0.076 + 0.084 * (1 - Math.sin(a))),
        ];
        curve(b, [pt(0), pt(0.55), pt(1.04), pt(half)], 0.013, rubber, 6);
      }
      // Fixed hopper latch, with a brass hinge and a short turning lever.
      const q = z + s * 0.173;
      b.box(0.032, 0.085, 0.052, edge, [x - d * 0.084, 1.757, q]);
      b.cyl(0.021, 0.021, 0.053, nickel, [x - d * 0.101, 1.781, q], across, 9);
      b.cyl(0.011, 0.011, 0.087, rubber, [x - d * 0.126, 1.781, q + s * 0.027], along, 7);
    }
    if (i === 6) continue;
    const m = z + step / 2;
    b.box(0.061, 0.633, step - 0.133, cherry, [x, 0.44, m]);
    for (const y of [0.253, 0.698]) b.box(0.029, 0.021, step - 0.139, '#9c5041', [x - d * 0.044, y, m]);
    for (const s of [-1, 1])
      b.box(0.026, 0.476, 0.019, '#693027', [x - d * 0.043, 0.478, m + s * (step * 0.5 - 0.081)]);
    b.box(0.023, 0.608, 0.022, edge, [x - d * 0.049, 0.441, z]);
  }
}

function parcelRail(p: Paint, d: number, len: number, center: number) {
  const { b, l } = p,
    at = (u: number) => x0 + d * u;
  for (let i = 0; i < 6; i++) {
    b.box(0.053, 0.037, len, i % 2 ? edge : ox, [at(0.834 + i * 0.062), 1.957, center]);
  }
  b.box(0.065, 0.069, len, edge, [at(0.783), 1.945, center]);
  b.box(0.043, 0.047, len, rail, [at(0.754), 1.949, center]);
  b.box(0.022, 0.018, len, '#e3ae63', [at(0.734), 1.958, center]);
  b.cyl(0.013, 0.013, len, brass, [at(0.814), 2.048, center], along, 8);
  b.cyl(0.024, 0.024, len, rail, [at(0.579), 2.114, center], along, 12);
  b.box(0.041, 0.051, len, ox, [at(0.466), 2.392, center]);
  b.box(0.012, 0.024, len, brass, [at(0.465), 2.37, center]);
  b.box(0.033, 0.009, len, '#b89860', [at(0.435), 0.014, center]);
  for (let i = 0; i <= 6; i++) {
    const z = start + (i * len) / 6;
    b.cyl(0.019, 0.021, 0.292, rail, [at(0.579), 2.26, z], undefined, 8);
    b.cyl(0.039, 0.039, 0.073, ink, [at(0.579), 2.114, z], along, 9);
    b.cyl(0.026, 0.028, 0.033, brass, [at(0.579), 2.163, z], undefined, 7);
    b.cyl(0.061, 0.036, 0.042, edge, [at(0.579), 2.354, z], undefined, 11);
    b.box(0.031, 0.429, 0.044, '#614335', [at(0.808), 2.179, z]);
    b.box(0.406, 0.037, 0.046, ox, [at(0.982), 1.922, z]);
    beam(b, [at(0.823), 2.349, z], [at(1.136), 1.911, z], 0.017, rail, 1, 7);
    for (const y of [2.047, 2.287]) b.box(0.045, 0.036, 0.061, nickel, [at(0.813), y, z]);
    if (i === 6) continue;
    const u = z + len / 12;
    b.box(0.163, 0.024, 0.386, '#213736', [at(0.932), 1.923, u]);
    b.box(0.139, 0.019, 0.351, rail, [at(0.932), 1.908, u]);
    l.box(0.095, 0.011, 0.266, '#ffdfab', [at(0.932), 1.897, u], undefined, 1.362);
    for (const s of [-1, 1]) b.box(0.044, 0.037, 0.014, iron, [at(0.871), 1.914, u + 0.15 * s]);
  }
  for (let i = 0; i < 12; i++) {
    const z = firstRow - i * rowSpacing - 0.122;
    b.box(0.197, 0.032, 0.035, edge, [at(0.694), 1.953, z]);
    b.box(0.026, 0.119, 0.031, rail, [at(0.62), 2.025, z]);
    b.cyl(0.009, 0.009, 0.042, brass, [at(0.741), 1.952, z], along, 7);
  }
}
function handles(p: Paint, d: number, rng: Rng) {
  const b = p.b,
    x = x0 + d * 0.579;
  for (let i = 0; i < 12; i++) {
    const z = firstRow - i * rowSpacing + 0.38;
    // Stagger the upright by one seat on the right. Row seven's
    // armrest needs both the conductor’s elbow and room to turn the key.
    const poleRow = d > 0 && (i === 6 || i === 7) ? i === 7 : i % 3 === 0;
    if (poleRow && !(i === 9 && d < 0)) {
      b.cyl(0.022, 0.022, 2.096, rail, [x, 1.066, z], undefined, 12);
      for (const y of [0.057, 0.42, 1.024, 2.08]) {
        b.cyl(0.034, 0.036, 0.049, edge, [x, y, z], undefined, 9);
        b.cyl(0.035, 0.035, 0.007, brass, [x, y + 0.013, z], undefined, 9);
      }
      b.cyl(0.039, 0.057, 0.044, ink, [x, 0.034, z]);
      b.cyl(0.038, 0.038, 0.109, rail, [x, 2.113, z], along, 9);
      b.cyl(0.023, 0.024, 0.342, '#7d4432', [x, 1.226, z]);
      for (const y of [1.06, 1.398]) b.cyl(0.028, 0.028, 0.029, '#d29958', [x, y, z], undefined, 9);
      if (d < 0 && i === 3) {
        ease(b, 0.073, 0.126, 0.089, 0.013, '#c6852f', [x, 1.314, z]);
        b.cyl(0.026, 0.031, 0.014, rubber, [x, 1.319, z + 0.045], along, 13);
        b.cyl(0.021, 0.024, 0.018, '#ad211e', [x, 1.319, z + 0.054], along, 14);
        b.box(0.022, 0.005, 0.007, '#efe2b5', [x, 1.32, z + 0.063]);
      }
    } else {
      const len = rng.range(0.119, 0.136),
        pole = x + 0.059 * d;
      b.cyl(0.032, 0.032, 0.074, edge, [x, 2.114, z], along, 9);
      b.cyl(0.016, 0.016, 0.072, rail, [x + d * 0.032, 2.11, z], across, 8);
      b.cyl(0.024, 0.024, 0.041, '#5b3024', [pole, 2.106, z], along, 9);
      b.box(0.037, len, 0.024, i % 4 ? '#753c2e' : '#553729', [pole, 2.086 - len * 0.5, z]);
      b.cyl(0.008, 0.009, 0.029, brass, [pole, 2.068, z], along, 8);
      for (const s of [-1, 1]) {
        b.box(0.003, len, 0.026, '#c69353', [pole + s * 0.013, 2.086 - len * 0.5, z]);
      }
      const y = 2.096 - len;
      b.cyl(0.017, 0.017, 0.047, rail, [pole, y, z], along, 8);
      for (const s of [-1, 1]) {
        beam(b, [pole, y, z], [pole + s * 0.062, y - 0.103, z], 0.011, skin, 1, 8);
        b.cyl(0.017, 0.017, 0.015, rail, [pole + s * 0.052, y - 0.101, z], across, 8);
      }
      b.cyl(0.014, 0.015, 0.137, '#d4c79f', [pole, y - 0.103, z], across, 10);
    }
  }
}

function headlining(p: Paint) {
  const { b, l } = p;
  for (let i = 0; i <= 6; i++) {
    const z = start + (i * span) / 6;
    b.box(2.173, 0.049, 0.084, '#c5ad82', [x0, 2.396, z]);
    b.box(2.153, 0.017, 0.033, '#876145', [x0, 2.369, z]);
    for (const d of [-1, 1]) {
      b.box(0.15, 0.084, 0.109, ox, [x0 + d * 0.974, 2.371, z]);
      b.box(0.025, 0.019, 0.091, brass, [x0 + d * 0.974, 2.324, z]);
      b.cyl(0.014, 0.011, 0.021, ink, [x0 + d * 0.317, 2.356, z], undefined, 9);
    }
    if (i === 6) continue;
    const u = z + span / 12;
    // Clamped opal diffusers, with a small bleed at the edge of the gasket.
    plate(b, 0.331, 1.094, 0.078, 0.062, iron, [x0, 2.38, u], along);
    plate(b, 0.303, 1.055, 0.028, 0.054, rail, [x0, 2.336, u], along);
    plate(b, 0.277, 1.016, 0.016, 0.061, edge, [x0, 2.318, u], along);
    ease(l, 0.253, 0.035, 0.996, 0.016, '#ffe4b7', [x0, 2.304, u], undefined, 1, 1.58);
    for (const d of [-1, 1]) {
      b.box(0.267, 0.012, 0.017, '#a26c3b', [x0, 2.287, u + d * 0.399]);
      for (const e of [-1, 1]) {
        b.box(0.013, 0.053, 0.029, brass, [x0 + e * 0.129, 2.303, u + d * 0.399]);
        b.cyl(0.007, 0.008, 0.011, nickel, [x0 + e * 0.108, 2.317, u + d * 0.492], undefined, 7);
      }
      const x = x0 + d * 0.259;
      b.box(0.089, 0.014, 0.536, '#9d825f', [x, 2.41, u + 0.486]);
      b.box(0.071, 0.01, 0.514, '#3b3532', [x, 2.403, u + 0.486]);
      for (let q = -6; q <= 6; q++)
        b.box(0.07, 0.014, 0.021, '#ae9369', [x, 2.394, u + 0.486 + q * 0.038], [0.143, 0, 0]);
    }
  }
}
export function saloon(p: Paint, rng: Rng) {
  const b = p.b;
  b.box(2.53, 0.176, span, '#35393c', [x0, -0.091, middle]);
  b.box(2.52, 0.123, span, ceiling, [x0, 2.478, middle]);
  b.box(2.49, 0.029, span, '#4b4442', [x0, -0.013, middle]);
  for (const d of [-1, 1]) {
    const finish = d < 0 ? boardingEdge : frontWall,
      len = finish - start,
      center = (finish + start) * 0.5;
    glazing(p, d, len, center);
    parcelRail(p, d, len, center);
    handles(p, d, rng);
    for (let i = 0; i < 12; i++) {
      const z = firstRow - rowSpacing * i;
      b.box(0.037, 0.016, 0.716, ink, [x0 + d * 0.596, 0.011, z]);
      for (const s of [-1, 1])
        b.cyl(0.006, 0.006, 0.005, '#5e4b38', [x0 + d * 0.435, 0.02, z + s * 0.337], undefined, 8);
    }
  }
  headlining(p);
  b.box(1.97, 0.014, 1.577, '#403837', [x0, 0, frontWall - 0.87]);
  for (let j = 0; j < 9; j++) b.box(0.689, 0.018, 0.021, '#e6c05f', [x0, 0.016, frontWall - 0.27 - j * 0.058]);
}
