import * as T from 'three';
import { damp, smooth, clamp } from '../core/math';
import { rowFinch } from '../inside/layout';
import { joint, Sculpt, sides } from '../passengers/sculpt';
import { face, Portrait } from '../passengers/portrait';
import { Reading } from '../passengers/direction';
import { LipSync } from '../passengers/speech';
import { pool } from '../inside/art';
import { breeches } from '../passengers/sitting';
import { complexion, cuff, grip, temples, topcoat, upper } from './herringbone';
import { Newsprint } from './broadsheet';

const { sin, abs, PI } = Math;
const pulse = (t: number, a: number, b: number) => smooth(a - 0.097, a + 0.118, t) * smooth(b + 0.261, b - 0.033, t);

export class Finch {
  readonly root = new T.Group();
  private trunk = joint(this.root);
  private ribs = joint(this.trunk, 0, 0.714, 0.001);
  private head = joint(this.ribs, 0, 0.764, -0.051);
  private elbow = joint(this.trunk, 0, 0.873, -0.05);
  private wrist = joint(this.elbow, 0, 0.155, -0.164);
  private hands = joint(this.wrist, 0, -0.155, 0.164);
  readonly paper = new Newsprint(this.hands);
  private portrait = new Portrait();
  private act = new Reading();
  private lips = new LipSync();
  private cue = '';
  private running = 0;
  private look = 0;
  private speech = 0;
  private shake = 0;
  private lift = 0;
  private punchCallAt = -10;
  private rustle = -10;
  readonly mesh: T.SkinnedMesh;
  mixer?: Parameters<LipSync['match']>[0];
  edition = 0;
  // In a close shot, move him toward the free part of the viewport.
  frame(c: T.PerspectiveCamera, cam: T.Vector3, aim: T.Vector3) {
    const { x, z } = this.root.position;
    const tall = c.aspect <= 1 || (innerWidth <= 670 && innerHeight > 470);
    cam.set(x + 0.817, 1.481, z + 0.486);
    aim.set(x + 0.032, tall ? 1.512 : 1.413, z + 0.034);
    const h = tall ? Math.max(2.57, 1.23 / c.aspect) : Math.max(1.017, 0.773 / c.aspect);
    return (360 / PI) * Math.atan((h * 0.5) / cam.distanceTo(aim));
  }
  offset(c: T.PerspectiveCamera) {
    const { aspect } = c;
    const tall = aspect <= 1 || (innerWidth <= 670 && innerHeight > 470);
    const cx = tall ? 0.251 : 0.239,
      cy = tall ? 0.201 : 0.476;
    c.setViewOffset(aspect, 1, aspect * (0.5 - cx), 0.5 - cy, aspect, 1);
  }
  constructor() {
    const b = new Sculpt();
    b.on(this.trunk, () => {
      breeches(b);
      for (const d of sides) upper(b, d);
    });
    b.on(this.ribs, () => topcoat(b));
    b.on(this.head, () => {
      face(b, this.head, this.portrait, 'local', complexion);
      temples(b);
    });
    b.on(this.elbow, () => {
      for (const d of sides) cuff(b, d);
    });
    b.on(this.hands, () => {
      for (const d of sides) grip(b, d);
    });
    this.mesh = b.bind(this.root);
    this.mesh.castShadow = this.mesh.receiveShadow = false;
    this.root.name = 'Mr Finch · Night editor';
    this.root.rotation.y = PI;
    this.root.position.set(rowFinch.x - 0.838, 0, rowFinch.z);
    pool(this.root, 0, -0.231, 0.674, 0.751, '#130921', 0.785, 0.018);
    this.update(0, 1, false, false, 0, 8);
    this.root.updateMatrixWorld(true);
  }
  speak(key: string) {
    this.lips.start('finch', key);
    this.cue = key;
    this.running = 0;
  }
  stop() {
    this.lips.stop();
    this.cue = '';
  }
  rustleAt(t: number) {
    this.rustle = t;
  }
  punchCall(t: number) {
    this.punchCallAt = t;
  }
  update(t: number, dt: number, still: boolean, reading: boolean, n: number, dz: number) {
    this.lips.match(this.mixer);
    this.lips.sample(dt);
    this.running = this.lips.active ? (this.mixer?.elapsed('finch', this.cue) ?? this.running + dt) : 0;
    const w = this.running,
      a = this.act;
    const near = smooth(1.786, 0.476, abs(dz));
    const punchCall = t - this.punchCallAt,
      startled = pulse(punchCall, 0.147, 1.731);
    const survey = (1 - smooth(0.34, 1.12, Math.abs(((t + 4) % 14) - 7))) * 0.73;
    const attention = reading ? 1 : Math.max(startled, survey * 0.32, 0.51 * near);
    this.look = damp(this.look, attention, 7, dt);
    this.speech = damp(this.speech, Number(this.lips.active), 11, dt);
    const focus = this.look,
      speak = this.speech,
      motion = still ? 0.09 : 1,
      breathe = motion * sin(t * 1.865);
    const blink = pulse(punchCall, 0.042, 0.215);
    const draw = motion * (0.36 * sin(t * 1.173) + 0.26 * sin(t * 2.19));
    const line = (t % 6.26) * 1.437;
    const scan = 0.5 - (line % 1);
    const drop = reading ? 1 : Math.max(0.57 * startled, 0.239 * near);
    const rustle = t - this.rustle;
    const shuffle = (1 - smooth(0.044, 0.572, rustle)) * sin(21 * rustle);
    const leaf = pulse(t % 6.26, 5.86, 6.01);
    const lookBack =
      speak *
      (this.cue === 'copy'
        ? pulse(w, 1.6, 3.16)
        : this.cue === 'extra'
          ? pulse(w, 1.15, 2.18)
          : this.cue === 'rules'
            ? pulse(w, 0.222, 1.928)
            : 0.315 * pulse(w, 1.45, 1.69));
    const glee = Number(['extra', 'lovely', 'school', 'lunch', 'copy'].includes(this.cue));
    const eyebrow = glee ? pulse(w, 0.096, 0.716) : pulse(w, 1.3, 1.537);
    this.lift = damp(this.lift, drop, 10, dt);
    this.shake = damp(this.shake, lookBack, 8, dt);
    this.elbow.rotation.x =
      0.065 -
      0.811 * this.lift +
      (0.017 * draw + 0.089 * blink + 0.027 * sin(t * 8.7) * leaf + 0.062 * shuffle) * motion +
      0.057 * this.shake;
    // As the elbows drop, open both wrists so the top edge stays
    // between the cast iron grab rail and the tip of his nose.
    this.wrist.rotation.x = 0.056 + 0.161 * this.lift - this.elbow.rotation.x + 0.012 * shuffle * motion;
    this.ribs.position.y = 0.714 + 0.004 * breathe;
    this.ribs.rotation.set(-0.097 + 0.092 * focus - 0.023 * this.shake, 0.128 * focus + 0.031 * draw, 0.012 * breathe);
    this.head.scale.setScalar(0.957);
    const yaw = reading ? 0.745 : 0.747 - clamp(dz, -0.7, 0.74) * 0.54;
    this.head.rotation.set(
      -0.41 +
        0.387 * focus -
        0.294 * this.shake +
        0.021 * breathe +
        0.03 * draw +
        0.049 * blink -
        0.038 * this.lips.jaw -
        0.079 * speak * pulse(w, 0.67, 0.817),
      0.021 + yaw * focus - 0.381 * this.shake + 0.031 * draw + 0.064 * scan * (1 - focus) * motion,
      -0.042 - 0.081 * startled + 0.113 * eyebrow * speak + 0.041 * draw + 0.07 * this.shake,
      'YXZ',
    );
    a.gaze = motion * scan * 0.257 * (1 - focus) + 0.059 * focus - 0.106 * lookBack;
    a.focus = -0.165 * (1 - focus) - lookBack * 0.16 + -0.061 * focus - (0.043 * (line % 9)) / 9;
    a.raise = 0.052 + startled * 0.981 + 0.564 * eyebrow * speak;
    a.arch = 0.872 * eyebrow * speak + startled * 0.229;
    a.smile = -0.046 + 0.283 * focus + 0.462 * glee * speak;
    a.lids = Math.max(blink, 0.726 * leaf * (1 - focus), 0.44 * lookBack);
    this.portrait.animate(
      t,
      dt,
      35,
      focus,
      this.lips.jaw,
      speak,
      0,
      still,
      this.lips.active ? this.lips : undefined,
      a,
    );
    this.paper.pose(t, reading ? this.edition : n, 0.55 + 1.7 * leaf + 5 * abs(shuffle) + 3.1 * blink, still);
  }
}
