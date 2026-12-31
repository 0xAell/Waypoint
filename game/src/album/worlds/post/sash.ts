import * as T from 'three';
import { Builder } from '../../../core/builder';
import { up, type World } from '../world';
import { desk, entry, front, rear, span, wing, type NightOffice } from './grounds';
import {
  cream,
  tea,
  brass,
  fir,
  forest,
  gold,
  pitch,
  plum,
  postPin,
  rust,
} from './paint';

const offset = entry - desk,
  depth = rear - front;
const panes = [-3.89, -2.054, -0.218, 3.829];
const width = 1.494;

// Thin annealed glass. At eye level it is mostly clear. The pooled
// moisture and imperfect silver-blue reflections live at the edges.
function glass(w: World) {
  const m = w.site.material(
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  m.forceSinglePass = true;
  m.customProgramCacheKey = () => 'night-post-glaze-1';
  m.onBeforeCompile = s => {
    s.uniforms.field = w.brush.field;
    const common = 'varying vec3 pane,eye,across;\n';
    s.vertexShader =
      common +
      s.vertexShader.replace(
        '#include <project_vertex>',
        /*glsl*/ `
      #include <project_vertex>
      pane=position;
      eye=-mvPosition.xyz;
      across=normalMatrix*mat3(instanceMatrix)*normal;
    `,
      );
    s.fragmentShader =
      common +
      'uniform sampler2D field;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        /*glsl*/ `
      vec3 gaze=normalize(eye),normalPane=normalize(across);
      vec2 p=pane.xy;
      vec3 scratch=texture2D(field,p*.24).rgb;
      vec3 fleck=texture2D(field,p*1.7+scratch.xy*.007).rgb;
      vec3 sideRay=transpose(mat3(viewMatrix))*reflect(-gaze,normalPane);
      float edge=clamp(1.-abs(dot(gaze,normalPane)),0.,1.);
      float dew=1.-smoothstep(.0,.16,min(.748-abs(p.x),.826-abs(p.y-1.641))+.075*(scratch.r+fleck.b-1.));
      float iced=dew*(.18+.82*fleck.b);
      float flare=smoothstep(.03,.36,abs(sideRay.y))*.36+pow(max(0.,sin(sideRay.x*9.1+sideRay.y*3.+scratch.g*.18)),17.)*.21;
      outgoingLight=mix(vec3(.058,.098,.152),vec3(.86,.86,.91),clamp(iced+flare,.0,1.));
      diffuseColor.a=.075+.43*iced+.43*edge*edge+.33*flare;
      #include <opaque_fragment>
    `,
      );
  };
  return m;
}

function boarded(b: Builder, a: number, c: number, low: number, top: number) {
  if (c - a < 0.001) return;
  const x = (a + c) / 2,
    w = c - a,
    h = top - low;
  b.box(w, h, 0.17, pitch, [x, low + h / 2, 0]);
  const n = Math.ceil(h / 0.164);
  for (let i = 0; i < n; i++) {
    const y = low + (h * (i + 0.5)) / n;
    b.box(
      w,
      h / n - 0.004,
      0.034,
      [0xa34535, 0x923534, rust, plum, 0x89332d][i % 5],
      [x, y, 0.093],
    );
  }
  b.box(w, h, 0.044, low >= 0.81 ? 0xe0c6a0 : fir, [x, low + h / 2, -0.085]);
}

function coat(b: Builder, left: number, right: number, openings: number[]) {
  boarded(b, left, right, 0, 0.821);
  boarded(b, left, right, 2.46, 3.31);
  let a = left;
  for (const x of openings) {
    boarded(b, a, x - width / 2, 0.821, 2.46);
    a = x + width / 2;
  }
  boarded(b, a, right, 0.821, 2.46);
  for (const [y, h, c] of [
    [0.092, 0.184, forest],
    [0.217, 0.054, fir],
    [0.724, 0.091, forest],
    [0.786, 0.031, brass],
    [2.544, 0.042, cream],
    [3.021, 0.084, tea],
    [3.12, 0.081, gold],
  ]) {
    for (const sign of [-1, 1])
      b.box(right - left, h, 0.064, c, [
        (left + right) * 0.5,
        y,
        sign * (sign === 1 ? 0.133 : 0.124),
      ]);
  }
}

function aisle(b: Builder) {
  coat(b, -span, offset - wing, panes.slice(0, 3));
  coat(b, offset + wing, span, panes.slice(3));
  boarded(b, offset - wing, offset + wing, 2.54, 3.31);
  for (const side of [-1, 1]) {
    const x = offset + side * (wing + 0.056);
    b.box(0.134, 2.733, 0.291, forest, [x, 1.365, 0]);
    b.box(0.024, 2.719, 0.306, gold, [x, 1.365, 0]);
    b.box(0.214, 0.267, 0.319, tea, [x, 0.134, 0]);
    const wall = new Builder('indexed');
    coat(wall, -depth / 2, depth / 2, [-1.484, 1.484]);
    b.merge(wall, [side * span, 0, -depth * 0.5], (side * Math.PI) / 2);
    for (const z of [0, -depth]) {
      b.box(0.289, 3.41, 0.283, cream, [side * span, 1.68, z]);
      b.box(0.298, 3.43, 0.21, fir, [side * span, 1.68, z]);
    }
  }
  const rearWall = new Builder('indexed');
  coat(rearWall, -span, span, []);
  b.merge(rearWall, [0, 0, -depth], Math.PI);
  for (const [y, h, w, c] of [
    [2.562, 0.147, 2.14, forest],
    [2.637, 0.048, 2.23, gold],
    [2.785, 0.26, 2.19, tea],
    [2.971, 0.064, 2.31, cream],
  ]) {
    b.box(w, h, 0.353, c, [offset, y, 0]);
  }
  for (let i = 0; i <= 8; i++) {
    const x = i * 1.204 - 4.816;
    b.box(0.098, 0.168, depth + 0.37, tea, [x, 3.187, -depth * 0.5]);
  }
  b.box(10.12, 0.116, depth + 0.143, 0xe9d7b9, [0, 3.286, -depth / 2]);
}

function sash(b: Builder) {
  for (const side of [-1, 1]) {
    const x = (width / 2 + 0.039) * side;
    b.box(0.129, 1.768, 0.287, cream, [x, 1.64, 0]);
    b.box(0.034, 1.783, 0.31, brass, [x + side * 0.03, 1.64, 0]);
    b.box(0.085, 1.648, 0.146, fir, [side * (width / 2 - 0.026), 1.64, 0]);
  }
  for (const [y, h, d, w, c] of [
    [0.824, 0.086, 0.347, 0, cream],
    [0.778, 0.054, 0.463, 0.329, tea],
    [2.436, 0.101, 0.219, 0, fir],
    [2.5, 0.069, 0.375, 0.353, cream],
  ]) {
    b.box(w + width, h, d, c, [0, y, 0]);
  }
  for (const x of [-0.372, 0, 0.372]) {
    b.box(0.035, x === 0 ? 1.626 : 0.417, 0.054, cream, [
      x,
      x === 0 ? 1.64 : 2.198,
      0,
    ]);
  }
  b.box(width, 0.057, 0.11, forest, [0, 2.01, 0]);
  b.box(width, 0.016, 0.114, gold, [0, 2.03, 0]);
  b.box(width, 0.039, 0.05, cream, [0, 1.412, 0]);
  b.box(0.116, 0.09, 0.059, brass, [0, 1.411, -0.045]);
  b.box(0.139, 0.018, 0.042, pitch, [0, 1.428, -0.083]);
}

function leaf(b: Builder, side: number) {
  const x = -side * wing * 0.5;
  for (const a of [-1, 1])
    b.box(0.115, 2.493, 0.085, forest, [x + a * (wing - 0.124) * 0.5, 1.262, 0]);
  for (const [y, h] of [
    [0.437, 0.825],
    [2.352, 0.308],
    [1.847, 0.045],
  ])
    b.box(wing - 0.007, h, 0.079, fir, [x, y, 0]);
  b.box(wing - 0.19, 0.58, 0.103, forest, [x, 0.451, 0]);
  b.box(wing - 0.23, 0.52, 0.107, brass, [x, 0.451, 0]);
  b.box(wing - 0.25, 0.5, 0.113, fir, [x, 0.451, 0]);
  b.box(0.041, 1.38, 0.041, gold, [x, 1.516, 0]);
  b.box(wing - 0.16, 0.138, 0.11, brass, [x, 0.115, 0]);
  b.box(wing - 0.18, 0.078, 0.091, brass, [x, 0.848, 0]);
  // Rebated meeting stile keeps a line of daylight out of the seal.
  b.box(0.028, 2.465, 0.041, pitch, [-side * (wing - 0.004), 1.264, side * 0.016]);
  const a = -side * (wing - 0.092);
  for (const s of [-1, 1]) {
    b.box(0.091, 0.421, 0.029, brass, [a, 1.1, s * 0.052]);
    for (const y of [0.968, 1.24])
      b.cyl(0.019, 0.019, 0.086, gold, [a, y, s * 0.093], up, 8);
    b.cyl(0.021, 0.021, 0.282, gold, [a, 1.104, s * 0.135], undefined, 9);
  }
}

export function shutters(w: World, office: NightOffice, wood: T.Material) {
  const glasswork = glass(w);
  w.piece('Post · claret siding', [postPin()], aisle, { far: 164, pigment: wood });
  const frames = panes.map(x => postPin(x));
  for (const side of [-1, 1])
    for (const a of [1, -1]) {
      frames.push(
        postPin(side * span, 0, -depth / 2 + 1.484 * a, side * Math.PI * 0.5),
      );
    }
  w.piece('Post · sash', frames, sash, { far: 114, pigment: wood });
  w.piece(
    'Post · hoarfrost',
    frames,
    b => b.box(width, 1.641, 0.009, 0xffffff, [0, 1.641, 0]),
    { far: 88, pigment: glasswork, cast: false, reflect: false },
  );
  for (const s of [-1, 1]) {
    const mount = [postPin(offset + s * wing)];
    const motion = () => -s * office.angle;
    w.piece('Post · swing leaf ' + s, mount, b => leaf(b, s), {
      far: 105,
      pigment: wood,
      motion: (_w, o) => {
        o.rotation.y = motion();
      },
    });
    w.piece(
      'Post · door glass ' + s,
      mount,
      b => b.box(wing - 0.14, 1.399, 0.008, 0xffffff, [(-s * wing) / 2, 1.532, 0]),
      {
        far: 66,
        pigment: glasswork,
        cast: false,
        reflect: false,
        motion: (_w, o) => {
          o.rotation.y = motion();
        },
      },
    );
  }
}
