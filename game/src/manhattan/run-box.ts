import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, canvasTexture, enamel } from '../core/builder';
import { plate } from '../core/joinery';
import { pack } from '../bus/packing';
import { FT } from './line';
import { Reminder } from './reminder';
import { doorKey, doorLine } from './boarding';
import type { Duty } from './duty';

// A three-field service terminal under the right pane. The next turn
// takes over the first row only after the last call before the corner.
export function turnAhead(d: Duty, range: number) {
  if (d.status !== 'approach') return;
  for (const t of d.plan)
    if (t.turn) {
      const ahead = d.route.wrap(t.s - d.s);
      if (ahead < range && ahead < d.route.wrap(d.stop.s - d.s)) return { signal: t, ahead };
    }
}

function lower(d: Duty, ft: number) {
  const op = d.operation;
  if (d.status === 'parked') return op.waiting ? 'CHECK' : 'HERE';
  if (d.status === 'finished') return 'END';
  if (d.status === 'closing') return 'SHUT';
  if (d.status === 'loading') {
    if (d.coach.reader.active) return d.coach.reader.active.paid ? 'CARD' : 'PAPER';
    if (d.lockedStep) return d.lockedStep.toUpperCase();
    if (!d.model.stepwells.settled) return 'OPEN';
    if (!op.ready || (op.edge && op.stepClear)) return 'STEP';
    if (!op.stepClear) return 'LOAD';
    if (d.index === d.stages) return 'END';
    if (d.holdUntil) return 'HOLD';
    return 'CLEAR';
  }
  if (d.rolling) return 'PASS';
  if (ft < 15 && ft > -16 && d.gap.can) return 'HERE';
  const stride = Math.abs(ft) > 100 ? 10 : Math.abs(ft) > 25 ? 5 : 1;
  return Math.round(ft / stride) * stride + ' FT';
}

function clock(n: number) {
  return (
    String(Math.floor(n / 3600) % 24).padStart(2, '0') + ':' + String(Math.floor(n / 60) % 60).padStart(2, '0')
  );
}

export class RunBox {
  readonly reminder: Reminder;
  private glass = canvasTexture(512, 184, () => {});
  private image = this.glass.image as HTMLCanvasElement;
  private readonly window: T.Mesh;
  private readonly touch = new T.Raycaster();
  private readonly xy = new T.Vector2();
  private first = '';
  private second = '';
  private third = '';
  private painted = 0;
  private card?: Duty['timetable'];
  constructor(cab: T.Object3D) {
    const g = new T.Group();
    g.name = 'Run box';
    g.position.set(0.439, 1.016, -1.076);
    g.rotation.set(-0.35, -0.285, 0, 'YXZ');
    const b = new Builder(),
      rubber = '#182323';
    plate(b, 0.279, 0.127, 0.049, 0.013, rubber, [0, 0, 0]);
    plate(b, 0.269, 0.115, 0.004, 0.007, '#ad8a55', [0, 0, 0.026]);
    plate(b, 0.265, 0.111, 0.005, 0.006, '#112020', [0, 0, 0.029]);
    for (const sign of [-1, 1]) {
      for (const h of [-1, 1]) {
        b.cyl(0.003, 0.0034, 0.006, '#a49672', [sign * 0.127, h * 0.05, 0.031], [Math.PI / 2, 0, 0], 8);
        b.box(0.0036, 0.0008, 0.001, rubber, [sign * 0.127, h * 0.05, 0.034], [0, 0, sign * 0.65]);
      }
      b.box(0.02, 0.012, 0.014, '#b88f53', [sign * 0.14, -0.01, -0.003]);
    }
    b.box(0.243, 0.012, 0.02, '#273936', [0, 0.061, 0.02]);
    b.box(0.233, 0.004, 0.006, '#af8955', [0, 0.066, 0.027]);
    this.reminder = new Reminder(g);
    const base = new Builder();
    for (const sign of [-1, 1]) {
      const x = 0.44 + sign * 0.07;
      base.box(0.015, 0.138, 0.016, rubber, [x, 0.913, -1.086]);
      base.box(0.044, 0.012, 0.052, '#594f43', [x, 0.85, -1.086]);
      base.box(0.033, 0.011, 0.03, '#92714a', [x, 0.864, -1.086]);
    }
    const casing = b.geometry();
    g.updateMatrix();
    casing.applyMatrix4(g.matrix);
    cab.add(new T.Mesh(pack(mergeGeometries([base.geometry(), casing])), enamel));
    const glass = new T.Mesh(new T.PlaneGeometry(0.24, 0.089), new T.MeshBasicMaterial({ map: this.glass }));
    this.window = glass;
    glass.name = 'Run box · display';
    glass.position.z = 0.032;
    g.add(glass);
    cab.add(g);
    this.glass.anisotropy = 2;
  }
  // Let a finger on the destination glass find the smaller physical
  // plunger directly below it. An out-of-date instruction is inert.
  invites(d: Duty, camera: T.PerspectiveCamera, x: number, y: number) {
    if (!doorKey(this.second) || this.second !== doorLine(d)) return false;
    this.xy.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight);
    this.touch.setFromCamera(this.xy, camera);
    const hit = this.touch.intersectObject(this.window, false)[0];
    return !!hit && hit.uv!.y <= 0.57;
  }
  call(d: Duty, camera: T.PerspectiveCamera, x: number, y: number) {
    if (this.third !== 'REMIND' || !this.reminder.enabled(d) || doorLine(d)) return false;
    this.xy.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight);
    this.touch.setFromCamera(this.xy, camera);
    if (this.reminder.paper.visible && this.touch.intersectObject(this.reminder.paper, false).length) return true;
    return !!this.touch.intersectObject(this.window, false).length;
  }
  step(d: Duty, dt: number) {
    this.reminder.step(d, dt);
    this.painted += dt;
    if (this.card !== d.timetable || this.painted >= 0.099) {
      this.card = d.timetable;
      this.painted = 0;
      this.show(d);
    }
  }
  show(d: Duty) {
    const turn = turnAhead(d, 62),
      t = d.stop.stop,
      sign = turn?.signal;
    const message = d.deskText;
    const parked = d.status === 'curb';
    const line = doorLine(d);
    const first = message
      ? message[0]
      : parked
        ? 'AT CURB'
        : sign
          ? 'LEFT  ' + (sign.axis ? 'E ' + sign.street + ' ST' : sign.x < 60 ? '5 AV' : 'MADISON')
          : (t.uptown ? 'MAD' : '5 AV') + ' / E ' + t.cross;
    const second = message
      ? message[1]
      : line
        ? line
        : parked
          ? d.model.stepwells.frontTarget
            ? 'OPEN'
            : 'SHUT'
          : turn
            ? Math.max(0, Math.round((turn.ahead * FT) / 5) * 5) + ' FT'
            : lower(d, d.route.delta(d.s, d.stop.s) * FT);
    const third = message || line ? '' : this.reminder.lit ? 'REMIND' : clock(d.start + d.stop.due);
    if (first === this.first && second === this.second && third === this.third) return;
    this.first = first;
    this.second = second;
    this.third = third;
    const pen = this.image.getContext('2d')!;
    pen.fillStyle = '#071b1b';
    pen.fillRect(0, 0, 512, 184);
    pen.fillStyle = '#896034';
    pen.fillRect(10, 95, 492, 3);
    pen.textBaseline = 'middle';
    pen.textAlign = 'center';
    pen.font = 'bold 86px "Barlow Condensed", sans-serif';
    pen.fillStyle = message || turn ? '#ffbd57' : '#ffde90';
    pen.fillText(first, 256, 48, 486);
    pen.font = 'bold 77px "Barlow Condensed", sans-serif';
    pen.fillStyle = '#ffde90';
    if (line) {
      if (doorKey(line)) {
        pen.fillStyle = line === 'OPEN DOORS' ? '#ffcd72' : '#afeac7';
        pen.fillRect(10, 99, 492, 83);
        pen.fillStyle = '#172223';
      }
      pen.font = 'bold 78px "Barlow Condensed", sans-serif';
      pen.fillText(second, 256, 143, 464);
    } else if (message) {
      pen.fillStyle = '#fff1cf';
      pen.fillText(second, 256, 141, 480);
    } else {
      pen.fillText(second, 132, 141, 241);
      if (third === 'REMIND') {
        pen.fillStyle = '#ffcd72';
        pen.fillRect(254, 99, 248, 83);
        pen.fillStyle = '#172223';
        pen.fillText(third, 378, 143, 226);
      } else {
        pen.fillStyle = '#affac8';
        pen.fillText(third, 390, 141, 217);
      }
    }
    this.glass.needsUpdate = true;
  }
}
