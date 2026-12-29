import * as T from 'three';
import { Builder, matte } from '../core/builder';
import { plate } from '../core/joinery';
import { pack } from './packing';
import type { Point } from './coachwork';

// The 16 × 10 cm print sits just under the binding of the visor. Even the
// bottom of its paper border stays more than 38 cm above the driver's eye.
const width = .16, height = .1, margin = .007;
const centre: Point = [-.204, 2.285, -5.33];
const angle = new T.Euler(.143, -.012, -.049);
const tilt = new T.Quaternion().setFromEuler(angle);
const edge = width / 2 + margin, top = height / 2 + margin;
const curl = (x: number, y: number) => .0019 * (x / edge) ** 2 + .0053 * Math.max(0, -y / top) ** 2;

function bend(g: T.BufferGeometry) {
  const p = g.getAttribute('position');
  if (!g.getAttribute('color'))
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  const tint = g.getAttribute('color');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    if (p.getZ(i) >= 0) {
      const d = ((x + .031) / .016) ** 2 + ((y - .049) / .009) ** 2;
      const shadow = 1 - .47 * Math.exp(-d);
      tint.setXYZ(i, tint.getX(i) * shadow, tint.getY(i) * shadow, tint.getZ(i) * shadow);
    }
    p.setZ(i, p.getZ(i) + curl(x, y));
    if (Math.abs(x) > edge - .001 && Math.abs(y) > top - .001)
      p.setXY(i, x - Math.sign(x) * .0015, y - Math.sign(y) * .0015);
  }
  g.computeVertexNormals();
  return g;
}

/** A small spring clip stays on the visor, even on an empty run. Its
 * padded foot touches the same point on the curled print on every bus. */
export function visorClip(b: Builder) {
  const x = -.031, y = top - .008;
  const contact = new T.Vector3(x, y, curl(x, y) + .0015).applyQuaternion(tilt).add(new T.Vector3(...centre));
  const at = contact.x, pin = 2.362;
  const axis: Point = [0, 0, Math.PI / 2];
  b.box(.022, .019, .004, '#65534a', [at, contact.y + .009, contact.z - .0046], [.143, 0, 0]);
  plate(b, .03, .026, .016, .005, '#936438', [at, pin, -5.322], [.143, 0, 0]);
  b.cyl(.0046, .0046, .033, '#3c3530', [at, pin, -5.311], axis, 9);
  for (const d of [-1, 1]) b.cyl(.0031, .0031, .006, '#c9bb9a', [at + d * .016, pin, -5.311], axis, 8);
  const dy = pin - contact.y, dz = -5.309 - (contact.z + .002);
  b.box(.016, Math.hypot(dy, dz), .003, '#d1a352',
    [at, pin - dy / 2, -5.309 - dz / 2], [Math.atan2(dz, dy), 0, 0]);
  plate(b, .018, .019, .004, .003, '#c89345', [at, pin + .008, -5.306], [.39, 0, 0], 0);
  for (let i = 0; i < 3; i++) b.box(.013, .0012, .003, '#84592e',
    [at, pin + .006 + .0032 * i, -5.304 + .0013 * i]);
  b.cyl(.0028, .0028, .021, '#372f2b', [at, contact.y, contact.z + .0028], axis, 9);
}

function paper() {
  const b = new Builder();
  b.add(new T.BoxGeometry(2 * edge, 2 * top, .0018, 12, 8), '#fff1d5');
  // A few ruled lines, a stamp and a cancellation on the side visible
  // from the platform. No text or personal details are printed here.
  const line = (x: number, y: number, w: number, h: number, tone: string) =>
    b.add(new T.PlaneGeometry(w, h, 4, 4), tone, [x, y, -.00131], [0, Math.PI, 0]);
  line(0, .001, .0008, .081, '#b7a384');
  for (let i = 0; i < 3; i++) line(-.043, -.006 - i * .012, .061, .0011, '#ac9c82');
  line(-.065, .034, .026, .029, '#a76447');
  b.add(new T.RingGeometry(.009, .01, 21), '#6a5849', [-.054, .03, -.00182], [0, Math.PI, 0]);
  const mesh = b.mesh(matte, false);
  pack(bend(mesh.geometry));
  return mesh;
}

export class VisorCard {
  readonly root = new T.Group();
  private print = new T.MeshLambertMaterial({ color: '#fffbf7', emissive: '#787570', vertexColors: true });

  constructor() {
    this.root.name = 'Visor postcard';
    this.root.visible = false;
    this.root.position.set(...centre);
    this.root.quaternion.copy(tilt);
    const front = new T.Mesh(bend(new T.PlaneGeometry(width, height, 16, 10)), this.print);
    front.position.z = .0015;
    front.name = 'Souvenir print';
    this.root.add(paper(), front);
  }

  /** The owner can replace, clear and reuse the texture between shifts. */
  set(texture: T.CanvasTexture | null) {
    if (texture === this.print.map) return;
    this.print.emissiveMap = this.print.map = texture;
    this.print.needsUpdate = true;
    this.root.visible = !!texture;
  }
}
