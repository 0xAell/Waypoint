import * as T from 'three';
import { serviceCap, silasHair, sundayBest, type Hoop } from './marchTailor';
import { smooth } from '../core/math';
import { Paint, curve, type XYZ } from '../inside/art';
import { felt, tailor } from '../inside/tailoring';

// Silas March. His Sunday suit and glasses are older than the bus. The
// colour is strongest where a lamp catches the edge of the cloth.
const ink = '#102737',
  satin = '#355970',
  silver = '#a3bdc5',
  gold = '#f7cf84',
  chalk = '#f8ead3';
const skin = '#ae8069',
  shadow = '#774f44',
  hair = '#263543';
export class Silas {
  readonly root = new T.Group();
  private lids = new T.Group();
  private pupils = new T.Group();
  private brows: T.Group;
  private glasses: T.Group;
  private lip: T.Group;
  private jaw = 0;
  speaking = 0;
  constructor() {
    this.root.name = 'Silas · portrait';
    const portrait = new Paint(),
      b = portrait.b;
    const face: Hoop[] = [
      [-0.158, 0.006, 0.006, -0.064],
      [-0.153, 0.035, 0.045, -0.062],
      [-0.143, 0.05, 0.062, -0.049],
      [-0.123, 0.066, 0.073, -0.035],
      [-0.108, 0.079, 0.078, -0.027],
      [-0.072, 0.084, 0.085, -0.019],
      [-0.045, 0.094, 0.098, -0.01],
      [-0.022, 0.095, 0.102, -0.005],
      [-0.008, 0.094, 0.105],
      [0.022, 0.097, 0.109],
      [0.064, 0.094, 0.11],
      [0.108, 0.071, 0.094],
      [0.13, 0.01, 0.018],
    ];
    tailor(b, face, skin, undefined, undefined, 40);
    silasHair(b, face);
    tailor(
      b,
      [
        [-0.068, 0.006, 0.01, -0.116],
        [-0.062, 0.016, 0.019, -0.118],
        [-0.053, 0.015, 0.02, -0.125],
        [-0.045, 0.012, 0.02, -0.12],
        [-0.007, 0.009, 0.012, -0.106],
        [0.027, 0.013, 0.01, -0.099],
      ],
      skin,
      undefined,
      undefined,
      19,
    );
    b.ball(0.009, '#dfa17b', [0, -0.052, -0.138], [1.06, 0.67, 0.8]);
    const lip = new Paint();
    lip.b.ball(0.014, '#401d22', [0, 0, 0], [1.7, 0.68, 0.25], 17);
    lip.b.ball(0.012, '#f3d5b4', [0, 0.0042, -0.0007], [1.52, 0.22, 0.25], 13);
    this.lip = felt(lip);
    this.lip.position.set(0, -0.102, -0.106);
    this.root.add(this.lip);
    const sclera = new Paint(),
      pupils = new Paint(),
      brows = new Paint(),
      specs = new Paint();
    for (const d of [-1, 1]) {
      const v = (x: number, y: number, z: number): XYZ => [x * d, y, z];
      b.ball(0.017, shadow, v(0.093, -0.032, 0.012), [0.76, 1.79, 1.08], 14);
      b.ball(0.015, skin, v(0.097, -0.031, 0.009), [0.73, 1.64, 1.12], 13);
      b.ball(0.008, shadow, v(0.102, -0.035, 0.006), [0.58, 1.54, 1.18], 12);
      b.ball(0.009, shadow, v(0.013, -0.062, -0.118), [1, 0.56, 1.12]);
      curve(b, [v(0.001, -0.1, -0.106), v(0.017, -0.1, -0.104), v(0.031, -0.094, -0.098)], 0.0036, '#713a35', 8);
      curve(
        b,
        [v(0.001, -0.105, -0.106), v(0.011, -0.105, -0.104), v(0.031, -0.095, -0.098)],
        0.0029,
        '#b87866',
        8,
      );
      // Moustache waxed into a short curl. Individual pale guard hairs.
      const sweep = [
        v(0.004, -0.077, -0.116),
        v(0.017, -0.077, -0.114),
        v(0.035, -0.083, -0.101),
        v(0.048, -0.077, -0.096),
      ];
      curve(b, sweep, 0.009, hair, 10);
      curve(b, [sweep[2], sweep[3], v(0.051, -0.07, -0.098)], 0.0054, hair, 7);
      for (let i = 0; i < 4; i++) {
        curve(
          b,
          sweep.map(([x, y, z], j) => [x, y + 0.003 * i - 0.005, z - 0.008 - 0.001 * Math.sin(j)]),
          0.0008,
          i % 2 ? satin : silver,
          8,
        );
      }
      curve(b, [v(0.026, -0.037, -0.106), v(0.048, -0.039, -0.094), v(0.073, -0.025, -0.07)], 0.0014, shadow, 9);
      curve(
        brows.b,
        [v(0.01, 0.017, -0.109), v(0.028, 0.022, -0.107), v(0.052, 0.023, -0.096), v(0.069, 0.014, -0.079)],
        0.0059,
        hair,
        10,
      );
      curve(
        brows.b,
        [v(0.018, 0.021, -0.113), v(0.047, 0.025, -0.103), v(0.063, 0.02, -0.09)],
        0.0014,
        silver,
        7,
      );
      sclera.b.ball(0.012, chalk, v(0.037, 0, -0.097), [1.52, 0.78, 0.75], 18);
      curve(
        sclera.b,
        [v(0.02, 0.001, -0.105), v(0.038, 0.009, -0.104), v(0.059, 0.001, -0.088)],
        0.0027,
        hair,
        8,
      );
      pupils.b.ball(0.008, '#517578', v(0.036, 0.001, -0.105), [0.96, 1, 0.62], 16);
      pupils.b.ball(0.0057, ink, v(0.036, 0, -0.109), [1, 1, 0.52], 13);
      pupils.b.ball(0.0018, '#fffbe7', [d * 0.036 - 0.002, 0.003, -0.112], 1, 9);
      // An open oval, with nose pads and a fine brass arm behind each ear.
      const rim: XYZ[] = [];
      for (let i = 0; i <= 24; i++) {
        const a = (i * Math.PI) / 12;
        rim.push(v(0.04 + Math.cos(a) * 0.033, -0.021 + Math.sin(a) * 0.028, -0.121 + 0.007 * Math.cos(a)));
      }
      curve(specs.b, rim, 0.00183, gold, 32);
      curve(
        specs.b,
        [v(0.071, -0.013, -0.114), v(0.089, -0.012, -0.088), v(0.103, 0.001, 0.012), v(0.1, -0.019, 0.032)],
        0.002,
        ink,
        12,
      );
      specs.b.ball(0.0028, gold, v(0.072, -0.013, -0.114));
      specs.b.ball(0.0038, silver, v(0.009, -0.024, -0.123), [0.54, 1.6, 0.91]);
    }
    curve(
      specs.b,
      [
        [-0.011, -0.014, -0.128],
        [0, -0.008, -0.129],
        [0.011, -0.014, -0.128],
      ],
      0.0022,
      gold,
      10,
    );
    this.lids.position.y = -0.013;
    this.pupils.add(felt(pupils));
    this.lids.add(felt(sclera), this.pupils);
    this.brows = felt(brows);
    this.glasses = felt(specs);
    serviceCap(b);
    this.root.add(felt(portrait), this.brows, this.lids, this.glasses);
  }
  update(t: number, _dt: number, glance: number, tilt: number, nod: number, reduced: boolean) {
    const blink = reduced ? 0 : smooth(0.99, 1, Math.cos(t * 1.392 + 0.39 * Math.sin(t * 0.59)));
    this.jaw = reduced ? 0 : this.jaw + (this.speaking - this.jaw) * (1 - Math.exp(-32 * _dt));
    this.lip.visible = this.jaw > 0.038;
    this.lip.scale.set(0.78 + 0.17 * this.jaw, 0.06 + this.jaw, 0.65);
    this.lip.position.y = -0.101 - 0.006 * this.jaw;
    this.lids.scale.y = 1 - 0.94 * blink;
    this.brows.position.y = 0.004 * nod + 0.003 * Math.abs(glance);
    this.pupils.position.set(0.005 * glance, 0.004 * tilt, 0);
    this.glasses.rotation.x = -0.017 * nod;
  }
}

export function conductor() {
  const p = new Paint(),
    b = p.b;
  sundayBest(b);
  tailor(
    b,
    [
      [0.69, 0.078, 0.074, -0.012],
      [0.766, 0.068, 0.069, -0.009],
      [0.85, 0.065, 0.065, -0.002],
      [0.89, 0.064, 0.059, -0.008],
      [0.903, 0.026, 0.024],
    ],
    skin,
  );
  const result = felt(p);
  result.scale.y = 1.076;
  return result;
}

export function spectral(root: T.Group) {
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.76,
    depthWrite: true,
  });
  material.onBeforeCompile = program => {
    program.fragmentShader = program.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
     float edge = 1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.);
     vec3 pearl = vec3(.32, .78, .82);
     vec3 dye = diffuseColor.rgb;
     float silver = dot(dye, vec3(.28, .61, .11));
     // The metalwork catches the last warm light from the coach.
     float brass = smoothstep(.19, .52, dye.r - dye.b) * smoothstep(.24, .55, dye.r);
     vec3 tint = mix(dye, pearl * silver, .58 - .45 * brass);
     vec3 light = outgoingLight / (1. + outgoingLight);
     outgoingLight = light * vec3(.25, .34, .39) + tint * vec3(.76, .86, .94)
       + mix(pearl, vec3(1.,.74,.32), brass) * (.038 + pow(edge, 3.6)*.64);
     diffuseColor.a = min(.988, diffuseColor.a * (.94 + .31 * edge + .18 * silver));
     #include <opaque_fragment>
   `,
    );
  };
  material.customProgramCacheKey = () => 'march-v2';
  root.name = 'Silas March';
  // Write the silhouette once before blending it with the coach. Sorting
  // a transparent figure by limb alone leaves the far cheek, inner sleeve
  // and back of the watch visible through the near side.
  const shell = new T.MeshBasicMaterial({ transparent: true, colorWrite: false, fog: false });
  shell.onBeforeRender = () => {
    // During the handover the incoming driver's gloves take this space.
    shell.depthWrite = material.visible && material.opacity > 0.015;
  };
  const parts: T.Mesh[] = [];
  root.traverse(o => {
    if (o instanceof T.Mesh) parts.push(o);
  });
  for (const part of parts) {
    part.castShadow = part.receiveShadow = false;
    part.material = material;
    part.renderOrder = 2;
    const surface = new T.Mesh(part.geometry, shell);
    surface.renderOrder = 1;
    surface.layers.mask = part.layers.mask;
    surface.raycast = () => {};
    part.add(surface);
  }
  return material;
}
