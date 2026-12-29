import { type Bone } from 'three';
import { joint, type Sculpt, sides } from '../passengers/sculpt';

// The quay and the pneumatic line use the same gauges in different sizes.
// The control arms and smile remain separate bones so a change of expression
// never distorts the fixed engine enamel or the glass in front of the lamps.
export function instrument(b: Sculpt, head: Bone, dir: -1 | 1, scale: number, y: number, paint: string) {
  const brass = '#de9b4b', glass = '#071b26', light = '#ffc45a', cream = '#ffebc3';
  const panel = (colour: string, z: number, w: number, h: number, depth: number, bevel: number) =>
    b.place([0, y, dir * z * scale], [Math.PI / 2, 0, 0], () =>
      b.box(colour, [0, 0, 0], [w * scale, depth * scale, h * scale], bevel * scale));
  b.on(head, () => {
    b.metal(() => {
      panel(paint, -0.008, 0.36, 0.252, 0.256, 0.055);
      panel(brass, 0.092, 0.328, 0.219, 0.086, 0.041);
      panel(glass, 0.109, 0.299, 0.195, 0.074, 0.036);
      for (const d of sides) {
        const x = scale * d;
        for (let i = -1; i <= 1; i++)
          b.box(glass, [0.179 * x, y + i * 0.029 * scale, -0.02 * dir * scale],
            [0.007 * scale, 0.012 * scale, 0.102 * scale], 0.003 * scale);
        b.bead(cream, [0.154 * x, y, dir * 0.136 * scale], 0.006 * scale, 8);
      }
    });
  });
  const lamps = sides.map((d) => {
    const lamp = joint(head, d * 0.064 * scale, y + 0.014 * scale, dir * 0.147 * scale);
    b.on(lamp, () => b.light(0.89, () => {
      b.stroke(light, [[0, -0.014 * scale, 0, 0.022 * scale], [0, 0.014 * scale, 0, 0.022 * scale]], 1, 11, 0.43);
      for (const k of sides)
        b.bead(light, [0, k * 0.014 * scale, 0], [0.022 * scale, 0.022 * scale, 0.009 * scale], 11);
      b.bead(cream, [-0.006 * scale, 0.021 * scale, dir * 0.008 * scale],
        [0.009 * scale, 0.005 * scale, 0.002 * scale], 8);
    }));
    return lamp;
  });
  const hands = sides.map((d) => {
    const hand = joint(head, d * 0.113 * scale, y - 0.052 * scale, dir * 0.149 * scale);
    b.on(hand, () => {
      b.metal(() => b.rim(brass, [0, 0, 0], 0.013 * scale, 0.013 * scale, 0.002 * scale, 10));
      b.box(light, [0, 0.004 * scale, 0], [0.004 * scale, 0.016 * scale, 0.005 * scale], 0.001);
    });
    return hand;
  });
  const smile = joint(head, 0, y - 0.052 * scale, dir * 0.15 * scale);
  b.on(smile, () =>
    b.light(0.45, () => b.stroke(cream, [
      [-0.04 * scale, 0.005 * scale, 0, 0.004 * scale],
      [0, -0.006 * scale, 0, 0.005 * scale],
      [0.04 * scale, 0.005 * scale, 0, 0.004 * scale],
    ], 8, 6)),
  );
  return { lamps, hands, smile };
}
