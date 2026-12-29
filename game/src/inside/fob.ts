import * as T from 'three';
import { Paint, half, beam } from './art';

const dark = '#162d36',
  blue = '#286775',
  patina = '#81432a',
  bezel = '#db9240',
  gold = '#ffe3a0',
  face = '#fff1c4',
  ruby = '#af2822';

/**
 * Nell sets her watch to the 11.13 night service. Pin it to the brass
 * stud on the satchel. The crown hangs inside the cuff of the short
 * chain, clear of the buckle even at the extremes of the stride.
 */
export function pocketWatch(bag: T.Object3D) {
  const root = new T.Group();
  root.name = 'Nell’s watch';
  bag.add(root);
  root.position.set(0.116, 0.024, 0.093);
  const dial = new Paint(),
    { b } = dial;
  const disk = (r: number, depth: number, z: number, colour: string) => {
    b.cyl(r, r, depth, colour, [0, 0, z], [half, 0, 0], 36);
  };
  disk(0.041, 0.014, -0.002, patina);
  disk(0.042, 0.009, 0.002, bezel);
  disk(0.039, 0.002, 0.007, dark);
  disk(0.033, 0.002, 0.0087, face);
  b.torus(0.039, 0.0028, gold, [0, 0, 0.007]);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const x = Math.sin(a),
      y = Math.cos(a);
    if (i === 0) {
      for (const s of [-1, 1]) {
        beam(b, [.006*s,.03,.0106], [.003*s,.024,.0106], .0012, dark);
        beam(b, [.003*s,.024,.0106], [0,.028,.0106], .0012, bezel);
      }
      b.ball(.0018, ruby, [0,.028,.0113], 1, 7);
    } else {
      const major = i % 3 === 0;
      b.box(
        major ? 0.0036 : 0.002,
        major ? 0.009 : 0.005,
        0.0014,
        major ? ruby : dark,
        [0.027 * x, 0.027 * y, 0.0105],
        [0, 0, -a],
      );
    }
    b.ball(0.0014, gold, [0.035 * x, 0.035 * y, 0.0094], 1, 5);
  }
  b.cyl(0.005, 0.003, 0.008, bezel, [0, 0.044, 0], undefined, 10);
  b.cyl(0.006, 0.006, 0.004, gold, [0, 0.049, 0], undefined, 10);
  b.torus(0.008, 0.0019, bezel, [0, 0.057, 0]);
  // The chain runs across the flap, then through the crown.
  beam(b, [0, 0.061, -0.001], [0.019, 0.07, 0], 0.0019, patina);
  beam(b, [0.019, 0.07, 0], [0.031, 0.071, 0], 0.0019, patina);
  for (let n = 0; n < 5; n++)
    b.ball(0.0039, n % 2 ? bezel : gold, [0.001 + n * 0.0075, 0.063 + 0.008 * Math.sin(n * 0.39), 0], 1, 7);
  dial.group.position.set(-0.031, -0.071, 0);
  root.add(dial.finish());
  const needle = (length: number, width: number, depth: number, colour: string) => {
    const hand = new Paint();
    hand.b.box(width, length + 0.006, 0.0014, colour, [0, length * 0.5 - 0.003, depth]);
    hand.b.ball(width * 0.64, colour, [0, length * 0.7, depth], 1, 6);
    dial.group.add(hand.finish());
    return hand.group;
  };
  const hour = needle(0.017, 0.0048, 0.012, blue);
  const minute = needle(0.025, 0.0034, 0.014, dark);
  const second = needle(0.029, 0.0018, 0.016, ruby);
  return {
    root,
    wind(t: number, sway: number, reduced: boolean) {
      if (!root.visible) return;
      root.rotation.z = reduced ? 0 : Math.sin(3 * t) * 0.012 + 0.13 * Math.tanh(sway);
      const elapsed = reduced ? 0 : t;
      hour.rotation.z = (-Math.PI * (11 + 13 / 60 + elapsed / 3600)) / 6;
      minute.rotation.z = (-Math.PI * (13 + elapsed / 60)) / 30;
      second.rotation.z = (-Math.PI * (Math.floor(elapsed) + 36)) / 30;
    },
  };
}
