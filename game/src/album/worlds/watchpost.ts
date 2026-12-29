import { Euler, Quaternion, Shape, Vector3 } from 'three';
import type { Builder } from '../../core/builder';
import { bezel, courierCase, lampX as eyeX, lampZ as eyeZ } from '../../world/courierCase';
import { lerp, smooth } from '../../core/math';
import { bars, hoop, loft, stem, surface, twig } from './forms';
import { pigment } from './pigment';
import { tau, tilt, up, type Pin, type V, type World } from './world';

const ink = 0x1b1923, iron = 0x33414a, rust = 0x783f24, oak = 0x9f5f38;
const brass = 0xc68743, gilt = 0xffce79, ivory = 0xffedc7, snow = 0xe3f6ff;
const perch = 1.73, neck = 0.61;
const sides = [-1, 1] as const;
const { cos, sin, PI } = Math;

type Finish = { shell: number; trim: number; joint: number };
const sea: Finish = { shell: 0x115260, trim: 0xe8a65a, joint: 0x092d38 };
const snowy: Finish = { shell: 0x345e79, trim: 0xffd279, joint: 0x142d45 };
const dusk: Finish = { shell: 0x2a333f, trim: 0xca8246, joint: 0x171925 };

// A pressed leaf with a central vein for the little signs.
function tuft(b: Builder, c: number, a: V, z: V, width: number) {
  const dx = z[0] - a[0], dy = z[1] - a[1];
  const length = Math.hypot(dx, dy) || 1;
  surface(b, c, 4, 2, (u, v) => {
    const bow = sin(u * PI);
    const w = (0.08 + bow * (1.2 - 0.49 * u)) * width * (2 * v - 1);
    const tip = lerp(a[2], z[2], u);
    const ridge = (0.13 + 0.42 * bow) * width - 0.45 * Math.abs(w);
    return [a[0] + dx * u - dy * w / length, a[1] + dy * u + dx * w / length, tip + ridge];
  });
}

// A miniature branch of the night post. The ticket stays tucked into
// the winding case while the telescoping shaft carries the visor.
function mechanism(b: Builder, c: Finish) {
  bezel(b, c.shell, 0.332, 0.298, 0.038, -0.104, 0.207, 0, 0.231, 0.011);
  bezel(b, c.trim, 0.281, 0.121, 0.029, 0.111, 0.011, 0, 0.203);
  b.box(0.191, 0.022, 0.012, ink, [0, 0.208, 0.124]);
  b.box(0.153, 0.107, 0.009, ivory, [0, 0.163, 0.15], [-0.421, 0, 0]);
  for (let j = 0; j < 3; j++)
    b.box(0.069 + j * 0.025, 0.009, 0.006, j ? iron : rust,
      [0, 0.142 + j * 0.018, 0.165 - j * 0.008], [-0.421, 0, 0]);
  for (const d of sides) {
    b.cyl(0.031, 0.041, 0.15, c.trim, [0.092 * d, 0.104, 0.007], undefined, 9);
    b.cyl(0.059, 0.059, 0.066, c.trim, [0.18 * d, 0.286, 0], [0, 0, PI / 2], 11);
    b.box(0.043, 0.134, 0.067, c.joint, [0.201 * d, 0.214, 0.036], [-0.369, 0, 0]);
    b.ball(0.048, c.trim, [0.201 * d, 0.16, 0.063], 1, 8);
    for (const s of sides)
      b.box(0.027, 0.031, 0.074, c.shell, [0.201 * d, 0.158 + s * 0.026, 0.118], [-s * 0.21, 0, 0]);
  }
  b.cyl(0.092, 0.096, 0.137, c.trim, [0, 0.416, 0.012], undefined, 15);
  b.cyl(0.172, 0.153, 0.077, 0xb52a2c, [0, 0.374, 0], undefined, 16);
  b.ball(1, 0xd24635, [0.113, 0.374, 0.103], [0.061, 0.05, 0.051], 9);
  b.box(0.069, 0.128, 0.031, 0xaf1f2b, [0.13, 0.314, 0.126], [0, 0, 0.272]);
  b.box(0.071, 0.015, 0.033, ivory, [0.141, 0.271, 0.126], [0, 0, 0.272]);
}

// Two linked tinted shutters close over the amber lamps on a common spindle.
function lids(b: Builder, c: Finish, upper: boolean) {
  const d = upper ? 1 : -1;
  for (const s of sides) {
    const strip = (a: number, end: number, colour: number) => {
      surface(b, colour, 14, end > 0.5 ? 6 : 1, (u, v) => {
        const phi = (u - 0.5) * 3.122;
        const theta = (upper ? v : 1 - v) * (end - a) + a;
        return [s * eyeX + 0.074 * sin(phi), d * 0.074 * cos(phi) * sin(theta), 0.074 * cos(phi) * cos(theta)];
      });
    };
    strip(0, 0.075, ink);
    strip(0.075, 0.16, c.trim);
    strip(0.16, 1.72, c.joint);
  }
}

function face(b: Builder, l: Builder, c: Finish) {
  courierCase(b, l, c.shell, c.trim);
  for (const d of sides) {
    // A narrow ring of warm light is visible around the signal bars at dusk.
    hoop(l, 0xd47728, d * eyeX, 0, eyeZ + 0.018, 0.046, 0.046, 0.005, 0, tau, 1, 20);
  }
}

// Pressed metal with a dark enamel face. The figures are raised shapes,
// legible on both shadowed and sunlit pavements without a texture atlas.
function plate(b: Builder, l: Builder, enamel: number) {
  const panel = (w: number, h: number, y: number, z: number, d: number, c: number) => {
    const path = new Shape();
    const r = 0.095;
    path.moveTo(-w + r, -h);
    path.lineTo(w - r, -h);
    path.quadraticCurveTo(w, -h, w, -h + r);
    path.lineTo(w, h - r);
    path.quadraticCurveTo(w, h, w - r, h);
    path.lineTo(-w + r, h);
    path.quadraticCurveTo(-w, h, -w, h - r);
    path.lineTo(-w, -h + r);
    path.quadraticCurveTo(-w, -h, -w + r, -h);
    b.extrude(path, d, c, [0, y, z], undefined, 0.004, 4);
  };
  panel(0.411, 0.278, 1.308, 0.102, 0.042, iron);
  panel(0.399, 0.264, 1.31, 0.144, 0.008, brass);
  panel(0.377, 0.24, 1.31, 0.152, 0.009, enamel);
  const one = new Shape();
  one.moveTo(-0.203, -0.18);
  one.lineTo(-0.021, -0.18);
  one.lineTo(-0.021, -0.135);
  one.lineTo(-0.079, -0.122);
  one.lineTo(-0.079, 0.179);
  one.lineTo(-0.142, 0.179);
  one.lineTo(-0.211, 0.117);
  one.lineTo(-0.211, 0.07);
  one.lineTo(-0.146, 0.104);
  one.lineTo(-0.146, -0.122);
  one.lineTo(-0.203, -0.135);
  one.closePath();
  const three = new Shape();
  three.moveTo(0.006, 0.1);
  three.bezierCurveTo(0.034, 0.227, 0.227, 0.209, 0.227, 0.093);
  three.quadraticCurveTo(0.227, 0.04, 0.171, 0.009);
  three.bezierCurveTo(0.296, -0.05, 0.23, -0.19, 0.113, -0.19);
  three.quadraticCurveTo(0.022, -0.19, -0.003, -0.098);
  three.lineTo(0.057, -0.081);
  three.bezierCurveTo(0.072, -0.161, 0.175, -0.137, 0.166, -0.072);
  three.quadraticCurveTo(0.161, -0.019, 0.076, -0.024);
  three.lineTo(0.076, 0.033);
  three.bezierCurveTo(0.192, 0.023, 0.179, 0.131, 0.117, 0.131);
  three.quadraticCurveTo(0.079, 0.131, 0.065, 0.084);
  three.closePath();
  for (const letter of [one, three]) {
    b.extrude(letter, 0.01, rust, [0, 1.306, 0.163], undefined, 0, 5);
    l.extrude(letter, 0.004, ivory, [0, 1.313, 0.174], undefined, 0, 5);
  }
  for (const s of sides) {
    for (const k of sides) {
      const x = s * 0.329, y = 1.31 + k * 0.186;
      b.cyl(0.017, 0.017, 0.016, brass, [x, y, 0.168], up, 6);
      b.box(0.019, 0.003, 0.004, rust, [x, y, 0.176], tilt(k * 0.52));
    }
    for (let i = 0; i < 3; i++)
      b.box(0.052 - i * 0.012, 0.012, 0.009, gilt, [s * (0.297 - i * 0.007), 1.332 - i * 0.029, 0.168]);
  }
}

function post(b: Builder) {
  b.box(0.217, 1.61, 0.198, oak, [0, 0.81, 0]);
  b.box(1.12, 0.122, 0.286, oak, [0, perch - 0.061, 0]);
  b.box(1.103, 0.017, 0.291, 0xd69351, [0, perch - 0.009, 0]);
  b.box(1.08, 0.024, 0.263, rust, [0, 1.601, 0]);
  for (const s of sides) {
    const end = 0.514 * s;
    b.box(0.049, 0.138, 0.303, iron, [end, 1.666, 0]);
    b.box(0.019, 0.114, 0.278, rust, [s * 0.555, 1.665, 0]);
    b.cyl(0.012, 0.012, 0.021, brass, [end, 1.678, 0.154], up, 7);
    bars(b, rust, [s * 0.048, 0.99, 0.002], [s * 0.467, 1.607, 0.002], 0.085);
    b.box(0.019, 1.211, 0.199, 0x774736, [0.103 * s, 0.991, 0]);
    for (let j = 0; j < 7; j++) {
      // Narrow splits of exposed grain, with the iron strap still intact.
      const x = s * (0.012 + 0.013 * j);
      const y = 0.447 + 0.091 * (1 + sin(j * 6.157 + s));
      const mid = 0.93 + 0.108 * cos(4.12 * j);
      twig(b, j % 2 ? rust : 0xcf8e56, [x, y, 0.099], [x - 0.003, mid, 0.099], 0.004, 0.001, 3);
      const g = 1.623 + 0.012 * j;
      twig(b, j % 2 ? 0xb17448 : rust, [0.49 * s, g, 0.144], [0.03 * j * s, g + 0.006, 0.144], 0.004, 0.001, 3);
    }
  }
  b.cyl(0.26, 0.31, 0.112, 0x615252, [0, 0.051, 0], undefined, 8);
  loft(b, iron, [[0.096, 0.229], [0.155, 0.231], [0.208, 0.191], [0.401, 0.163]], 10);
  for (const [r, y] of [[0.224, 0.164], [0.168, 0.403]]) {
    b.cyl(r, r, 0.027, brass, [0, y, 0], undefined, 10);
    b.cyl(r + 0.007, r, 0.023, rust, [0, y - 0.026, 0], undefined, 10);
  }
  for (const y of [0.487, 0.978]) {
    b.box(0.252, 0.066, 0.232, iron, [0, y, 0]);
    for (const x of [-0.083, 0.083]) b.cyl(0.014, 0.014, 0.019, brass, [x, y, 0.119], up, 6);
  }
  // The feet bolt through the plank, clear of the plate and mementos.
  for (const s of sides) {
    b.box(0.119, 0.049, 0.183, iron, [s * 0.092, perch + 0.024, 0.017]);
    for (const d of sides)
      b.cyl(0.011, 0.012, 0.018, brass, [s * 0.092 + d * 0.037, perch + 0.05, 0.074], undefined, 6);
  }
}

function token(b: Builder, l: Builder, n: number) {
  const red = 0xd62b32;
  if (n === 25) {
    // Cairns remain stable even when the stones on the horizon lift.
    const stack = (x: number, y: number, z: number, r: number) => {
      for (const [a, h, c] of [[1, 0.34, 0x515569], [0.74, 0.23, 0xd3aa8b], [0.47, 0.31, 0x916650]]) {
        b.ball(r, c, [x + r * 0.13 * sin(19 * a), y + h * r, z], [a, h, a * 0.73], 9);
        y += 1.78 * h * r;
      }
    };
    stack(0.4, perch, -0.024, 0.117);
    stack(-0.4, 0, 0.087, 0.204);
    stack(0.312, 0, -0.187, 0.132);
    return;
  }
  if (n === 44) {
    // A scarlet skate and an ivory skate hang from a loop of laces.
    b.cyl(0.019, 0.019, 0.058, brass, [0, 0.987, 0.133], up, 8);
    for (const s of sides) {
      const x = 0.142 * s, y = 0.718 + s * 0.042;
      const c = s > 0 ? red : ivory;
      twig(b, ivory, [0.012 * s, 0.994, 0.138], [x - s * 0.022, y + 0.084, 0.163], 0.006, 0.007, 5);
      b.box(0.133, 0.164, 0.092, c, [x, y, 0.161], tilt(-s * 0.118));
      b.ball(1, c, [x + 0.049 * s, y - 0.076, 0.16], [0.145, 0.063, 0.056], 10);
      b.box(0.143, 0.046, 0.107, s > 0 ? ivory : red, [x, y + 0.081, 0.161], tilt(-s * 0.118));
      for (const k of sides) b.box(0.026, 0.054, 0.022, iron, [x + s * 0.042 + k * 0.078, y - 0.147, 0.163]);
      b.box(0.289, 0.021, 0.026, snow, [x + s * 0.048, y - 0.171, 0.163]);
      twig(b, snow, [x + s * 0.19, y - 0.17, 0.163], [x + s * 0.208, y - 0.142, 0.163], 0.012, 0.006);
      for (let j = 0; j < 3; j++) b.box(0.061, 0.01, 0.014, iron, [x + s * 0.032, y + 0.029 - 0.033 * j, 0.21]);
    }
    return;
  }
  if (n === 70) {
    for (let i = -4; i <= 4; i++) {
      const a = 0.316 * i;
      const x = 0.331 * sin(a), y = 0.585 + 0.331 * cos(a);
      tuft(b, i % 2 ? 0xe88826 : 0xffc956, [0, 0.556, 0.14], [x, y, 0.168], 0.052);
      twig(b, rust, [0, 0.56, 0.176], [x * 0.823, 0.57 + (y - 0.57) * 0.838, 0.185], 0.006, 0.002, 4);
    }
    b.cyl(0.087, 0.087, 0.059, brass, [0, 0.577, 0.138], up, 18);
    l.cyl(0.061, 0.061, 0.017, 0xffbe4d, [0, 0.577, 0.177], up, 18);
    return;
  }
  if (n === 100) {
    b.cyl(0.085, 0.085, 0.178, iron, [0, 0.745, 0.187], up, 12);
    hoop(b, red, 0, 0.745, 0.259, 0.198, 0.198, 0.027, 0, tau, 1, 25);
    for (let j = 0; j < 8; j++) {
      const a = j * PI / 4;
      const x = 0.193 * cos(a), y = 0.745 + 0.193 * sin(a);
      twig(b, red, [0, 0.745, 0.26], [x, y, 0.26], 0.022, 0.014, 6);
      b.ball(0.032, red, [x, y, 0.26], 1, 6);
    }
    b.cyl(0.051, 0.051, 0.038, brass, [0, 0.745, 0.28], up, 6);
    return;
  }
  if (n === 102) {
    for (const s of sides) {
      const branch = (t: number): V => [s * (0.27 + t * 0.134 + 0.06 * cos(t * 5)), 0.91 * t, 0.168];
      stem(b, 0x325651, branch, 0.013, 9, 5);
      for (let j = 1; j < 7; j++) {
        const pin = branch(j / 7);
        for (const k of sides) {
          const tip: V = [pin[0] + k * (0.16 - 0.012 * j), pin[1] + 0.107, 0.176];
          tuft(b, j % 2 ? 0x347370 : 0x528962, pin, tip, 0.042);
        }
      }
      const [x, y, z] = branch(1);
      for (let j = 0; j < 6; j++) {
        const a = tau * j / 6;
        l.ball(0.038, red, [x + 0.04 * cos(a), y + 0.04 * sin(a), z], [1.04, 1.06, 0.51], 6);
      }
      b.ball(0.036, gilt, [x, y, z + 0.013], 1, 7);
      b.ball(1, snow, [s * 0.379, perch, 0], [0.168, 0.04, 0.127], 8);
    }
    return;
  }
  if (n === 105) {
    // Seven moon coins sewn onto an indigo pennant.
    b.box(0.241, 0.047, 0.073, iron, [0, 0.978, 0.123]);
    b.box(0.459, 0.034, 0.046, brass, [0, 0.969, 0.155]);
    surface(b, 0x36315a, 14, 6, (u, v) => [
      (u - 0.5) * 0.413, 0.406 + 0.56 * v + 0.185 * Math.abs(u - 0.5) * (1 - v),
      0.151 + 0.024 * cos(u * 3 * tau) * (1 - 0.5 * v),
    ]);
    for (let j = 0; j < 7; j++) {
      const a = tau * j / 7;
      const x = 0.127 * sin(a), y = 0.748 + 0.129 * cos(a);
      b.cyl(0.047, 0.047, 0.049, 0x8094bc, [x, y, 0.17], up, 10);
      l.cyl(0.037, 0.037, 0.007, 0xb8d6ff, [x, y, 0.196], up, 10);
      b.cyl(0.032, 0.032, 0.008, 0x36315a, [x + 0.009, y + 0.006, 0.201], up, 9);
    }
    return;
  }
  // A tiny pair of opposing castellated towers.
  for (const s of sides) {
    const x = s * 0.426;
    b.box(0.15, 0.201, 0.171, iron, [x, perch + 0.094, 0]);
    b.box(0.179, 0.038, 0.187, rust, [x, perch + 0.168, 0]);
    for (let j = -1; j <= 1; j++)
      b.box(0.034, 0.052, 0.174, iron, [x + 0.062 * j, perch + 0.218, 0]);
    l.box(0.034, 0.077, 0.011, gilt, [x, perch + 0.094, 0.085]);
  }
  for (const y of [0.583, 0.893]) b.cyl(0.015, 0.015, 0.061, brass, [0, y, 0.11], up, 7);
  b.box(0.24, 0.41, 0.019, 0x82203a, [0, 0.735, 0.125]);
  for (const x of [-0.094, 0.094]) b.box(0.012, 0.39, 0.009, gilt, [x, 0.735, 0.137]);
  for (const j of [-1, 0, 1]) b.box(0.062, 0.062, 0.01, gilt, [0.034 * j, 0.743 + j * 0.079, 0.139], tilt(PI / 4));
}

function blink(beat: number, at: number) {
  return smooth(at, at + 0.085, beat) - smooth(at + 0.119, at + 0.258, beat);
}

// One pose per courier for the spring, casing and shutters. Derive all
// channels directly from the clock and the current coach coordinates so
// reversing, changing seats and seeking need no stored animation history.
class Watch {
  private readonly basis;
  private frame = -1;
  private point = new Vector3();
  private angles = new Euler();
  rotation = new Quaternion();
  casePivot = new Vector3();
  hinge = new Vector3();
  open = 1;
  height = 1;

  constructor(site: Pin) {
    this.basis = site.matrix.clone().invert();
  }

  read(frame: number, w: World, phase: number) {
    if (this.frame === frame) return this;
    this.frame = frame;
    const { x, z } = this.point.copy(w.site.focus).applyMatrix4(this.basis);
    const t = w.t + 8.7 * phase / tau;
    const attention = 1 - smooth(22, 46, Math.hypot(x, z));
    const gaze = Math.atan2(x, Math.max(4.5, z));
    const rest = 0.26 * sin(t * 0.73) + 0.15 * cos(t * 1.37);
    const aim = lerp(rest, 0.96 * gaze, attention);
    const tilt = sin(t * 0.87 + 1.4 * sin(t * 0.44)) * (0.044 + 0.149 * attention);
    const pitch = 0.052 + 0.037 * cos(t * 1.11) + 0.041 * attention;
    const beat = t % 8.7;
    this.open = w.reduced ? 1 : 1 - blink(beat, 1.57) - blink(beat, 5.18) - blink(beat, 5.638);
    this.height = w.reduced ? 1 : 1 + 0.012 * sin(t * 2.19) + 0.005 * cos(t * 3.21);
    if (w.reduced) this.angles.set(0.072, 0.12, -0.06, 'YXZ');
    else this.angles.set(pitch, aim, tilt, 'YXZ');
    this.rotation.setFromEuler(this.angles);
    this.casePivot.set(0, perch + neck * this.height, 0.025);
    this.hinge.set(0, 0, eyeZ).applyQuaternion(this.rotation).add(this.casePivot);
    return this;
  }
}

export function watchpost(w: World, sites: Pin[]) {
  if (!sites.length) return;
  const n = w.place.number;
  const paint = n === 25 || n === 70 ? sea : n === 100 || n === 108 ? dusk : snowy;
  const enamel = paint === sea ? 0x14484c : paint === snowy ? 0x1c3553 : 0x472235;
  const couriers = sites.map((p) => new Watch(p));
  let frame = 0;
  w.site.move.push(() => { frame++; });
  const look = (i: number, phase: number) => couriers[i].read(frame, w, phase);
  // A little bounced light from the reflective sign, especially in the
  // night scenes. This uses the same four local slots as the street lamps.
  w.glow(w.offset(sites, 0.13, 1.98, 0.95), paint === snowy ? 0xe0edff : 0xffdfa9, 2.42,
    (q) => 0.104 + 0.51 * q.site.light.dark);
  const finish = pigment(w, 'paint');
  w.piece('Line thirteen', sites, (b, l) => {
    post(b);
    plate(b, l, enamel);
    token(b, l, n);
  }, { far: 95, pigment: pigment(w, 'wood') });
  w.piece('Winter casing', sites, (b) => mechanism(b, paint), {
    far: 95, pigment: finish,
    motion: (_, o, f, i) => {
      o.position.y = perch;
      o.scale.y = look(i, f).height;
    },
  });
  w.piece('Watchful courier', sites, (b, l) => face(b, l, paint), {
    far: 95, pigment: finish,
    motion: (_, o, f, i) => {
      const courier = look(i, f);
      o.position.copy(courier.casePivot);
      o.quaternion.copy(courier.rotation);
    },
  });
  for (const upper of [true, false]) {
    w.piece(upper ? 'Upper eyelids' : 'Lower eyelids', sites, (b) => lids(b, paint, upper), {
      far: 95, pigment: finish, cast: false,
      motion: (_, o, f, i) => {
        const courier = look(i, f);
        o.position.copy(courier.hinge);
        o.quaternion.copy(courier.rotation);
        o.rotateX(0.126 + (upper ? -1.35 : 0.98) * courier.open);
      },
    });
  }
}
