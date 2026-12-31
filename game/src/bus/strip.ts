import * as T from 'three';
import type { Builder } from '../core/builder';
import { plate } from '../core/joinery';

// Fitted to the road vehicle alone. The coach in the depot keeps its
// original printing. Both circuits contribute to the low-pressure lamp.
export interface DashboardReading {
  readonly running: number;
  readonly clock: number;
  readonly requested: boolean;
  readonly setBrake: boolean;
  readonly lit: boolean;
  readonly turn: number;
  readonly operation: { readonly hazards: boolean; readonly hazard: boolean };
  readonly gear: { readonly warning: boolean; readonly spring: boolean };
}

const decals = [
  { x: -0.184, w: 0.057, label: '<', src: 741, span: 67, colour: '#68fbc5' },
  { x: -0.135, w: 0.036, label: 'P', src: 814, span: 50, colour: '#ff7063' },
  { x: -0.085, w: 0.057, label: 'AIR', src: 870, span: 82, colour: '#ff8b69' },
  { x: 0.105, w: 0.093, label: 'STOP', src: 958, span: 116, colour: '#ffcf65' },
  { x: 0.184, w: 0.057, label: '>', src: 1080, span: 67, colour: '#68fbc5' },
];

// Reserve the otherwise empty bottom right of the dashboard atlas. Each
// rolling digit is independently addressable. No canvas writes in the loop.
export function printStrip(g: CanvasRenderingContext2D) {
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let n = 0; n <= 10; n++) {
    const x = 340 + 36 * n;
    g.fillStyle = '#0d191d';
    g.fillRect(x - 1, 466, 36, 55);
    g.font = 'bold 48px "Overpass Mono", monospace';
    g.fillStyle = '#fff1c5';
    g.fillText(n === 10 ? ':' : String(n), x + 16.7, 496, 31);
  }
  for (const { label, src, span, colour } of decals) {
    for (const on of [false, true]) {
      const y = on ? 522 : 466;
      g.fillStyle = on ? '#39271c' : '#12191b';
      g.fillRect(src - 1, y - 1, span + 2, 54);
      g.save();
      g.translate(src + 0.5 * span, y + 26);
      if (on) {
        g.shadowColor = colour;
        g.shadowBlur = 10;
      }
      g.fillStyle = on ? colour : '#4f554a';
      if (label === '<' || label === '>') {
        if(!on)g.fillStyle='#849c8f';
        if (label === '>') g.scale(-1, 1);
        g.beginPath();
        g.moveTo(-29, 0);
        for (const [x, y] of [
          [-4, 20],
          [-4, 9],
          [27, 9],
          [27, -9],
          [-4, -9],
          [-4, -20],
        ])
          g.lineTo(x, y);
        g.fill();
      } else {
        g.font = 'bold 46px "Barlow Condensed", sans-serif';
        g.fillText(label, 0, 1, span - 7);
      }
      g.restore();
    }
  }
  g.restore();
}

export function hood(b: Builder) {
  plate(b, 0.45, 0.056, 0.068, 0.015, '#102126', [0, 0.119, -0.023]);
  plate(b, 0.441, 0.049, 0.007, 0.011, '#a48254', [0, 0.119, 0.013]);
  plate(b, 0.433, 0.043, 0.008, 0.009, '#1a2927', [0, 0.119, 0.017]);
  for (const d of decals) b.box(d.w + 0.002, 0.036, 0.005, '#82683f', [d.x, 0.119, 0.02]);
  b.box(0.105, 0.037, 0.007, '#0d191d', [0, 0.119, 0.02]);
}

export function stripPlanes(planes: T.BufferGeometry[]) {
  function add(w: number, h: number, x: number, y: number, z: number) {
    const g = new T.PlaneGeometry(w, h);
    planes.push(g.translate(x, y, z));
  }
  for (const i of [-2, -1, 1, 2]) add(0.012, 0.019, i * 0.0125 - Math.sign(i) * 0.004, 0.0248, 0.03242);
  for (const i of [-2, -1, 0, 1, 2]) add(i === 0 ? 0.013 : 0.02, 0.033, i * 0.021 - Math.sign(i) * 0.003, 0.119, 0.024);
  for (const d of decals) add(d.w, 0.0325, d.x, 0.119, 0.023);
}

export function stripUpdater(
  uv: T.BufferAttribute | T.InterleavedBufferAttribute,
  start: number,
  width: number,
  height: number,
) {
  const last = new Int16Array(14).fill(-1);
  function tile(i: number, value: number) {
    if (value === last[i]) return;
    last[i] = value;
    const d = decals[i - 9];
    const x = d ? d.src : 340 + 36 * value;
    const y = d && value ? 522 : 466;
    for (let k = 0; k < 4; k++)
      uv.setXY(start + i * 4 + k, (x + (k % 2) * (d ? d.span : 33)) / width, 1 - (y + (k < 2 ? 0 : 52)) / height);
    uv.needsUpdate = true;
  }
  let previous = -1,
    minute = -1;
  return (d?: DashboardReading) => {
    const trip = d ? Math.floor(d.running / 16.09344) : 0;
    if (trip !== previous) {
      previous = trip;
      for (let i = 0, n = trip; i < 4; i++, n = Math.floor(n / 10)) tile(3 - i, n % 10);
    }
    const t = d ? Math.floor(d.clock / 60) % 1440 : 0;
    if (t !== minute) {
      minute = t;
      tile(4, Math.floor(t / 600));
      tile(5, Math.floor(t / 60) % 10);
      tile(6, 10);
      tile(7, Math.floor((t % 60) / 10));
      tile(8, t % 10);
    }
    const signal = d ? (d.operation.hazards ? (d.operation.hazard ? 2 : 0) : d.lit ? d.turn : 0) : 0;
    tile(9, +(signal === -1 || signal === 2));
    tile(10, d && (d.setBrake || d.gear.spring) ? 1 : 0);
    tile(11, d?.gear.warning ? 1 : 0);
    tile(12, d?.requested ? 1 : 0);
    tile(13, +(signal === 1 || signal === 2));
  };
}
