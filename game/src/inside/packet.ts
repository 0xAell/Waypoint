import * as T from 'three';
import { Paint, brass, half, ink, iron, milk, rust, beam, curve, halo, type XYZ } from './art';
import { nearby, Panels } from './panels';
import { Skipper } from './smallPost';
import { crossings } from './quays';

const wakes = new WeakMap<T.Scene, T.Vector3[]>();

// The surface shader reads the positions directly. When the long bridge
// opens, the little pools of reflected lamplight move with the boats.
export function wakeCentres(scene: T.Scene) {
  if (!wakes.has(scene)) wakes.set(scene, Array.from({ length: 5 }, () => new T.Vector3(99, 0, 99)));
  return wakes.get(scene)!;
}

// One packet boat waits between each pair of bridges. The sheer rises
// towards the bow. Each successive strake overlaps the one below it.
const themes = ['#913a34', '#24675e', '#364c70', '#643754', '#a46a31'];
const lengths = [-1, -0.89, -0.674, -0.265, 0.255, 0.609, 0.912, 1.105];
const widths = [0.229, 0.318, 0.398, 0.432, 0.429, 0.329, 0.157, 0.017];
const sheer = [0.096, 0.068, 0.042, 0.012, 0.013, 0.047, 0.134, 0.257];
const sides = [-1, 1];
const hullMaterial = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });

function hull(p: Paint, theme: string) {
  const panels = new Panels();
  const point = (i: number, side: number, w: number, y: number): XYZ =>
    [widths[i] * side * w, y + sheer[i] * (0.51 + 1.25 * y), lengths[i]];
  const levels = [[0.53, -0.183], [0.782, 0.073], [0.876, 0.159],
    [0.935, 0.238], [0.963, 0.278], [1.028, 0.322], [1.063, 0.371],
    [0.91, 0.371], [0.818, 0.228]];
  const colors = [ink, theme, theme, '#dfa853', theme, '#61332b', '#d09752', '#673928'];
  for (let i = 0; i < lengths.length - 1; i++) {
    for (const s of sides) {
      for (let k = 0; k < levels.length - 1; k++) {
        const [w, y] = levels[k], [a, h] = levels[k + 1];
        panels.quad(point(i, s, w, y), point(i, s, a, h), point(i + 1, s, a, h), point(i + 1, s, w, y),
          colors[k], undefined, k === 1 ? 0.781 : 1);
      }
    }
    for (const s of sides) {
      panels.quad(point(i, s, 0.061, 0.228), point(i, s, 0.832, 0.228),
        point(i + 1, s, 0.832, 0.228), point(i + 1, s, 0.061, 0.228), i % 2 ? '#945535' : '#86482c');
    }
  }
  panels.quad(point(0, -1, 0.96, 0.032), point(0, 1, 0.96, 0.032),
    point(0, 1, 1.03, 0.37), point(0, -1, 1.03, 0.37), theme);
  panels.hang(p.group, hullMaterial);
}

export function slip(scene: T.Scene, z: number, i: number) {
  const p = new Paint(), { b, l } = p;
  const detail = new Paint(), trim = detail.b;
  const theme = themes[i];
  hull(p, theme);
  b.box(0.082, 0.113, 1.786, ink, [0, 0.187, -0.015]);
  b.box(0.523, 0.066, 0.066, brass, [0, 0.457, -0.961]);
  b.box(0.046, 0.312, 0.258, theme, [0, 0.156, -1.054]);
  for (const k of [-1, 0, 1]) {
    b.box(k < 1 ? 0.793 : 0.633, 0.047, 0.198, '#cd905d', [0, 0.353 + 0.029 * k * k, k * 0.531]);
    for (const d of sides) trim.box(0.036, 0.017, 0.034, ink, [d * 0.271, 0.376 + 0.031 * k * k, k * 0.53]);
  }
  // Brass posts, a rope sling and a painted oil lantern reflected in the wake.
  const x = i % 2 ? -0.161 : 0.173;
  b.cyl(0.021, 0.032, 0.971, '#955837', [x, 0.836, 0.033], undefined, 7);
  b.cyl(0.043, 0.064, 0.181, brass, [x, 0.433, 0.033], undefined, 7);
  b.box(0.427, 0.044, 0.039, brass, [x * 0.169, 1.239, 0.036]);
  beam(b, [x, 1.039, 0.033], [x * 0.076, 1.227, 0.036], 0.018, brass);
  const hook = -0.696 * x;
  b.cyl(0.019, 0.023, 0.129, brass, [hook, 1.189, 0.036], undefined, 5);
  b.cyl(0.139, 0.103, 0.069, iron, [hook, 0.784, 0.036], undefined, 8);
  b.cyl(0.05, 0.166, 0.101, theme, [hook, 1.096, 0.036], undefined, 8);
  l.cyl(0.114, 0.093, 0.233, '#ffbf58', [hook, 0.928, 0.036], undefined, 8, 2.1);
  for (const side of sides) {
    for (const d of sides)
      beam(trim, [hook + d * 0.071, 0.812, 0.036 + 0.072 * side],
        [hook + d * 0.087, 1.053, 0.036 + 0.089 * side], 0.009, iron, 1, 5);
  }
  halo(p.group, [hook, 0.926, 0.036], 1.437, '#ff9923', 0.338);

  // The morning's post, lashed into the stern. Each packet carries its
  // own cargo, including a hat box, long map tube or a bag of letters.
  for (let j = 0; j <= i % 3; j++) {
    const px = j % 2 ? 0.052 : -0.046, y = 0.496 + 0.168 * j;
    if (j === 2) {
      trim.cyl(0.148, 0.143, 0.154, theme, [px, y, -0.556], undefined, 9);
      trim.cyl(0.164, 0.169, 0.03, brass, [px, y + 0.071, -0.556], undefined, 9);
    } else {
      b.box(0.39, 0.163, 0.317, j === 0 ? '#b07b47' : theme, [px, y, -0.556]);
      b.box(0.022, 0.168, 0.327, milk, [px + 0.052, y, -0.556]);
      b.box(0.397, 0.168, 0.019, milk, [px, y, -0.543]);
      trim.box(0.104, 0.013, 0.068, '#ffe49d', [px - 0.074, y + 0.083, -0.631], [0, 0.16, 0]);
    }
  }
  for (const d of sides) {
    beam(trim, [d * 0.327, 0.41, -0.752], [d * 0.351, 0.433, 0.348], 0.019, '#f3be72', 1, 6);
    trim.box(0.101, 0.026, 0.365, '#995334', [d * 0.328, 0.406, -0.612], [-0.036, 0.032, 0]);
    for (let j = 0; j < 3; j++)
      trim.box(0.034, 0.029, 0.057, brass, [d * 0.429, 0.282, -0.242 + j * 0.215]);
  }
  // A turning seat keeps the skipper clear of the rail, even looking astern.
  b.cyl(.184,.16,.059,'#76402c',[0,.431,.579],undefined,12);
  b.cyl(.195,.188,.017,brass,[0,.465,.579],undefined,16);
  const ring = i % 2 ? -1 : 1;
  trim.add(new T.TorusGeometry(0.151, 0.049, 5, 14), rust, [ring * 0.43, 0.348, -0.172], [0, half, 0]);
  for (let j = 0; j < 4; j++) {
    const a = j * half + 0.42;
    trim.box(0.105, 0.101, 0.079, milk, [ring * 0.43, 0.348 + 0.149 * Math.cos(a), -0.172 + 0.149 * Math.sin(a)], [a, 0, 0]);
  }
  curve(trim, [[0.229, 0.391, -0.916], [0.166, 0.749, -0.533], [0.221, 0.389, -0.133]], 0.014, brass, 6);
  nearby(p.group, detail.finish(), 17);
  const boat = p.finish();
  boat.name = 'Mail launch';
  boat.position.set(i % 2 ? 1.52 : -1.22, -0.458, z);
  scene.add(boat);
  wakeCentres(scene)[i] = boat.position;
  const clearance = Math.min(...crossings.map((bridge) => Math.abs(z - bridge)), -z - 2, z + 54.1);
  const swing = Math.min(1.59, clearance - 3.059);
  return { boat, z, swing, skipper: new Skipper(boat, i) };
}
