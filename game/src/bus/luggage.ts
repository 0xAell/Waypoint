import * as T from 'three';
import { Builder, canvasTexture } from '../core/builder';
import { ease, plate } from '../core/joinery';
import { BUS } from './physics';

const { PI, sin, cos } = Math;
const leather = '#43272a', dark = '#281b1e', hide = '#754333',
  brass = '#a88653', glint = '#c4a06a', cord = '#dfc093';
const horizontal: [number, number, number] = [-PI / 2, 0, 0];
const along: [number, number, number] = [PI / 2, 0, 0];
const across: [number, number, number] = [0, 0, PI / 2];
const shelf = 1.165;
let stock: T.MeshLambertMaterial | undefined;

// Two luggage tickets, the bookplate and a postmarked envelope share
// one sheet. Keep the type in the lit scene so it goes dark at night.
function stationery() {
  if (stock) return stock;
  const map = canvasTexture(1024, 512, c => {
    const ink = '#273e40', red = '#933d30', cream = '#f1dfb0';
    const word = (text: string, x: number, y: number, size: number, tone: string) => {
      c.font = `700 ${size}px "Barlow Condensed",sans-serif`;
      c.fillStyle = tone;
      c.fillText(text, x, y);
    };
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate((i % 2) * 512, Math.floor(i / 2) * 256);
      c.fillStyle = i === 2 ? '#e6c889' : cream;
      c.fillRect(0, 0, 512, 256);
      if (i < 2) {
        const tone = i ? red : ink;
        c.fillStyle = tone;
        c.fillRect(0, 0, 126, 256);
        c.strokeStyle = tone;
        c.lineWidth = 8;
        c.strokeRect(19, 17, 475, 222);
        c.strokeStyle = cream;
        c.beginPath();
        c.arc(65, 132, 48, 0, 2 * PI);
        c.stroke();
        word('13', 65, 132, 66, cream);
        word('WAYPOINT', 309, 56, 41, tone);
        word(i ? 'HARBOUR' : 'CENTRAL', 309, 130, 93, tone);
        word(i ? 'GATE' : 'STATION', 309, 204, 50, tone);
      } else if (i === 2) {
        c.strokeStyle = '#693429';
        c.lineWidth = 6;
        c.strokeRect(15, 15, 482, 226);
        c.lineWidth = 2;
        c.strokeRect(24, 24, 464, 208);
        word('WAYPOINT', 256, 58, 40, ink);
        word('LOST PROPERTY', 256, 125, 65, red);
        word('13  JUNE', 256, 193, 42, ink);
        for (const x of [77, 322]) c.fillRect(x, 191, 113, 5);
      } else {
        c.fillStyle = red;
        c.fillRect(393, 19, 88, 92);
        word('13', 436, 63, 65, cream);
        c.save();
        c.translate(374, 74);
        c.rotate(-.231);
        c.strokeStyle = ink;
        c.lineWidth = 5;
        c.beginPath();
        c.arc(0, 0, 52, 0, 2 * PI);
        c.stroke();
        word('POST', 0, 0, 29, ink);
        for (const y of [-21, 0, 21]) {
          c.beginPath();
          c.moveTo(48, y);
          c.bezierCurveTo(61, y - 14, 86, y + 14, 104, y);
          c.stroke();
        }
        c.restore();
        word('PARCEL ROOM', 217, 118, 45, red);
        word('Central Station', 220, 183, 52, ink);
        c.fillStyle = red;
        c.fillRect(70, 217, 301, 4);
      }
      c.restore();
    }
  });
  stock = new T.MeshLambertMaterial({ map });
  return stock;
}

class Labels {
  private positions: number[] = [];
  private uv: number[] = [];

  print(index: number, x: number, y: number, z: number, w: number, d: number, yaw = PI) {
    const c = cos(yaw), s = sin(yaw);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [1, 1], [0, 1], [0, 0]]) {
      const dx = (u - .5) * w, dz = (.5 - v) * d;
      this.positions.push(x + dx * c + dz * s, y, z + dz * c - dx * s);
      this.uv.push((index % 2 + .006 + .988 * u) / 2, 1 - (Math.floor(index / 2) + .012 + .976 * (1 - v)) / 2);
    }
  }

  mount(parent: T.Group) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    const sheet = new T.Mesh(g, stationery());
    sheet.receiveShadow = true;
    sheet.name = 'Luggage tickets and postmarks';
    parent.add(sheet);
  }
}

// The binding turns over both shoulders of the case. Keep a solid edge
// on each side where it catches light along the curve.
function binding(b: Builder, x: number, top: number, z: number, span: number, string = false, cross = false) {
  const ring: number[] = [], faces: number[] = [];
  const r = string ? .008 : .021;
  const rise = string ? (cross ? .0045 : .003) : .004;
  const w = string ? .0024 : .017;
  const point = (u: number, v: number, a: number) => {
    const i = ring.length / 3;
    const X = u + rise * sin(a), Y = v + rise * cos(a);
    ring.push(u, v, -w, X, Y, -w, X, Y, w, u, v, w);
    if (i) for (let n = i; n < i + 3; n++) faces.push(n - 4, n - 3, n, n, n - 3, n + 1);
  };
  point(-span / 2, shelf, -PI / 2);
  for (const side of [-1, 1]) for (let i = 0; i <= 4; i++) {
    const a = (i - (side < 0 ? 4 : 0)) * PI / 8;
    point(side * (span / 2 - r) + r * sin(a), top - r + r * cos(a), a);
  }
  point(span / 2, shelf, PI / 2);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(ring, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  if (cross) g.rotateY(PI / 2);
  b.add(g, string ? cord : leather, [x, 0, z]);
}

function strap(b: Builder, x: number, top: number, z: number, w: number) {
  binding(b, x, top, z, w);
  const y = (shelf + top) / 2, l = x - w / 2 - .004;
  for (const side of [-1, 1]) {
    b.box(.008, .008, .046, brass, [l - .003, y + .024 * side, z]);
    b.box(.007, .052, .007, glint, [l - .003, y, z + .02 * side]);
  }
  b.box(.012, .029, .005, brass, [l - .004, y + .008, z]);
  b.cyl(.004, .004, .006, glint, [l, y + .038, z], across, 7);
}

function valise(b: Builder, labels: Labels, front: boolean) {
  const x = front ? .926 : .863, z = front ? BUS.front : BUS.rear;
  const w = front ? .323 : .43, h = front ? .129 : .254;
  const seam = shelf + h * .56, lid = shelf + h;
  const near = x - w / 2;
  b.box(w - .022, .003, .501, dark, [x, shelf + .0015, z]);
  ease(b, w, h * .56, .51, .016, front ? '#273d3b' : '#55332c', [x, (shelf + seam) / 2, z]);
  ease(b, w, h * .44, .51, .021, front ? '#3a524e' : '#694336', [x, (seam + lid) / 2, z]);
  plate(b, w, .509, .016, .02, dark, [x, seam, z], horizontal, 0);
  plate(b, w + .002, .511, .005, .02, hide, [x, seam + .003, z], horizontal, 0);
  for (const side of [-1, 1]) {
    strap(b, x, lid, z + .155 * side, w);
    const corner = z + .215 * side;
    b.box(.007, .029, .036, brass, [near, lid - .032, corner]);
    b.cyl(.006, .006, .009, glint, [near, lid - .032, corner], across, 7);
    // The handle turns in brass sockets inset into the lid.
    b.box(.044, .008, .037, hide, [x, lid + .003, z + .081 * side]);
    b.box(.032, .021, .022, brass, [x, lid + .014, z + .081 * side]);
    b.cyl(.006, .006, .037, glint, [x, lid + .017, z + .081 * side], across, 8);
  }
  const curve = new T.CatmullRomCurve3([[-.081, .019], [-.065, .042], [0, .05], [.065, .042], [.081, .019]]
    .map(([u, v]) => new T.Vector3(x, lid + v, z + u)));
  b.add(new T.TubeGeometry(curve, 10, .0115, 7, false), leather);
  b.box(.009, .04, .057, brass, [near - .003, seam, z]);
  b.box(.008, .019, .029, dark, [near - .007, seam, z]);
  b.cyl(.006, .006, .007, glint, [near - .011, seam, z], across, 8);
  // Thread the tag through the brass eyelet and round one socket.
  const tag = x - w * .265, yaw = -PI / 2 + (front ? -.115 : .137);
  labels.print(front ? 0 : 1, tag, lid + .0016, z, .149, .076, yaw);
  const u = tag - .063 * cos(yaw) - .027 * sin(yaw);
  const v = z - .027 * cos(yaw) + .063 * sin(yaw);
  b.cyl(.006, .006, .002, brass, [u, lid + .002, v], undefined, 10);
  b.cyl(.003, .003, .002, dark, [u, lid + .003, v], undefined, 8);
  const loop = new T.CatmullRomCurve3([
    new T.Vector3(u, lid + .004, v), new T.Vector3(x - .027, lid + .014, z - .063),
    new T.Vector3(x - .017, lid + .008, z - .082), new T.Vector3(x - .035, lid + .004, z - .087),
  ], true);
  b.add(new T.TubeGeometry(loop, 14, .0013, 4, true), cord);
}

function ledger(b: Builder, labels: Labels) {
  const x = -.925, z = BUS.front;
  const y = shelf + .058;
  for (const h of [shelf + .005, y - .005])
    plate(b, .268, .374, .01, .011, hide, [x + .005, h, z], horizontal, .0015);
  b.box(.258, .039, .358, '#dbba81', [x, y - .029, z]);
  for (const h of [.022, .039]) b.box(.259, .002, .359, '#ab7749', [x, shelf + h, z]);
  b.cyl(.03, .03, .372, leather, [x - .131, shelf + .029, z], along, 10);
  b.box(.002, .002, .349, leather, [x - .108, y, z]);
  for (const d of [-1, 1]) {
    b.box(.032, .002, .005, brass, [x + .112, y, z + d * .175]);
    b.box(.005, .002, .028, brass, [x + .126, y, z + d * .164]);
  }
  for (let i = 0; i < 4; i++) {
    b.box(.024, .003, .044, ['#813335', '#25514e', '#bf8a54', '#813335'][i],
      [x + .135, shelf + .017 + .007 * i, z - .096 + .065 * i]);
    b.cyl(.031, .031, .009, brass, [x - .131, shelf + .029, z - .142 + .095 * i], along, 10);
  }
  labels.print(2, x + .013, y + .0016, z + .027, .207, .104);
  // A short pencil tucked under two loops.
  const v = z - .124;
  b.cyl(.005, .005, .174, '#df8c31', [x + .011, y + .005, v], across, 6);
  b.cyl(.005, .001, .015, '#f6ce91', [x + .105, y + .005, v], across, 6);
  b.cyl(.002, .0004, .005, '#2d2926', [x + .114, y + .005, v], across, 6);
  b.cyl(.006, .006, .009, brass, [x - .072, y + .005, v], across, 8);
  for (const k of [-.051, .074]) b.box(.013, .011, .017, leather, [x + k, y + .0055, v]);
}

function post(b: Builder, labels: Labels) {
  const x = -.863, z = BUS.rear, top = shelf + .134;
  ease(b, .382, .134, .456, .008, '#b17849', [x, shelf + .067, z]);
  b.box(.384, .017, .455, '#915834', [x, shelf + .061, z]);
  b.box(.228, .002, .117, '#d1b484', [x, top + .0008, z - .029]);
  labels.print(3, x, top + .0022, z - .029, .226, .113);
  // String crosses the lower margin to bind the letter to the parcel.
  for (const side of [-1, 1]) {
    binding(b, x + .136 * side, top, z, .456, true, true);
    binding(b, x, top, z + .017 + .097 * side, .382, true);
    b.box(.095, .002, .002, '#895336', [x + .143 * side, shelf + .083, z - .228], [0, 0, -.75 * side]);
  }
  b.cyl(.018, .02, .008, '#8e2730', [x + .136, top + .004, z - .08], undefined, 10);
  b.cyl(.012, .012, .003, '#b94937', [x + .136, top + .008, z - .08], undefined, 10);
}

/** Keep everything between the end rails of the shelf, clear of the
 * window sill, the hand poles and the elbows on the single seats. */
export function luggage(parent: T.Group, b: Builder) {
  const labels = new Labels();
  valise(b, labels, true);
  valise(b, labels, false);
  ledger(b, labels);
  post(b, labels);
  labels.mount(parent);
}
