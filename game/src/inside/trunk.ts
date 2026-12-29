import * as T from 'three';
import { ease, plate } from '../core/joinery';
import { Paint, half, curve, sign, pool } from './art';

// In front of the depot the porter faces a ticket window, with the headlamps
// behind him. Treat the window as a broad warm source on that one character.
// Using another punctual light would recompile the whole street on departure.
export function ticketWindow(root: T.Object3D) {
  // The scarf, enamel and lamps share their textures with Pip in the aisle,
  // but only this instance is standing under the illuminated ticket window.
  const materials = new Map<T.MeshLambertMaterial, T.MeshLambertMaterial>();
  root.traverse((node) => {
    if (!(node instanceof T.Mesh) || !(node.material instanceof T.MeshLambertMaterial)) return;
    const source = node.material;
    let lit = materials.get(source);
    if (!lit) {
      lit = source.clone();
      lit.onBeforeCompile = (shader, renderer) => {
        source.onBeforeCompile(shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          vec3 daylight = normalize(vec3(-0.45,0.65,0.7));
          vec3 tungsten = normalize(vec3(0.77,0.24,-0.54));
          float keyLight = max(0.,dot(daylight,normal)*0.83+0.17);
          float edgeLight = max(0.,dot(tungsten,normal));
          float silhouette=1.-max(0.,dot(normal,normalize(vViewPosition)));
          vec3 reflected = vec3(.118,.128,.154) + vec3(1.12,0.955,.78)*keyLight + vec3(1.9,1.08,.48)*edgeLight;
          outgoingLight += diffuseColor.rgb * reflected;
          outgoingLight += silhouette*silhouette*edgeLight*vec3(.209,.121,.054);
          #include <opaque_fragment>`,
        );
      };
      lit.customProgramCacheKey = () => 'alderwick-platform-' + source.customProgramCacheKey();
      materials.set(source, lit);
    }
    node.material = lit;
  });
}

export const trunkHeight = 0.617;

/** A calfskin travelling case, brass clasps and a waxed paper luggage chit.
 * Dimensions in metres. Pip's soles rest on the lid, just inside the straps. */
export function travellingCase() {
  const p = new Paint(),
    { b } = p;
  const brown = '#793421',
    dark = '#381d1b',
    tan = '#c86b33',
    saddle = '#9f4828',
    ochre = '#f0b05b';
  const top = trunkHeight,
    h = top * 0.5;
  const brass = '#d5944c',
    gilt = '#ffcf73',
    teal = '#1a494d';
  ease(b, 1.295, 0.42, 0.756, 0.046, teal, [0, 0.26, 0], undefined, 2);
  ease(b, 1.3, 0.151, 0.767, 0.044, '#236160', [0, top - 0.0755, 0], undefined, 2);
  for (const [y, colour] of [
    [0.381, dark],
    [0.394, brown],
    [0.452, tan],
    [0.467, dark],
    [0.482, ochre],
    [0.494, brown],
  ] as const) {
    ease(b, 1.302, y === 0.394 ? 0.088 : 0.017, 0.772, 0.009, colour, [0, y, 0]);
  }
  for (const s of [-1, 1]) {
    const x = s * 0.425;
    for (const y of [0.066, 0.536]) {
      ease(b, 0.143, 0.129, 0.76, 0.034, brown, [s * 0.582, y, 0]);
      plate(b, 0.137, 0.112, 0.021, 0.025, brass, [s * 0.579, y, -0.38]);
      b.ball(0.014, gilt, [s * 0.607, y + 0.01, -0.393], 1, 8);
      b.ball(0.012, ochre, [s * 0.55, y - 0.012, -0.394], 1, 8);
    }
    ease(b, 0.083, 0.556, 0.791, 0.021, brown, [x, h + 0.033, 0]);
    b.box(0.075, 0.534, 0.016, saddle, [x, h + 0.039, -0.39]);
    for (const d of [-1, 1])
      for (let n = 0; n < 13; n++) b.box(0.004, 0.021, 0.005, ochre, [x + d * 0.028, 0.124 + n * 0.034, -0.399]);
    for (const y of [0.031, 0.459]) ease(b, 0.095, 0.047, 0.794, 0.008, dark, [x, y, 0]);
    for (const d of [-1, 1]) {
      ease(b, 0.014, 0.109, 0.018, 0.004, brass, [x + d * 0.049, 0.311, -0.407]);
      ease(b, 0.108, 0.012, 0.021, 0.005, gilt, [x, 0.312 + d * 0.05, -0.407]);
    }
    for (let n = 0; n < 3; n++) b.cyl(0.007, 0.007, 0.005, dark, [x, 0.122 + n * 0.037, -0.4], [half, 0, 0], 8);
    plate(b, 0.128, 0.105, 0.018, 0.029, brass, [0.247 * s, 0.447, -0.385]);
    plate(b, 0.076, 0.131, 0.026, 0.017, ochre, [0.247 * s, 0.423, -0.403]);
    b.box(0.041, 0.017, 0.013, brown, [0.247 * s, 0.396, -0.418]);
    plate(b, 0.059, 0.074, 0.029, 0.017, brass, [0.123 * s, 0.359, -0.395]);
    b.cyl(0.015, 0.016, 0.01, gilt, [0.123 * s, 0.365, -0.414], [half, 0, 0], 10);
    ease(b, 0.157, 0.061, 0.32, 0.018, dark, [s * 0.51, 0.03, 0.13]);
    ease(b, 0.157, 0.061, 0.14, 0.02, dark, [s * 0.51, 0.03, -0.236]);
    curve(
      b,
      [
        [s * 0.643, 0.427, -0.132],
        [s * 0.692, 0.414, -0.117],
        [s * 0.716, 0.392, 0],
        [s * 0.692, 0.414, 0.117],
        [s * 0.643, 0.427, 0.132],
      ],
      0.014,
      brown,
    );
  }
  curve(
    b,
    [
      [-0.12, 0.359, -0.421],
      [-0.109, 0.315, -0.466],
      [-0.088, 0.263, -0.474],
      [0, 0.257, -0.472],
      [0.088, 0.263, -0.474],
      [0.109, 0.315, -0.466],
      [0.12, 0.359, -0.421],
    ],
    0.021,
    dark,
    24,
  );
  curve(
    b,
    [
      [0.123, 0.357, -0.424],
      [0.14, 0.367, -0.435],
      [0.19, 0.347, -0.454],
      [0.183, 0.241, -0.446],
      [0.153, 0.215, -0.446],
    ],
    0.004,
    tan,
    12,
  );
  plate(b, 0.187, 0.123, 0.012, 0.019, '#fce0a7', [0.215, 0.215, -0.441], [0.028, 0, 0.226]);
  const c = p.finish();
  sign(c, {
    w: 0.167,
    h: 0.103,
    text: 'PIP',
    pos: [0.215, 0.215, -0.448],
    rot: [0.028, Math.PI, 0.226],
    bg: '#f9da96',
    fg: '#5f261c',
    light: 1.01,
    shape: 'ticket',
  });
  sign(c, {
    w: 0.217,
    h: 0.169,
    text: '13',
    pos: [-0.231, 0.195, -0.383],
    rot: [0.0, Math.PI, 0.18],
    bg: '#a1361c',
    fg: '#ffe9a6',
    shape: 'round',
    light: 0.87,
  });
  pool(c, 0, 0.03, 2.73, 1.69, '#130e1a', 0.94, 0.014);
  return c;
}
