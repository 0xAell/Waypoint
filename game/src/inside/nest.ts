import * as T from 'three';
import { Robin } from '../millinery/songbirds';
import { Sculpt } from '../passengers/sculpt';
import type { Effect } from '../core/audio';
import { Paint, brass, gold, PI } from './art';
import { shopFloor } from './frontage';

/** An unclaimed bowler on a short stand. The night porter has put it
 * crown down to keep the eggs in. The redbreast wakes on Pip's cue. */
export class HatStand {
  private parent = new T.Bone();
  private bird: Robin;
  private skin: T.SkinnedMesh;
  private up = false;

  constructor(scene: T.Scene) {
    const p = new Paint();
    const b = p.b;
    b.lathe(
      [
        [0.131, 0.002],
        [0.137, 0.018],
        [0.12, 0.028],
        [0.049, 0.046],
        [0.022, 0.08],
        [0.017, 0.28],
        [0.031, 0.325],
        [0.101, 0.354],
        [0.108, 0.374],
      ],
      brass,
      [0, 0, 0],
    );
    b.ball(0.041, gold, [0, 0.125, 0], 1, 8);
    b.lathe(
      [
        [0.013, 0],
        [0.087, 0.021],
        [0.119, 0.049],
        [0.145, 0.152],
        [0.205, 0.182],
        [0.211, 0.19],
        [0.206, 0.198],
        [0.144, 0.173],
        [0.126, 0.156],
        [0.108, 0.071],
      ],
      '#6e3623',
      [0, 0.373, 0],
      undefined,
      19,
    );
    b.cyl(0.146, 0.136, 0.049, '#8b1e28', [0, 0.504, 0], undefined, 19);
    b.box(0.066, 0.039, 0.021, gold, [0, 0.505, 0.145]);
    b.box(0.046, 0.024, 0.023, '#9e3a25', [0, 0.505, 0.146]);
    b.cyl(0.143, 0.129, 0.017, '#482331', [0, 0.546, 0]);
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4,
        r = 0.126 + 0.018 * Math.sin(i);
      b.box(
        0.106,
        0.013,
        0.015,
        ['#ae723d', '#8c502c', '#e6a34b'][i % 3],
        [Math.sin(a) * r, 0.565 + 0.012 * Math.sin(7 * a), Math.cos(a) * r],
        [0.12 * i, a, 0.08 * Math.cos(4 * a)],
      );
    }
    for (const x of [-0.056, -0.018, 0.018, 0.056])
      b.ball(
        0.023,
        '#ffe7a7',
        [x, 0.577 + 0.014 * Math.cos(x * 12), 0.071 - 0.025 * Math.sin(x * 32)],
        [0.893, 1.17, 1],
        8,
      );
    const { plot, bay } = shopFloor(0);
    const group = p.finish();
    group.position.set(plot.x, 0.933, plot.z);
    group.rotation.y = plot.yaw;
    group.translateX(bay - 0.593).translateZ(0.265);
    scene.add(group);
    const sculpt = new Sculpt();
    this.bird = new Robin(sculpt, this.parent, 1);
    this.bird.foot.position.set(0, 0, 0);
    this.parent.position.copy(group.position).y += 0.599;
    this.parent.rotation.y = plot.yaw + PI + 0.684;
    this.parent.scale.setScalar(1.74);
    this.skin = sculpt.bind(scene, { centre: this.parent.position.clone(), radius: 0.429 });
    this.skin.castShadow = false;
    this.skin.name = 'Unclaimed since June';
  }
  listen(
    t: number,
    dt: number,
    reduced: boolean,
    seen: boolean,
    attention: boolean,
    call: boolean,
    fx?: (name: Effect, pitch?: number) => void,
  ) {
    if (!seen) {
      this.bird.quiet();
      this.skin.visible = false;
      this.up = false;
      return;
    }
    this.skin.visible = true;
    if (call) this.bird.sing(0.264);
    if (this.up && !attention) this.bird.quiet();
    this.up = attention;
    this.bird.update(t, dt, attention ? 0.847 : 0, reduced, attention ? fx : undefined);
    this.parent.updateMatrixWorld(true);
  }
}
