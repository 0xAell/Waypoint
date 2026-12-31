import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { smooth } from '../core/math';
import type { Duty } from './duty';

// The tally machine takes one slip. The rider's ticket owns it until
// we make the announcement or reach their stop. A service turn can
// reuse the box, so a paper from yesterday must never answer today.
const width = 0.224,
  length = 0.092;
export class Reminder {
  private readonly roll = canvasTexture(736, 304, () => {});
  readonly paper = new T.Mesh(
    new T.PlaneGeometry(width, length),
    new T.MeshBasicMaterial({ map: this.roll, alphaTest: 0.44 }),
  );
  private notes?: Duty['notes'];
  private punched = -1;
  private feed = 0;
  private last = '';
  lit = false;
  constructor(private bed: T.Object3D) {
    this.paper.name = 'Passenger reminder';
    this.paper.visible = false;
    bed.add(this.paper);
  }
  private print(name: string, stop: string, done: boolean) {
    const text = done ? 'Thank you' : name;
    const label = text + ' · ' + stop;
    if (label === this.last) return;
    this.last = label;
    const p = (this.roll.image as HTMLCanvasElement).getContext('2d')!;
    p.clearRect(0, 0, 736, 304);
    p.fillStyle = done ? '#25483b' : '#6f2c1b';
    p.fillRect(0, 0, 736, 304);
    p.fillStyle = '#e5c396';
    p.fillRect(0, 0, 736, 12);
    const stock = p.createLinearGradient(0, 143, 0, 304);
    stock.addColorStop(0, '#f7dfab');
    stock.addColorStop(0.75, '#e2ba86');
    stock.addColorStop(1, '#a27d57');
    p.fillStyle = stock;
    p.fillRect(0, 148, 736, 156);
    p.fillStyle = done ? '#d4f2c4' : '#ffe1ac';
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.font = 'bold 109px "Barlow Condensed", sans-serif';
    p.fillText(text.toUpperCase(), 368, 82, 558);
    p.fillStyle = '#271810';
    p.font = 'bold 114px "Barlow Condensed", sans-serif';
    p.fillText(stop, 368, 222, 677);
    for (const x of [46, 690]) {
      p.fillStyle = done ? '#e3bc83' : '#da9d5a';
      p.save();
      p.translate(x, 78);
      p.rotate(Math.PI / 4);
      p.fillRect(-17, -17, 34, 34);
      p.restore();
    }
    p.save();
    p.globalCompositeOperation = 'destination-out';
    for (let x = 0; x <= 736; x += 23) {
      p.beginPath();
      p.arc(x, 0, 6, 0, Math.PI * 2);
      p.fill();
    }
    for (const x of [0, 736, ...(done ? [46, 690] : [])]) {
      p.beginPath();
      p.arc(x, x === 0 || x === 736 ? 148 : 78, 26, 0, Math.PI * 2);
      p.fill();
    }
    p.restore();
    this.paper.userData.legend = label;
    this.roll.needsUpdate = true;
  }
  private current(d: Duty) {
    const n = d.notes;
    return (
      d.circulate &&
      !d.operation.detailed &&
      !!n.favor &&
      n.asked &&
      (d.index < n.favor.to || (d.index === n.favor.to && d.status === 'approach'))
    );
  }
  private due(d: Duty) {
    return (
      !d.deskText &&
      this.current(d) &&
      !d.relief.operating &&
      d.status === 'approach' &&
      d.notes.requested(d.index, d.route.delta(d.s, d.runningTo.s))
    );
  }
  // Both the visible slip and the amber field beneath it address the
  // same passenger. Re-check on release, even during a frame skip.
  enabled(d: Duty) {
    return this.lit && this.notes === d.notes && this.due(d);
  }
  press(d: Duty) {
    if (!this.current(d) || d.model.windshield.reduced) return;
    const wrist = new T.Euler(-0.085, -0.41, 0.93);
    this.bed.updateMatrix();
    d.model.gesture.useDesk('announce', {
      holder: this,
      held: () => false,
      aim: (point, normal, angle) => {
        point.set(0.052, -0.022, 0.032).applyMatrix4(this.bed.matrix);
        normal.set(0, 0, 1).applyQuaternion(this.bed.quaternion);
        angle.setFromEuler(wrist);
      },
    });
  }
  step(d: Duty, dt: number) {
    const n = d.notes;
    if (n !== this.notes) {
      this.notes = n;
      this.punched = -1;
      this.feed = 0;
    }
    const now = this.current(d);
    const reduced = d.model.windshield.reduced;
    // A signal is credited immediately. Let the finger land on the lit
    // field before the little punch commits. If the player takes the
    // wheel back with both hands, the mechanism still completes.
    const hand = d.model.gesture;
    const landing =
      n.helped &&
      this.punched < 0 &&
      !reduced &&
      hand.holding(this) &&
      !(hand.active?.contact?.holder === this && hand.touch > 0.94);
    if (n.helped && this.punched < 0 && !landing) this.punched = d.time;
    const age = this.punched < 0 ? 0 : d.time - this.punched;
    const keep = now && (!n.helped || age < 2.55);
    this.lit = keep && (landing || this.due(d));
    this.feed = reduced ? Number(keep) : Math.max(0, Math.min(1, this.feed + (keep ? 2.3 : -3.35) * dt));
    const sheet = this.paper;
    sheet.visible = this.feed > 0;
    if (!sheet.visible) return;
    const punch = n.helped && !landing;
    this.print(n.patron, n.alertText, punch);
    const stroke = reduced || !punch ? 0 : 0.061 * Math.max(0, 1 - Math.abs(age - 0.07) / 0.076);
    const f = smooth(0, 1, this.feed) * (1 - stroke);
    // As the strip feeds, reveal new paper exactly at the slot. Keep the
    // type the same physical size throughout the motion.
    sheet.position.set(0, 0.064 + length * f * 0.5, 0.018);
    if (sheet.scale.y !== f) {
      sheet.scale.y = f;
      const uv = sheet.geometry.attributes.uv;
      uv.setY(2, 1 - f);
      uv.setY(3, 1 - f);
      uv.needsUpdate = true;
    }
  }
}
