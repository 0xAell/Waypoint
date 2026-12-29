import * as T from 'three';
import { clamp, damp, smooth, wrapAngle } from '../core/math';
import { joint, Sculpt, sides } from '../passengers/sculpt';
import type { Spot } from '../story/route';
import { instrument } from './casework';
import { brass, ink, milk, gold } from './art';

const { sin, cos } = Math;

// Clockwork skippers keep different hours on each reach. George has finished his
// round. The others are still comparing addresses with the shop signs.
const crew = [
  ['Dot', '#115260', '#763522', '#ffcf8a', '#245069', '#d64332'],
  ['George', '#276269', '#554646', '#ffe3ae', '#883532', '#e4a946'],
  ['June', '#194454', '#462331', '#fdb073', '#254258', '#299783'],
  ['Puddle', '#256963', '#803b25', '#fce2ae', '#176b62', '#e96b32'],
  ['Edie', '#26485b', '#50342d', '#f6cf9b', '#6c3652', '#dc4e41'],
];
const button = '#ffdd8a';

function hat(s: Sculpt, i: number, uniform: string, stripe: string) {
  if (i === 0 || i === 4) {
    s.loft(
      ink,
      [
        [0.124, 0.131, 0.121, -0.029],
        [0.153, 0.143, 0.129, -0.03],
      ],
      18,
    );
    s.bead(ink, [0, 0.127, 0.091], [0.118, 0.015, 0.089], 18);
    s.loft(
      i === 4 ? uniform : '#17605f',
      [
        [0.145, 0.131, 0.119, -0.029],
        [0.166, 0.152, 0.14, -0.03],
        [0.182, 0.169, 0.158, -0.026],
        [0.199, 0.131, 0.12, -0.021],
        [0.211, 0, 0],
      ],
      18,
    );
    s.metal(() => {
      s.loft(
        brass,
        [
          [0.135, 0.141, 0.128, -0.027],
          [0.143, 0.143, 0.13, -0.027],
        ],
        18,
      );
      s.bead(button, [0, 0.165, 0.114], [0.027, 0.027, 0.01]);
      s.bead('#834330', [0, 0.165, 0.122], [0.018, 0.018, 0.006]);
      s.bead(milk, [0, 0.165, 0.128], [0.005, 0.013, 0.004], 6);
      s.bead(milk, [0, 0.168, 0.128], [0.013, 0.005, 0.004], 6);
    });
  } else if (i === 1) {
    s.bead('#46242a', [0, 0.124, 0.067], [0.104, 0.011, 0.101], 16);
    s.bead('#885034', [0.013, 0.145, -0.035], [0.176, 0.058, 0.157], 18, -0.086);
    s.bead(brass, [0.011, 0.198, -0.029], [0.017, 0.009, 0.017], 10);
    s.stroke(
      '#c48e55',
      [
        [0.012, 0.202, -0.038, 0.003],
        [0.006, 0.191, 0.048, 0.003],
        [0.002, 0.161, 0.109, 0.003],
        [0, 0.143, 0.116, 0.002],
      ],
      9,
      4,
    );
  } else {
    const wool = i === 3 ? stripe : '#e5a133';
    s.loft(
      wool,
      [
        [0.119, 0.123, 0.129, -0.025],
        [0.157, 0.141, 0.126, -0.025],
        [0.214, 0.106, 0.107, -0.03],
        [0.257, 0.046, 0.065, -0.052],
        [0.271, 0, 0, -0.066],
      ],
      14,
    );
    s.loft(
      i === 3 ? milk : stripe,
      [
        [0.123, 0.157, 0.149, -0.018],
        [0.153, 0.155, 0.151, -0.019],
        [0.162, 0.135, 0.138, -0.028],
      ],
      18,
    );
    s.bead(milk, [0, 0.268, -0.06], 0.042);
    for (let k = 0; k < 10; k++) {
      const x = sin(k * 0.31 - 1.395),
        z = cos(k * 0.31 - 1.395);
      s.stroke(
        i === 3 ? '#edbf8b' : '#1a705c',
        [
          [x * 0.154, 0.124, z * 0.15 - 0.018, 0.003],
          [x * 0.154, 0.155, z * 0.15 - 0.018, 0.003],
        ],
        1,
        4,
      );
    }
  }
}

function letter(s: Sculpt, i: number, stripe: string) {
  const cream = ['#f9dca5', '#ead09f', '#fce3aa', '#faf1c2', '#ffd8a2'][i];
  s.box(cream, [0, 0, 0], [0.202, 0.132, 0.009], 0.003);
  s.stroke(
    '#b36c44',
    [
      [-0.1, 0.06, 0.005, 0.0014],
      [0, -0.009, 0.005, 0.002],
      [0.1, 0.06, 0.005, 0.0014],
    ],
    4,
    4,
  );
  s.bead('#c62f17', [0, -0.007, 0.009], [0.019, 0.019, 0.006], 12);
  s.bead(gold, [0, -0.007, 0.015], 0.006, 6);
  s.box(stripe, [0.061, -0.033, -0.005], [0.043, 0.054, 0.003]);
  // Three lines in a different hand on every letter.
  for (let k = 0; k < 3; k++)
    s.box('#763d26', [-0.014, 0.002 + 0.016 * k, -0.005], [0.106 + 0.019 * cos(k + i), 0.004, 0.001], 0.0004);
}

export class Skipper {
  readonly name: string;
  readonly seat;
  private chest;
  private head;
  private smile;
  private scarf;
  private eyes: T.Bone[] = [];
  private pointers: T.Bone[] = [];
  private card;
  private flipped = false;
  private arm;
  private mail;
  private wave = 0;
  private across = 0;
  private delay = 0;
  private pose = 0;
  private skin;
  constructor(
    readonly boat: T.Object3D,
    readonly index: number,
  ) {
    const [name, enamel, shade, buff, coat, stripe] = crew[index];
    this.name = name;
    const s = new Sculpt();
    const seat = (this.seat = joint(boat, 0, 0.481, 0.579));
    const chest = (this.chest = joint(seat, 0, 0.063, 0));
    this.head = joint(chest, 0, 0.286, 0.023);
    this.scarf = joint(chest, -0.037, 0.216, 0.108);
    this.arm = joint(chest, -0.093, 0.174, 0.012);
    this.mail = joint(chest, 0.097, 0.169, 0.02);
    this.card = joint(this.mail, -0.016, -0.044, 0.17);
    // Feet over the forward edge of the thwart, toes together. Their
    // position is independent of the head and torso pivots.
    s.on(seat, () => {
      s.bead(shade, [0, 0.071, -0.008], [0.121, 0.084, 0.115], 12);
      for (const d of sides) {
        s.bead('#392531', [d * 0.064, 0.046, 0.094], [0.043, 0.049, 0.08], 10);
        s.bead('#5a3122', [d * 0.062, 0.03, 0.154], [0.048, 0.055, 0.033], 10);
        s.bead('#81432d', [d * 0.06, 0.003, 0.192], [0.049, 0.033, 0.056], 10);
        s.bead('#392228', [d * 0.06, -0.013, 0.186], [0.051, 0.017, 0.063], 10);
        s.bead(brass, [d * 0.06, 0.052, 0.178], [0.028, 0.013, 0.013], 6);
      }
    });
    s.on(chest, () => {
      s.loft(
        coat,
        [
          [-0.033, 0.072, 0.069, 0, 0, 0.7],
          [-0.009, 0.131, 0.117],
          [0.048, 0.144, 0.123],
          [0.111, 0.131, 0.123],
          [0.189, 0.103, 0.095],
          [0.212, 0.073, 0.081],
        ],
        16,
      );
      for (const d of sides) {
        for (let k = 0; k < 3; k++) {
          s.metal(() =>
            s.bead(button, [d * 0.044, 0.019 + k * 0.064, 0.115 - (k === 2 ? 0.012 : 0)], [0.008, 0.008, 0.006], 8),
          );
        }
        s.stroke(
          '#1d2d37',
          [
            [d * 0.031, 0.187, 0.098, 0.003],
            [d * 0.073, 0.134, 0.091, 0.004],
            [d * 0.055, 0.096, 0.11, 0.002],
          ],
          4,
          5,
        );
      }
      s.bead(stripe, [0, 0.219, 0.008], [0.139, 0.051, 0.136], 16);
      s.bead(stripe, [-0.036, 0.213, 0.121], [0.042, 0.042, 0.042], 12);
    });
    s.on(this.scarf, () => {
      s.stroke(
        stripe,
        [
          [0, 0, 0, 0.032],
          [-0.018, -0.07, 0.024, 0.034],
          [-0.011, -0.117, 0.039, 0.03],
        ],
        6,
        7,
        0.53,
      );
      s.stroke(
        milk,
        [
          [-0.017, -0.092, 0.031, 0.032],
          [-0.014, -0.104, 0.035, 0.032],
        ],
        2,
        7,
        0.59,
      );
    });
    const dial = instrument(s, this.head, 1, 1, 0.011, enamel);
    this.smile = dial.smile;
    this.pointers = dial.hands;
    this.eyes = dial.lamps;
    if (index === 1 || index === 4)
      s.on(this.head, () =>
        s.metal(() => {
          for (const d of sides) {
            s.rim(brass, [d * 0.071, 0.021, 0.17], 0.058, 0.057, 0.005, 20);
            s.stroke(
              brass,
              [
                [d * 0.127, 0.02, 0.17, 0.004],
                [d * 0.19, 0.024, 0.107, 0.005],
                [d * 0.164, 0.036, 0.04, 0.005],
              ],
              5,
              5,
            );
          }
          s.stroke(
            brass,
            [
              [-0.014, 0.023, 0.17, 0.005],
              [0, 0.032, 0.18, 0.005],
              [0.014, 0.023, 0.17, 0.005],
            ],
            5,
            5,
          );
        }),
      );
    s.on(this.head, () => hat(s, index, coat, stripe));
    // A right hand free for signalling and the day's bundle in the left.
    s.on(this.arm, () => {
      s.stroke(
        coat,
        [
          [0, 0, 0, 0.047],
          [-0.052, -0.031, 0.022, 0.052],
          [-0.086, -0.097, 0.054, 0.041],
        ],
        6,
        10,
      );
      s.stroke(
        stripe,
        [
          [-0.078, -0.083, 0.049, 0.044],
          [-0.092, -0.109, 0.058, 0.043],
        ],
        2,
        10,
      );
      s.bead(enamel, [-0.103, -0.13, 0.069], [0.044, 0.048, 0.037], 10, -0.4);
      s.bead(buff, [-0.078, -0.128, 0.091], [0.016, 0.026, 0.015], 8, -0.7);
      for (let k = 0; k < 3; k++)
        s.bead(buff, [-0.127 + k * 0.017, -0.155 - k * 0.007, 0.077], [0.012, 0.021, 0.014], 8, -0.46);
    });
    s.on(this.mail, () => {
      s.stroke(
        coat,
        [
          [0, 0, 0, 0.047],
          [0.058, -0.079, 0.057, 0.048],
          [0.046, -0.083, 0.133, 0.039],
        ],
        6,
        10,
      );
      s.stroke(
        stripe,
        [
          [0.048, -0.085, 0.114, 0.04],
          [0.047, -0.082, 0.138, 0.042],
        ],
        2,
        10,
      );
      s.bead(enamel, [0.041, -0.066, 0.154], [0.042, 0.04, 0.036], 10);

      s.bead(buff, [0.045, -0.057, 0.185], [0.033, 0.018, 0.016], 10, -0.35);
    });
    s.on(this.card, () => letter(s, index, stripe));
    this.skin = s.bind(boat, { centre: new T.Vector3(0, 0.74, 0.613), radius: 0.575 });
    this.skin.name = 'Small Boat Post · ' + this.name;
    this.skin.castShadow = false;
  }

  hold(back: boolean) {
    this.flipped = back;
  }
  signal(force = false) {
    if (this.wave > 0 && !force) return false;
    this.wave = 2.166;
    this.delay = 0.197;
    return true;
  }

  frame(cam: T.Vector3, aim: T.Vector3, aspect: number, since: number, reduced: boolean) {
    const { position: v, quaternion: q } = this.boat;
    const side = Math.sign(v.x);
    const low = innerHeight <= 480;
    const pan = reduced ? 0 : 1 - smooth(0, 2.25, since);
    const slim = smooth(1.12, 0.53, aspect);
    const high = low || innerWidth <= 740;
    const lens = 1.527 + 0.367 * pan;
    aim.set(0, 0.792, 0.57).applyQuaternion(q).add(v);
    aim.z -= 0.241 * (1 - slim) + pan * 0.027;
    aim.y -= (high ? 0.145 : 0.096) + slim * 0.022;
    // Keep the bow in frame and the tiller out of the moving lens. After
    // the final crossing we can photograph from the new centre bridge.
    cam.set(aim.x + side * lens * 0.93, 0.744 + pan * 0.211, aim.z + 0.571 + pan * 0.111);
    return Math.max(low ? 40 : 35, (Math.atan(0.411 / (aspect * lens)) * 360) / Math.PI);
  }

  step(t: number, dt: number, eye: Spot, lens: boolean, reduced: boolean, reading: boolean) {
    const dx = eye.x - this.boat.position.x,
      dz = eye.z - this.boat.position.z - 0.579;
    const d = Math.hypot(dx, dz);
    const before = this.delay;
    this.delay = Math.max(0, before - dt);
    this.wave = Math.max(0, this.wave - dt);
    if (d > 32 && !lens) return false;
    const i = this.index;
    const phase = t + 0.728 * i;
    const raising = smooth(2.03, 1.62, this.wave) * smooth(0, 0.48, this.wave);
    this.pose = damp(this.pose, lens && d < 12.6 && !reading ? 1 : 0, 6, dt);
    const cue = Math.max(this.pose, raising);
    const direction = Math.atan2(dx, dz) - this.boat.rotation.y;
    // Never force a whole turn when a passer-by crosses directly astern.
    const spin = wrapAngle(direction - this.across);
    const rest = sin(phase * 0.793) * 0.617 + (i % 2 ? 1 : -1) * 0.386;
    const watch = Math.max(smooth(6.7, 3.21, d), cue);
    const turn = wrapAngle(rest - this.across) * (1 - watch) + spin * watch;
    this.across += clamp(turn * dt * 5.4, -dt * 4.766, dt * 4.766);
    this.across = wrapAngle(this.across);
    this.seat.rotation.y = this.across;
    this.chest.rotation.x = 0.083 * cos(phase * 2.88) - 0.1 * cue;
    this.chest.rotation.z = -this.boat.rotation.z * 0.754 + 0.024 * sin(2.56 * phase);
    this.chest.position.y = 0.064 + 0.0047 * cos(phase * 3.7);
    this.scarf.rotation.z = -0.12 + 0.16 * sin(phase * 5.7);
    this.head.rotation.set(
      0.34 - (reading ? 0.519 : 0.664) * watch + 0.062 * sin(phase * 2.9),
      0.14 * sin(phase * 1.47) + clamp(spin, -0.517, 0.517) * watch,
      (0.066 + 0.22 * cue) * cos(phase * 2.21),
    );
    this.smile.position.y = -0.041 + 0.004 * cos(phase * 17);
    for (let k = 0; k < 2; k++) {
      const blink = (phase + k * 0.013) % (2.91 + 0.203 * i);
      this.eyes[k].scale.y = 0.041 + 0.959 * smooth(0.004, 0.078, Math.abs(blink - 0.1));
      this.pointers[k].rotation.z = (k - 0.5) * (0.23 * sin(phase * 2.6) + 0.42 * cue);
    }
    this.arm.rotation.set(
      -0.228 - 0.163 * cue,
      0.11 * cue,
      -0.162 - cue * (1.239 + (reduced ? 0 : 0.173 * sin(this.wave * 13.78 + phase * 2.9))),
      'YXZ',
    );
    this.mail.rotation.x = 0.136 + 0.342 * (1 - watch) + 0.074 * sin(phase * 2.9) - raising * 0.108;
    const target = reading && this.flipped ? Math.PI : 0;
    const rolling = this.card.rotation.x + 0.31;
    const f = reduced ? target : rolling + clamp(target - rolling, -dt * 8.45, dt * 8.45);
    this.card.rotation.set(-0.31 + f, 0.157, -0.132);
    // Turn the paper around the crease under the thumb. The positive
    // half turn keeps it from turning through the skipper's chest.
    this.card.position.y = -0.052 + 0.008 * cos(f);
    this.card.position.z = 0.17 + 0.009 * sin(f);
    return before > 0 && this.delay === 0 && d < 5.812;
  }
}
