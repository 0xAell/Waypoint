import * as T from 'three';
import { clamp, damp, smooth, wrapAngle } from '../core/math';
import { Sculpt, joint, sides } from '../passengers/sculpt';
import { axle, Dispatch, gauge, tread, sidings } from './dispatch';
import { sortingOffice, parcelHeight, parcelCentre, type Parcel } from './sorting';
import type { Effect } from '../core/audio';
import { Cutaway } from './boom';
import type { Interior } from './town';
import { instrument } from './casework';
import { pool } from './art';
import { footboard } from './platforms';

const { cos, sin, abs, PI } = Math;
const indigo = '#132031',
  tar = '#29202a',
  blue = '#204050',
  jade = '#14655e',
  brass = '#d69a51',
  light = '#ffcd73',
  linen = '#ffdeb0',
  wood = '#783828',
  russet = '#ad452c',
  ox = '#76232b',
  wine = '#4c232a';
const plinth = 0.402,
  seatZ = -0.416;

// The metalwork, leather, moving wheels and spring seat share one skin.
// The two wheels on an axle rotate as a pair. The passenger sits on a
// turntable, so the barrow never has to turn across the narrow tracks.
function rollingStock(b: Sculpt, shaft: T.Bone, col: string) {
  b.on(shaft, () => {
    b.box(indigo, [0, 0.298, 0], [0.867, 0.096, 1.468], 0.03);
    b.box(brass, [0, 0.349, 0], [0.883, 0.032, 1.483], 0.015);
    b.box(col, [0, 0.38, 0], [0.869, 0.044, 1.475], 0.014);
    for (let i = -3; i <= 3; i++) b.box(i % 2 ? '#985130' : wood, [i * 0.107, 0.395, 0], [0.103, 0.026, 1.414], 0.006);
    for (const s of sides) {
      b.box(tar, [0, 0.294, s * 0.753], [0.555, 0.095, 0.079], 0.027);
      b.box(col, [0, 0.287, s * 0.743], [0.739, 0.048, 0.034]);
      b.box(brass, [s * 0.421, 0.412, 0], [0.028, 0.019, 1.416]);
      b.box(brass, [s * 0.439, 0.303, 0], [0.016, 0.026, 1.321]);
      for (let j = -3; j <= 3; j++) b.bead(light, [s * 0.449, 0.303, j * 0.204], 0.013, 6);
      b.stroke(
        brass,
        [
          [s * 0.382, 0.393, 0.66, 0.023],
          [s * 0.382, 1.304, 0.662, 0.023],
          [s * 0.341, 1.351, 0.662, 0.023],
          [0, 1.358, 0.662, 0.023],
        ],
        11,
      );
      b.bead(light, [s * 0.382, 1.311, 0.662], 0.045, 12);
      b.box(blue, [s * 0.383, 0.618, 0.659], [0.054, 0.391, 0.054], 0.012);
      b.stroke(
        brass,
        [
          [s * 0.389, 0.426, 0.162, 0.014],
          [s * 0.389, 0.491, 0.251, 0.014],
          [s * 0.389, 0.505, 0.669, 0.014],
        ],
        6,
      );
      for (const d of sides) {
        b.box(indigo, [s * 0.316, 0.376, d * 0.724], [0.122, 0.133, 0.074], 0.022);
        b.place([s * 0.316, 0.38, d * 0.763], [0, d > 0 ? 0 : PI, 0], () => {
          b.metal(() => b.rim(brass, [0, 0, 0], 0.051, 0.051, 0.013, 12));
          b.light(2.24, () => b.bead(d < 0 ? linen : '#ff532e', [0, 0, 0.002], [0.045, 0.045, 0.021], 12));
        });
      }
    }
    b.stroke(
      wine,
      [
        [-0.226, 1.354, 0.662, 0.031],
        [0.226, 1.354, 0.662, 0.031],
      ],
      2,
      10,
    );
    b.loft(indigo, [
      [0.4, 0.247, 0.247, seatZ],
      [0.408, 0.264, 0.264, seatZ],
      [0.447, 0.246, 0.246, seatZ],
      [0.449, 0, 0, seatZ],
    ]);
    b.loft(brass, [
      [0.417, 0.265, 0.265, seatZ],
      [0.429, 0.263, 0.263, seatZ],
    ]);
  });
  return sides.map((sign) => {
    const wheel = joint(shaft, 0, tread + 0.01, sign * axle);
    b.on(wheel, () => {
      b.stroke(
        tar,
        [
          [-0.342, 0, 0, 0.036],
          [0.342, 0, 0, 0.036],
        ],
        2,
      );
      for (const s of sides) {
        b.place([s * gauge, 0, 0], [0, PI / 2, 0], () => {
          b.rim(tar, [0, 0, 0], tread - 0.033, tread - 0.033, 0.033, 22);
          b.rim(brass, [0, 0, s * 0.023], tread - 0.043, tread - 0.043, 0.012, 22);
          b.rim(blue, [0, 0, 0], 0.11, 0.11, 0.017, 14);
          for (let j = 0; j < 6; j++) {
            const a = (j * PI) / 3;
            b.stroke(
              jade,
              [
                [0.026 * sin(a), 0.026 * cos(a), 0, 0.018],
                [0.118 * sin(a), 0.118 * cos(a), 0, 0.013],
              ],
              1,
              6,
            );
          }
          b.bead(brass, [0, 0, 0], [0.066, 0.066, 0.051], 10);
          b.bead(indigo, [0, 0, s * 0.048], 0.034, 8);
          b.bead(light, [0, 0, s * 0.065], 0.018, 8);
        });
      }
    });
    return wheel;
  });
}

// A tied parcel with a paper address tag, the corner caps of a valise,
// a brass clasp and the worn edges of the straps.
function caseLoad(b: Sculpt, index: number, width: number, depth: number, h: number, col: string) {
  const top = h * 0.5,
    edge = width * 0.5,
    end = depth * 0.5;
  const strap = index === 2 ? '#edc382' : index === 0 ? '#7f3c27' : wine;
  b.box(col, [0, 0, 0], [width, h, depth], 0.028);
  b.box(index === 2 ? '#dc9f5b' : strap, [0, 0.024, 0], [width + 0.007, 0.021, depth + 0.009], 0.004);
  for (const s of sides) {
    b.box(strap, [s * width * 0.284, 0, 0], [0.046, h + 0.011, depth + 0.014]);
    if (index < 2) {
      for (const d of sides)
        for (const u of sides)
          b.box('#67352c', [s * (edge - 0.043), u * (top - 0.027), d * (end - 0.044)], [0.09, 0.064, 0.096], 0.017);
      b.box(brass, [s * width * 0.284, 0.004, end + 0.011], [0.064, 0.057, 0.019]);
      b.box(wine, [s * width * 0.284, 0.007, end + 0.022], [0.035, 0.023, 0.011]);
      b.bead(light, [s * width * 0.284, -0.044, end + 0.009], 0.008, 6);
    }
    b.place([s * (edge + 0.014), -0.008, 0.051], [0, (s * PI) / 2, -0.113 * s], () => {
      b.box(linen, [0, 0, 0], [0.147, 0.078, 0.008]);
      if (index !== 2) b.rim(russet, [-0.032, 0, 0], 0.018, 0.018, 0.005, 9);
      for (let k = -1; k <= 1; k++) b.box(wine, [0.022, k * 0.011, 0.005], [0.04 + 0.005 * k, 0.004, 0.004]);
    });
    b.box(brass, [s * 0.094, 0.012, end + 0.016], [0.046, 0.051, 0.023]);
  }
  if (index < 2)
    b.stroke(
      wood,
      [
        [-0.099, 0.019, end + 0.009, 0.013],
        [-0.07, -0.023, end + 0.04, 0.015],
        [0.07, -0.023, end + 0.04, 0.015],
        [0.099, 0.019, end + 0.009, 0.013],
      ],
      8,
    );
  if (index === 2) {
    b.box(strap, [0, 0, 0], [0.035, h + 0.013, depth + 0.014]);
    for (const s of sides)
      b.stroke(
        strap,
        [
          [0, top + 0.01, 0, 0.008],
          [s * 0.108, top + 0.027, 0.027, 0.007],
          [s * 0.079, top + 0.062, 0.014, 0.007],
          [0, top + 0.014, 0, 0.007],
          [s * 0.064, top + 0.008, -0.06, 0.005],
        ],
        13,
        5,
      );
  }
}

function porter(b: Sculpt, car: T.Bone, east: boolean) {
  const enamel = east ? '#115260' : '#294963',
    glove = east ? '#77512f' : '#502f38',
    cream = east ? '#ffdb9e' : '#f3d9c3',
    coat = east ? '#176465' : '#822432';
  const stool = joint(car, 0, 0.449, seatZ);
  const chest = joint(stool, 0, 0.054, 0);
  const head = joint(chest, 0, 0.316, -0.023);
  b.on(stool, () => {
    b.loft(wood, [
      [0, 0.219, 0.219],
      [0.012, 0.221, 0.221],
      [0.052, 0.187, 0.187],
      [0.057, 0, 0],
    ]);
    for (const s of sides) {
      b.bead(indigo, [s * 0.089, 0.089, -0.085], [0.083, 0.064, 0.085], 11);
      b.bead(wood, [s * 0.104, 0.065, -0.15], [0.058, 0.048, 0.081], 11, -0.17 * s);
      b.bead(tar, [s * 0.105, 0.055, -0.157], [0.058, 0.039, 0.094], 11);
    }
  });
  b.on(chest, () => {
    b.loft(
      coat,
      [
        [0.023, 0.133, 0.104],
        [0.033, 0.161, 0.134],
        [0.121, 0.176, 0.138],
        [0.231, 0.162, 0.136],
        [0.265, 0.131, 0.121],
        [0.304, 0.092, 0.087],
        [0.307, 0, 0],
      ],
      22,
    );
    b.loft(indigo, [
      [0.073, 0.179, 0.141],
      [0.115, 0.18, 0.148],
    ]);
    b.box(brass, [0, 0.093, -0.143], [0.073, 0.043, 0.016]);
    b.box(coat, [0, 0.093, -0.154], [0.039, 0.024, 0.006]);
    b.stroke(
      brass,
      [
        [0, 0.119, -0.137, 0.004],
        [0, 0.224, -0.138, 0.005],
        [0, 0.261, -0.12, 0.004],
      ],
      5,
    );
    b.bead(cream, [0, 0.256, -0.017], [0.141, 0.064, 0.132], 17);
    for (const s of sides) {
      b.stroke(
        east ? ox : jade,
        [
          [0, 0.212, -0.139, 0.025],
          [s * 0.06, 0.216, -0.143, 0.054],
          [s * 0.073, 0.235, -0.146, 0.046],
          [s * 0.025, 0.224, -0.153, 0.019],
        ],
        9,
        8,
        0.55,
      );
      for (let k = 0; k < 2; k++) b.bead(light, [s * 0.037, 0.145 + 0.034 * k, -0.136], 0.009, 8);
    }
    b.bead(brass, [0, 0.222, -0.166], [0.027, 0.022, 0.016], 10);
  });
  const hands = sides.map((s) => {
    const j = joint(chest, s * 0.131, 0.227, -0.031);
    b.on(j, () => {
      b.stroke(
        coat,
        [
          [0, 0, 0, 0.048],
          [s * 0.048, -0.041, -0.014, 0.061],
          [s * 0.073, -0.093, -0.057, 0.05],
          [s * 0.057, -0.115, -0.138, 0.047],
        ],
        11,
        10,
      );
      b.stroke(
        brass,
        [
          [s * 0.06, -0.11, -0.114, 0.051],
          [s * 0.057, -0.116, -0.135, 0.052],
        ],
        2,
      );
      b.bead(glove, [s * 0.05, -0.113, -0.168], [0.047, 0.043, 0.058], 12);
      for (let k = -1; k <= 1; k++) b.bead(cream, [s * (0.05 + 0.023 * k), -0.115, -0.213], [0.011, 0.024, 0.018], 8);
    });
    return j;
  });
  const { lamps, hands: pointers, smile } = instrument(b, head, -1, 1.159, 0.069, enamel);
  const cap = joint(head, 0, 0.2, 0.015);
  b.on(cap, () => {
    b.bead(tar, [0, 0.004, -0.081], [0.163, 0.021, 0.147], 22);
    b.loft(
      east ? ox : jade,
      [
        [-0.007, 0.145, 0.128],
        [0.011, 0.151, 0.139],
        [0.039, 0.155, 0.136],
        [0.053, 0.17, 0.159],
        [0.084, 0.172, 0.166],
        [0.11, 0.155, 0.153],
        [0.122, 0.084, 0.092],
        [0.122, 0, 0],
      ],
      22,
    );
    b.loft(brass, [
      [0.024, 0.156, 0.143],
      [0.038, 0.157, 0.141],
    ]);
    b.loft(light, [
      [0.081, 0.173, 0.167],
      [0.087, 0.171, 0.166],
    ]);
    b.bead(brass, [0, 0.06, -0.163], [0.034, 0.039, 0.011], 14);
    b.bead(indigo, [0, 0.06, -0.172], [0.027, 0.03, 0.006], 13);
    for (let j = -1; j <= 1; j++) b.box(light, [j * 0.013, 0.06, -0.179], [0.006, 0.021 - 0.007 * abs(j), 0.003]);
  });
  return { stool, chest, head, smile, hands, lamps, pointers, cap };
}

function wrapping(scene: T.Object3D, col: string): Parcel {
  const b = new Sculpt(),
    root = new T.Group();
  scene.add(root);
  b.on(joint(root), () => caseLoad(b, 2, 0.507, 0.384, 0.192, col));
  b.bind(root, { centre: new T.Vector3(), radius: 0.416 });
  return { root, screen: new Cutaway(root), angle: 0 };
}

// The two porters run along opposite banks. A turntable lets them
// look round the stack of luggage when the laden end goes first.
export function trolley(scene: T.Object3D, d: number) {
  const root = new T.Group();
  scene.add(root);
  const service = new Dispatch(d),
    frame = joint(root),
    b = new Sculpt();
  const wheels = rollingStock(b, frame, d > 0 ? jade : ox);
  const body = porter(b, frame, d > 0);
  const pile = joint(frame, 0, plinth + 0.006, parcelCentre);
  b.on(pile, () => {
    b.place([0, 0.14, 0], [0, 0, 0], () => caseLoad(b, 0, 0.744, 0.524, 0.28, d > 0 ? '#914638' : '#236967'));
    b.place([-0.004, 0.416, 0], [0, 0.012, 0], () => caseLoad(b, 1, 0.674, 0.47, 0.25, d > 0 ? '#28445d' : '#9c462c'));
  });
  const mesh = b.bind(root, { centre: new T.Vector3(0, 0.723, 0), radius: 1.442 });
  const unfold=d<0?footboard(root):undefined;
  const screen = new Cutaway(root);
  const shade = pool(scene, 0, 0, 1.422, 2.04, '#11142a', 0.8, 0.029);
  const offices = sidings.map((z, i) =>
    sortingOffice(scene, d, service.x, z, wrapping(scene, i ? '#26917c' : '#c95146')),
  );
  let cargo = wrapping(scene, d > 0 ? '#cb8d42' : '#775890');
  const still = 1.236;
  let previous = 0,
    aim = d > 0 ? PI - still : -0.17,
    glance = 0;
  const { head, lamps, pointers, smile, chest, stool, hands, cap } = body;
  stool.rotation.y = aim;
  function update(
    t: number,
    w: Interior,
    cue: number,
    dt: number,
    reduced: boolean,
    fx?: (name: Effect, pitch?: number) => void,
  ) {
    const p = w.driver,
      cam = w.camera.position;
    const hired=w.backStep?.car===service?w.backStep:undefined;
    unfold?.(hired?.deck??0,service.distance);
    if(!hired)service.step(
      dt,
      p,
      w.following.map((i) => w.ducks[i].m.position),
      reduced,
    );
    const { x, z, speed, distance, direction, alert, acceleration, dock } = service;
    root.position.set(x, 0, z);
    shade.position.set(x, 0.029, z);
    const reducedScale = reduced ? 0.26 : 1;
    const moving = smooth(0.009, 1.841, abs(speed));
    const vibrate = sin(distance * 5.327) * moving * reducedScale;
    const brake = acceleration * reducedScale;
    const during = dock ? smooth(0.02, 0.233, dock) * smooth(0.941, 0.73, dock) : 0;
    for (const axle of wheels) axle.rotation.x = distance / tread;
    pile.rotation.x = (0.0098 * brake + 0.007 * vibrate) * (1 - Number(dock > 0));
    pile.rotation.z = 0.0071 * moving * reducedScale * cos(distance * 4.21);

    // The carrier first looks at the crossing, then a moment later
    // pivots their seat. Keep a hand away from the near clasp.
    const peek = wrapAngle(Math.atan2(x - p.x, z - p.z + seatZ));
    const photograph = service.posing && w.view === 'postcard';
    const waving = photograph ? (reduced ? 0.83 : 0.84 + 0.146 * cos(t * 3.81)) : hired ? smooth(0,.38, hired.wave) : cue;
    const wave = smooth(8.4, 2.66, Math.hypot(x - p.x, z - p.z)) * waving;
    const rest = direction > 0 ? PI - still : 0.17;
    const turn = d * (rest + (1.68 - rest) * smooth(0.57, 0.951, dock));
    const track = clamp(wrapAngle(peek - turn), -0.792, 0.792);
    aim += wrapAngle(turn + track * (photograph ? 0.91 : alert * 0.62) - aim) * (1 - Math.exp(-dt * 4.43));
    stool.rotation.y = aim;
    const tilt = smooth(2.011, 3.142, abs(aim));
    const roll = sin(3.31 * t + 1.81 * d);
    const life = sin(1.882 * t + d * 2.4);
    chest.position.y = 0.054 + 0.0053 * life + 0.009 * vibrate + 0.015 * wave;
    chest.rotation.set(
      0.05 * wave - 0.086 * brake * cos(aim) * 0.164 + 0.067 * during,
      0.063 * life,
      -0.135 * d * tilt - 0.142 * d * smooth(1.036, 1.779, abs(aim)) + 0.041 * roll * reducedScale,
    );
    const watch = clamp(wrapAngle(peek - aim - chest.rotation.y), -0.916, 0.916);
    glance = damp(
      glance,
      (watch * (photograph ? 0.975 : alert) + (0.139 * roll + 0.128 * life) * (1 - alert)) * (1 - during) +
        clamp(wrapAngle(PI - d * 0.6 - aim), -1, 1) * during,
      7.54,
      dt,
    );
    head.rotation.set(
      0.103 + 0.027 * life + alert * 0.17 + 0.13 * during + 0.111 * wave * sin(t * 5.7),
      glance,
      0.072 * d + 0.048 * cos(3.218 * t + d) + wave * 0.12 * roll,
    );
    smile.rotation.x = 0.09 * sin(19.21 * t) + 0.04 * roll;
    smile.scale.x = 1 + 0.23 * wave + 0.04 * cos(t * 17.29);
    cap.rotation.z = 0.086 * d + 0.047 * vibrate - 0.095 * wave * life;
    const blink = (t + d * 0.83 + 8) % (d > 0 ? 3.906 : 4.733);
    const shut = smooth(0.0, 0.068, blink) * smooth(0.177, 0.071, blink);
    for (let i = 0; i < 2; i++) {
      const s = sides[i];
      lamps[i].scale.y = 1 - 0.967 * shut;
      pointers[i].rotation.set(
        vibrate * 0.146 - 0.237 * wave + 0.086 * roll,
        0.16 * s + 0.041 * life,
        s * (0.079 + 0.057 * roll + 0.22 * shut),
      );
      const raised = s === d ? wave : 0.025 * wave;
      hands[i].rotation.set(
        0.096 * life + raised * (1.68 + 0.198 * cos(t * 9.4)) + 0.12 * during,
        -0.036 * s * life,
        s * (0.087 + raised * (0.473 + 0.306 * sin(t * 9.4))),
      );
    }
    const live = w.view === 'walk';
    const coverage = live ? screen.between(p, cam, 1.467, 0.756) : 1;
    screen.set(coverage);
    shade.material.opacity = 0.8 * coverage;
    const progress = z < sidings[0] + 0.36 ? 0 : 1;
    for (let i = 0; i < offices.length; i++) {
      const office = offices[i];
      const value = live ? office.screen.between(p, cam, 3.083, 1.62, 0.574) : 1;
      office.screen.set(value);
      cargo = office.update(
        i === progress ? dock : 0,
        cargo,
        dock && progress === i ? Math.min(value, coverage) : value,
      );
    }
    if (!dock) {
      cargo.root.position.set(
        x - 0.657 * sin(pile.rotation.z),
        parcelHeight,
        z + parcelCentre + 0.657 * sin(pile.rotation.x),
      );
      cargo.root.rotation.set(pile.rotation.x, cargo.angle, pile.rotation.z);
    }
    cargo.screen.set(dock ? Math.min(coverage, offices[progress].screen.showing) : coverage);
    const range = Math.hypot(x - p.x, z - p.z);
    if (fx && range < 7.72 && dock > previous) {
      if (previous <= 0.003 && dock > 0.003) fx('switch', 0.85);
      if (previous < 0.185 && dock >= 0.185) fx('stamp', 1.33);
      if (previous < 0.357 && dock >= 0.357) fx('gear', 1.26);
      if (previous < 0.793 && dock >= 0.793) fx('wood', 1.23);
    }
    previous = dock;
  }
  return {
    root,
    service,
    body,
    update,
    mesh,
    wheels,
    pile,
    offices,
    get cargo() {
      return cargo;
    },
  };
}
