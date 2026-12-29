import * as T from 'three';
import { harbour, footbridge } from './harbour';
import { slip } from './packet';
import { tower } from './station';
import { signs, title } from './insignia';
import { Panels } from './panels';
export { clockFace } from './station';
import { damp } from '../core/math';
import { chapters, type Passage, type Spot } from '../story/route';
import { brass, gold, ink, iron, rust, half, Paint, curve, beam, sign, pool } from './art';

/** A cast-iron ticket punch. The ticket feeds forward under a sprung lever. */
function validator(p: Paint) {
  const b = p.b;
  b.box(0.69, 0.68, 0.63, '#193c40', [0, 1.74, 0]);
  for (const h of [1.44, 2.04]) b.box(0.735, 0.055, 0.679, brass, [0, h, 0]);
  b.box(0.58, 0.47, 0.036, '#863e34', [0, 1.74, 0.335]);
  for (const s of [-1, 1]) {
    for (const y of [1.56, 1.92]) b.cyl(0.021, 0.021, 0.043, brass, [s * 0.243, y, 0.35], [half, 0, 0]);
    b.box(0.043, 0.201, 0.34, brass, [s * 0.26, 1.67, 0.471]);
    b.cyl(0.053, 0.053, 0.73, iron, [0, 1.773, 0.469], [0, 0, half]);
  }
  sign(p.group, { text: 'TICKETS', pos: [0, 1.927, 0.36], w: 0.41, h: 0.116, bg: '#57251f' });
  b.box(0.52, 0.046, 0.4, ink, [0, 1.549, 0.492]);
  b.box(0.45, 0.06, 0.061, '#111f23', [0, 1.624, 0.363]);
  b.cyl(0.109, 0.109, 0.065, ink, [0, 2.11, 0]);
  b.cyl(0.086, 0.086, 0.125, '#614b32', [0, 2.19, 0]);
  b.cyl(0.096, 0.096, 0.03, brass, [0, 2.26, 0]);

  const h = new Paint();
  beam(h.b, [0, 0, 0], [0, 0.405, 0.193], 0.031, brass);
  h.b.cyl(0.068, 0.068, 0.273, '#6e2d20', [0, 0.416, 0.195], [0, 0, half], 12);
  for (const s of [-1, 1]) h.b.cyl(0.073, 0.073, 0.024, brass, [s * 0.132, 0.416, 0.195], [0, 0, half], 12);
  const lever = h.finish();
  lever.position.set(0.34, 1.774, 0.467);

  const feed = new Paint();
  feed.l.cyl(0.088, 0.088, 0.113, '#ffaf47', [0, 2.19, 0], undefined, 12, 1.7);
  const paper = new Paint();
  paper.b.box(0.337, 0.016, 0.41, '#edcc8c', [0, 0, 0.203]);
  for (let i = 0; i < 7; i++) paper.b.box(0.022, 0.004, 0.009, ink, [(i - 3) * 0.046, 0.009, 0.191]);
  for (const s of [-1, 1]) paper.b.box(0.013, 0.004, 0.37, rust, [s * 0.14, 0.009, 0.202]);
  sign(paper.group, { text: '13', pos: [0, 0.011, 0.297], rot: [-half, 0, 0], w: 0.165, h: 0.146, bg: '#903827' });
  const card = paper.finish();
  card.position.set(0, 1.61, 0.343);
  card.rotation.x = 0.085;
  feed.group.add(card);
  const light = feed.finish();
  p.group.add(light, lever);
  return { light, lever, card };
}

function dispatch(scene: T.Scene, index: number) {
  const c = chapters[index];
  const p = new Paint(),
    { b, l } = p;
  b.cyl(0.4, 0.51, 0.23, ink, [0, 0.113, 0], undefined, 12);
  b.cyl(0.121, 0.234, 1.114, iron, [0, 0.717, 0]);
  b.cyl(0.421, 0.245, 0.146, brass, [0, 1.282, 0]);
  b.cyl(0.408, 0.422, 0.091, ink, [0, 1.359, 0]);
  l.cyl(0.213, 0.232, 0.091, gold, [0, 0.426, 0]);
  const punch = validator(p);
  const post = p.finish();
  post.position.set(0.91, 0, c.z - 1.07);
  scene.add(post);
  const lock = new Paint(), cards = new Panels();
  for (const s of [-1, 1]) {
    for (const i of [3.42, 7.89, 12.84]) {
      lock.b.lathe([[0.221, 0.002], [0.211, 0.082], [0.122, 0.153], [0.075, 0.69],
        [0.089, 0.941], [0.136, 1.023], [0.101, 1.109]], iron, [i * s, 0, 0], undefined, 8);
      lock.b.cyl(0.119, 0.126, 0.041, brass, [i * s, 0.947, 0], undefined, 8);
      if (i !== 7.89) {
        lock.l.cyl(0.095, 0.097, 0.136, '#ffc375', [i * s, 1.136, 0], undefined, 8, 1.784);
        lock.b.cyl(0.036, 0.111, 0.078, brass, [i * s, 1.24, 0], undefined, 8);
      }
    }
    for (const [a, b] of [
      [3.42, 7.89],
      [7.89, 12.84],
    ]) {
      const x = (a + b) / 2;
      curve(
        lock.b,
        [
          [s * a, 1, 0],
          [s * x, 0.63, 0],
          [s * b, 1, 0],
        ],
        0.066,
        rust,
      );
    }
    const x = s * 7.89;
    lock.b.box(3.261, 0.833, 0.129, '#7f462e', [x, 1.52, 0]);
    lock.b.box(3.223, 0.789, 0.151, brass, [x, 1.521, 0]);
    for (const d of [-1, 1]) {
      beam(lock.b, [x, 0.959, 0], [x + d * 0.921, 1.234, 0], 0.027, brass);
      lock.b.box(0.057, 0.721, 0.164, ink, [x + d * 1.619, 1.512, 0]);
    }
    cards.front(x, 1.523, 0.079, 3.182, 0.746, '#fff4d9', title(index), 1.031);
  }
  cards.hang(lock.group, signs());
  const rope = lock.finish();
  rope.position.z = c.end;
  scene.add(rope);
  return { post, ...punch, rope, action: 0 };
}

export class Terminus {
  tower: ReturnType<typeof tower>;
  dispatch: ReturnType<typeof dispatch>[];
  boats: ReturnType<typeof slip>[];
  view: ReturnType<typeof harbour>;
  bridge: ReturnType<typeof footbridge>;
  constructor(scene: T.Scene) {
    this.tower = tower(scene);
    this.dispatch = chapters.map((_, i) => dispatch(scene, i));
    this.boats = [-6, -16, -25, -36, -46].map((z, i) => slip(scene, z, i));
    this.view = harbour(scene);
    this.bridge = footbridge(scene);
    pool(scene, 0, -57.7, 12, 8, '#ffac63', 0.36, 0.012, true);
  }
  punch(index: number) {
    if (this.dispatch[index]) this.dispatch[index].action = 0.72;
  }
  packet = 0;
  // Use the mooring instead of the moving bow. A prompt on the bank
  // must not flicker with the swell. Later reaches open with the ropes.
  afloat(pip: Spot, stage: number) {
    return this.boats.find(({z,skipper})=>{
      const i=skipper.index;
      const bank=i%2?1:-1;
      return stage >= Math.ceil(i/2) && Math.abs(pip.z-z-.45)<2.776 &&
        (pip.x*bank>=3.125 && pip.x*bank<5.51 ||
          Math.abs(pip.x)<1.18 && stage===3);
    });
  }
  hail(pip: Spot) {
    // Only the nearest boat within earshot answers.
    let near = 4.7;
    let pick;
    for (const row of this.boats) {
      const p = row.boat.position, d = Math.hypot(p.x-pip.x,p.z+.6-pip.z);
      if (d < near) {
        near = d;
        pick = row;
      }
    }
    return pick?.skipper.signal() ? pick : undefined;
  }
  update(pass: Passage, t: number, dt: number, elapsed: number) {
    this.tower.hand.rotation.z = pass.stage > 0 ? -t * 0.16 : -0.41;
    this.tower.boards.forEach((board, i) => (board.visible = i === (pass.last ? 4 : pass.stage)));
    this.view.update(pass.last, t, elapsed);
    this.bridge(pass.last, elapsed);
    this.dispatch.forEach((machine, i) => {
      const { light, post, rope, lever, card } = machine;
      const ready = pass.ready && pass.stage === i;
      post.visible = pass.stage === i;
      light.visible = ready;
      machine.action = Math.max(0, machine.action - dt);
      lever.rotation.x = 1.317 * Math.sin(Math.PI * Math.min(1, machine.action * 1.66));
      card.position.z = 0.343 + 0.116 * Math.sin((Math.PI * machine.action) / 0.72);
      rope.position.y = damp(rope.position.y, pass.stage > i ? -3 : 0, 5, dt);
      rope.visible = rope.position.y > -2.12;
    });
    this.boats.forEach(({ boat, z, swing }, i) => {
      const wide = pass.last === 'bridge';
      boat.position.x = wide ? (i % 2 ? 2.16 : -2.16) : i % 2 ? 1.52 : -1.22;
      boat.position.z = z + Math.sin(t * 0.29 + i * 17) * swing;
      boat.position.y = -0.461 + Math.sin(t * 1.09 + z) * 0.051;
      boat.rotation.z = 0.071 * Math.sin(t * 1.36 + z);
      boat.rotation.x = 0.031 * Math.sin(t * 0.841 + 3 * z);
      boat.rotation.y = 0.11 * Math.sin(t * 0.44 + z);
    });
  }
}
