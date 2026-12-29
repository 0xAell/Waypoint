import * as T from 'three';
import { Builder, enamel, matte, roundedRect } from '../core/builder';
import { plate } from '../core/joinery';
import { smooth } from '../core/math';
import { crest } from './hardware';
import type { RimShade } from './rimShade';
import { pack } from './packing';

const black = '#241b1d',
  nickel = '#a8a59c',
  brass = '#b89460',
  ink = '#182023';
const across: [number, number, number] = [Math.PI / 2, 0, 0];

/** Waxed thread along the inside edge of the leather wrap. Follow the
 * actual rear-facing facet of the casting to within half a millimetre.
 * One triangle strip per stitch, in the same draw as the moving rim. */
function seam(b: Builder, radius: number, index: boolean) {
  const pos: number[] = [], triangles: number[] = [];
  const pitch = 2 * Math.PI / 176;
  const slope = Math.tan(Math.PI / 12);
  for (let i = 0; i < 176; i++) {
    const a = (i + .5) * pitch;
    if (index && Math.abs(a - Math.PI * .5) < .074) continue;
    const first = pos.length / 3;
    for (const j of [-1, 1]) {
      const angle = a + j * pitch * .289;
      for (const side of [-1, 1]) {
        const tuck = .00293 - j * .00039 - side * .00061;
        const r = radius - tuck;
        pos.push(r * Math.cos(angle), r * Math.sin(angle), .01838 - slope * tuck);
      }
    }
    triangles.push(first,first+1,first+2,first+2,first+1,first+3);
  }
  const thread = new T.BufferGeometry();
  thread.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  thread.setIndex(triangles);
  thread.computeVertexNormals();
  b.add(thread, '#9f7356');
}

/** Finger grooves are moulded into the back. Keep the front round so
 * the tips can slide over the inlay and onto the next section of rim. */
function bakelite(b: Builder, radius: number, lined: boolean) {
  const rim = new T.TorusGeometry(radius, 0.018, 12, 160);
  const p = rim.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const angle = Math.atan2(p.getY(i), p.getX(i));
    const z = p.getZ(i),
      back = Math.max(0, -z / 0.018);
    // The service driver's closed pads hug the actual back of the
    // moulding. Keep the flutes low to clear the index during transfer.
    const ridge = lined ? 0.00039 : 0.0024;
    p.setZ(i, z - ridge * back * back * (1 + Math.cos(40 * angle)));
  }
  rim.computeVertexNormals();
  b.add(rim, black);
  b.add(new T.TorusGeometry(radius - .0056, .00158, 6, 112), '#562d29', [0, 0, .01547]);
  seam(b, radius, lined);
  if (!lined) return;
  // A short ivory index at twelve, with two brass shoulders. Its arcs
  // follow the round grip and stay within 0.5 mm of the moulding.
  for (const i of [-1, 0, 1]) {
    const arc = i ? 0.0105 : 0.073;
    const part = new T.TorusGeometry(radius, 0.01846, 12, i ? 2 : 7, arc);
    b.add(part, i ? '#ad8356' : '#efdbb5', undefined, [0, 0, Math.PI * 0.5 + i * 0.052 - arc * 0.5]);
  }
}

function spoke(b: Builder, d: number) {
  // Rolled edges and three punched apertures, each a little smaller
  // towards the grip. Ferrules finish below the driver's finger tips.
  const s = roundedRect(-0.097, -0.018, 0.194, 0.036, 0.011) as T.Shape;
  for (let i = 0; i < 3; i++) {
    const r = 0.0101 - i * 0.0014,
      u = d * (0.038 * i - 0.034);
    const hole = new T.Path();
    hole.absarc(u, 0, r, 0, Math.PI * 2, true);
    s.holes.push(hole);
  }
  const g = new T.ExtrudeGeometry(s, {
    depth: 0.008,
    bevelThickness: 0.0015,
    bevelSize: 0.001,
    bevelSegments: 1,
    curveSegments: 6,
  });
  g.translate(0, 0, -0.004);
  b.add(g, nickel, [d * 0.125, 0.012, 0], [0, 0, d * 0.113]);
  plate(b, 0.031, 0.042, 0.014, 0.009, '#312529', [d * 0.208, 0.022, 0], [0, 0, 0.113 * d]);
  b.box(0.004, 0.042, 0.015, brass, [d * 0.2, 0.021, 0], [0, 0, 0.113 * d]);
}

export function handwheel(root: T.Group, radius: number, shade?: RimShade) {
  const wheel = new Builder();
  bakelite(wheel, radius, !!shade);
  for (const d of [-1, 1]) spoke(wheel, d);
  plate(wheel, 0.034, 0.191, 0.011, 0.011, nickel, [0, -0.129, 0]);
  wheel.box(0.014, 0.15, 0.012, ink, [0, -0.121, 0]);
  plate(wheel, 0.04, 0.025, 0.014, 0.008, '#312529', [0, -0.212, 0]);
  wheel.box(0.04, 0.004, 0.015, brass, [0, -0.204, 0]);
  wheel.cyl(0.064, 0.052, 0.064, black, [0, 0, 0.002], across, 36);
  wheel.cyl(0.062, 0.064, 0.009, nickel, [0, 0, 0.032], across, 36);
  wheel.cyl(0.058, 0.059, 0.008, ink, [0, 0, 0.036], across, 36);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const x = Math.sin(a) * 0.058,
      y = Math.cos(a) * 0.058;
    wheel.cyl(0.0028, 0.0037, 0.005, brass, [x, y, 0.04], across, 9);
    wheel.box(0.0037, 0.0009, 0.0009, ink, [x, y, 0.0424], [0, 0, 0.5 - a]);
  }
  const brasswork = new T.Mesh(pack(wheel.geometry()), shade?.material ?? enamel);
  {
    // Edge wear and a narrow worn flank where the rim meets a spoke.
    // Keep the finish in the casting so it rolls with the wheel.
    const { position: p, color: c, normal: n } = brasswork.geometry.attributes;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const a = Math.atan2(y, x);
      const edge = smooth(0.207, 0.244, Math.hypot(x, y));
      const rubbed =
        (0.81 + 0.12 * Math.cos(2 * a) + 0.07 * Math.sin(43 * a + 4.6)) * (0.89 + 0.11 * Math.sin(12 * a + 0.54));
      const grain = Math.sin(403 * x - 195 * y + 154 * z) * 0.038;
      // The punched metal is oxidised along the cut edges. Around the boss
      // and inside each socket a thin shadow separates it from the leather.
      const spoke = Math.abs(x) > .061 && Math.abs(x) < .2 && Math.abs(y) < .045 && Math.abs(z) < .006;
      const cut = spoke ? .52 + .48 * Math.abs(n.getZ(i)) : 1;
      const contact = spoke ? .74 + .26 * smooth(.055,.082,Math.abs(x)) * (1 - smooth(.17,.199,Math.abs(x))) : 1;
      const value = (0.937 + 0.082 * Math.max(0, Math.cos(87 * y + 1.38)) + grain) * contact * cut;
      c.setXYZ(
        i,
        c.getX(i) * value + 0.014 * edge * rubbed,
        c.getY(i) * value + 0.006 * edge * rubbed,
        c.getZ(i) * value + 0.003 * edge * rubbed,
      );
    }
  }
  brasswork.name = 'Bakelite rim and spokes';
  const boss = new Builder();
  boss.cyl(0.052, 0.053, 0.012, brass, [0, 0, 0.042], across, 40);
  boss.cyl(0.048, 0.05, 0.012, '#193f40', [0, 0, 0.044], across, 40);
  boss.add(new T.TorusGeometry(0.0485, 0.0011, 5, 40), nickel, [0, 0, 0.0495]);
  crest(boss, boss, [0, 0, 0.05], 0.086, 1);
  const button = new T.Mesh(pack(boss.geometry()), shade?.contact.receive(matte) ?? matte);
  button.name = 'Horn pad';
  root.add(brasswork, button);
  return new HornStroke(button);
}

/** One stroke of the spring-loaded button. Lift off the rim before
 * reaching across. The hand and button move together while in contact. */
export class HornStroke {
  private time = 0.49;
  private queued = false;
  phase = 0;
  reach = 0;
  lift = 0;
  touch = 0;
  height = 0.053;
  constructor(private button: T.Mesh) {}

  tap() {
    if (this.time >= 0.49) this.time = 0;
    else if (this.time > 0.13) this.queued = true;
  }

  get pending() {
    return this.time === 0;
  }
  update(dt: number, waitForGrip = false) {
    if (this.time >= 0.49 || (this.pending && waitForGrip)) return;
    this.time += dt;
    if (this.queued && this.time >= 0.49) {
      this.queued = false;
      this.time -= 0.49;
    }
    const t = (this.phase = Math.max(0, Math.min(this.time, 0.49 - this.time)));
    this.lift = smooth(0, 0.055, t) * 0.073 + smooth(0.084, 0.14, t) * 0.035;
    this.reach = smooth(0.036, 0.149, t);
    this.touch = smooth(0.108, 0.166, t);
    this.button.position.z = -0.005 * smooth(0.166, 0.202, t);
    this.height = 0.053 + this.button.position.z;
  }
}
