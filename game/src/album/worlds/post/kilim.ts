import { paintWaypoint } from '../../../bus/waypoint';
import { Rng } from '../../../core/math';
import { tau, type World } from '../world';
import { weave } from './grounds';
import { printAt } from './lettering';
import { postPin } from './paint';

type Cloth = CanvasRenderingContext2D;
const wine = '#521e29',
  lake = '#163536',
  lichen = '#586552',
  ochre = '#b27742',
  linen = '#dca267';
function lozenge(c: Cloth, x: number, y: number, w: number, h: number, ink: string) {
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(x - w, y);
  c.lineTo(x, y - h);
  c.lineTo(x + w, y);
  c.lineTo(x, y + h);
  c.fill();
}

function medallion(c: Cloth, x: number, size: number, seal = false) {
  c.save();
  c.translate(x, 256);
  c.scale(size, size);
  for (let i = 0; i < 8; i++) {
    c.rotate(tau / 8);
    lozenge(c, 0, 98, 49, 65, ochre);
    lozenge(c, 0, 98, 45, 59, lake);
    lozenge(c, 0, 125, 14, 19, lichen);
    lozenge(c, 0, 129, 6, 9, linen);
    lozenge(c, 0, 84, 27, 44, ochre);
    lozenge(c, 0, 84, 20, 34, wine);
    lozenge(c, 0, 91, 14, 19, linen);
    lozenge(c, 0, 91, 9, 13, ochre);
  }
  for (const [a, b, tint] of [
    [73, 57, ochre],
    [69, 53, lake],
    [57, 52, linen],
    [55, 49, wine],
  ] as const) {
    c.beginPath();
    c.fillStyle = tint;
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? a : b;
      c.lineTo(r * Math.cos((tau * i) / 16), r * Math.sin((tau * i) / 16));
    }
    c.fill();
  }
  if (seal) paintWaypoint(c, -46, -29, 92);
  else
    for (let i = 0; i < 4; i++) {
      c.rotate(tau / 4);
      lozenge(c, 0, 21, 14, 24, ochre);
      lozenge(c, 0, 19, 7, 16, linen);
    }
  c.restore();
}

function hem(c: Cloth, w: number, h: number) {
  for (let i = 0; i < 2; i++) {
    const pitch = i ? 54 : 56;
    const side = i ? 431 : 945;
    for (let t = 0; t <= side; t += pitch) {
      const x = t + 38;
      lozenge(c, x, 37, 18, 16, ochre);
      lozenge(c, x, 37, 14, 12, lake);
      lozenge(c, x, 37, 7, 8, linen);
      if (t + pitch > side) continue;
      lozenge(c, x + pitch * 0.5, 37, 7, 5, lichen);
      for (const y of [25, 49]) lozenge(c, x + pitch * 0.5, y, 13, 4, ochre);
    }
    c.translate(w, 0);
    c.rotate(tau / 4);
    [w, h] = [h, w];
  }
}
function design(c: Cloth, w: number, h: number) {
  c.fillStyle = '#852f36';
  c.fillRect(0, 0, w, h);
  for (let i = -1; i < 17; i++)
    for (let j = 0; j < 9; j++) {
      const x = (i + 0.5 * (j % 2)) * 64,
        y = j * 64;
      for (const side of [-1, 1]) {
        lozenge(c, x, y + side * 12, 9, 12, '#682731');
        lozenge(c, x + side * 12, y, 12, 9, '#ab4d41');
      }
      lozenge(c, x, y, 5, 7, ochre);
    }
  for (const [gap, tint, span] of [
    [5, wine, 10],
    [10, ochre, 4],
    [16, wine, 5],
    [37, lake, 39],
    [57, linen, 3],
    [64, wine, 9],
    [65, ochre, 2],
    [73, '#c16241', 3],
  ] as const) {
    c.strokeStyle = tint;
    c.lineWidth = span;
    c.strokeRect(gap, gap, w - gap * 2, h - gap * 2);
  }
  c.save();
  hem(c, w, h);
  hem(c, w, h);
  c.restore();
  for (const x of [224, 800]) medallion(c, x, 0.799);
  medallion(c, 512, 1.04, true);
  for (const x of [337, 687]) {
    for (const y of [139, 373]) {
      lozenge(c, x, y, 39, 56, wine);
      lozenge(c, x, y, 32, 47, ochre);
      lozenge(c, x, y, 26, 41, lake);
      lozenge(c, x, y, 19, 24, linen);
      lozenge(c, x, y, 14, 18, lichen);
    }
  }
  // Pools of light from the two porcelain drops above the hall.
  const light = c.createLinearGradient(0, 0, w, 0);
  for (const [t, ink] of [
    [0, '#37122252'],
    [0.13, '#f199603d'],
    [0.51, '#24112566'],
    [0.87, '#fdad682e'],
    [1, '#34182768'],
  ] as const)
    light.addColorStop(t, ink);
  c.fillStyle = light;
  c.fillRect(0, 0, w, h);
  const r = new Rng(516);
  for (let i = 0; i < w; i++) {
    c.fillStyle = r.chance(0.5) ? '#140c181e' : '#cf955712';
    c.fillRect(i, 0, 1, h);
  }
  for (let j = 0; j < h; j += 2) {
    c.fillStyle = r.chance(0.31) ? '#220e1881' : '#21081644';
    c.fillRect(0, j, w, 1);
  }
}

export function kilim(w: World) {
  printAt(
    w,
    'eight-point weave',
    postPin(weave.x, 0.009, weave.z),
    weave.width,
    weave.length,
    [1024, 512],
    design,
    27,
    true,
  );
}
