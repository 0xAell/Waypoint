import * as T from 'three';
import { Builder, canvasTexture, glow, matte } from '../core/builder';
import { Rng } from '../core/math';
import { amberBounce, grain, nearby, rail, wash, type Point } from './craft';
import type { Route } from './route';
import type { Terrain } from './terrain';

const pine = '#895335', honey = '#bd854c', bark = '#553729', dark = '#312927';
const green = '#3e6760', steel = '#3d494b', trim = '#e0bf8e', brass = '#b48348';
const pi = Math.PI;

/** The noticeboard, climbing routes and a half-finished mug of tea sit
 * behind the physical sash and shutters. Paint at the depth of the sill. */
function windowInterior() {
  const map = canvasTexture(512, 344, (g, w, h) => {
    const rng = new Rng(262);
    const plaster = g.createLinearGradient(0, 0, 0, h);
    plaster.addColorStop(0, '#8d492b');
    plaster.addColorStop(.51, '#f5ab56');
    plaster.addColorStop(1, '#b06135');
    g.fillStyle = plaster;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 11; i++) {
      g.fillStyle = '#722b1d52';
      g.fillRect(0, i * 34, w, 3);
    }
    g.fillStyle = '#8b502e';
    g.fillRect(32, 54, 263, 182);
    g.fillStyle = '#eec87c';
    g.fillRect(43, 65, 241, 160);
    for (let j = 0; j < 21; j++) {
      g.strokeStyle = j % 4 ? '#93642d62' : '#6f553292';
      g.beginPath();
      g.ellipse(128, 132, j * 3 + 4, j * 2.7 + 1, j * .037, 0, 7);
      g.stroke();
    }
    g.strokeStyle = '#75382b';
    g.lineWidth = 4;
    g.stroke(new Path2D('M66 87Q143 96 155 122Q161 151 211 149Q253 155 214 206'));
    for (const x of [81, 234, 311]) {
      g.save();
      g.translate(x, 135 + rng.range(-36, 59));
      g.rotate(rng.range(-.28, .28));
      g.fillStyle = '#f0d594';
      g.fillRect(-26, -31, 52, 62);
      g.fillStyle = '#65412b';
      g.fillRect(-21, -26, 42, 42);
      g.fillStyle = '#493028';
      g.fillRect(-2, -32, 4, 5);
      g.restore();
    }
    wash(g, 397, 96, 192, 219, '#ffe394cd');
    g.fillStyle = '#ffebaa';
    g.beginPath();
    g.arc(396, 79, 22, 0, 7);
    g.fill();
    g.fillStyle = '#4a3227';
    g.fillRect(393, 0, 6, 58);
    g.fill(new Path2D('M332 78L375 41L414 41L456 78Z'));
    g.fillRect(0, 298, w, 46);
    for (let j = 0; j < 6; j++) {
      g.fillStyle = rng.pick(['#6e3e26', '#6c502e', '#83412b']);
      g.fillRect(12 + j * 21, 299, 18, -rng.range(47, 88));
    }
    g.fillStyle = '#57301f';
    g.fillRect(324, 254, 52, 45);
    g.lineWidth = 8;
    g.strokeStyle = '#57301f';
    g.beginPath();
    g.arc(376, 272, 13, -.5 * pi, .5 * pi);
    g.stroke();
    for (let i = 0; i < 4; i++) g.fillRect(156, 282 - i * 14, rng.range(77, 114), 12);
    grain(g, 8, 188);
  });
  return new T.MeshBasicMaterial({ map });
}

function windowKit(b: Builder, small: Builder, x: number, z: number) {
  b.box(2.232, 1.633, .18, dark, [x, 1.724, z]);
  for (const side of [-1, 1]) {
    b.box(.121, 1.572, .123, trim, [x + side * 1.033, 1.732, z + .121]);
    b.box(2.269, .104, .194, trim, [x, 1.724 + side * .74, z + .153]);
    const u = x + side * 1.343;
    small.box(.477, 1.592, .089, green, [u, 1.732, z + .056]);
    for (let i = -4; i <= 4; i++) small.box(.401, .107, .057, '#5d8063', [u, 1.732 + i * .14, z + .109], [.246, 0, 0]);
    small.box(.458, .065, .041, steel, [u, 1.198, z + .153]);
  }
  b.box(.075, 1.511, .074, pine, [x, 1.732, z + .141]);
  b.box(2.06, .062, .066, pine, [x, 1.951, z + .145]);
  small.box(2.348, .106, .372, honey, [x, .923, z + .191]);
}

function badge() {
  const map = canvasTexture(526, 180, (g, w, h) => {
    g.fillStyle = '#1d3e37';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d3ab6d';
    g.lineWidth = 4;
    g.strokeRect(9, 9, w - 18, h - 18);
    g.textAlign = 'center';
    g.letterSpacing = '7px';
    g.fillStyle = '#f2d49d';
    g.font = '700 95px "Barlow Condensed"';
    g.fillText('PINEWOOD', w / 2, 99);
    g.font = '600 44px "Barlow Condensed"';
    g.fillText('RANGER POST', w / 2, 150);
    grain(g, 14, 855);
  });
  const panel = new T.Mesh(new T.PlaneGeometry(2.437, .835), new T.MeshBasicMaterial({ map }));
  panel.rotation.y = pi / 2;
  panel.position.set(3.727, 3.723, 0);
  return panel;
}

export function rangerPost(x: number, y: number, z: number, yaw: number, terrain: Terrain) {
  const site = new T.Group();
  site.position.set(x, y, z);
  site.rotation.y = yaw;
  const b = new Builder(), l = new Builder(), u = new Builder();
  const walls = new Builder();
  const chimney = new T.Vector3(-2.33, 6.5, -.873);
  b.box(7.235, 1.324, 5.231, '#64564d', [0, -.175, 0]);
  b.box(6.984, 2.726, 4.976, bark, [0, 1.712, 0]);
  for (let i = 0; i < 10; i++) {
    const h = .562 + i * .266;
    for (const side of [-1, 1]) {
      const c = i % 2 ? pine : '#77492f';
      b.box(7.182, .274, .129, c, [0, h, side * 2.489], [side * .123, 0, 0]);
      b.box(.129, .274, 5.159, c, [side * 3.472, h, 0], [0, 0, -side * .123]);
    }
  }
  const roof = new T.Shape();
  roof.moveTo(-3.29, 2.97);
  roof.lineTo(0, 5.221);
  roof.lineTo(3.29, 2.97);
  roof.lineTo(3.29, 3.147);
  roof.lineTo(0, 5.427);
  roof.lineTo(-3.29, 3.147);
  b.extrude(roof, 8.055, '#314c46', [-4.027, 0, 0], [0, pi / 2, 0]);
  const gable = new T.Shape();
  gable.moveTo(-2.893, 2.928);
  gable.lineTo(0, 5.372);
  gable.lineTo(2.893, 2.928);
  b.extrude(gable, 7.137, pine, [-3.57, 0, 0], [0, pi / 2, 0]);
  b.box(8.093, .134, .225, steel, [0, 5.398, 0]);
  for (const side of [-1, 1]) {
    b.box(8.132, .179, .196, honey, [0, 3.007, side * 3.241]);
    b.box(.133, 1.936, .139, trim, [side * 3.61, 4.126, 0]);
    for (const sign of [-1, 1]) {
      b.box(.174, 2.762, .185, bark, [sign * 3.448, 1.772, side * 2.509]);
      rail(b, [sign * 4.003, 3.049, side * 3.283], [sign * 4.003, 5.32, 0], .181, honey);
      rail(b, [sign * 3.447, 2.425, side * 2.51], [sign * 3.447, 3.053, side * 3.191], .106, honey);
    }
    for (let i = -6; i <= 6; i++) rail(u, [i * .618, 5.419, 0], [i * .618, 3.163, side * 3.282], .051, '#677c66');
  }
  b.box(7.214, .178, .146, bark, [0, 2.866, 2.559]);
  b.box(2.57, .932, .132, brass, [3.644, 3.723, 0], [0, pi / 2, 0]);
  b.box(.762, 1.593, .813, '#895847', [-2.33, 5.223, -.873]);
  b.box(.846, .139, .972, '#76635c', [-2.33, 5.948, -.873]);
  b.cyl(.184, .204, .621, steel, [-2.33, 6.145, -.873], undefined, 8);
  b.cyl(.101, .303, .159, steel, [-2.33, 6.503, -.873], undefined, 8);

  const material = windowInterior();
  windowKit(b, u, -1.382, 2.548);
  const front = new T.Mesh(new T.PlaneGeometry(1.994, 1.421), material);
  front.position.set(-1.382, 1.726, 2.646);
  const end = new Builder();
  windowKit(walls, end, 0, 3.542);
  b.merge(walls, [0, 0, 0], pi / 2);
  u.merge(end, [0, 0, 0], pi / 2);
  const side = new T.Mesh(new T.PlaneGeometry(1.994, 1.421), material);
  side.position.set(3.64, 1.726, 0);
  side.rotation.y = pi / 2;

  const door = 1.97;
  b.box(1.318, 2.328, .158, honey, [door, 1.564, 2.523]);
  b.box(1.088, 2.193, .111, green, [door, 1.564, 2.585]);
  l.box(.77, .641, .042, '#f2b268', [door, 2.098, 2.644]);
  for (const x of [-.407, 0, .407]) b.box(.073, .768, .061, bark, [door + x, 2.092, 2.685]);
  b.box(.873, .045, .061, bark, [door, 2.087, 2.69]);
  for (const z of [-.231, .231]) u.box(.349, .98, .043, '#284f42', [door + z, 1.087, 2.646]);
  u.cyl(.081, .071, .126, brass, [door + .433, 1.397, 2.713], [pi / 2, 0, 0], 8);
  b.box(1.681, .186, .584, honey, [door, .431, 2.721]);
  b.box(1.914, .228, .623, bark, [door, .259, 3.018]);
  u.box(.236, .584, .097, steel, [.868, 2.24, 2.625]);
  rail(u, [.868, 2.524, 2.683], [.868, 2.524, 2.95], .069, steel);
  b.cyl(.093, .22, .194, steel, [.868, 2.474, 2.943], undefined, 8);
  l.cyl(.134, .112, .336, '#ffc372', [.868, 2.234, 2.943], undefined, 8, 2.51);
  b.cyl(.166, .117, .1, brass, [.868, 2.064, 2.943], undefined, 8);

  // Roughly hewn flagstones follow the bank from the front step.
  for (let i = 0; i < 11; i++) {
    const z0 = i * .546 + 3.647;
    const x0 = door + .128 * Math.sin(i * .71);
    const wx = x + x0 * Math.cos(yaw) + z0 * Math.sin(yaw);
    const wz = z - x0 * Math.sin(yaw) + z0 * Math.cos(yaw);
    const dy = terrain.surface(wx, wz) - y;
    const rise = .045 + Math.max(0, i - 8) * .132;
    u.box(1.127, rise + .148, .49, i % 2 ? '#837867' : '#756f62', [x0, dy + (rise - .148) * .5, z0], [0, .056 * Math.sin(i * .86), 0]);
  }
  // Kindling stacked crosswise under the eave.
  for (let row = 0; row < 3; row++) for (let i = 0; i < 7 - row; i++) {
    const z0 = 1.014 + i * .222 + row * .111;
    const h = row * .188 + .353;
    u.cyl(.102, .103, .832, bark, [3.577, h, z0], [0, 0, pi / 2], 7);
    u.cyl(.084, .091, .021, '#dba56b', [3.996, h, z0], [0, 0, pi / 2], 7);
  }

  site.add(b.mesh(amberBounce(.087)), l.mesh(glow, false), front, side, badge(), nearby(98, u.mesh(matte, false)));
  return { site, chimney };
}

export function laneFence(route: Route, terrain: Terrain, b: Builder, l: Builder) {
  const s = route.stops[7];
  const rng = new Rng(833);
  const distance = route.at(s).hw + route.at(s).bay + 5.4;
  let last: Point | undefined;
  for (let i = -4; i <= 4; i++) {
    const q = route.offset(s + i * 5, distance + Math.abs(i) * .25);
    const y = terrain.surface(q.x, q.z);
    const base: Point = [q.x, y - .22, q.z];
    const crown: Point = [q.x + rng.range(-.15, .15), y + rng.range(1.84, 2.07), q.z + rng.range(-.15, .15)];
    rail(b, base, crown, .128, bark, true);
    const head = new Builder(), eyes = new Builder();
    head.cyl(.11, .113, .082, brass, [0, -.06, 0], undefined, 7);
    head.add(new T.IcosahedronGeometry(.221, 1), '#e7d6b8', [0, .156, 0], [.11, .24, .08], [.92, 1, 1]);
    head.box(.194, .136, .148, '#cfb990', [0, .017, .087]);
    head.cone(.047, .097, dark, [0, .073, .202], undefined, 4);
    for (const side of [-1, 1]) {
      head.ball(.076, dark, [side * .085, .167, .175], [1, 1.1, .59], 6);
      eyes.ball(.039, '#9ce6be', [side * .085, .166, .216], 1, 6, 2.08);
    }
    b.merge(head, crown, q.yaw - pi * .5);
    l.merge(eyes, crown, q.yaw - pi * .5);
    if (last) for (const h of [.571, 1.165]) {
      rail(b, [last[0], last[1] + h, last[2]], [base[0], base[1] + h, base[2]], .09, '#795538');
    }
    last = base;
  }
}
