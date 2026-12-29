import { Group, type Object3D } from 'three';
import { smooth, clamp, lerp } from '../core/math';
import { instrument } from '../inside/casework';
import { Paint, curve, pool, vec } from '../inside/art';
import { mothman } from '../passengers/creatures';
import { Figure } from '../passengers/figure';
import { pose } from '../passengers/gestures';
import { type Skin, lock, palettes } from '../passengers/portrait';
import { sides, type Sculpt } from '../passengers/sculpt';
import {
  coat,
  sleeve,
  lapels,
  band,
  belt,
  dial,
  bow,
  boots,
  glint,
  oxblood,
  parchment,
  petrolDark,
  gold,
  ink,
  saddle,
} from '../passengers/tailor';
import { deck, postTime } from './hoist';
import { distance, type Flight } from './courier';
import { keepsakes } from './keepsakes';

const { sin, cos, PI } = Math;
const bay = '#0e6366';

function young(b: Sculpt, f: Figure, p: Skin) {
  b.surface(0.054, 0.164, () =>
    b.loft(
      p.base,
      [
        [-0.146, 0, 0, -0.081],
        [-0.14, 0.052, 0.048, -0.084],
        [-0.13, 0.073, 0.092, -0.061],
        [-0.117, 0.099, 0.126, -0.035],
        [-0.099, 0.127, 0.144, -0.024],
        [-0.081, 0.151, 0.161, -0.012],
        [-0.066, 0.173, 0.172, -0.006],
        [-0.046, 0.186, 0.179, 0],
        [-0.027, 0.189, 0.184, 0.004],
        [-0.008, 0.188, 0.185, 0.006],
        [0.016, 0.186, 0.182, 0.008],
        [0.044, 0.186, 0.182, 0.008],
        [0.085, 0.187, 0.188, 0.012],
        [0.116, 0.184, 0.179, 0.016],
        [0.148, 0.159, 0.16, 0.024],
        [0.174, 0.129, 0.118, 0.031],
        [0.201, 0.08, 0.095, 0.05],
        [0.21, 0, 0, 0.063],
      ],
      48,
      (q, a, j) => {
        if (cos(a) < 0) return;
        const x = Math.abs(q[0]),
          y = q[1];
        const cheek = Math.exp(-((x - 0.104) ** 2 / 0.0029 + (y + 0.052) ** 2 / 0.0007));
        q[2] -= 0.027 * cheek;
        if (cheek > 0.56) q[4] = p.flush;
        if (j === 11) q[3] = 0.929;
      },
    ),
  );
  for (const d of sides) {
    b.bead(p.base, [d * 0.188, -0.006, 0], [0.032, 0.048, 0.033], 13, 0.275 * d);
    b.bead(p.flush, [d * 0.198, -0.006, -0.019], [0.017, 0.029, 0.015], 10);
    f.portrait.eye(b, f.head, d, [d * 0.075, 0.001, -0.1435], 0.054, p, 'child');
    for (let i = 0; i < 7; i++) {
      const x = 0.076 + i * 0.009;
      const y = -0.046 + sin(i * 2.37 + 0.54 * d) * 0.008;
      const z =
        -0.179 * Math.sqrt(1 - (x / 0.186) ** 2) -
        0.027 * Math.exp(-((x - 0.104) ** 2 / 0.0029 + (y + 0.052) ** 2 / 0.0007));
      b.bead('#ad5044', [d * x, y, z], [0.0038, 0.0037, 0.0034], 7);
    }
    b.stroke(
      '#a94b42',
      [
        [d * 0.041, -0.077, -0.172, 0.001],
        [d * 0.051, -0.072, -0.171, 0.0022],
        [d * 0.057, -0.064, -0.171, 0.0001],
      ],
      5,
      5,
    );
  }
  b.bead('#ef9b76', [0, -0.041, -0.18], [0.025, 0.016, 0.02], 14);
  b.bead('#ffd1a1', [-0.005, -0.036, -0.198], [0.008, 0.003, 0.003], 7);
  f.portrait.mouth(b, f.head, [0, -0.081, -0.177], 0.044, p.lips, 0.019);
}

// The watch, teal stitching and sea-green eyes run in the Tock family.
function schoolgirl() {
  const wool = '#da782b';
  const skin: Skin = {
    ...palettes.tock,
    base: '#fdbe8d',
    flush: '#f19371',
    hair: '#7a3726',
    jaw: 0.86,
    nose: 0.029,
    arch: -0.073,
    smile: 0.015,
  };
  const hair = skin.hair,
    flare = '#d47a37';
  const nina = new Figure({
    role: 'local',
    scale: 0.759,
    shoulder: 0.173,
    hipWidth: 0.082,
    head: [0, 0.803, -0.031],
    hunch: 0.052,
    seed: 34.12,
    dress(b, f) {
      b.on(f.torso, () => {
        const m = coat(b, wool, skin.base, 0.193, 0.172, 0.154, 0.245);
        lapels(m, '#97432a', gold, '#f8e0ad');
        band(b, petrolDark, -0.219, 0.216, 0.176, 0.026);
        band(b, '#ea9d36', -0.184, 0.214, 0.172, 0.019);
        band(b, parchment, 0.534, 0.139, 0.13, 0.063);
        bow(b, 0.48, -0.161, bay);
        for (const d of sides) {
          for (let i = 0; i < 4; i++) m.stud(d * 0.043, 0.076 + 0.083 * i, 0.015, '#884937');
          m.panel(
            '#c15d28',
            [
              [0.017, d * 0.084, d * 0.19],
              [0.069, d * 0.071, d * 0.18],
              [0.123, d * 0.093, d * 0.172],
            ],
            0.006,
          );
          m.seam(
            parchment,
            [
              [0.084 * d, 0.122],
              [d * 0.124, 0.108],
              [d * 0.184, 0.067],
            ],
            0.005,
            0.013,
          );
          m.seam(
            bay,
            [
              [d * 0.136, 0.161],
              [d * 0.138, 0.317],
              [d * 0.14, 0.513],
            ],
            0.014,
            0.017,
          );
        }
        dial(b, -0.087, 0.366, -0.157, 0.052, '#f8d684');
        // A small schoolbag hangs between the coat straps.
        b.bead('#71382d', [0, 0.22, 0.183], [0.194, 0.231, 0.111], 21);
        b.bead('#99553a', [0, 0.303, 0.234], [0.18, 0.115, 0.093], 15);
        b.stroke(
          saddle,
          [
            [0, 0.372, 0.295, 0.023],
            [0, 0.269, 0.326, 0.021],
            [0, 0.133, 0.294, 0.017],
          ],
          8,
          7,
        );
        b.bead(gold, [0, 0.211, 0.316], 0.019, 9);
      });
      b.on(f.head, () => {
        young(b, f, skin);
        b.bead(hair, [0, 0.111, 0.071], [0.19, 0.152, 0.164], 24);
        for (const d of sides) {
          b.bead(hair, [d * 0.169, 0.019, 0.067], [0.052, 0.138, 0.108], 13);
          // Hair brushed back over the ear, just below the hat band.
          b.bead(hair, [d * 0.155, 0.094, -0.035], [0.05, 0.081, 0.093], 16);
          lock(b, '#8c4029', '#cc7546', [
            [d * 0.156, 0.124, -0.101, 0.019],
            [d * 0.19, 0.087, -0.053, 0.026],
            [d * 0.198, 0.068, 0.019, 0.019],
            [d * 0.212, 0.011, 0.062, 0.003],
          ]);
          lock(b, hair, flare, [
            [d * 0.006, 0.188, -0.101, 0.038],
            [d * 0.049, 0.14, -0.155, 0.051],
            [d * 0.13, 0.1, -0.143, 0.032],
            [d * 0.165, 0.036, -0.08, 0.009],
          ]);
          lock(b, '#8a432a', '#c67c49', [
            [d * 0.136, 0.15, -0.098, 0.028],
            [d * 0.168, 0.077, -0.085, 0.038],
            [d * 0.178, -0.02, -0.035, 0.014],
            [d * 0.151, -0.07, -0.012, 0.002],
          ]);
          for (let i = 0; i < 10; i++) {
            const x = d * (0.172 + 0.012 * cos(i * PI) + 0.021 * sin(i * 0.326));
            b.bead(
              i % 2 ? hair : '#954326',
              [x, -0.029 - i * 0.026, 0.081 - 0.006 * i],
              [0.048 - 0.0018 * i, 0.042, 0.044],
              9,
              d * 0.71 * (i % 2 ? 1 : -1),
            );
          }
          b.bead(hair, [d * 0.176, -0.313, 0.021], [0.031, 0.057, 0.027], 11, d * 0.137);
          for (const k of sides)
            b.bead(bay, [d * 0.181 + k * 0.029, -0.282, 0.003], [0.031, 0.04, 0.025], 10, k * 0.41);
          b.bead('#e0a539', [d * 0.181, -0.282, -0.017], 0.019, 9);
        }
        // Slouch cap with the school badge, three short bars and a leaf.
        b.place([0.006, 0, 0.014], [0.111, -0.02, 0.152], () => {
          b.loft(
            '#184750',
            [
              [0.102, 0.196, 0.206],
              [0.121, 0.217, 0.208],
              [0.169, 0.221, 0.216, 0.007],
              [0.204, 0.214, 0.191, 0.012],
              [0.26, 0.17, 0.149, 0.026],
              [0.285, 0.101, 0.092, 0.054],
              [0.297, 0, 0, 0.072],
            ],
            29,
          );
          band(b, bay, 0.143, 0.224, 0.217, 0.068);
          band(b, '#ca955b', 0.124, 0.226, 0.219, 0.009);
          b.bead(bay, [0, 0.299, 0.061], [0.033, 0.021, 0.038], 13);
          for (let i = 0; i < 3; i++)
            b.bead(glint, [(i - 1) * 0.018, 0.151, -0.219], [0.005, 0.011 + i * 0.004, 0.004], 8, 0.184);
          b.bead('#d05834', [0.067, 0.186, -0.195], [0.03, 0.033, 0.017], 12);
          b.bead('#a5bd52', [0.077, 0.216, -0.187], [0.021, 0.011, 0.011], 11, -0.472);
        });
      });
      for (const a of f.sleeves) sleeve(b, a, { cloth: wool, glove: skin.base, braid: gold, broad: 0.89, cuff: bay });
      boots(b, f, petrolDark, '#7c362a', 0.936, true, '#ce8657');
    },
  });
  // Keep boots planted while changing juvenile proportions.
  nina.head.scale.setScalar(1.33);
  nina.root.scale.x *= 1.062;
  nina.head.position.y = 0.765;
  return nina;
}

function sorter() {
  const plum = '#403d72', enamel = '#175360';
  return new Figure({
    role: 'local',
    seed: 24.28,
    scale: 0.919,
    shoulder: 0.209,
    hipWidth: 0.087,
    hunch: 0.083,
    head: [0, 0.742, -0.032],
    dress(b, f) {
      b.on(f.torso, () => {
        const j = coat(b, plum, enamel, 0.218, 0.226, 0.171, 0.14);
        lapels(j, petrolDark, '#b27543', parchment);
        belt(b, 0.238, 0.176, 0.076);
        bow(b, 0.511, -0.168, oxblood);
        for (const d of sides) {
          for (let i = 0; i < 4; i++) j.stud(d * 0.058, 0.161 + 0.064 * i, 0.012);
          j.panel(
            petrolDark,
            [
              [0.265, d * 0.086, d * 0.171],
              [0.354, d * 0.076, d * 0.181],
            ],
            0.006,
          );
          j.seam(
            gold,
            [
              [0.083 * d, 0.346],
              [d * 0.131, 0.339],
              [d * 0.167, 0.337],
            ],
            0.006,
            0.012,
          );
        }
        j.seam(
          '#e3bc79',
          [
            [-0.163, 0.502],
            [-0.09, 0.376],
            [0, 0.291],
            [0.128, 0.184],
            [0.196, 0.097],
          ],
          0.014,
          0.019,
        );
        for (let i = 0; i < 3; i++) {
          const a = i * 1.979;
          b.bead(parchment, [0.133 + sin(a) * 0.02, 0.388 + 0.022 * cos(a), j.front(0.141, 0.397, 0.024)], 0.009, 8);
        }
      });
      const display = instrument(b, f.head, -1, 1.19, -0.003, enamel);
      for (const [i, lamp] of display.lamps.entries()) {
        f.extras['sortLamp' + i] = lamp;
        f.extras['sortGauge' + i] = display.hands[i];
      }
      b.on(f.head, () => {
        // The sorter keeps the same low cap and brass reading glasses.
        b.metal(() => {
          for (const d of sides) {
            b.rim(gold, [d * 0.078, 0.011, -0.208], 0.064, 0.064, 0.005, 26);
            b.stroke(gold, [
              [0.141 * d, 0.011, -0.208, 0.005],
              [0.216 * d, 0.008, -0.173, 0.005],
              [0.219 * d, 0.013, -0.019, 0.004],
            ], 9, 6);
          }
          b.stroke(gold, [
            [-0.014, 0.011, -0.208, 0.005],
            [0, 0.019, -0.213, 0.006],
            [0.014, 0.011, -0.208, 0.005],
          ], 7, 6);
        });
        b.place([0.013, 0, 0.012], [0.017, 0.008, -0.052], () => {
          b.bead(ink, [0, 0.124, -0.134], [0.167, 0.023, 0.128], 22);
          b.loft(
            plum,
            [
              [0.117, 0.174, 0.168],
              [0.158, 0.181, 0.174],
              [0.223, 0.226, 0.221],
              [0.238, 0.217, 0.217],
              [0.264, 0.119, 0.121],
              [0.272, 0, 0],
            ],
            27,
          );
          band(b, gold, 0.162, 0.188, 0.181, 0.019);
          b.bead(oxblood, [0, 0.222, -0.212], [0.051, 0.043, 0.029], 16);
          b.bead('#ffdc82', [0, 0.222, -0.236], [0.024, 0.024, 0.009], 14);
          b.bead(oxblood, [0.011, 0.224, -0.241], [0.017, 0.017, 0.007], 11);
        });
      });
      for (const arm of f.sleeves) sleeve(b, arm, { cloth: plum, glove: saddle, cuff: petrolDark, braid: glint });
      boots(b, f, petrolDark, saddle, 0.954);
    },
  });
}

export class Reception {
  private people: Figure[] = [];
  private stands: ReturnType<typeof keepsakes>[] = [];
  readonly trays = new Group();
  private last = 0;
  private sight = vec(0, 0, 0);
  private pilot = vec(-0.463, 1.338, -distance - 3.426);
  readonly root;
  constructor() {
    const p = new Paint();
    this.root = p.group;
    this.root.position.set(-1.321, deck, -6.932);
    this.root.rotation.y = PI + 0.652;
    pool(this.root, 0, 0, 1.334, 0.91, ink, 0.692);
  }
  prepare(i: number) {
    if (!this.people[i]) {
      const person = i === 0 ? schoolgirl() : i === 1 ? mothman(true) : sorter();
      if (i === 1) {
        // The hinge sits on the outer barrel of Pearl's articulated loupe.
        // Its last bend hooks into the hair just above the earring.
        const frames = new Paint();
        for (const d of sides) {
          const x = d * 0.146;
          frames.b.ball(0.011, gold, [x, 0.012, -0.19], 1, 8);
          curve(frames.b, [[x, 0.012, -0.19], [d * 0.188, 0.017, -0.164], [d * 0.207, 0.019, -0.085],
            [d * 0.17, 0.006, -0.022]], 0.005, '#edc985', 9);
        }
        person.head.add(frames.finish());
      }
      this.people[i] = person;
      this.root.add(person.root);
      const stand = keepsakes(i);
      this.stands[i] = stand;
      this.trays.add(stand.root);
    }
  }
  reset(i: number) {
    this.prepare(i);
    this.people.forEach((a, j) => {
      a.root.visible = i === j;
      this.stands[j].root.visible = i === j;
      a.greeting = 0;
      a.turn = 0;
      a.update(2, 0.001);
    });
    this.last = 0;
  }
  update(f: Flight, time: number, reduced: boolean, freight?: Object3D) {
    this.root.visible = this.trays.visible = distance - f.s < 97;
    if (!this.root.visible) return;
    const e = f.end;
    const stand = this.stands[f.course];
    if (stand.update) stand.update(reduced ? time * 0.36 : time, e, reduced);
    const person = this.people[f.course],
      dt = clamp(time - this.last, 0, 0.068);
    this.last = time;
    person.reduced = reduced;
    const returnLook = smooth(5.379, 6.172, e);
    const examine = smooth(3.037, 4.461, e) * (1 - returnLook);
    const hello = e > 5.51 && e < 7.21;
    person.focus = true;
    person.turn = -0.682 + 1.674 * examine;
    person.greeting = hello ? 1 : 0;
    // Two quick taps and one slower tap. Use the same moments the
    // wood sounds use, each on the downstroke as the sole lands.
    const taps =
      f.course === 0
        ? postTime.taps.reduce((v, at, i) => {
            const u = clamp(1 + (e - at) / (i === 2 ? 0.344 : 0.186), 0, 1);
            return v + sin(u * PI) ** 2;
          }, 0)
        : 0;
    person.tap = taps * 0.241;
    person.update(dt, time);
    if (f.course === 2) {
      const open = reduced ? 1 : smooth(0.01, 0.097, Math.abs((time % 3.872) - 2.32));
      for (let i = 0; i < 2; i++) {
        person.extras['sortLamp' + i].scale.y = 0.037 + 0.963 * open;
        person.extras['sortGauge' + i].rotation.z = (i ? -1 : 1) * (0.29 + 1.52 * examine);
      }
    }

    const arch = smooth(1.873, 3.51, e) * (1 - smooth(3.599, 4.327, e));
    person.torso.rotation.x += arch * 0.178;
    // Track the actual hoisted object, then look back at the rider.
    // Solve in the moving torso's frame so each face, including the
    // much shorter Nina's, follows the same arc with its own eye line.
    const head = person.head, sight = this.sight;
    if (freight) {
      freight.getWorldPosition(sight);
      sight.y += [0.423, 0.628, 0.446][f.course];
    } else sight.copy(this.pilot);
    sight.lerp(this.pilot, returnLook);
    person.torso.worldToLocal(sight).sub(head.position);
    const yaw = clamp(Math.atan2(-sight.x, -sight.z), -0.943, 0.952);
    const pitch = clamp(Math.atan2(sight.y, Math.hypot(sight.x, sight.z)), -0.637, 0.953);
    const watch = smooth(87, 32, distance - f.s);
    const nod = sin(PI * smooth(5.747, 6.634, e));
    const lean = f.course === 0 ? 0.211 * nod : f.course === 1 ? -0.174 * examine : 0.086 * examine;
    head.rotation.set(
      lerp(head.rotation.x, pitch, watch * 0.96) - 0.064 * taps - (f.course === 2 ? 0.236 * nod : 0),
      lerp(head.rotation.y, yaw, watch * 0.921), head.rotation.z + lean, 'YXZ',
    );
    // Nina reaches for the watch she shares with her father. The
    // lighthouse keeper clasps both hands. The sorter warms his palms.
    const hold = smooth(3.412, 4.554, e) * (1 - smooth(5.253, 5.947, e));
    if (!hold) return;
    for (const arm of person.sleeves) {
      const d = arm.side;
      if (f.course === 0) {
        if (d < 0) pose(arm, hold, [-0.097, 0.249 + 0.018 * taps, -0.227], [-0.613, -1, -0.321],
          [3.263, 0.149, -0.104]);
      } else if (f.course === 1) {
        pose(arm, hold, [d * 0.094, 0.389 + d * 0.001, -0.264 + d * 0.009], [d * 0.731, -1, -0.352],
          [0.018, d * 0.139, -d * 1.764]);
      } else {
        const warm = reduced ? 0 : 0.029 * sin(9.417 * e + d);
        pose(arm, hold, [d * (0.124 - warm), 0.31 + warm, -0.381], [d * 0.532, -1, -0.14],
          [1.935, -d * 0.497, -d * 0.18]);
      }
    }
  }
}
