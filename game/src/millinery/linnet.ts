import * as T from 'three';
import type { Effect } from '../core/audio';
import { smooth, damp, lerp } from '../core/math';
import { pool } from '../inside/art';
import { rowNine } from '../inside/layout';
import { Reading } from '../passengers/direction';
import { joint, Sculpt, sides } from '../passengers/sculpt';
import { Portrait, face } from '../passengers/portrait';
import { LipSync } from '../passengers/speech';
import { breeches } from '../passengers/sitting';
import { arm, glove, hairstyle, tailor } from './couture';
import { weddingHat } from './cherries';
import { Robin } from './songbirds';

const { PI, sin, cos } = Math;
const lilt = (t: number, at: number, finish: number) =>
  smooth(at - 0.18, at + 0.07, t) * (1 - smooth(finish - 0.12, finish + 0.21, t));
type Fx = (kind: Effect, pitch?: number) => void;

export class Milliner {
  readonly root = new T.Group();
  private legs = joint(this.root);
  private chest = joint(this.legs, 0, 0.695, 0.022);
  private head = joint(this.chest, 0, 0.746, -0.046);
  private cradle = joint(this.legs);
  private hat = joint(this.cradle, 0, 0.681, -0.25);
  private portrait = new Portrait();
  private act = new Reading();
  private voice = new LipSync();
  readonly birds: Robin[];
  readonly mesh: T.SkinnedMesh;
  private seconds = 0;
  private cue = '';
  private active = 0;
  private awake = 0;
  private tilt = 0;
  private nod = 0;
  private show = 0;
  private turn = 0;
  private focus = 0;
  private quiet = -20;
  private listen = -20;
  private lifting = 0;
  private chorus = false;
  private subject = -1;
  private now = 0;
  private sneeze = false;
  mixer?: Parameters<LipSync['match']>[0];

  constructor() {
    const b = new Sculpt();
    b.on(this.legs, () => {
      breeches(b, '#273045', '#523c62', '#612840');
      for (const d of sides) arm(b, d, this.cradle);
    });
    b.on(this.chest, () => tailor(b));
    b.on(this.head, () => {
      face(b, this.head, this.portrait, 'linnet');
      hairstyle(b);
    });
    b.on(this.cradle, () => {
      for (const d of sides) glove(b, d);
    });
    b.on(this.hat, () => weddingHat(b));
    this.birds = [0, 1, 2].map((n) => new Robin(b, this.hat, n));
    this.mesh = b.bind(this.root);
    this.mesh.castShadow = this.mesh.receiveShadow = false;
    this.root.name = 'Miss Linnet and the wedding hat';
    this.root.rotation.y = PI;
    this.root.position.set(rowNine.x + 0.838, 0, rowNine.z);
    pool(this.root, 0, -0.229, 0.677, 0.752, '#261831', 0.85, 0.018);
    this.update(0, 1, false, false);
    this.root.updateMatrixWorld(true);
  }
  // Frame the performer on the open side of the order card. Keep the
  // push-in on the aisle side of the seat back, even on a narrow screen.
  private stacked() {
    return innerWidth <= innerHeight || (innerWidth < 645 && innerHeight > 480);
  }
  private card() {
    return Math.min(0.44, Math.max(236, innerWidth * 0.402) / innerHeight);
  }
  frame(cam: T.Vector3, aim: T.Vector3, aspect: number) {
    const { x, z } = this.root.position,
      close = smooth(0, 0.878, this.focus);
    const stack = this.stacked();
    cam.set(x + lerp(-0.919, -0.408, close), lerp(1.337, 1.319, close), z + lerp(0.494, 0.421, close));
    aim.set(x + lerp(-0.023, -0.006, close), lerp(1.195, 0.956, close), z + lerp(0.201, 0.252, close));
    const h = lerp(1.483, 0.467, close);
    const width = lerp(1.108, 0.548, close);
    const area = stack ? 1 - this.card() - 0.04 : 1;
    const span = Math.max(h / area, width / (aspect * (stack ? 1 : 0.562)));
    return (360 / PI) * Math.atan((span * 0.5) / cam.distanceTo(aim));
  }
  offset(c: T.PerspectiveCamera) {
    const w = c.aspect,
      stack = this.stacked();
    const x = stack ? 0.5 : 0.295,
      y = stack ? 0.49 - 0.5 * this.card() : 0.495;
    c.setViewOffset(w, 1, w * (0.5 - x), 0.5 - y, w, 1);
  }
  speak(key: string) {
    if (key !== 'all') this.rest();
    this.voice.start('linnet', key);
    this.cue = key;
    this.seconds = 0;
    this.sneeze = false;
    if (key !== 'lull') this.quiet = -20;
    if (key === 'bobbin') this.solo(0);
    if (key === 'thimble') this.solo(1);
    if (key === 'velvet') this.solo(2);
    if (key === 'all' && !this.chorus) this.punchCall();
  }
  private rest() {
    this.quiet = this.now;
    this.listen = -20;
    this.chorus = false;
    this.subject = -1;
    for (const chick of this.birds) chick.quiet();
  }
  leave() {
    this.cue = '';
    this.voice.stop();
    this.rest();
  }
  punchCall() {
    // Bobbin always wants the last word. Velvet waits to hear a
    // neighbour first, just as the hat maker promised.
    if (this.chorus && this.now - this.listen < 0.74) return;
    this.voice.stop();
    this.cue = '';
    this.chorus = true;
    this.subject = -1;
    this.listen = this.now;
    this.quiet = -20;
    this.birds[1].sing(0.673);
    this.birds[2].sing(1.19);
    this.birds[0].sing(2.47);
  }
  private solo(n: number) {
    this.listen = this.now;
    this.subject = n;
    if (n !== 2) this.birds[n].sing(n === 1 ? 0.945 : 1.547);
  }
  get whisper() {
    return this.cue;
  }
  update(t: number, dt: number, still: boolean, talking: boolean, fx?: Fx) {
    this.now += dt;
    const tick = this.now;
    this.voice.match(this.mixer);
    this.voice.sample(dt);
    this.seconds = this.voice.active ? (this.mixer?.elapsed('linnet', this.cue) ?? this.seconds + dt) : 0;
    const a = this.act,
      key = this.cue,
      at = this.seconds,
      wave = still ? 0.18 : 1,
      breath = wave * sin(t * 1.71 + 0.533),
      listen = tick - this.listen,
      ending = tick - this.quiet;
    // The tiny sneeze lands just after the word, even if the
    // recording has to wait for its first packet.
    if (key === 'first' && at > 4.624 && !this.sneeze) {
      this.sneeze = true;
      this.birds[2].sing(0.055, true);
    }
    const close = talking ? (key === 'lull' ? 1 - smooth(0.4, 2.167, ending) : 1) : 0;
    const peep = this.chorus ? lilt(listen, 0.812, 4.615) : 0;
    const curious = Math.max(close, 0.831 * peep);
    this.awake = damp(this.awake, curious, curious > 0.51 ? 4.817 : 2.131, dt);
    this.active = damp(this.active, Number(this.voice.active), 12, dt);
    const awake = this.awake,
      voice = this.active;
    const cue = (id: string, x: number, y: number) => (key === id ? lilt(at, x, y) : 0);
    const stage =
      key === 'order'
        ? 0.342 + 0.658 * smooth(1.89, 3.924, at || (!this.voice.active ? 7 : 0))
        : key === 'first' || key === 'aisle'
          ? 1
          : 0;
    const chick = this.subject >= 0 || (this.chorus && listen < 5.27);
    const introducing = chick ? 1 : stage;
    const giggle =
      cue('maker', 3.47, 5.136) + cue('first', 3.513, 5.189) + cue('all', 0.531, 3.495) + cue('fare', 1.26, 4.1);
    const tilt =
      cue('bride', 2.4, 3.957) -
      0.814 * cue('order', 2.097, 4.973) -
      0.52 * cue('velvet', 2.146, 3.868) +
      0.87 * cue('thimble', 1.86, 4.489);
    const bend = Math.max(
      peep,
      stage * (1 - cue('aisle', 2.28, 4.3)),
      chick ? lilt(listen, 0.6, 3.032) : 0,
      cue('hat', 1.746, 3.916),
      cue('maker', 2.932, 4.018),
    );
    this.nod = damp(this.nod, bend, 4.97, dt);
    this.turn = damp(this.turn, this.subject === 1 ? 0.23 : this.subject === 0 ? -0.24 : 0, 6, dt);
    this.tilt = damp(this.tilt, tilt * voice, 6.2, dt);
    this.show = damp(this.show, introducing * awake, 5, dt);
    const framing = Number(talking) * Math.max(peep, introducing * 0.876);
    this.focus = still ? Number(framing > 0.58) : damp(this.focus, framing, 3.323, dt);

    this.lifting = damp(this.lifting, this.show, 4.789, dt);
    const lifted = this.lifting,
      sleep = 1 - awake,
      look = this.nod,
      dream = wave * sleep * (0.34 + 0.66 * cos(1.225 * t) + 0.06 * sin(t * 6));
    this.cradle.position.y = 0.079 * lifted + 0.0031 * breath;
    this.cradle.rotation.z = 0.019 * lifted * wave * sin(3.43 * t);
    this.cradle.rotation.y = 0.015 * lifted;
    this.chest.position.y = 0.695 + 0.004 * breath + 0.009 * awake;
    this.chest.rotation.set(
      -0.083 + 0.055 * awake - 0.023 * look - 0.008 * breath,
      -0.121 * awake,
      0.009 * breath - 0.033 * sleep,
    );
    this.head.scale.setScalar(0.94);
    this.head.rotation.set(
      -0.357 +
        0.361 * awake -
        0.478 * look +
        0.023 * breath +
        0.092 * dream +
        0.029 * voice * sin(7.073 * t) -
        0.028 * this.voice.jaw,
      -0.211 - 0.672 * awake + 0.39 * look + look * this.turn + 0.044 * wave * cos(1.495 * t),
      -0.183 * sleep + 0.147 * this.tilt + 0.084 * dream - 0.06 * look + 0.023 * awake * breath,
      'YXZ',
    );
    a.lids = Math.max(1 - smooth(0.52, 0.873, awake), 0.378 * look + 0.213 * giggle);
    a.gaze = -0.032 * awake + 0.121 * look + 0.012 * breath;
    a.focus = -0.286 * look + 0.057 * awake;
    a.raise = 0.117 * awake + 0.512 * cue('first', 1.925, 2.744) + 0.45 * giggle + 0.32 * peep;
    a.smile = 0.152 * sleep + 0.226 * awake + 0.491 * cue('aisle', 0.07, 4.137) + 0.431 * giggle;
    a.arch = 0.662 * this.tilt + 0.227 * cue('maker', 2.291, 4.026);
    this.portrait.animate(
      t,
      dt,
      47,
      awake,
      this.voice.jaw,
      voice,
      0,
      still,
      this.voice.active ? this.voice : undefined,
      a,
    );
    for (const bird of this.birds) {
      const curious = this.subject === bird.n && listen < 6 ? 1 : 0;
      bird.update(t, dt, Math.max(curious, stage * 0.31), still, fx);
    }
  }
}
