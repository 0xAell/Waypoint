import * as T from 'three';
import { Builder, enamel } from '../core/builder';
import { pack } from './packing';
import { BUS } from './physics';

const pin = .61, drop = .349, saddle = .427;
const steel = '#414345', soot = '#252932', nut = '#937758';
const axial: [number, number, number] = [0, 0, -Math.PI / 2];
const along: [number, number, number] = [Math.PI / 2, 0, 0];

// The front pressing widens below the steering knuckle. The rear arm
// takes the narrower gap between the inner tyre and the low floor, then
// turns back in under the deck to meet the end of the dropped beam.
function upright(rear: boolean) {
  const b = new Builder();
  const outline = rear ? [
    [.574, -.36], [.605, -.379], [.657, -.374], [.672, -.314],
    [.684, -.284], [.698, -.257], [.698, .029], [.676, .029],
    [.676, -.246], [.667, -.282], [.655, -.312], [.604, -.312], [.574, -.329],
  ] : [
    [.574, -.36], [.605, -.379], [.714, -.379], [.787, -.316],
    [.787, -.021], [.767, .039], [.709, .039], [.7, -.008],
    [.7, -.298], [.664, -.312], [.604, -.312], [.574, -.329],
  ];
  const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)));
  b.extrude(shape, .117, steel, [0, 0, -.0585]);
  // A retaining bolt through the crossmember and a pair of thrust washers.
  b.cyl(.016, .016, .17, nut, [pin, -drop, 0], along, 6);
  for (const s of [-1, 1])
    b.cyl(.027, .027, .007, '#65564c', [pin, -drop, s * .078], along, 10);
  if (rear) {
    b.cyl(.095, .082, .081, '#302d2c', [.717, 0, 0], axial, 12);
    b.cyl(.054, .047, .014, steel, [.677, 0, 0], axial, 8);
  } else {
    // The nose continues inside the brake drum at full steering lock.
    b.cyl(.054, .066, .274, '#303238', [.845, 0, 0], axial, 12);
    b.cyl(.084, .088, .079, '#302d2c', [.816, 0, 0], axial, 12);
    b.cyl(.075, .076, .016, '#70645a', [.865, 0, 0], axial, 12);
    b.cyl(.042, .046, .017, nut, [.708, 0, 0], axial, 8);
  }
  return b;
}

function beam() {
  const b = new Builder();
  b.box(1.241, .064, .139, soot);
  for (const s of [-1, 1]) {
    b.box(1.208, .009, .147, '#4b4141', [0, .032 * s, 0]);
    b.cyl(.036, .036, .151, soot, [pin * s, 0, 0], along, 12);
    b.cyl(.073, .068, .012, steel, [saddle * s, .041, 0], undefined, 10);
  }
  return b;
}

function spring() {
  const b = new Builder();
  b.lathe([
    [.041, 0], [.056, .058], [.065, .17], [.065, .31], [.054, .455],
    [.054, .545], [.065, .69], [.065, .83], [.056, .942], [.041, 1],
  ], '#1d2126', undefined, undefined, 10);
  b.cyl(.057, .057, .082, '#817164', [0, .5, 0], undefined, 10);
  return b;
}

/** Both axles pivot below the aisle. The hubs stay concentric with the
 * wheels even when one wheel drops. Each rubber spring spans two moving
 * seats, one bolted to the chassis and the other to the beam. */
export function suspension(root: T.Group, body: T.Group, paint: Builder, radius: number) {
  const batch = (builder: Builder, name: string, n = 2) => {
    const mesh = new T.InstancedMesh(pack(builder.geometry()), enamel, n);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name;
    root.add(mesh);
    return mesh;
  };
  const arms = [batch(upright(false), 'Front axle'), batch(upright(true), 'Rear axle')];
  const beams = batch(beam(), 'Axle beams'), springs = batch(spring(), 'Air springs', 4);
  const stations = [BUS.front, BUS.rear];
  for (const z of stations) for (const s of [-1, 1])
    paint.cyl(.075, .073, .018, steel, [s * saddle, .334, z], undefined, 10);
  const frame = new T.Matrix4(), shaft = new T.Matrix4(), part = new T.Matrix4();
  const lower = new T.Vector3(), span = new T.Vector3(), across = new T.Vector3(), back = new T.Vector3();
  function follow(travel: Float64Array) {
    frame.compose(body.position, body.quaternion, body.scale);
    back.setFromMatrixColumn(frame, 2);
    for (let i = 0; i < 2; i++) {
      const z = stations[i], left = travel[2 * i], right = travel[2 * i + 1];
      const slope = (right - left) / (2 * pin);
      const cos = 1 / Math.hypot(1, slope), sin = slope * cos;
      // Allow for the extra span along a tilted beam. Its two end
      // bearings must still sit exactly over the pins in the uprights.
      shaft.set(
        1, -sin, 0, 0,
        slope, cos, 0, radius - drop + (left + right) * .5,
        0, 0, 1, z,
        0, 0, 0, 1,
      );
      beams.setMatrixAt(i, shaft);
      // The rolled ends are tucked into both seats. Split the angle
      // between the seats to keep the rings clear on the compressed side.
      across.setFromMatrixColumn(frame, 0);
      across.x += cos;
      across.y += sin;
      across.normalize();
      for (let j = 0; j < 2; j++) {
        const k = 2 * i + j, x = j ? saddle : -saddle;
        part.makeRotationY(j ? 0 : Math.PI).setPosition(0, radius + travel[k], z);
        arms[i].setMatrixAt(j, part);
        lower.set(x, .036, 0).applyMatrix4(shaft);
        span.set(x, .336, z).applyMatrix4(frame).sub(lower);
        springs.setMatrixAt(k, part.makeBasis(across, span, back).setPosition(lower));
      }
      arms[i].instanceMatrix.needsUpdate = true;
    }
    beams.instanceMatrix.needsUpdate = springs.instanceMatrix.needsUpdate = true;
  }
  follow(new Float64Array(4));
  for (const mesh of [...arms, beams, springs]) {
    mesh.computeBoundingSphere();
    mesh.boundingSphere!.radius += .36;
  }
  return follow;
}
