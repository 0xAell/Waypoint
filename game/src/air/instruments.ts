import * as T from 'three';
import { canvasTexture, matte } from '../core/builder';
import { clamp, Rng } from '../core/math';
import { Paint, brass, curve, half, ink, iron, PI, type XYZ } from '../inside/art';
import type { Flight } from './courier';
import { burnished, instrumentPanel } from './panel';

const leather = '#642b2c',
  amber = '#ffcc65',
  bronze = '#985835',
  slate = '#122d3d',
  parchment = '#ffedbd';
const arc = PI * 1.405;
const angle = (speed: number) => arc * (0.5 - speed / 35);
export const dialCentre: XYZ = [0, 1.813, -0.891];

function speedometer() {
  const map = canvasTexture(512, 512, (c, w) => {
    const r = w / 2;
    c.translate(r, r);
    const stain = c.createRadialGradient(-52, -48, 48, 0, 0, r);
    stain.addColorStop(0, '#fff7d4');
    stain.addColorStop(0.79, '#f6d597');
    stain.addColorStop(1, '#ad6d4b');
    c.fillStyle = stain;
    c.fillRect(-r, -r, w, w);
    const seed = new Rng(851);
    for (let i = 0; i < 7500; i++) {
      c.fillStyle = seed.chance(0.5) ? '#994f3c1f' : '#fff9bf42';
      c.fillRect(seed.range(-r, r), seed.range(-r, r), 1.3, 1.6);
    }
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, 0, 228, PI * 1.5 - arc / 2, PI * 1.5 + arc / 2);
    c.strokeStyle = slate;
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 228, PI * 1.5 - angle(26), PI * 1.5 + arc / 2);
    c.strokeStyle = '#bf4024';
    c.lineWidth = 19;
    c.stroke();
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    for (let v = 0; v <= 35; v++) {
      const a = angle(v);
      c.fillStyle = v > 25 ? '#a92a1b' : slate;
      c.save();
      c.rotate(-a);
      if (v % 5) c.fillRect(-2, -227, 4, 16);
      else c.fillRect(-4, -228, 8, 33);
      c.restore();
      if (v % 5) continue;
      c.font = '800 46px "Barlow Condensed", sans-serif';
      c.fillText(String(v), -164 * Math.sin(a), -164 * Math.cos(a));
    }
    c.fillStyle = slate;
    c.font = '700 48px "Barlow Condensed", sans-serif';
    c.fillText('m/s', 0, 90);
    c.beginPath();
    c.roundRect(-57, 134, 114, 67, 9);
    c.fill();
    c.fillStyle = parchment;
    c.font = '800 59px "Barlow Condensed", sans-serif';
    c.fillText('13', 0, 172);
  });
  const hand = new Paint();
  const { b } = hand;
  const quill = new T.Shape();
  quill.moveTo(0, 0.082);
  quill.lineTo(-0.0046, 0.014);
  quill.lineTo(-0.0033, -0.024);
  quill.lineTo(0.0033, -0.024);
  quill.lineTo(0.0046, 0.014);
  quill.closePath();
  b.extrude(quill, 0.0025, '#bd2418', [0, 0, -0.001], undefined, 0.0006);
  b.box(0.0016, 0.052, 0.001, '#ff803f', [-0.0011, 0.034, 0.002], [0, 0, -0.035]);
  b.cyl(0.005, 0.005, 0.004, bronze, [0, -0.022, 0], [half, 0, 0], 12);
  b.cyl(0.011, 0.012, 0.008, ink, [0, 0, -0.001], [half, 0, 0], 20);
  b.cyl(0.006, 0.007, 0.003, brass, [0, 0, 0.004], [half, 0, 0], 16);
  b.box(0.008, 0.0016, 0.0012, bronze, [0, 0, 0.0052], [0, 0, 0.77]);
  const needle = b.mesh(matte, false);
  needle.name = 'Airspeed needle';
  needle.position.z = 0.008;
  return { map, needle };
}

// A conventional attitude indicator. The painted drum moves behind the
// fixed wing reference, so a pilot feels a climb even in a bank of cloud.
function attitude() {
  const map = canvasTexture(512, 512, (c, w, h) => {
    const sea = c.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, '#143461');
    sea.addColorStop(0.499, '#286d80');
    sea.addColorStop(0.5, '#a55237');
    sea.addColorStop(1, '#602e30');
    c.fillStyle = sea;
    c.fillRect(0, 0, w, h);
    c.translate(w / 2, h / 2);
    c.fillStyle = '#fff2cd';
    c.fillRect(-w / 2, -2, w, 4);
    for (let i = -5; i <= 5; i++) {
      if (i === 0) continue;
      const len = i % 2 ? 24 : 52;
      c.fillRect(-len, i * 31 - 1.5, len * 2, 3);
      if (i % 2 === 0) {
        c.fillRect(-len, i * 31 - 4, 3, 8);
        c.fillRect(len - 3, i * 31 - 4, 3, 8);
      }
    }
  });
  map.repeat.setScalar(0.637);
  map.center.setScalar(0.5);
  return map;
}

function gauge(p: Paint, side: number, map: T.Texture) {
  const dial = new Paint(), { b, l } = dial;
  const axis: XYZ = [half, 0, 0];
  const ring = (r: number, depth: number, z: number, colour: string) =>
    b.cyl(r, r, depth, colour, [0, 0, z], axis, 40);
  ring(0.114, 0.026, -0.041, leather);
  ring(0.113, 0.014, -0.022, brass);
  ring(0.111, 0.015, -0.009, iron);
  ring(0.096, 0.006, -0.001, bronze);
  // An open enamel dial. The front bevel is an annulus so the needle
  // and the paper below stay visible through the bore at oblique angles.
  b.add(new T.RingGeometry(0.092, 0.106, 48), ink, [0, 0, 0.014]);
  b.add(new T.CylinderGeometry(0.106, 0.11, 0.018, 48, 1, true), iron, [0, 0, 0.005], axis);
  b.add(new T.CylinderGeometry(0.092, 0.092, 0.016, 48, 1, true, 0, -2 * PI), bronze, [0, 0, 0.006], axis);
  b.add(new T.TorusGeometry(0.104, 0.0044, 7, 48), brass, [0, 0, 0.014]);
  b.add(new T.TorusGeometry(0.094, 0.002, 6, 48), amber, [0, 0, 0.014]);
  for (let k = 0; k < 8; k++) {
    const a = PI * (k + 0.5) / 4;
    const x = 0.099 * Math.cos(a), y = 0.099 * Math.sin(a);
    b.cyl(0.0034, 0.0038, 0.0032, brass, [x, y, 0.015], axis, 10);
    b.box(0.005, 0.0016, 0.001, ink, [x, y, 0.0163], [0, 0, k * 1.671]);
  }
  if (side > 0) {
    for (const s of [-1, 1]) {
      l.box(0.054, 0.006, 0.004, amber, [s * 0.067, 0.002, 0.011]);
      l.box(0.025, 0.006, 0.004, amber, [s * 0.03, -0.003, 0.011], [0, 0, s * 0.411]);
      for (let j = 1; j <= 5; j++) {
        const a = s * j * PI / 12;
        const size = j % 2 ? 0.01 : 0.014;
        const centre = 0.093 - size / 2;
        l.box(0.0024, size, 0.002, parchment,
          [Math.sin(a) * centre, Math.cos(a) * centre, 0.01], [0, 0, -a]);
      }
    }
    b.cyl(0.0037, 0.0044, 0.0095, brass, [0, 0, 0.0065], axis, 12);
    l.cyl(0.005, 0.005, 0.003, amber, [0, 0, 0.012], axis, 14);
    l.cone(0.0063, 0.014, amber, [0, 0.086, 0.011], [0, 0, PI], 4);
  }
  const face = new T.Mesh(new T.CircleGeometry(0.096, 48), new T.MeshBasicMaterial({ map }));
  face.name = side < 0 ? 'Airspeed scale' : 'Horizon card';
  face.position.z = 0.003;
  dial.group.add(face, b.mesh(burnished, false));
  const m = dial.finish();
  m.name = side < 0 ? 'Airspeed' : 'Artificial horizon';
  m.position.set(...dialCentre);
  m.position.x = side * 0.256;
  m.rotation.set(-0.552, -side * 0.306, side * 0.14, 'YXZ');
  p.group.add(m);
  return m;
}

// Both gauges sit on the same brace as the hand grips. They remain in
// the scene in the exterior view, including the final walk around the bow.
export function instruments(p: Paint) {
  const { map, needle } = speedometer();
  const horizon = attitude();
  const port = gauge(p, -1, map);
  port.add(needle);
  gauge(p, 1, horizon);
  const trim = instrumentPanel(p);
  for (const side of [-1, 1]) {
    const x = 0.257 * side;
    curve(p.b, [
      [side * 0.257, 1.45, -0.162],
      [x, 1.461, -0.305],
      [x, 1.543, -0.564],
      [x, 1.612, -0.763],
      [x, 1.734, -0.858],
    ], 0.018, brass, 12);
    curve(p.b, [
      [side * 0.351, 1.205, -0.281],
      [side * 0.37, 1.374, -0.384],
      [side * 0.355, 1.551, -0.684],
      [side * 0.328, 1.753, -0.894],
    ], 0.014, bronze, 12);
    const taper = -0.626;
    const collar = (offset: number, height: number, r: number, color: string) => {
      const y = 1.692 + offset * Math.cos(taper), z = -0.832 + offset * Math.sin(taper);
      p.b.cyl(r, r + 0.0007, height, color, [x, y, z], [taper, 0, 0], 16);
    };
    collar(0, 0.067, 0.029, leather);
    for (const k of [-1, 1]) {
      collar(k * 0.031, 0.009, 0.031, bronze);
      collar(k * 0.034, 0.004, 0.032, amber);
    }
    for (let j = -2; j <= 2; j++) collar(j * 0.01, 0.002, 0.0299, '#8c4939');
    p.b.ball(0.026, iron, [side * 0.257, 1.45, -0.162], 1, 9);
  }
  return (f: Flight) => {
    trim(f);
    needle.rotation.z = angle(clamp(f.speed, 0, 35) * Math.max(0, 1 - f.end * 1.93));
    horizon.rotation = -f.bank;
    horizon.offset.y = 0.43 * f.pitch;
  };
}
