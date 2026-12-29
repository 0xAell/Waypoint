import type { Point, Sculpt } from '../passengers/sculpt';

export type Detail = 0 | 1 | 2;
const { cos, sin, PI } = Math;

export function box(b: Sculpt, colour: string, [x,y,z]: Point, [w,h,d]: Point) {
  b.loft(colour, [
    [-h/2,0,0],[-h/2,w,d,0,0,.71],[h/2,w,d],[h/2,0,0],
  ], 4, (p, a, j) => {
    const corner = j === 1 || j === 2 ? .5 : 0;
    p[0] = x + w * corner * Math.sign(sin(a+PI/4));
    p[1] += y;
    p[2] = z - d * corner * Math.sign(cos(a+PI/4));
  });
}

/** A short sweep with smooth colour across its width. */
export function welt(b: Sculpt, c: string, from: Point, to: Point, r: number, segments = 4) {
  b.stroke(c, [[...from,r],[...to,r]], 1, segments);
}
