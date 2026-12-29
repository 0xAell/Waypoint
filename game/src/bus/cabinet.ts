import * as T from 'three';
import { Builder, softenHeadlights } from '../core/builder';
import { ease } from '../core/joinery';
import { curve, type XYZ } from '../inside/art';
import { board, cup, roll } from './stock';
import { pack } from './packing';

const walnut = '#70402b', brass = '#b78b50', rubber = '#1a2127', steel = '#887557';
const paper = '#f1ddb1', porcelain = '#fff0cd', blue = '#163a40';
const across: XYZ = [0, 0, -Math.PI / 2];
const flat: XYZ = [Math.PI / 2, 0, 0];

function clipboard(b: Builder, s: Builder) {
  const { x, z, w, d } = board;
  ease(b, .24, .006, .191, .002, rubber, [x, .848, z + .006]);
  ease(s, .239, .014, .19, .004, walnut, [x, .857, z + .006]);
  b.box(w + .003, .003, d + .003, '#c29966', [x, .8655, z]);
  b.box(w, .003, d, paper, [x, .8685, z]);
  // A hinged clip bearing down on the top twelve millimetres of paper.
  const clip = z - d / 2;
  s.box(.068, .012, .011, steel, [x, .87, clip - .006]);
  s.cyl(.005, .005, .079, brass, [x, .877, clip - .005], across, 12);
  s.box(.075, .003, .02, brass, [x, .875, clip + .003], [.28, 0, 0]);
  for (const d of [-1, 1]) {
    s.cyl(.0055, .0055, .008, steel, [x + d * .026, .877, clip - .005], across, 9);
    s.cyl(.0023, .0025, .002, rubber, [x + d * .03, .874, clip + .01], undefined, 8);
  }
  // Sharpened hexagonal pencil resting in two spring fingers.
  const y = .868, front = z + .084;
  b.cyl(.0042, .0042, .114, '#d89232', [x, y, front], across, 6);
  b.cyl(.0042, .0009, .012, '#efbf7e', [x - .063, y, front], across, 6);
  b.cyl(.0009, 0, .004, '#393b3b', [x - .071, y, front], across, 6);
  b.cyl(.004, .004, .011, '#a43f31', [x + .066, y, front], across, 9);
  s.cyl(.0046, .0046, .011, '#b4a179', [x + .06, y, front], across, 12);
  for (const d of [-1, 1]) {
    const centre = x + d * .034;
    s.cyl(.0049, .0049, .001, brass, [x + .06 + d * .003, y, front], across, 12);
    s.add(new T.TorusGeometry(.0053, .0014, 5, 16, 4.15), brass,
      [centre, y - .0008, front], [0, Math.PI / 2, -.51]);
  }
}

function rolls(b: Builder, s: Builder) {
  const { x, y, z, h, r } = roll;
  s.cyl(.054, .059, .01, steel, [x, y - .005, z], undefined, 24);
  s.cyl(.009, .011, .149, brass, [x, y + .067, z], undefined, 12);
  for (let i = 0; i < 2; i++) {
    const base = y + i * h;
    const stock = i ? paper : '#efae80';
    // Return the paper on either side of the printed cylinders. The
    // card core stays hollow round the removable brass spindle.
    b.lathe([[.017, 0], [r, 0], [r - .001, .001], [r - .001, h - .001],
      [r, h], [.017, h], [.017, 0]], stock, [x, base, z], undefined, 42);
    b.lathe([[.017, 0], [.017, h], [.013, h], [.013, 0]], '#8b5c3c', [x, base, z], undefined, 16);
    if (i) b.lathe([[.021, h], [.021, h + .0004], [.018, h + .0004]], '#b89360', [x, base, z], undefined, 18);
  }
  for (let n = 0; n < 5; n++)
    b.torus(.026 + n * .005, .00035, '#cba978', [x, y + h * 2, z], flat);
  const top = y + h * 2;
  s.cyl(.0125, .012, .008, brass, [x, top + .008, z], undefined, 15);
  s.cyl(.009, .009, .004, rubber, [x, top + .012, z], undefined, 12);
  s.box(.029, .009, .006, brass, [x, top + .016, z], [0, .413, 0]);
}

function enamelware(s: Builder) {
  const { x, y, z } = cup;
  // Raised rubber foot and a recess to keep the mug still under braking.
  s.cyl(.059, .062, .026, steel, [x, y - .018, z], undefined, 32);
  s.cyl(.058, .057, .006, rubber, [x, y - .003, z], undefined, 32);
  s.lathe([[.058, -.004], [.059, .008], [.058, .011], [.052, .011], [.051, 0]],
    brass, [x, y, z], undefined, 36);
  s.lathe([[0, 0], [.046, 0], [.05, .003], [.051, .01]],
    porcelain, [x, y, z], undefined, 40);
  s.lathe([[.053, .096], [.054, .101], [.052, .104], [.0485, .103], [.0475, .096],
    [.0475, .009], [0, .009]], porcelain, [x, y, z], undefined, 40);
  s.add(new T.TorusGeometry(.051, .0047, 8, 40), blue, [x, y + .103, z], flat);
  // The handle is an open bow. Feet land only on the outside of the
  // vessel, well clear of the inner wall and the moving tea.
  curve(s, [[x + .051, y + .084, z], [x + .079, y + .088, z],
    [x + .092, y + .069, z], [x + .085, y + .041, z], [x + .052, y + .024, z]],
  .0064, porcelain, 21);
  for (const h of [.084, .024])
    s.ball(.0091, porcelain, [x + .054, y + h, z], [.58, 1.26, .99], 9);
}

export function cabinet(b: Builder, s: Builder) {
  clipboard(b, s);
  // Leave room at the back for the little clockwork house.
  ease(b, .338, .022, .158, .005, rubber, [.723, .8565, -.945]);
  b.box(.329, .003, .148, '#412a24', [.723, .867, -.945]);
  for (const d of [-1, 1]) {
    s.box(.34, .017, .007, walnut, [.723, .869, -.945 + d * .076]);
    s.box(.34, .003, .008, brass, [.723, .878, -.945 + d * .076]);
    s.box(.008, .018, .148, walnut, [.723 + d * .166, .8685, -.945]);
    s.cyl(.004, .005, .004, brass, [.723 + d * .148, .869, -.866], flat, 9);
  }
  rolls(b, s);
  enamelware(s);
}

const level = cup.y + .08;
// A shallow reflection of the sky through the two real front panes.
// Project the view ray in cab space. No extra scene capture is needed.
function gloss() {
  const surface = new T.MeshStandardMaterial({ vertexColors: true, roughness: .16 });
  softenHeadlights(surface);
  const standard = surface.onBeforeCompile;
  const ray = 'varying vec4 vWindow;\n';
  surface.onBeforeCompile = (shader, renderer) => {
    standard.call(surface, shader, renderer);
    shader.vertexShader = ray + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      vec3 up = normalize(modelViewMatrix[1].xyz);
      vec3 front = normalize(cross(up, modelViewMatrix[0].xyz));
      vec3 eye = normalize(-mvPosition.xyz);
      vec3 n = normalize(normalMatrix * normal);
      vec3 r = reflect(-eye, n);
      vec2 across = vec2(dot(r, cross(front, up)), dot(r, up));
      float depth = dot(r, front);
      vWindow = vec4(across * (.387 + position.z) + position.xy * depth, depth, max(0., dot(n, eye)));
    `);
    shader.fragmentShader = ray + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 w = vWindow.xy / max(.001, vWindow.z);
      float pane = smoothstep(.06, .16, vWindow.z) * smoothstep(.017, .055, abs(w.x + .094));
      pane *= 1. - smoothstep(.44, .56, abs(w.y - .46));
      pane *= 1. - smoothstep(.98, 1.15, abs(w.x + .094));
      float facing = 1. - vWindow.w;
      outgoingLight += vec3(.057,.099,.137) * pane * (.148 + pow4(facing));
      #include <opaque_fragment>
    `);
  };
  surface.customProgramCacheKey = () => 'tea';
  return surface;
}

let tea: T.Mesh | undefined;
export function brew() {
  if (!tea) {
    const b = new Builder();
    b.add(new T.CircleGeometry(.047, 40), '#573015', undefined, [-Math.PI / 2, 0, 0]);
    b.lathe([[.0477, .0016], [.0471, .0005], [.0462, .0001], [.0452, .00004]],
      '#8e4b20', undefined, undefined, 40);
    // A few small bubbles gathered against the cold side of the mug.
    for (let i = 0; i < 12; i++) {
      const a = -2.28 + i * .061;
      const r = i % 4 ? .0445 : .0409;
      b.ball(i % 3 ? .001 : .0018, '#c18447', [Math.sin(a) * r, .00006, Math.cos(a) * r],
        [1, .45, 1], 6);
    }
    tea = new T.Mesh(pack(b.geometry()), gloss());
    tea.name = 'Morning tea';
    tea.matrixAutoUpdate = false;
    tea.matrix.makeTranslation(cup.x, level, cup.z);
  }
  return tea.clone();
}
