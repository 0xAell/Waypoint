import * as T from 'three';
import { Leaf } from './reading';
import { lerp, smooth } from '../core/math';
import { ease, plate } from '../core/joinery';
import { Paint, half, brass, iron, ink, milk, pool, vec, curve, beam } from './art';
import { aisleX, lastRow, rowSpacing } from './layout';
import { pocket } from './valise';
import { stowaway, lapCount } from './sundries';
import { porcelain, teaCup } from './pantry';
import { serviceAt, surfaceFrame } from './cabinet';
import { steam } from './counters';
import { lendingCard, pictureBook } from './printshop';

export type Look = 'ledger' | 'cat' | 'read' | 'serve' | 'tea';
const rowTen = lastRow + 2 * rowSpacing;

function station(z: number) {
  return { x: aisleX(z), z };
}
export const stops = [station(serviceAt(4)), station(serviceAt(2)), station(rowTen)];
export const stopsText = ['Lending desk', 'Night teas', 'Row ten'];
export const address = (index: number) => [0, 2, 0, 1, 1][index] ?? 0;
export const readerText = [
  'The lending desk',
  'Visit row ten',
  'Return the book',
  'Set out a saucer',
  'Visit Marmalade',
];

function closedBook() {
  const p = new Paint();
  ease(p.b, 0.201, 0.032, 0.265, 0.005, '#e7c995', [0, 0.024, 0]);
  for (const y of [0.003, 0.044]) {
    plate(p.b, 0.215, 0.28, 0.008, 0.007, '#194246', [0, y, 0], [half, 0, 0], 0.001);
  }
  ease(p.b, 0.017, 0.046, 0.277, 0.006, '#1a3438', [-0.103, 0.023, 0]);
  for (const s of [-1, 1]) {
    p.b.box(0.003, 0.051, 0.009, brass, [-0.113, 0.025, s * 0.098]);
    p.b.box(0.188, 0.003, 0.003, brass, [0, 0.048, s * 0.121]);
    p.b.box(0.003, 0.003, 0.242, brass, [s * 0.092, 0.048, 0]);
  }
  p.b.cyl(0.05, 0.05, 0.003, brass, [0.002, 0.048, 0], undefined, 24);
  p.b.cyl(0.042, 0.042, 0.003, '#194246', [0.016, 0.05, -0.011], undefined, 24);
  p.b.box(0.019, 0.003, 0.065, '#c45038', [0.05, 0.025, 0.134]);
  p.b.box(0.009, 0.027, 0.029, '#ecaf52', [-0.112, 0.023, 0.061]);
  p.b.box(0.011, 0.018, 0.019, '#ce4227', [-0.113, 0.023, 0.061]);
  return p.finish();
}

function counter(index: number) {
  return index === 0 ? surfaceFrame(4, 1) : surfaceFrame(2, -1);
}
function teaService(p: T.Group) {
  const service = new Paint();
  const { b } = service;
  teaCup(service, 0.236, 0.001, 0.067, 1);
  pool(p, 0.212, 0.067, 0.399, 0.388, ink, 0.86, 0.004);
  // A squat stoneware pot, lid, spout and handle. The driver's cup is always warm.
  b.ball(0.092, '#377174', [0.236, 0.093, -0.128], [1.1, 0.964, 1], 16);
  b.cyl(0.062, 0.057, 0.036, brass, [0.236, 0.153, -0.128]);
  b.ball(0.028, ink, [0.236, 0.185, -0.128], [1, 0.641, 1], 9);
  b.cyl(0.074, 0.055, 0.02, '#184243', [0.236, 0.012, -0.128]);
  curve(
    b,
    [
      [0.17, 0.067, -0.128],
      [0.125, 0.099, -0.128],
      [0.101, 0.156, -0.128],
      [0.079, 0.169, -0.128],
    ],
    0.017,
    '#356567',
  );
  b.torus(0.056, 0.009, brass, [0.334, 0.097, -0.128]);
  pool(p, 0.234, -0.122, 0.33, 0.23, ink, 0.87, 0.005);
  const dish = new Paint();
  porcelain(dish, 0.035, 0.002, 0.143, 0.91, true);
  pool(dish.group, 0.051, 0.133, 0.29, 0.234, ink, 0.91, 0.003);
  const saucer = dish.finish();
  const ripple = new T.Mesh(
    new T.RingGeometry(0.93, 1, 32),
    new T.MeshBasicMaterial({ color: '#eafdf5', transparent: true, depthWrite: false }),
  );
  ripple.position.set(0.035, 0.0191, 0.143);
  ripple.rotation.x = -half;
  saucer.add(ripple);
  p.add(service.finish(), saucer);
  // Steam disappears into the shadow beneath the shelf.
  const vapor = steam(p, 0.236, 0.092, 0.065, 0.14, 5);
  return (time: number, move: number) => {
    saucer.visible = move >= 0;
    saucer.position.set(0, 0.048 * (1 - smooth(0, 0.46, move)), 0.164 * (1 - smooth(0, 0.536, move)));
    const sip = lapCount(move),
      progress = sip % 1;
    ripple.visible = sip > 0 && sip < 4;
    ripple.material.opacity = 0.87 * (1 - progress);
    ripple.scale.setScalar(0.004 + 0.046 * progress);
    vapor(time);
  };
}

function deskProps(p: T.Group) {
  const work = new Paint(),
    { b } = work;
  // Stamps, ink pad, two pencils, brass reading light.
  b.box(0.119, 0.025, 0.088, '#42232c', [0.262, 0.016, 0.125]);
  b.box(0.103, 0.003, 0.069, '#b24331', [0.263, 0.029, 0.125]);
  b.box(0.102, 0.019, 0.057, '#453021', [0.275, 0.014, 0.022]);
  b.box(0.115, 0.011, 0.066, brass, [0.275, 0.028, 0.022]);
  b.cyl(0.017, 0.026, 0.063, '#553222', [0.275, 0.062, 0.022]);
  b.ball(0.033, '#813c2c', [0.275, 0.097, 0.022], [0.8, 1.16, 0.8], 10);
  for (const s of [-1, 1]) {
    const x = 0.194 + s * 0.012;
    beam(b, [x - 0.02, 0.016, -0.041], [x + 0.015, 0.016, 0.152], 0.006, s === 1 ? '#ba4934' : '#294235');
    b.cone(0.006, 0.02, '#d59858', [x - 0.021, 0.016, -0.051], [-half, 0, 0.17], 7);
  }
  b.cyl(0.066, 0.077, 0.023, iron, [-0.287, 0.013, -0.137]);
  b.cyl(0.009, 0.013, 0.246, brass, [-0.287, 0.141, -0.137]);
  b.box(0.189, 0.018, 0.019, brass, [-0.206, 0.257, -0.137]);
  b.cyl(0.034, 0.061, 0.046, '#1b5454', [-0.119, 0.237, -0.137]);
  work.l.cyl(0.052, 0.054, 0.009, milk, [-0.119, 0.212, -0.137], undefined, 16, 1.64);
  p.add(work.finish());
  return lendingCard(p);
}

/** A small, optional story played directly at three places along the aisle. */
export class Reader {
  readonly desk = counter(0);
  readonly tea = counter(1);
  readonly animal;
  private service = teaService(this.tea);
  private seal = deskProps(this.desk);
  private atlas = pictureBook();
  private book = closedBook();
  private lapArm = new T.Group();
  private barArm = new T.Group();
  readonly inBag = closedBook();
  private spot = vec(0, 0, 0);
  private rest = vec(0, 0, 0);
  private time = -1;
  readonly leaf = new Leaf(this.atlas.group);
  private stroke = 3;
  private cheek = 1;
  look: Look = 'ledger';
  private atTea = false;
  private move = 0;

  constructor(parent: T.Group) {
    parent.add(this.desk, this.tea, this.atlas.group);
    this.rest.set(-0.182, 0, 0.041).applyQuaternion(this.tea.quaternion).add(this.tea.position);
    this.animal = stowaway(parent, this.rest);
    this.inBag.position.set(-0.061, 0.157, 0.048);
    this.inBag.rotation.set(1.406, 0.047, -0.12);
    this.inBag.scale.setScalar(0.734);
    const tray = new Paint(),
      seatBracket = new Paint(),
      clamp = new Paint();
    plate(tray.b, 0.619, 0.438, 0.029, 0.026, '#7b492f', [0, -0.061, 0], [half, 0, 0]);
    plate(tray.b, 0.58, 0.408, 0.01, 0.021, '#b28152', [0, -0.044, 0], [half, 0, 0]);
    ease(tray.b, 0.567, 0.052, 0.017, 0.007, '#6b422b', [0, -0.045, 0.211]);
    pool(tray.group, 0, 0, 0.76, 0.457, ink, 0.86, -0.038);
    for (const side of [-1, 1]) {
      const x = side * 0.202;
      tray.b.cyl(0.013, 0.013, 0.071, brass, [side * 0.288, -0.05, 0.211], undefined, 10);
      // The retractable brackets meet the bottom of the lectern and
      // the brass lip of the tea counter. The passenger version swivels
      // on an elbow fixed to the seat frame below the cushion.
      beam(clamp.b, [x, -0.071, 0.133], [x, -0.173, -0.139], 0.012, iron);
      clamp.b.box(0.035, 0.119, 0.028, iron, [x, -0.124, -0.132]);
      clamp.b.box(0.053, 0.103, 0.043, brass, [x, -0.151, -0.143]);
      clamp.b.cyl(0.008, 0.008, 0.027, ink, [x, -0.156, -0.111], [half, 0, 0], 9);
      beam(seatBracket.b, [x, -0.071, 0.064], [0.019, -0.139, -0.031], 0.015, iron);
    }
    const arm = seatBracket.b;
    beam(arm, [0.019, -0.073, -0.031], [0.019, -0.263, -0.031], 0.023, iron);
    beam(arm, [0.019, -0.259, -0.031], [0.079, -0.328, -0.343], 0.022, iron);
    for (const h of [-0.115, -0.163, -0.251]) arm.cyl(0.027, 0.027, 0.019, brass, [0.019, h, -0.031]);
    arm.cyl(0.043, 0.043, 0.126, iron, [0.078, -0.33, -0.36], [half, 0, 0], 14);
    arm.cyl(0.028, 0.028, 0.015, brass, [0.078, -0.33, -0.287], [half, 0, 0]);
    this.lapArm = seatBracket.finish();
    this.barArm = clamp.finish();
    this.atlas.group.add(tray.finish(), this.lapArm, this.barArm);
    this.atlas.group.scale.setScalar(0.89);
  }
  set(look: Look) {
    if (look !== 'read' || this.look !== 'read') this.leaf.reset();
    this.look = look;
    this.leaf.second = false;
  }
  setSaucer() {
    this.time = 0;
    this.stroke = 3;
  }
  get canPet() {
    return this.look === 'cat' || (this.time >= 7.82 && (this.look === 'tea' || this.look === 'serve'));
  }
  pet() {
    if (!this.canPet || this.stroke < 2.218) return false;
    this.stroke = 0;
    this.cheek *= -1;
    return true;
  }
  get purring() {
    return this.stroke < 2.217;
  }
  get coming() {
    return this.time >= 0 && this.time < 5.94;
  }
  update(t: number, dt: number, state: number, viewing: boolean, reduced: boolean) {
    if (state !== 4) this.time = -1;
    else if (reduced || this.time < 0) this.time = 8.35;
    else this.time = Math.min(8.35, this.time + dt);
    const go = this.time;
    this.atTea = state === 4;
    this.service(t, go);
    this.stroke = Math.min(3, this.stroke + dt);
    this.animal.update(
      t,
      go,
      this.tea.rotation.y,
      viewing && (this.look === 'cat' || this.look === 'tea' || this.purring),
      viewing && this.look === 'read',
      reduced,
      this.move,
      this.stroke,
      this.cheek,
    );
    this.seal.visible = state >= 3;
    this.inBag.visible = state === 2;
    this.book.visible = state !== 2 && !(viewing && this.look === 'read');
    if (state < 2) {
      if (this.book.parent !== this.animal.basket) this.animal.basket.add(this.book);
      this.book.position.set(...pocket(-0.052, 0, 0.029));
      this.book.rotation.set(1.497, 0, 0);
    } else {
      if (this.book.parent !== this.desk) this.desk.add(this.book);
      // The last book stays out by a finger's width. The red
      // ribbon peeks out at the top, above the row of sober bindings.
      this.book.position.set(0.246, 0.693 + 0.118, 0.007);
      this.book.rotation.set(0, half, half, 'ZXY');
      this.book.scale.setScalar(0.838);
    }
    if (state < 2) this.book.scale.setScalar(0.837);
    this.atlas.group.visible = viewing && this.look === 'read';
    if (this.atlas.group.visible) {
      this.move = this.leaf.tick(dt, reduced);
      this.atlas.turn(this.move);
      const panel = this.atlas.group;
      this.barArm.visible = this.atTea;
      this.lapArm.visible = !this.atTea;
      if (this.atTea) {
        panel.position.set(0.013, 0.067, 0.389).applyQuaternion(this.tea.quaternion).add(this.tea.position);
        panel.rotation.set(0, this.tea.rotation.y, 0, 'YXZ');
      } else {
        panel.position.copy(this.animal.basket.position).add(this.spot.set(0.533, 0.161, 0.183));
        panel.rotation.set(-0.108, 1.185, 0, 'YXZ');
      }
    }
  }
  turn() {
    this.leaf.second = true;
  }
  // Keep the centre of the subject on the free half of the screen.
  private margin() {
    return innerWidth <= innerHeight
      ? 0
      : Math.min(430, innerWidth * (innerWidth <= 740 ? 0.495 : 0.415)) + Math.max(14, innerWidth * 0.022);
  }
  offset(c: T.PerspectiveCamera) {
    c.setViewOffset(
      innerWidth,
      innerHeight,
      this.margin() * 0.5,
      innerWidth <= innerHeight ? innerHeight * 0.228 : 0,
      innerWidth,
      innerHeight,
    );
  }
  frame(cam: T.Vector3, aim: T.Vector3, since: number, aspect: number, reduced: boolean) {
    const angle = this.scene(cam, aim, since, reduced);
    const stacked = aspect <= 1;
    const width = aspect - this.margin() / innerHeight;
    const fit = Math.max(stacked ? 1.945 : 0.98, (this.look === 'cat' ? 1.073 : 1.24) / width);
    let spread = fit * Math.tan((angle * Math.PI) / 360);
    if (this.look === 'read' && this.leaf.near > 0) {
      const u = smooth(0, 1, this.leaf.near),
        panel = this.atlas.group;
      cam.lerp(this.spot.set(0, 1.059, 0.161).applyQuaternion(panel.quaternion).add(panel.position), u);
      aim.lerp(panel.position, u);
      spread = lerp(spread, Math.max(0.201 * (stacked ? 1.97 : 1), 0.273 / width) / 1.07, u);
    }
    return (360 / Math.PI) * Math.atan(spread);
  }
  private scene(cam: T.Vector3, aim: T.Vector3, since: number, reduced: boolean) {
    const part = reduced ? 1 : smooth(0, 1.29, since);
    const tea = this.look === 'serve' || this.look === 'tea';
    if (this.look === 'read' && this.atTea) {
      cam.set(0.022, 0.788, 0.869).applyQuaternion(this.tea.quaternion).add(this.tea.position);
      aim.set(0, 0.087, 0.392).applyQuaternion(this.tea.quaternion).add(this.tea.position);
      return 51;
    }
    if (this.look === 'cat' || this.look === 'read') {
      const lap = this.look === 'read';
      const place = this.animal.basket.position;
      const zoom = lap ? 0.084 : 0.054 * (1 - part);
      cam
        .copy(place)
        .add(
          this.spot.set((lap ? 0.962 : 0.723) + zoom, lap ? 0.867 + zoom : 0.523 + zoom, (lap ? 0.471 : 0.545) + zoom),
        );
      aim.copy(place).add(this.spot.set(lap ? 0.412 : 0.049, lap ? 0.155 : 0.176, lap ? 0.162 : 0.081));
      return lap ? 52 : 39;
    }
    const counter = tea ? this.tea : this.desk;
    cam
      .set(tea ? -0.046 : 0.033, tea ? 0.364 + 0.046 * part : 0.585, tea ? 0.734 + 0.132 * (1 - part) : 0.326)
      .applyQuaternion(counter.quaternion)
      .add(counter.position);
    aim
      .set(tea ? -0.078 : 0, tea ? 0.073 : 0, tea ? 0.055 : 0.046)
      .applyQuaternion(counter.quaternion)
      .add(counter.position);
    if (this.look === 'serve' && !reduced) {
      // Pan round to the floor and follow the reader on his way to tea.
      const t = this.time,
        body = this.animal.cat.position;
      const pan = smooth(0.234, 1.085, t),
        home = smooth(5.152, 5.953, t);
      const follow = pan * (1 - home),
        rise = smooth(4.13, 5.033, t);
      const approach = smooth(0.335, 1.666, t);
      const lead = lerp(2.607, 1.278, approach);
      const z = body.z - lead - 0.061 * rise;
      const x = aisleX(z) + 0.117 + 0.202 * rise;
      const h = lerp(0.983, 0.272, smooth(0.82, 1.617, t)) + 0.907 * rise;
      const fromX = aim.x - cam.x,
        fromY = aim.y - cam.y,
        fromZ = aim.z - cam.z;
      cam.lerp(this.spot.set(x, h, z), follow);
      // Interpolate rays by angle. A straight blend of target points
      // spins through the first 70 degrees in just a handful of frames.
      const turn = lerp(Math.atan2(fromX, fromZ), Math.atan2(body.x - cam.x, body.z - cam.z), follow);
      const dy = body.y + 0.152 + 0.056 * smooth(4.391, 4.709, t) - cam.y;
      const dist = lerp(Math.hypot(fromX, fromZ), Math.hypot(body.x - cam.x, body.z - cam.z), follow);
      aim.set(cam.x + dist * Math.sin(turn), cam.y + lerp(fromY, dy, follow), cam.z + dist * Math.cos(turn));
      const wide = smooth(3.964, 4.803, t);
      return lerp(56, lerp(39, 56, wide), follow) + 3 * (1 - part);
    }
    return (tea ? 56 : 52) + lerp(3, 0, part);
  }
}
