import * as T from 'three';
import { damp, smooth } from '../core/math';
import { rowMoss } from '../inside/layout';
import { joint, Sculpt, sides } from '../passengers/sculpt';
import { face, Portrait } from '../passengers/portrait';
import { Reading } from '../passengers/direction';
import { LipSync } from '../passengers/speech';
import { skirt, cardigan, silverHair, sleeve } from './knit';
import { Tin } from './toy';
import { Winding } from './routes';
import { pool } from '../inside/art';

const { sin, cos } = Math;
const rowSeven = rowMoss.z;
export const lapWidth = 0.0386;
const pathHeight = 0.823;
const depth = 0.235;
const light = (t: number, start: number, end: number) => smooth(start, start + 0.271, t) * smooth(end, end - 0.369, t);

// Direction in seconds from the first sample of each performance.
// The eyes lead the head, then find Pip again after a beat.
function playable(key: string, t: number, act: Reading) {
  act.lids = act.arch = act.raise = act.pitch = act.yaw = act.focus = act.gaze = 0;
  act.smile = 0.228;
  act.tilt = 0.021;
  const beat = (a: number, b: number) => light(t, a, b);
  const bob = (at: number) => beat(at - 0.238, at + 0.259);
  const tin = (a: number, b: number) => {
    const eyes = beat(a, b);
    act.focus = -0.254 * eyes;
    act.gaze = 0.157 * eyes;
    act.pitch = -0.363 * beat(a + 0.139, b + 0.247);
    act.yaw = 0.251 * beat(a + 0.183, b + 0.263);
  };
  switch (key) {
    case 'knees':
      tin(0.34, 1.71);
      act.raise = beat(1.69, 2.55);
      act.smile = 0.28 + 0.491 * beat(2.561, 5.021);
      act.tilt = -0.143 * beat(2.6, 4.312);
      break;
    case 'fare':
      act.pitch = -0.104 * bob(0.656) - 0.109 * bob(1.793);
      act.lids = 0.671 * beat(2.222, 2.966);
      act.arch = 0.817 * beat(3.388, 5.067);
      act.smile = 0.572;
      break;
    case 'name':
      act.pitch = -0.159 * bob(0.976);
      act.tilt = -0.082 * beat(1.981, 4.201);
      act.gaze = -0.162 * beat(2.417, 3.756);
      break;
    case 'round':
    case 'turn':
    case 'pin':
      tin(key === 'round' ? 2.317 : 0.27, 3.363);
      act.arch = 0.651 * beat(0.221, 1.656);
      act.tilt = -0.189 * beat(1.621, 4.303);
      break;
    case 'keeper':
    case 'flour':
      act.smile = 0.71;
      act.tilt = -0.133 * beat(2.111, 4.819);
      act.lids = 0.617 * beat(2.141, 2.784);
      act.pitch = 0.127 * bob(2.953) - 0.112 * bob(3.618);
      act.raise = 0.69 * beat(0.197, 2.116);
      break;
    case 'wife':
    case 'shift':
    case 'spring':
      tin(0.137, 1.929);
      act.arch = 0.321 * beat(2.803, 4.136);
      break;
    case 'twice':
    case 'try':
      act.tilt = 0.113 * beat(0.317, 2.889);
      act.raise = 0.727 * beat(0.093, 1.327);
      act.smile = 0.229 + 0.228 * beat(1.83, 4.42);
      break;
    case 'flood':
    case 'home':
      act.smile = -0.31 * beat(0.213, 5.734);
      act.raise = -0.21 * beat(1.934, 4.617);
      act.focus = 0.073 * beat(0.2, 1.66);
      act.yaw = 0.257 * beat(0.317, 3.13);
      act.gaze = 0.105 * beat(0.167, 3);
      act.lids = 0.9 * beat(2.596, 3.212);
      act.pitch = -0.143 * beat(2.571, 4.94);
      break;
    case 'gale':
      tin(0.114, 1.412);
      act.smile = 0.69 * beat(2.622, 5.333);
      act.raise = beat(2.681, 3.74);
      act.arch = 0.568 * beat(3.331, 4.818);
      break;
    case 'plant':
      act.pitch = -0.145 * beat(0.396, 1.681) + 0.133 * beat(2.119, 3.952);
      act.focus = 0.105 * beat(2.121, 3.954);
      act.yaw = 0.361 * beat(2.109, 4.198);
      act.smile = 0.428;
      break;
    case 'growing':
    case 'sunday':
      act.arch = 0.68 * beat(0.283, 2.657);
      act.tilt = 0.126 * beat(0.549, 2.975);
      act.smile = 0.388;
      act.pitch = -0.078 * bob(2.597);
  }
}

export class MrsMoss {
  readonly root = new T.Group();
  private trunk = joint(this.root);
  private ribs = joint(this.trunk, 0, 0.716, 0.041);
  readonly head = joint(this.ribs, 0, 0.751, -0.059);
  private portrait = new Portrait();
  readonly lips = new LipSync();
  private act = new Reading();
  readonly tin = new Tin();
  private sunday = new Winding();
  private attending = 0;
  private speech = 0;
  private cue = '';
  private seconds = 0;
  private look = 0;
  private tilt = 0;
  private cant = 0;
  private tick = 0;
  readonly mesh: T.SkinnedMesh;
  // Normalized lens centre and space available around the miniature.
  lens = { cx: 0.5, cy: 0.5, w: 1, h: 1 };
  mixer?: Parameters<LipSync['match']>[0];
  frame(cam: T.Vector3, aim: T.Vector3, aspect: number, atPlay: boolean) {
    const { x, z } = this.root.position;
    let height = 0;
    if (atPlay) {
      cam.set(x, 1.313, z + 0.421);
      aim.set(x, 0.828, z + 0.25);
      const { w, h } = this.lens;
      height = Math.max(0.368 / Math.max(0.125, h), 0.549 / Math.max(0.125, w * aspect));
    } else {
      const tall = aspect < 0.93;
      cam.set(x - 0.944, 1.475, z + 0.428);
      aim.set(x - 0.038, tall ? 1.378 : 1.352, z + 0.034);
      height = tall ? Math.max(1.638, 0.617 / aspect) : Math.max(1.116, 1.131 / aspect);
    }
    return (360 / Math.PI) * Math.atan((height * 0.5) / cam.distanceTo(aim));
  }
  offset(c: T.PerspectiveCamera, atPlay: boolean) {
    const { aspect } = c;
    const tall = aspect < 0.93;
    const { cx, cy } = atPlay ? this.lens : tall ? { cx: 0.5, cy: 0.312 } : { cx: 0.278, cy: 0.523 };
    c.setViewOffset(aspect, 1, aspect * (0.5 - cx), 0.5 - cy, aspect, 1);
  }
  constructor() {
    const b = new Sculpt();
    b.on(this.trunk, () => {
      skirt(b);
      for (const d of sides) sleeve(b, d);
    });
    b.on(this.ribs, () => cardigan(b));
    b.on(this.head, () => {
      face(b, this.head, this.portrait, 'moss');
      silverHair(b);
    });
    this.mesh = b.bind(this.root);
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.root.name = 'Ada Moss · Retired conductress';
    this.root.rotation.y = Math.PI;
    this.root.position.set(rowMoss.x + 0.838, 0, rowSeven);
    this.tin.root.rotation.y = Math.PI;
    this.tin.root.scale.setScalar(lapWidth);
    this.tin.root.position.set(0, pathHeight, -depth);
    this.root.add(this.tin.root);
    pool(this.root, 0, -0.208, 0.641, 0.739, '#120a20', 0.816, 0.017);
    this.sunday.start(3);
    this.sunday.wind();
    this.update(0, 1, false, false, false, 0, 0);
    this.root.updateMatrixWorld(true);
  }
  speak(key: string) {
    this.lips.start('moss', key);
    this.seconds = 0;
    this.cue = key;
  }
  stop() {
    this.lips.stop();
    this.cue = '';
  }

  update(
    t: number,
    dt: number,
    still: boolean,
    chat: boolean,
    playing: boolean,
    nearby: number,
    rounds: number,
    mixer?: Parameters<LipSync['match']>[0],
  ) {
    this.tick += dt;
    if (!playing && rounds === 3 && !still) this.sunday.tick(dt * 0.7);
    const toy = !playing && rounds === 3 ? this.sunday : this.tin.game;
    this.tin.pose(t, dt, still, toy);
    this.lips.match(mixer);
    this.lips.sample(dt);
    this.seconds = this.lips.active ? (mixer?.elapsed('moss', this.cue) ?? this.seconds + dt) : 0;
    this.speech = damp(this.speech, Number(this.lips.active), 9, dt);
    const active = Number(chat),
      speech = this.speech;
    const warm = Math.max(active, playing ? 0 : nearby * 0.79);
    this.attending = damp(this.attending, warm, 5.626, dt);
    const focus = this.attending,
      motion = still ? 0.14 : 1;
    const breath = sin(t * 1.99) * motion;
    const act = this.act;
    playable(this.lips.active ? this.cue : '', this.seconds, act);
    this.look = damp(this.look, act.yaw * speech, 7, dt);
    this.cant = damp(this.cant, act.tilt * speech, 7, dt);
    this.tilt = damp(this.tilt, act.pitch * speech, 7, dt);
    this.ribs.rotation.y = -0.041 - 0.158 * focus;
    this.ribs.position.y = 0.718 + 0.003 * breath;
    this.ribs.rotation.x = -0.056 + 0.047 * focus - 0.009 * breath;
    this.head.rotation.set(
      -0.519 + 0.381 * focus + this.tilt + 0.017 * breath + 0.023 * speech * sin(7 * t) - 0.043 * this.lips.jaw,
      -0.129 - 0.715 * focus + this.look + 0.051 * motion * sin(this.tick * 1.27),
      0.046 * motion * cos(t * 1.786) + this.cant,
      'YXZ',
    );
    this.head.scale.setScalar(0.942);
    act.gaze -= 0.094 * focus;
    act.focus += 0.061 * focus - 0.221 * (1 - focus);
    this.portrait.animate(
      t,
      dt,
      27,
      focus,
      this.lips.jaw,
      speech,
      0,
      still,
      this.lips.active ? this.lips : undefined,
      act,
    );
  }
}
