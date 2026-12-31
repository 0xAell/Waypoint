import * as T from 'three';
import { Builder, enamel, roundedRect } from '../core/builder';
import { ease } from '../core/joinery';
import { smooth } from '../core/math';
import { bead, butter, claret, gilt, ink, nickel, rubber, steel, type Metalwork, type Point } from './coachwork';
import type { CoachFinish } from './finish';
import { pack } from './packing';
import { footboard } from './footboard';

const half = Math.PI / 2;
const xAxis: Point = [0, 0, half], zAxis: Point = [half, 0, 0];
const axisX = 1.182, setback = .042, reach = .272;
const pinX = -.095, pinZ = .052, jackX = 1.014, jackY = 2.601;
const outward = .222, slide = .594;
const railY = 2.482, rollerZ = .621;
const bronze = '#b88548', edge = '#5c4134', brass = '#db9b4f';

export interface DoorLeaf {
  pivot: T.Group;
  carrier: T.Group;
  dir: number;
  anchor: number;
  rail?: T.Mesh;
}

/** Weather strip, grooved rubber insert and a contrasting nosing.
 * The moving sweeps clear the highest part of the tread by 4 mm. */
function threshold(b: Builder, lights: Builder, z: number, width: number, sliding: boolean) {
  b.box(.276, .039, width, ink, [1.112, .345, z]);
  b.box(.268, .036, width - .021, '#39383c', [1.109, .365, z]);
  b.box(.237, .02, width - .057, steel, [1.105, .388, z]);
  b.box(.018, .027, width - .032, '#dbac48', [1.24, .384, z]);
  b.box(.094, .043, width - .042, rubber, [1.201, .417, z]);
  b.box(.034, .012, width - .073, ink, [1.209, .442, z]);
  b.box(.012, .016, width - .06, bronze, [1.241, .43, z]);
  b.box(.266, .017, width - .142, rubber, [1.024, .4285, z]);
  const stripes = Math.round(width * 10);
  for (let i = 0; i < stripes; i++) {
    const mark = z + (i + .5 - stripes / 2) * (width - .183) / stripes;
    b.box(.229, .01, .024, '#d8b46c', [1.026, .442, mark]);
    b.box(.228, .004, .003, '#f5d791', [1.026, .445, mark - .01]);
  }
  for (let i = 0; i < 8; i++)
    b.box(.006, .002, width - .16, '#454042', [.924 + i * .029, .437, z]);
  // Interior lip, lamp and the service cover over the valve gear.
  b.box(.04, .162, width + .066, edge, [1.228, 2.568, z]);
  b.box(.044, .024, width + .067, ink, [1.228, sliding ? 2.514 : 2.494, z]);
  b.box(.031, .062, width + .114, '#214447', [1.186, 2.65, z]);
  b.cyl(.012, .014, width + .068, bronze, [1.154, 2.668, z], zAxis, 8);
  const lamp = sliding ? 1.059 : 1.137;
  ease(b, .102, .044, .234, .012, ink, [lamp, 2.506, z]);
  b.box(.083, .01, .215, bronze, [lamp, 2.484, z]);
  lights.box(.066, .011, .197, '#ffedcb', [lamp, 2.476, z]);
  if (sliding) b.box(.123, .086, .14, edge, [1.14, 2.546, z]);
  for (const d of [-1, 1]) {
    const line = z - d * width * .5, socket = line + d * setback;
    b.box(.111, 2.06, .026, ink, [1.195, 1.46, line + d * .002]);
    b.box(.01, 2.046, .031, bronze, [1.144, 1.46, line]);
    b.box(.102, .053, .114, rubber, [1.192, .418, socket]);
    // Each jamb carries a small courtesy light down at ankle height.
    b.box(.116, .065, .034, ink, [1.192, .578, line - .039 * d]);
    b.box(.026, .046, .033, bronze, [1.143, .578, line - .039 * d]);
    lights.box(.012, .031, .024, '#ffca77', [1.129, .578, line - .039 * d]);
    if (sliding) continue;
    // Straight top and bottom guides for the central runners.
    const track = socket + d * (reach / 2 - .003);
    b.box(.041, .011, reach + .058, ink, [axisX, .443, track]);
    for (const dx of [-.017, .017]) {
      b.box(.007, .008, reach + .058, nickel, [axisX + dx, .447, track]);
      b.box(.008, .011, reach + .058, steel, [axisX + dx, 2.477, track]);
    }
    b.cyl(.021, .021, .111, steel, [axisX, 2.606, socket], undefined, 12);
    b.cyl(.025, .025, .028, bronze, [axisX, 2.569, socket], undefined, 10);
    const anchor = z - .071 * d;
    b.box(.052, .056, .052, steel, [jackX, 2.653, anchor]);
    b.box(.082, .026, .082, ink, [jackX, 2.68, anchor]);
    b.cyl(.015, .015, .102, bronze, [jackX, jackY, anchor], undefined, 9);
  }
}

function aperture(kit: Metalwork, length: number, dir: number, lower: boolean) {
  const { paint, dark, metal } = kit;
  const base = lower ? .46 : 1.12, top = lower ? 1.117 : 2.466;
  const a = lower ? .636 : 1.197, b = lower ? 1.003 : 2.362;
  const z = (length - .006) * .5 * dir, w = length - .044;
  const pane = length - .151, r = lower ? .048 : .067;
  const skin = roundedRect(-w / 2, base, w, top - base, .009) as T.Shape;
  skin.holes.push(roundedRect(-pane / 2, a, pane, b - a, r, new T.Path()) as T.Path);
  paint.extrude(skin, .044, lower ? claret : butter, [.004, 0, z], [0, half, 0], 0, 5);
  for (const d of [-1, 1]) {
    const p: Point = [.026 + d * .022, (a + b) / 2, z];
    const turn: Point = [0, d * half, 0];
    bead(dark, pane, b - a, r, [[.021, -.001], [.016, .008], [.002, .011], [-.007, .005], [-.007, -.023]], rubber, p, turn);
    bead(metal, pane, b - a, r, [[.016, .008], [.013, .011], [.01, .01]], nickel, p, turn);
  }
}

/** The seats directly behind the centre opening need the full width of
 * their row when people stand up. Two rams push the pair clear of the
 * body before the panels slide apart along a telescoping top rail. */
function plug(parent: T.Group, frame: Builder, z: number) {
  const b = new Builder(), floorY = .381;
  b.box(.023, .023, 1.322, steel, [axisX - .033, railY, z]);
  b.box(.003, .006, 1.298, brass, [axisX - .046, railY, z]);
  for (const d of [-1, 1]) {
    // Full extension still leaves the bottom roller captured in its
    // channel, well outside the clear gangway between the leaves.
    const bottom = z + d * rollerZ, upper = z + d * .473;
    for (const [h, u] of [[railY, upper], [floorY, bottom]]) {
      frame.cyl(.026, .026, .282, '#2b4a48', [.976, h, u], xAxis, 10);
      frame.cyl(.029, .029, .034, steel, [.848, h, u], xAxis, 10);
      frame.cyl(.029, .029, .038, bronze, [1.098, h, u], xAxis, 10);
      frame.cyl(.016, .016, .011, ink, [1.122, h, u], xAxis, 9);
      b.cyl(.009, .009, .287, nickel, [1.002, h, u], xAxis, 9);
      b.box(.012, .021, .028, brass, [1.133, h, u]);
    }
    // Keep the lower cylinder under the tread. Only a narrow runner
    // projects through the slot at the outer edge of the steps.
    frame.box(.127, .01, .032, ink, [1.19, .442, bottom]);
    for (const s of [-1, 1]) frame.box(.127, .011, .005, nickel, [1.19, .443, bottom + .014 * s]);
    frame.box(.032, .201, .053, edge, [.86, 2.584, upper]);
    frame.box(.031, .201, .053, ink, [1.092, 2.584, upper]);
    b.box(.016, .121, .016, steel, [1.143, .434, bottom]);
    b.box(.03, .014, .018, steel, [1.152, .489, bottom]);
    b.cyl(.009, .009, .021, bronze, [axisX - .016, .489, bottom], undefined, 10);
    for (const u of [.375, .59]) {
      b.cyl(.01, .01, .022, bronze, [axisX - .023, railY, z + d * u], xAxis, 10);
      b.cyl(.005, .005, .034, ink, [axisX - .023, railY, z + d * u], xAxis, 6);
    }
  }
  const carriage = b.mesh(enamel, false);
  pack(carriage.geometry);
  carriage.name = 'Door crosshead';
  parent.add(carriage);
  return carriage;
}

function slideRail(kit: Metalwork, length: number, d: number) {
  const centre = d * length / 2;
  // Deep folded shoe on the inner side of the kickplate.
  for (const s of [-1, 1]) kit.metal.box(.033, .006, length - .024, steel, [-.012, .489 + s * .014, centre]);
  kit.dark.box(.008, .034, length - .024, ink, [.002, .489, centre]);
  kit.metal.box(.017, .032, length - .06, nickel, [.016, 2.469, centre]);
  kit.metal.box(.02, .021, length - .028, steel, [.017, railY, centre]);
  const b = new Builder();
  b.box(.022, .024, length - .026, bronze, [-.007, railY, centre]);
  for (const s of [-1, 1]) {
    b.box(.026, .005, length - .026, steel, [-.007, railY + .009 * s, centre]);
    b.box(.024, .024, .018, ink, [-.007, railY, centre + d * s * (length / 2 - .02)]);
  }
  for (const u of [.369, .588]) {
    b.cyl(.01, .01, .018, nickel, [.004, railY, d * u], xAxis, 10);
    b.cyl(.005, .005, .027, ink, [.004, railY, d * u], xAxis, 6);
  }
  const rail = b.mesh(enamel, false);
  rail.name = 'Intermediate door runner';
  pack(rail.geometry);
  return rail;
}

/** The front pair are inward gliders. As the crank turns, a pin on
 * the leaf slides along the header. Only half of each panel comes in. */
function leaf(finish: CoachFinish, glass: T.MeshStandardMaterial, z: number, width: number, d: number,
  sliding: boolean): DoorLeaf {
  const paint = new Builder(), metal = new Builder(), dark = new Builder();
  const length = width / 2 - setback;
  const pin = z - d * length;
  const pivot = new T.Group();
  pivot.name = 'Door spindle';
  pivot.position.set(axisX, 0, pin);
  const carrier = new T.Group();
  carrier.name = 'Sliding leaf';
  pivot.add(carrier);
  const mid = (length - .006) * d * .5;
  const parts = { paint, dark, metal };
  aperture(parts, length, d, false);
  aperture(parts, length, d, true);
  const seal = new T.Shape();
  seal.moveTo(-.01, -d * (length - .043));
  for (const [x, gap] of [[-.011,.013], [0,0], [.031,.002], [.061,.009], [.063,.043]])
    seal.lineTo(x, -d * (length - gap));
  seal.closePath();
  dark.extrude(seal, 2.015, ink, [0, .453, 0], [-half, 0, 0]);
  dark.box(.062, .026, length - .04, rubber, [.027, .466, mid]);
  dark.box(.06, .025, length - .044, ink, [.026, 2.455, mid]);
  dark.box(.052, 2.007, .029, ink, [.023, 1.46, .021 * d]);
  if (sliding) {
    dark.box(.056, 2.006, .032, rubber, [.022, 1.46, 0]);
    metal.box(.009, 2.003, .021, nickel, [.05, 1.46, .007 * d]);
  } else {
    metal.cyl(.018, .018, 2.003, nickel, [0, 1.46, 0], undefined, 12);
    metal.cyl(.011, .011, .029, steel, [0, .4665, d * reach], undefined, 10);
    metal.cyl(.012, .012, .052, nickel, [0, 2.471, d * reach], undefined, 10);
    for (const y of [.529, 1.099, 2.408]) {
      metal.cyl(.024, .024, .085, steel, [0, y, 0], undefined, 10);
      metal.box(.057, .065, .055, steel, [.021, y, d * .021]);
      metal.cyl(.01, .012, .068, gilt, [.024, y, .038 * d], xAxis, 8);
    }
  }
  // A low pane gives the driver a view of boots beside the step. The
  // waist strips between the two panes line up with the body mouldings.
  metal.box(.058, .045, length - .071, gilt, [.026, 1.13, mid]);
  metal.box(.058, .022, length - .071, gilt, [.026, 1.055, mid]);
  metal.box(.059, .082, length - .071, steel, [.026, .548, mid]);
  for (const y of [.526, .565]) metal.box(.061, .004, length - .081, nickel, [.026, y, mid]);
  for (const end of [.075, length - .074]) {
    metal.cyl(.007, .008, .065, nickel, [.026, .546, d * end], xAxis, 8);
    dark.box(.004, .01, .002, ink, [.058, .546, d * end], [.414, 0, 0]);
  }
  const grip = .413 * d;
  for (const y of [1.122, 2.414]) {
    dark.cyl(.026, .027, .023, ink, [-.005, y, grip], xAxis, 10);
    metal.cyl(.013, .014, .069, nickel, [-.041, y, grip], xAxis, 9);
    metal.cyl(.023, .022, .035, steel, [-.075, y, grip], undefined, 10);
    dark.cyl(.021, .021, .012, ink, [-.075, y + (y < 2 ? .022 : -.022), grip], undefined, 10);
  }
  metal.cyl(.016, .016, 1.29, brass, [-.075, 1.768, grip], undefined, 11);
  const rail = sliding ? slideRail(parts, length, d) : undefined;
  pivot.add(rail ?? armature(d));
  const panel = finish.assemble(parts);
  panel.name = 'Moving door panel';
  // Author the grain and scuff pattern in the same coordinates as the
  // surrounding metal. The pivot still rotates around the spindle.
  panel.geometry.translate(axisX, 0, pin);
  panel.position.set(-axisX, 0, -pin);
  const window = new T.Mesh(new T.PlaneGeometry(length - .128, 1.75), glass);
  window.name = 'Door glass';
  window.position.set(.026, 1.499, mid);
  window.rotation.y = half;
  window.userData.glass = true;
  window.renderOrder = 5;
  carrier.add(panel, window);
  return { pivot, carrier, dir: d, anchor: z - d * .071, rail };
}

function armature(d: number) {
  // The long end of the crank carries a roller in the transverse yoke.
  // The short end is coupled to the pneumatic ram above it.
  const crank = new Builder();
  const arm = Math.hypot(pinX, pinZ);
  crank.box(arm, .021, .04, steel, [pinX / 2, 2.536, d * pinZ / 2], [0, Math.atan2(d * pinZ, -pinX), 0]);
  crank.box(.034, .021, reach, steel, [0, 2.536, d * reach / 2]);
  crank.cyl(.017, .017, .021, bronze, [0, 2.536, d * reach], undefined, 10);
  crank.cyl(.011, .011, .038, nickel, [0, 2.512, d * reach], undefined, 10);
  crank.cyl(.025, .025, .028, bronze, [0, 2.543, 0], undefined, 11);
  crank.cyl(.023, .023, .029, ink, [pinX, 2.54, d * pinZ], undefined, 11);
  crank.cyl(.012, .012, .099, nickel, [pinX, 2.578, d * pinZ], undefined, 11);
  crank.cyl(.019, .02, .012, gilt, [pinX, 2.63, d * pinZ], undefined, 6);
  const drive = crank.mesh(enamel, false);
  pack(drive.geometry);
  return drive;
}

/** Common sleeve and polished ram on the two gliders. Both are made
 * to length, with enough overlap even at the end of the longer stroke. */
function actuators(parent: T.Group, count: number) {
  const stock = new Builder(), shaft = new Builder();
  stock.cyl(.029, .029, .053, ink, [0, 0, 0], undefined, 10);
  stock.cyl(.032, .033, .307, '#265152', [0, 0, .186], zAxis, 12);
  for (const z of [.04, .333]) {
    stock.cyl(.041, .041, .031, steel, [0, 0, z], zAxis, 12);
    for (const d of [-1, 1]) stock.cyl(.009, .009, .018, nickel, [.031 * d, 0, z + .014], zAxis, 7);
  }
  stock.cyl(.024, .028, .034, bronze, [0, 0, .347], zAxis, 10);
  shaft.cyl(.013, .013, .337, nickel, [0, 0, -.191], zAxis, 12);
  shaft.cyl(.021, .022, .022, bronze, [0, 0, -.031], zAxis, 7);
  shaft.cyl(.024, .024, .037, steel, [0, 0, 0], undefined, 12);
  const batch = (part: Builder, name: string) => {
    const mesh = new T.InstancedMesh(pack(part.geometry()), enamel, count);
    mesh.name = name;
    mesh.boundingSphere = new T.Sphere(new T.Vector3(1.1, jackY, -2.2), 3.21);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(mesh);
    return mesh;
  };
  const yoke = new Builder();
  for (const d of [-1, 1]) {
    yoke.box(reach + .052, .016, .011, steel, [-reach / 2, 0, d * .018]);
    yoke.box(.013, .016, .045, bronze, [-reach / 2 + d * (reach / 2 + .019), 0, 0]);
  }
  yoke.cyl(.014, .014, .013, bronze, [0, -.012, 0], undefined, 9);
  return [batch(stock, 'Door cylinders'), batch(shaft, 'Door pistons'), batch(yoke, 'Door guides')];
}

export function fitDoors(parent: T.Group, inside: Builder, finish: CoachFinish, glass: T.MeshStandardMaterial,
  leaves: DoorLeaf[], stations: [[number, number], [number, number]]) {
  const diffusers = [new Builder(), new Builder()];
  footboard(parent, inside, stations[0][0]);
  const crosshead = plug(parent, inside, stations[1][0]);
  for (const [index, [z, width]] of stations.entries()) {
    const sliding = index === 1;
    threshold(inside, diffusers[index], z, width, sliding);
    for (const sign of [1, -1]) {
      const moving = leaf(finish, glass, z, width, sign, sliding);
      leaves.push(moving);
      parent.add(moving.pivot);
    }
  }
  const lamps = diffusers.map(strip => {
    const light = new T.MeshBasicMaterial({ vertexColors: true });
    parent.add(strip.mesh(light, false));
    return light.color;
  });
  const [sleeves, shafts, guides] = actuators(parent, 2);
  const matrix = new T.Matrix4();
  let last = -1, back = -1;
  return (fraction: number, rear = fraction) => {
    if (last === fraction && back === rear) return;
    last = fraction;
    back = rear;
    lamps[0].setScalar(.24 + 2.61 * smooth(.018, .349, fraction));
    lamps[1].setScalar(.24 + 2.61 * smooth(.043, .416, rear));
    // A small delay in the air line to the rear pair. Complete the
    // plug stroke before the runners pass the edges of the bodywork.
    const extension = crosshead.position.x = outward * smooth(.029, .419, rear);
    const separation = slide * smooth(.373, 1, rear);
    for (let i = 0; i < leaves.length; i++) {
      const { pivot, carrier, dir, anchor, rail } = leaves[i];
      if (rail) {
        carrier.position.set(extension, 0, -dir * separation);
        rail.position.set(extension, 0, -dir * separation / 2);
        continue;
      }
      const angle = 1.602 * smooth(0, .971, fraction);
      const c = Math.cos(angle), s = Math.sin(angle);
      const x = axisX + pinX * c - pinZ * s;
      const offset = pinX * s + pinZ * c;
      pivot.rotation.y = -dir * angle;
      // Keep the hinge on the fixed guide as the crank traces a circle.
      carrier.position.set(reach * s * c, 0, -dir * reach * s * s);
      guides.setMatrixAt(i, matrix.makeTranslation(axisX, 2.503, pivot.position.z + dir * reach * c));
      const z = pivot.position.z + dir * offset;
      matrix.makeRotationY(Math.atan2(x - jackX, z - anchor));
      sleeves.setMatrixAt(i, matrix.setPosition(jackX, jackY, anchor));
      shafts.setMatrixAt(i, matrix.setPosition(x, jackY, z));
    }
    sleeves.instanceMatrix.needsUpdate = shafts.instanceMatrix.needsUpdate = guides.instanceMatrix.needsUpdate = true;
  };
}
