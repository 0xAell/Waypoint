import { Quaternion } from 'three';
import { smooth, lerp } from '../core/math';
import type { Arm, Role } from './figure';
import { pose } from './gestures';

const { cos, sin, max, min } = Math;
const swell = (t: number, a: number, b: number, attack = 0.36, release = 0.44) =>
  smooth(a, a + attack, t) * (1 - smooth(b - release, b, t));
const pulse = (t: number, centre: number, span = 0.31) => swell(t, centre - span, centre + span, span, span);
export const incline = (i: number) => [0.67, 0.709, 0.694, 0.745, 0.511, 0.687, 0.552, 0.76, 0.733, 0.039, 0.584][i];

type Movement =
  | 'gift'
  | 'chest'
  | 'dial'
  | 'tall'
  | 'wrap'
  | 'knock'
  | 'post'
  | 'pipe'
  | 'offer'
  | 'water'
  | 'fleet'
  | 'peak'
  | 'star'
  | 'wait'
  | 'wings'
  | 'bluff'
  | 'box'
  | 'knees'
  | 'bowl'
  | 'stir'
  | 'waltz'
  | 'mirror'
  | 'brim'
  | 'collar'
  | 'parcel'
  | 'press'
  | 'page'
  | 'frame'
  | 'shore';

/** Direction in seconds from each recording's in point. The quick eye
 * movement precedes the tilt of the head. The shoulders follow last.
 * After a line, every actor returns to an attentive resting position. */
export class Reading {
  yaw = 0;
  pitch = 0;
  tilt = 0;
  lean = 0;
  twist = 0;
  dip = 0;
  gaze = 0;
  focus = 0;
  smile = 0;
  arch = 0;
  raise = 0;
  lids = 0;
  wing = 0;
  lift = 0;
  private sign?: Movement;
  private amount = 0;
  private at = 0;
  private emphasis = 0;
  private energy = 1;

  private cut?: {
    time: number;
    pose: number[];
    rotations: Quaternion[];
  };
  private joints: Quaternion[] = [];
  private fade = 1;

  // A click may advance halfway through a salute or a long pause.
  // Capture the final pose shown, including an unfinished transition.
  next() {
    this.cut =
      this.joints.length === 6
        ? {
            time: 0,
            pose: [
              this.lean,
              this.twist,
              this.dip,
              this.pitch,
              this.yaw,
              this.tilt,
              this.focus,
              this.gaze,
              this.smile,
              this.arch,
              this.raise,
              this.lids,
              this.wing,
              this.lift,
            ],
            rotations: this.joints.map((q) => q.clone()),
          }
        : undefined;
  }
  reset() {
    this.cut = undefined;
    this.joints.length = 0;
  }

  mark(i: number, key: string, t: number, reduced: boolean, dt = 1 / 60) {
    this.sign = undefined;
    this.at = t;
    this.amount = this.emphasis = this.pitch = this.yaw = this.tilt = this.lean = this.twist = this.dip = 0;
    this.gaze = this.focus = this.arch = this.raise = this.wing = this.lids = 0;
    this.smile = 0.092;
    const vitality = (this.energy = reduced ? 0.189 : 1);
    const hand = (name: Movement, a: number, b: number, emphasis = 0, attack = 0.438, release = 0.536) => {
      const weight = swell(t, a, b, attack, release);
      if (weight > this.amount) {
        this.amount = weight;
        this.sign = name;
        this.emphasis = emphasis;
      }
    };
    const look = (a: number, b: number, dx: number, dy: number, roll = 0) => {
      const lead = swell(t, a, b - 0.11, 0.117, 0.16);
      const move = swell(t, a + 0.067, b, 0.412, 0.38);
      const follow = swell(t, a + 0.159, b + 0.084, 0.48, 0.41);
      this.gaze += dx * (0.524 * lead - 0.172 * move);
      this.focus += dy * (0.651 * lead - 0.269 * move);
      this.yaw += dx * move * 0.631;
      this.pitch += dy * move * 0.714;
      this.tilt += roll * move;
      this.twist += dx * follow * 0.165;
      this.lean += dy * follow * 0.137;
      this.lids += max(0, -dy) * move * 0.28;
      if (Math.abs(dx) + Math.abs(dy) > 0.355) this.lids += pulse(t, a + 0.107, 0.159) * 0.632;
    };
    const nod = (mark: number, k = 0.106, v = 0.224) => {
      this.pitch +=
        k * (0.328 * pulse(t, mark - 0.71 * v, v * 0.82) - pulse(t, mark, v) + 0.184 * pulse(t, mark + v, v));
      this.lean -= k * 0.335 * pulse(t, mark + 0.08, v + 0.078);
    };
    const surprise = (mark: number, scale = 1) => {
      this.raise += scale * pulse(t, mark, 0.499);
      this.pitch += 0.062 * scale * pulse(t, mark + 0.06, 0.43);
      this.lean += 0.045 * scale * pulse(t, mark + 0.09, 0.492);
    };
    const smile = (a: number, b: number, k = 1) => {
      this.smile += swell(t, a, b, 0.419, 0.502) * k;
    };
    const pause = (at: number, len = 0.5) => {
      this.lids += swell(t, at, at + len, 0.128, 0.222);
      this.pitch -= 0.093 * pulse(t, at + len * 0.416, len * 0.685);
    };
    if (key === 'relic') {
      look(0.112, 1.69, i === 3 ? -0.25 : 0.179, i === 2 ? -0.204 : -0.439, i === 2 ? 0 : 0.081);
      nod(2.201, 0.076, 0.37);
      smile(0.373, 4.92, 0.936);
      this.emphasis = i;
      this.amount = smooth(0.043, 0.899, t);
      if (i === 2) {
        this.lean = 0;
        this.tilt = 0;
        this.pitch *= 0.376;
      }
    } else
      switch (i) {
        case 0: // Tock searches the clock face before looking back at Pip.
          switch (key) {
            case 'hello':
              hand('chest', 0.054, 1.52);
              nod(0.752);
              look(1.518, 3.033, 0.289, -0.419, -0.076);
              hand('dial', 1.441, 3.482);
              this.arch = swell(t, 3.382, 4.78);
              this.tilt -= 0.146 * this.arch;
              smile(3.713, 5.448);
              break;
            case 'memory':
              look(0.37, 3.88, 0.344, -0.238, 0.118);
              hand('dial', 1.358, 4.189);
              pause(3.87, 0.58);
              look(4.52, 6.78, -0.28, 0.05, -0.108);
              this.smile -= swell(t, 1.516, 6.87) * 0.893;
              this.raise = 0.32 * swell(t, 4.33, 6.824);
              break;
            case 'hint':
              look(0.108, 2.91, -0.403, 0.059, 0.221);
              this.lean -= 0.112 * swell(t, 0.437, 2.763);
              hand('knock', 2.9, 5.747, pulse(t, 3.571, 0.152) + pulse(t, 4.018, 0.152) + pulse(t, 4.56, 0.186));
              nod(5.731);
              break;
            case 'solved':
            case 'after': {
              const found = key === 'solved';
              const offset = found ? 0 : 2.439;
              const knocks =
                pulse(t, 0.47 + offset, 0.162) +
                pulse(t, 0.784 + offset, 0.142) +
                swell(t, 1.279 + offset, 2.175 + offset, 0.28, 0.241);
              hand('knock', offset, 2.619 + offset, knocks, 0.313);
              this.pitch -= 0.084 * knocks;
              this.lean -= 0.037 * knocks;
              if (found) {
                surprise(2.941, 1.326);
                hand('dial', 2.721, 5.76);
                smile(2.69, 6.5);
                nod(4.68, 0.131, 0.331);
              } else {
                hand('tall', 0.037, 2.315, 0, 0.628, 0.682);
                look(0.094, 2.32, 0.256, 0.427, -0.147);
                smile(0.636, 4.613);
              }
              break;
            }
            case 'scarf':
              surprise(0.715);
              look(1.001, 4.002, 0.143, -0.542, 0.06);
              hand('wrap', 1.503, 4.045);
              hand('dial', 4.279, 7.75);
              look(4.633, 5.576, 0.294, -0.34, -0.105);
              smile(2.116, 7.882);
              nod(6.891);
              break;
            case 'ends':
              hand('wrap', 0.068, 3.58);
              look(0.321, 3.46, 0.181, -0.42, -0.107);
              hand('offer', 3.61, 5.591);
              look(5.617, 7.79, -0.348, -0.038, 0.125);
              smile(0.531, 7.77, 0.736);
              break;
            case 'warm':
              hand('wrap', 0, 2.799);
              look(0.099, 1.294, 0, -0.373, 0.09);
              look(3.01, 5.274, 0.08, 0.097, -0.12);
              smile(0.498, 5.51);
              nod(4.85);
              break;
          }
          break;
        case 1: // An envelope in Gus's apron, the smell of warm bread.
          switch (key) {
            case 'hello':
              nod(0.473);
              hand('pipe', 0.85, 2.968, sin((t - 0.9) * 6));
              look(3.117, 5.076, -0.229, -0.229, 0.156);
              this.arch = swell(t, 3.225, 5.738);
              smile(4.304, 5.667);
              break;
            case 'memory':
              hand('post', 0.168, 3.654);
              look(0.076, 2.13, 0.139, -0.454, 0.078);
              this.raise = pulse(t, 2.39, 0.5);
              smile(3.401, 5.95);
              nod(5.289);
              break;
            case 'hint':
              hand('pipe', 0, 1.931, sin(t * 4.371));
              look(2.305, 4.056, 0.54, 0.097, 0.096);
              hand('offer', 2.11, 4.58);
              nod(5.138);
              break;
            case 'solved':
              this.pitch += 0.139 * swell(t, 0.598, 1.967);
              this.lids += swell(t, 0.691, 1.776);
              this.lean -= 0.082 * swell(t, 0.464, 1.916);
              smile(1.743, 6.125);
              nod(2.952);
              hand('post', 3.912, 5.833);
              look(4.35, 5.6, 0.153, -0.376, 0.123);
              break;
            case 'after':
              hand('post', 0, 1.531);
              this.tilt += 0.171 * swell(t, 1.971, 4.517);
              hand('offer', 2.282, 4.82);
              smile(2.311, 4.793);
              this.arch = pulse(t, 3.986, 0.744);
              break;
            case 'zest':
              surprise(0.454);
              hand('post', 1.519, 4.01);
              smile(1.788, 6.517);
              look(4.16, 5.376, 0.553, 0.02, 0.071);
              this.lean -= 0.165 * swell(t, 4.461, 6.473);
              break;
          }
          break;
        case 2: // Keep the dish level. Count with a hand and the eyes.
          switch (key) {
            case 'hello':
              hand('chest', 0.108, 2.59);
              look(3, 4.94, -0.59, -0.15);
              this.raise = swell(t, 2.453, 4.768);
              this.smile = -0.4;
              break;
            case 'memory':
              hand('water', 0.184, 1.94);
              look(1.91, 4.715, 0.534, -0.21);
              hand('chest', 1.986, 4.401);
              surprise(5.758, 0.67);
              break;
            case 'hint':
              hand('water', 0.163, 3.789, sin(t * 1.76));
              look(0.22, 1.709, 0.62, -0.205);
              smile(4.127, 5.425);
              break;
            case 'solved': {
              const beat = [0.228, 0.984, 1.468, 2.937, 3.267, 3.671];
              let x = 0;
              for (let k = 0; k < beat.length; k++) {
                const w = pulse(t, beat[k], 0.237);
                x += w * ((k % 3) - 1);
                this.dip += w * 0.014;
              }
              hand('fleet', 0, 4.345, x, 0.228);
              look(0.047, 4.173, 0, -0.41);
              this.yaw += x * 0.159;
              this.gaze += x * 0.249;
              this.raise = pulse(t, 2.143, 0.318);
              pause(4.28, 0.574);
              hand('chest', 4.158, 5.712);
              break;
            }
            case 'after':
              look(0.173, 2.765, 0.21, -0.381);
              hand('water', 0.06, 2.64);
              this.arch = swell(t, 3.21, 4.61);
              break;
          }
          this.lean *= 0.12;
          this.pitch *= 0.427;
          this.tilt = 0;
          break;
        case 3:
          switch (key) {
            case 'hello':
              hand('peak', 0, 1.893, 0, 0.501, 0.622);
              nod(0.984, 0.117);
              this.arch = swell(t, 1.681, 3.037);
              look(3.083, 4.722, -0.456, 0.089, 0.169);
              smile(3.478, 5.026);
              break;
            case 'memory':
              look(0.571, 2.774, -0.5, 0.079, 0.052);
              hand('offer', 0.208, 2.98);
              hand('chest', 3.222, 6.117);
              look(3.642, 5.65, 0.322, 0.21, -0.17);
              this.smile = -0.324;
              break;
            case 'hint':
              hand('wait', 0.047, 2.956);
              look(0.673, 2.858, -0.362, 0.193);
              hand('offer', 3.276, 5.84);
              nod(4.031);
              nod(5.407);
              break;
            case 'solved':
              surprise(0.46);
              look(0.103, 2.052, -0.547, 0.39, 0.126);
              hand('star', 0.02, 2.598);
              hand('chest', 2.676, 4.936);
              this.tilt += 0.17 * swell(t, 2.6, 4.536);
              smile(0.537, 5.224);
              break;
            case 'after':
              hand('chest', 0.26, 2.39);
              look(0.38, 1.659, -0.18, -0.37);
              this.arch = swell(t, 2.499, 4.642);
              nod(3.169);
              nod(3.907);
              nod(4.432);
              smile(3, 4.912, 0.617);
              break;
          }
          break;
        case 4:
          switch (key) {
            case 'hello':
              this.tilt = 0.185 * swell(t, 0.183, 1.617);
              hand('wings', 1.552, 3.268);
              look(3.338, 5, 0.295, 0.39);
              hand('star', 3.218, 5.059);
              break;
            case 'memory':
              look(0.145, 3.187, 0.347, 0.391, -0.148);
              this.wing = swell(t, 0.19, 3.19);
              hand('wings', 2.789, 6.157);
              look(3.669, 5.34, 0.086, -0.323, 0.116);
              break;
            case 'hint':
              hand('offer', 0.135, 2.919);
              nod(0.527);
              look(3.374, 5.715, -0.36, 0.194);
              this.wing = swell(t, 4.029, 6.217);
              break;
            case 'solved':
              hand('star', 0.037, 2.61);
              look(0.012, 3.616, 0.391, 0.46, -0.114);
              this.wing = swell(t, 0.821, 4.497);
              this.tilt += 0.237 * pulse(t, 4.931, 0.573);
              hand('wings', 3.471, 5.966);
              break;
            case 'after':
              // Wick has no eyelids. Try with one side, then the other.
              this.tilt = 0.278 * pulse(t, 0.654, 0.31) - 0.239 * pulse(t, 1.296, 0.314);
              this.wing = pulse(t, 0.718, 0.284) + pulse(t, 1.43, 0.284);
              pause(1.787, 0.69);
              hand('bluff', 2.283, 5.086);
              look(2.511, 4.236, 0.282, -0.073, 0.177);
              break;
          }
          break;

        case 5: // Protect the camera instinctively, even in a portrait.
          switch (key) {
            case 'hello':
              nod(0.46);
              hand('box', 0.784, 3.301, 0, 0.601, 0.624);
              look(1.06, 2.703, 0.042, -0.447, -0.09);
              smile(3.339, 5.084);
              this.tilt += 0.168 * swell(t, 3.115, 4.972);
              break;
            case 'memory':
              hand('bluff', 0.43, 2.535);
              look(0.654, 2.45, 0.331, -0.104, 0.067);
              look(3.315, 6.743, -0.428, 0.493, -0.092);
              hand('box', 3.759, 6.574, 0, 0.624, 0.685);
              break;
            case 'hint':
              look(0.102, 1.911, 0.12, -0.408);
              hand('box', 0.016, 3.615, 0, 0.652, 0.665);
              hand('star', 3.639, 6.189, 0, 0.59, 0.619);
              look(3.972, 5.969, 0.283, 0.36, -0.097);
              nod(5.546);
              break;
            case 'solved':
              this.lean -= 0.142 * swell(t, 0.059, 2.541);
              look(0.41, 2.289, 0.176, 0.241, 0.171);
              hand('box', 0.046, 1.992, 0, 0.687, 0.611);
              look(2.62, 4.57, -0.474, 0.432);
              smile(1.927, 5.335);
              break;
            case 'after':
              nod(0.323);
              hand('wait', 0.744, 2.716, 0.06);
              hand('knees', 2.803, 4.967);
              look(2.823, 4.674, 0.093, -0.588, -0.183);
              smile(3.48, 5.517);
              break;
          }
          break;
        case 6:
          switch (key) {
            case 'hello':
              nod(0.483);
              hand('bowl', 0.21, 2.216);
              look(2.376, 4.056, 0.566, 0.04, -0.043);
              this.arch = swell(t, 4.132, 5.635);
              this.tilt = -0.124 * this.arch;
              break;
            case 'memory':
              hand('offer', 0.12, 3.016);
              look(0.522, 2.803, 0.497, -0.139, -0.076);
              look(3.743, 5.105, 0.257, -0.302);
              hand('bowl', 3.574, 5.207);
              nod(6.258, 0.096, 0.324);
              smile(5.394, 6.78);
              break;
            case 'hint':
              hand('stir', 0.059, 2.476);
              look(0.351, 1.73, 0.241, -0.364);
              hand('wait', 2.938, 5.292);
              this.arch = swell(t, 2.705, 5.064);
              nod(4.742);
              break;
            case 'solved':
              pause(0.877, 0.783);
              smile(0.784, 7.041);
              hand('bowl', 1.532, 3.966);
              look(1.685, 3.825, -0.24, -0.291, 0.075);
              this.tilt += 0.196 * swell(t, 4.11, 6.625);
              nod(5.869, 0.126, 0.277);
              break;
            case 'after':
              hand('water', 0.087, 2.263);
              look(0.292, 2.162, 0.483, -0.271);
              this.lean -= 0.123 * swell(t, 2.331, 4.54);
              this.arch = swell(t, 3.414, 4.532);
              smile(2.436, 4.867);
              break;
            case 'rag':
              hand('wait', 0.087, 2.937);
              nod(1.626);
              look(3.144, 5.038, 0.37, -0.16, -0.081);
              smile(4.206, 5.747);
              break;
          }
          break;
        case 7: // A very formal bow. His memory is a three-step.
          switch (key) {
            case 'hello':
              hand('chest', 0.027, 2.187);
              this.lean -= 0.239 * swell(t, 0.196, 1.998, 0.781, 0.669);
              pause(0.68, 0.618);
              this.arch = swell(t, 3.57, 5.197);
              this.tilt -= 0.204 * this.arch;
              break;
            case 'memory':
              hand('mirror', 0, 2.216);
              look(0.366, 2.189, 0.491, -0.058, 0.074);
              look(2.473, 5.807, -0.521, 0.128, -0.197);
              smile(3.276, 6.58, 0.701);
              break;
            case 'hint':
              hand('mirror', 0, 3.526, sin(t * 1.75));
              look(0.119, 1.933, 0.389, 0.091);
              look(3.994, 5.273, 0.171, -0.496, 0.139);
              this.arch = swell(t, 4, 5.561);
              break;
            case 'solved':
              surprise(0.491);
              look(0.469, 2.721, 0, -0.39, 0.117);
              hand('waltz', 1.102, 4.129, sin((t - 0.49) * 3.592));
              this.twist += 0.104 * sin((t - 0.49) * 3.592) * swell(t, 1.163, 4.164);
              smile(2.096, 5.746);
              pause(4.318, 0.478);
              nod(4.91);
              break;
            case 'after':
              look(0.312, 2.222, 0.258, -0.051, 0.178);
              hand('chest', 0.051, 2.458);
              hand('waltz', 2.379, 5.187);
              this.lean -= 0.137 * swell(t, 2.384, 5.286);
              smile(2.169, 5.442);
              break;
          }
          break;
        case 8:
          switch (key) {
            case 'hello':
              hand('collar', 0, 1.737, 0, 0.569, 0.585);
              hand('parcel', 1.839, 3.211);
              this.twist += 0.205 * swell(t, 3.461, 4.276) - 0.126 * swell(t, 4.318, 5.246);
              break;
            case 'memory':
              this.lean -= 0.063 * swell(t, 0.346, 2.517);
              hand('collar', 2.912, 4.791, 0, 0.549, 0.568);
              hand('parcel', 4.811, 6.812);
              this.dip += 0.031 * swell(t, 7.058, 8.572);
              this.twist -= 0.117 * swell(t, 7.272, 8.698);
              break;
            case 'hint':
              this.twist = 0.18 * sin(t * 2.478) * swell(t, 0.125, 3.179);
              hand('parcel', 0.119, 3.168, sin(t * 2.478));
              hand('offer', 3.483, 5.781);
              break;
            case 'solved':
              hand('brim', 0, 1.921, 0, 0.631, 0.629);
              nod(1.146, 0.134);
              look(1.87, 3.4, 0.181, 0.127, -0.192);
              this.tilt -= 0.147 * swell(t, 3.68, 5.32);
              hand('bluff', 3.721, 5.279);
              break;
            case 'after':
              hand('offer', 0.063, 1.993);
              look(2.311, 4.779, 0.214, -0.355, -0.176);
              hand('chest', 2.661, 4.914);
              break;
            case 'wool':
              this.dip += 0.029 * swell(t, 0.076, 1.453);
              hand('wrap', 1.566, 3.286);
              hand('collar', 3.329, 6.314, 0, 0.586, 0.581);
              break;
          }
          break;
        case 9:
          switch (key) {
            case 'hello':
              nod(0.479, 0.121, 0.359);
              this.arch = swell(t, 2.262, 4.211);
              look(4.065, 5.801, -0.286, 0.071, 0.117);
              smile(0.791, 6.114, 0.733);
              break;
            case 'memory':
              look(0.253, 2.089, 0.348, -0.371);
              hand('shore', 2.238, 4.713);
              look(2.467, 4.877, 0.541, 0.096, -0.044);
              this.smile -= swell(t, 4.863, 9.572) * 0.946;
              pause(4.807, 0.626);
              look(6.179, 8.896, -0.363, -0.166, -0.129);
              nod(9.045, 0.079, 0.364);
              break;
            case 'hint':
            case 'ahead': {
              const s = key === 'hint' ? 1.273 : 0;
              hand('shore', s + 0.26, s + 5.921);
              for (const at of [0.781, 2.079, 3.307]) nod(at + s, 0.107);
              look(0.089, s + 0.514, -0.342, -0.131);
              smile(s + 4.379, s + 6.85, 0.43);
              break;
            }
            case 'solved':
              pause(0.42, 0.934);
              this.tilt = 0.166 * swell(t, 0.2, 2.611);
              look(2.877, 4.191, 0.412, 0.057, -0.044);
              hand('shore', 2.717, 5.676);
              smile(2.047, 6.317, 0.81);
              break;
            case 'after':
              hand('shore', 0.211, 4.993);
              look(0.418, 1.958, 0.417, -0.095);
              look(2.053, 3.428, -0.572, 0.059);
              smile(3.286, 6.499, 0.889);
              nod(5.412, 0.116, 0.381);
              break;
          }
          break;
        case 10: // Nina. Watch the ink, follow the thread, then turn the viewfinder round.
          switch (key) {
            case 'hello':
              hand('wait', 0, 1.693, 0, 0.201);
              look(0.211, 2.372, -0.24, -0.45, -0.044);
              surprise(0.583, 0.97);
              pause(2.176, 0.377);
              hand('water', 2.641, 4.523);
              smile(2.447, 4.977, 0.917);
              break;
            case 'shop':
              hand('chest', 0.071, 1.254);
              nod(0.653);
              look(1.375, 2.637, 0.493, 0.118);
              hand('press', 2.29, 4.519);
              smile(2.56, 4.73, 0.724);
              break;
            case 'drawing':
              hand('parcel', 0.098, 2.866);
              look(0.177, 2.984, -0.065, -0.407);
              this.arch = swell(t, 2.791, 4.705);
              hand('bluff', 3.273, 4.998);
              smile(3.101, 5.18, 0.936);
              break;
            case 'ask':
              nod(0.916, 0.084);
              hand('offer', 1.09, 3.688);
              this.tilt = -0.106 * swell(t, 1.947, 4.263);
              smile(1.623, 4.31, 0.8);
              break;
            case 'thread':
              hand('page', 0.018, 1.798);
              look(0.139, 2.904, -0.047, -0.397, 0.101);
              this.arch = swell(t, 1.382, 2.911);
              break;
            case 'swap':
              hand('page', 0.04, 1.954);
              look(0.132, 2.1, -0.133, -0.36);
              hand('wrap', 2.329, 4.339);
              smile(2.741, 4.601, 0.804);
              break;
            case 'dad':
              hand('parcel', 0.128, 1.524);
              look(0.041, 1.539, -0.062, -0.413);
              pause(1.386, 0.457);
              hand('wrap', 1.493, 4.312);
              this.tilt = 0.141 * swell(t, 1.479, 4.6);
              smile(0.377, 4.59, 0.891);
              break;
            case 'portrait':
              hand('wait', 0.097, 1.15, 0, 0.213, 0.376);
              look(0.693, 3.21, -0.223, -0.409, 0.131);
              hand('dial', 1.185, 3.38);
              this.arch = swell(t, 1.49, 3.48);
              break;
            case 'rider':
              look(0, 0.43, -0.144, -0.334);
              this.tilt = 0.113 * swell(t, 0.636, 3.47);
              this.arch = swell(t, 0.142, 1.928);
              surprise(1.131, 0.572);
              smile(1.936, 3.627, 0.364);
              break;
            case 'cards':
              surprise(0.258);
              hand('frame', 0.256, 2.15);
              smile(0.234, 2.57, 0.832);
              break;
            case 'wonder':
              hand('offer', 1.487, 4.169);
              look(0.079, 1.651, -0.354, 0.267, 0.067);
              this.arch = swell(t, 2.334, 4.451);
              this.tilt = 0.079 * swell(t, 2.772, 4.31);
              break;
            case 'list':
              nod(0.56);
              hand('water', 0.977, 2.621);
              look(1, 2.275, -0.537, -0.112);
              hand('press', 2.661, 4.02);
              look(2.492, 3.826, 0.394, 0.019);
              hand('star', 4.071, 5.542);
              look(4.015, 5.728, -0.174, 0.411);
              break;
            case 'wait':
              nod(0.622, 0.079, 0.31);
              hand('frame', 1.107, 3.966);
              smile(1.573, 4.92, 0.774);
              this.tilt = -0.112 * swell(t, 1.416, 3.688);
              break;
            case 'boat':
              surprise(0.658, 0.828);
              look(0.201, 1.153, -0.233, -0.402);
              hand('parcel', 0.098, 2.237);
              hand('chest', 2.25, 4.268);
              smile(1.1, 4.597);
              break;
            case 'parcel':
              hand('page', 0.011, 1.748);
              look(0, 1.632, -0.068, -0.377, 0.152);
              this.arch = swell(t, 1.461, 3.3);
              nod(2.432);
              nod(3.507, 0.072);
              smile(1.635, 4.151);
              break;
            case 'clock':
              look(0.05, 1.848, 0.211, -0.319, -0.11);
              hand('dial', 0.056, 2.163);
              pause(2.087, 0.468);
              this.arch = swell(t, 2.404, 3.703);
              hand('offer', 2.836, 4.997);
              smile(2.682, 5.12, 0.98);
              break;
            case 'waitPip':
              hand('wait', 0.039, 1.38);
              look(0.751, 3.025, 0.081, -0.387);
              hand('page', 1.49, 3.144);
              surprise(3.654, 0.707);
              hand('frame', 3.518, 5.748);
              smile(3.357, 5.938, 0.981);
              break;
            case 'still':
              hand('frame', 0.012, 1.296);
              nod(0.73, 0.069);
              hand('brim', 1.617, 3.168);
              look(1.415, 3.285, -0.137, 0.183, 0.118);
              smile(1.384, 3.758);
              break;
            case 'visor':
              hand('parcel', 0.064, 1.831);
              look(0.048, 1.225, 0.11, -0.365);
              smile(0.223, 4.731, 0.972);
              hand('star', 2.581, 4.274);
              look(2.714, 4.019, 0.305, 0.368, 0.083);
              break;
            case 'copy':
              this.arch = swell(t, 0.12, 1.68);
              hand('press', 1.432, 2.817);
              pause(2.254, 0.46);
              hand('chest', 2.879, 5.337);
              this.tilt = -0.105 * swell(t, 2.643, 5.41);
              smile(2.946, 5.7, 0.884);
              break;
          }
          break;
      }
    this.lean *= vitality;
    this.twist *= vitality;
    this.pitch *= vitality;
    this.dip *= vitality;
    this.tilt *= vitality;
    this.yaw *= vitality;
    this.wing *= vitality;
    this.gaze *= reduced ? 0.357 : 1;
    this.focus *= reduced ? 0.395 : 1;
    this.lids = min(1, this.lids);
    this.smile = max(-1, min(1, this.smile));
    this.amount *= reduced && key !== 'relic' ? 0.126 : 1;
    this.lift = this.sign === 'box' ? smooth(0.62, 0.994, this.amount) : 0;
    if (key === 'relic') this.sign = 'gift';
    if (this.cut) {
      // Carry the angular path forward. A cut shortly after a salute
      // can lie exactly opposite an offering. Recomputing the shortest
      // path from a fixed start can swap sides a frame into the turn.
      const previous = smooth(0, 0.316, this.cut.time);
      const mix = smooth(0, 0.316, (this.cut.time += dt));
      this.fade = (mix - previous) / Math.max(0.000001, 1 - previous);
      const p = this.cut.pose;
      this.lean = lerp(p[0], this.lean, mix);
      this.twist = lerp(p[1], this.twist, mix);
      this.dip = lerp(p[2], this.dip, mix);
      this.pitch = lerp(p[3], this.pitch, mix);
      this.yaw = lerp(p[4], this.yaw, mix);
      this.tilt = lerp(p[5], this.tilt, mix);
      this.focus = lerp(p[6], this.focus, mix);
      this.gaze = lerp(p[7], this.gaze, mix);
      this.smile = lerp(p[8], this.smile, mix);
      this.arch = lerp(p[9], this.arch, mix);
      this.raise = lerp(p[10], this.raise, mix);
      this.lids = lerp(p[11], this.lids, mix);
      this.wing = lerp(p[12], this.wing, mix);
      this.lift = lerp(p[13], this.lift, mix);
      if (mix === 1) this.cut = undefined;
    }
  }

  arm(arm: Arm, role: Role, hasHead: boolean) {
    const k = arm.side < 0 ? 0 : 3;
    this.joints[k] = arm.upper.quaternion;
    this.joints[k + 1] = arm.elbow.quaternion;
    this.joints[k + 2] = arm.wrist.quaternion;
    this.gesture(arm, role, hasHead);
    if (this.cut) {
      for (let j = k; j < k + 3; j++) this.joints[j].copy(this.cut.rotations[j].slerp(this.joints[j], this.fade));
    }
  }

  // Targets are wrist positions in the local space of the coat. Leave
  // the other hand on its own task, including the tools and the lantern.
  private gesture(arm: Arm, role: Role, hasHead: boolean) {
    if (this.amount < 0.001 || !this.sign) return;
    const d = arm.side,
      active = role === 'jac' ? d > 0 : d < 0;
    const big = role === 'dave',
      broad = big ? 0.421 : role === 'yaga' ? 0.326 : 0.243;
    const v = this.emphasis * this.energy,
      t = this.at;
    const rise = sin(t * 2.52) * this.energy * 0.009;
    const point = (x: number, y: number, z: number, rx: number, ry: number, rz: number, pole = 0, spread = 0.628) => {
      pose(
        arm,
        this.sign === 'box' ? smooth(-0.137, 0.62, this.amount) * min(1, this.amount * 10) : this.amount,
        [x * d, y + rise, z],
        [d * spread, -1, pole],
        [rx, ry * d, rz * d],
      );
    };
    switch (this.sign) {
      case 'press':
        if (!active) point(0.531, 0.343, -0.123, 1.19, -0.194, 0.41, -0.094);
        break;
      case 'page':
        point(
          0.136,
          0.314 + 0.031 * d,
          -0.349,
          1.369,
          -0.604,
          -1.081 + 1.432 * swell(t, 0.481, 1.689, 0.492, 0.527),
          -0.134,
        );
        break;
      case 'frame':
        point(0.181, 0.613 + 0.022 * d, -0.387, 0.052, -0.981, 2.463, -0.151, 0.757);
        break;
      case 'gift': {
        if (active) {
          const i = this.emphasis;
          const forward = swell(t, 1.14, 3.68, 0.749, 0.898) * this.energy;
          const y = i === 5 ? 0.413 : i === 9 ? 0.304 : i === 8 ? 0.456 : 0.398;
          const x = i === 5 ? 0.17 : i === 3 ? 0.137 : i === 6 ? 0.184 : i === 9 ? 0.216 : 0.106;
          const z = i === 5 ? 0.518 : i === 6 ? 0.451 : i === 9 ? 0.446 : 0.435;
          point(
            x - 0.032 * forward,
            y + 0.03 * forward,
            -z - 0.038 * forward,
            Math.PI / 2,
            -incline(i),
            -Math.PI / 2,
            -0.16,
            0.837,
          );
        }
        break;
      }
      case 'chest':
        if (active)
          point(
            0.145,
            role === 'jac' ? 0.399 : 0.326,
            role === 'jac' ? -0.217 : role === 'tock' ? -0.284 : -0.227,
            0.13,
            1.273,
            -1.954,
            0,
            role === 'jac' ? 1.22 : 0.735,
          );
        break;
      case 'dial':
        if (active) point(0.127, 0.284, -0.286, 0.306, 1.514, -2.199, -0.075);
        break;
      case 'tall':
        if (active) point(0.403, 0.918, -0.148, 1.857, 0.145, 1.057, -0.389, 1.67);
        break;
      case 'wrap':
        if (active) point(0.177, 0.437, -0.261, 0.118, 1.32, -1.666, -0.197);
        break;
      case 'knock':
        if (active) point(0.254, 0.416 - v * 0.035, -0.332 - v * 0.079, 1.948 - 0.412 * v, 0.323, 0.039, -0.234);
        break;
      case 'post':
        if (active) point(0.1, 0.237, -0.306, 0.537, 1.286, -2.216);
        break;
      case 'pipe':
        if (active) point(0.251 + 0.048 * v, 0.379 + 0.039 * cos(4.37 * t), -0.46, 1.69, 0.231, 0.81 * v);
        break;
      case 'offer':
        if (active) point(broad + 0.078, 0.358, -0.407, 1.513, 0.185, -1.39);
        break;
      case 'water':
        if (active) point(0.405 + 0.064 * v, 0.211, -0.304, 1.089, -0.368, -0.041);
        break;
      case 'fleet':
        if (active) point(0.221 + 0.155 * v, 0.202, -0.362, 1.048, 0.029, 0.164, -0.108);
        break;
      case 'peak':
        if (active) point(0.248, 0.821, -0.237, 0.114, -0.783, -2.123, -0.188, 2.013);
        break;
      case 'star':
        if (active) point(broad + 0.13, 0.779, -0.282, 2.48, -0.394, 0.299, -0.187, 1.18);
        break;
      case 'wait':
        if (active)
          point(
            big ? 0.329 : broad + 0.053,
            big ? 0.595 : 0.515,
            -(big ? 0.539 : 0.392),
            0.11,
            -1.49,
            2.964,
            -0.341,
            0.901,
          );
        break;
      case 'wings':
        point(0.096, 0.329, -0.245, 0.109, 0.39, -1.842, -0.036);
        break;
      case 'bluff':
        point(broad + 0.163, 0.478, -0.251, 1.936, -0.578, -0.818, -0.327, 1.117);
        break;
      case 'box':
        point(
          0.147 - 0.021 * d,
          0.028 + 0.073 * this.lift - rise,
          -0.246 - 0.052 * this.lift,
          1.247,
          0.478,
          -1.286,
          -0.009,
          1.491,
        );
        break;
      case 'knees':
        if (active) point(0.422, 0.075, -0.356, 0.253, 0.131, -0.202);
        break;
      case 'bowl':
        if (active) point(0.185, 0.239, -0.386, 1.451, 0.233, -1.491);
        break;
      case 'stir':
        if (active)
          point(
            0.179 + 0.091 * sin(5.01 * t),
            0.448,
            -0.357 + 0.058 * cos(5.01 * t),
            0.847,
            0.461,
            -0.132,
            -0.05,
            0.978,
          );
        break;
      case 'waltz':
        if (active) point(0.462 + 0.047 * v, 0.496 + 0.051 * v, -0.312, 1.688, 0.144, -1.211, 0.061, 0.99);
        else point(0.194, 0.288, -0.284, 0.039, 1.189, -1.48);
        break;
      case 'mirror':
        if (active) point(0.318, 0.632, -0.348, 0.137, -1.061 + v * 0.341, -2.854, -0.153);
        break;
      case 'brim':
        if (active) point(0.226, hasHead ? 0.956 : 0.666, -0.169, 0.14, -0.771, -2.611, -0.039, 1.87);
        break;
      case 'collar':
        if (active) point(0.179, 0.599, -0.16, 0.064, -0.886, -2.294, -0.056, 1.55);
        break;
      case 'parcel':
        point(0.216 + 0.038 * v, 0.369, -0.336 + 0.054 * d * v, 1.524, 0.173, -0.303, -0.082);
        break;
      case 'shore':
        if (active) point(0.185, 0.479, -0.415, 2.045, -0.312, -0.23, 0.378, 0.57);
        break;
    }
  }
}
