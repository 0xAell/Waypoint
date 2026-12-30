import * as T from 'three';
import { Builder } from '../core/builder';
import { dressPanel, veneer } from './cabFinish';
import { ease, plate } from '../core/joinery';
import { cushions, seatMatrix, type Placement } from './cloth';
import { pack } from './packing';

const timber = '#68402f',
  varnish = '#402827',
  leather = '#622829',
  claret = '#572224',
  gold = '#b48a53',
  nickel = '#968872',
  ink = '#14252b',
  shadow = '#142329';
const horizontal: [number, number, number] = [0, 0, Math.PI / 2];
const across: [number, number, number] = [Math.PI / 2, 0, 0];

function joinery(road: boolean) {
  const rack = new Builder();
  // There are 33 frames in the road coach. Leave the ends of shafts
  // bored into timber or another socket open. Specify which caps a
  // passenger can see before rotating the shaft into place.
  const shaft = (
    top: number, foot: number, h: number, tone: string, pos: [number, number, number],
    rot: [number, number, number] | undefined, sides: number, ends: 'both' | 'none' | 'top' | 'bottom' = 'both',
  ) => {
    const n = road ? Math.max(6, sides - 3) : sides;
    const g = new T.CylinderGeometry(top, foot, h, n, 1, road && ends === 'none');
    if (road && (ends === 'top' || ends === 'bottom')) {
      const visible = g.groups[ends === 'top' ? 1 : 2];
      const index = g.index!.array;
      g.setIndex([...index.slice(0, g.groups[0].count), ...index.slice(visible.start, visible.start + visible.count)]);
    }
    rack.add(g, tone, pos, rot);
  };
  const height = road ? 0.324 : 0.36;
  const x = road ? 0.213 : 0.322;
  const rail = road ? 1.139 : 1.301;
  const place = road ? -0.248 : -0.359;
  const tilt: [number, number, number] = [road ? -.068 : .08, 0, 0];
  // The full-size pair sits on a narrower steel pedestal. Soft cushions
  // have a separate surface and never share the wood grain or scale.
  shaft(.054, .071, height, nickel, [0, height * .52, -.093], undefined, 10, 'none');
  shaft(.089, .105, road ? .042 : .034, ink, [0, road ? .02 : .024, -.093], undefined, 10, 'top');
  shaft(.065, .071, .046, '#424145', [0, height - .041, -.093], undefined, 10, 'bottom');
  const bolt = road ? .076 : .085;
  for (let k = 0; k < 4; k++)
    shaft(
      0.006,
      0.006,
      0.009,
      '#827a62',
      [bolt * Math.sin(k * 1.571), .04, -.093 + bolt * Math.cos(k * 1.571)],
      undefined,
      6,
      'top',
    );
  rack.box(1.79 * x, 0.045, road ? 0.338 : 0.414, ink, [0, height, -0.03]);
  const sy = height + 0.046;
  // Shorten the front lip to let passengers tuck their calves back
  // beside a wheel. Retain the rear edge on both frame brackets.
  ease(rack, 2 * x, .087, road ? .404 : .601, .028, timber, [0, sy, road ? -.028 : -.007]);
  rack.box(1.91 * x, .019, road ? .4 : .608, gold, [0, sy + .018, road ? -.024 : -.003]);
  plate(
    rack,
    2 * x,
    road ? 0.655 : 0.766,
    road ? 0.053 : 0.078,
    road ? 0.062 : 0.085,
    varnish,
    [0, road ? 0.742 : 0.868, place],
    tilt,
    road ? 0 : 0.008,
  );
  plate(
    rack,
    2 * x - 0.021,
    road ? 0.628 : 0.735,
    0.041,
    0.075,
    timber,
    [0, road ? 0.74 : 0.87, place - (road ? 0.012 : 0.024)],
    tilt,
    road ? 0 : 0.005,
  );
  // Cast grab iron with leather wrap and two collared sockets.
  const z = place - (road ? 0.022 : 0.033),
    hook = x * 0.618;
  for (const s of [-1, 1]) {
    const xx = s * hook;
    const outer = s < 0 ? 'top' : 'bottom';
    if (road) rack.box(.032, .108, .028, nickel, [s * .163, sy + .05, -.218]);
    shaft(.014, .014, .098, nickel, [xx, rail - .051, z], undefined, 9, 'none');
    shaft(0.029, 0.031, 0.042, gold, [xx, rail - 0.072, z], undefined, 10);
    shaft(.024, .022, .009, ink, [xx, rail - .049, z], undefined, 9, 'top');
    shaft(.019, .019, .077, gold, [xx - s * .02, rail, z], horizontal, 10, outer);
    shaft(.011, .011, .01, ink, [xx, rail, z + .017], across, 8, 'top');
    shaft(.012, .012, .011, shadow, [xx, rail, z - .016], across, 8, 'bottom');
    const w = hook - 0.037;
    shaft(.022, .022, .046, gold, [w * s, rail, z], horizontal, 10, outer);
    shaft(0.024, 0.024, 0.005, '#714527', [(w - 0.013) * s, rail, z], horizontal, 10);
    rack.box(
      0.009,
      road ? 0.506 : 0.572,
      road ? 0.041 : 0.044,
      nickel,
      [(x - 0.002) * s, road ? 0.75 : 0.864, place],
      tilt,
    );
    for (const v of [-1, 1]) {
      shaft(
        0.01,
        0.009,
        0.018,
        gold,
        [(x - .002) * s, (road ? .755 : .866) + (road ? .223 : .254) * v, place + (road ? -.015 : .019) * v],
        horizontal,
        8,
        outer,
      );
      shaft(
        0.007,
        0.007,
        road ? .008 : .021,
        varnish,
        [(x - 0.002) * s, sy - 0.004, (road ? 0.155 : 0.218) * v],
        horizontal,
        7,
        outer,
      );
    }
  }
  // The sleeve and collars share a bore and a section. The claret
  // bands conceal their joints, even around the back of the rail.
  // The fold at each ferrule stands proud of the worn middle of the wrap.
  // Bake the wear into the sleeve alone, never the metal or the seat back.
  const handle = new T.CylinderGeometry(.022, .022, 2 * hook - .12, road ? 7 : 10, 4, true);
  const ring = handle.getAttribute('position');
  for (let i = 0; i < ring.count; i++) {
    const t = Math.abs(ring.getY(i) / (hook - .06));
    const radius = .954 + .046 * t * t;
    ring.setXYZ(i, ring.getX(i)*radius, ring.getY(i), ring.getZ(i)*radius);
  }
  handle.computeVertexNormals();
  rack.add(handle, leather, [0, rail, z], horizontal);
  // Two fine waxed-thread runs lie within the original handle diameter.
  for (const d of [-1,1]) {
    const segments = road ? 7 : 11;
    const stitch: number[] = [];
    const pitch = (2*hook-.14) / segments;
    for (let i = 0; i < segments; i++) {
      const a = .07 - hook + pitch * (i+.1), b = a + pitch * .61;
      const corner = (x: number, dy: number) => [x, rail + dy, z + d * (.0222 - dy * .34)];
      const lo = .0059, hi = .0076;
      stitch.push(...corner(a,lo), ...corner(b,lo), ...corner(b,hi), ...corner(a,lo), ...corner(b,hi), ...corner(a,hi));
    }
    const seam = new T.BufferGeometry();
    if (d < 0) for (let i=0;i<stitch.length;i+=9) {
      for (let j=0;j<3;j++) [stitch[i+j],stitch[i+j+3]] = [stitch[i+j+3],stitch[i+j]];
    }
    seam.setAttribute('position',new T.Float32BufferAttribute(stitch,3));
    rack.add(seam,'#ae825e');
  }
  for (const s of [-1, 1]) shaft(.0227, .0227, .005, claret, [s * (hook - .062), rail, z], horizontal, 10);
  // A lip holds the folded route cards. The frame surrounds an inset,
  // leaving the top of the pocket open.
  const py = road ? 0.722 : 0.78,
    pz = place - (road ? 0.041 : 0.064);
  const width = road ? 0.306 : 0.438;
  plate(rack, width, 0.186, 0.019, 0.019, '#351f22', [0, py + 0.021, pz], tilt, road ? 0 : undefined);
  plate(rack, width + 0.009, 0.124, 0.031, 0.031, '#68372d', [0, py, pz - 0.017], tilt, road ? 0 : undefined);
  rack.box(width + 0.013, 0.019, 0.044, '#ad7441', [0, py + 0.055, pz - 0.013], tilt);
  rack.box(width, 0.011, 0.047, '#452527', [0, py + 0.071, pz - 0.014], tilt);
  for (const s of [-1, 1])
    shaft(.008, .008, .008, nickel, [s * (width / 2 - .014), py + .054, pz - .037], across, 8, 'bottom');
  const frame = rack.geometry();
  const result = road ? pack(frame) : frame;
  dressPanel(result,'walnut',[varnish,timber,'#68372d','#ad7441']);
  const { position, color } = result.attributes;
  // Oils polish the backs of the grab irons. Darken the join directly
  // beneath them where the iron casts a small occlusion on the timber.
  for (let i=0; i<position.count; i++) {
    const u = position.getX(i), h = position.getY(i) - rail, a = Math.abs(u);
    if (h < -.155) continue;
    const sheen = h > -.023 && a < hook - .056
      ? .22 * Math.max(0,1 - (a / (hook-.055)) ** 2) * (.8 + .2 * Math.cos(73*u))
      : -.23 * Math.exp(-((a-hook)**2 / .0022 + (h+.102)**2 / .00088));
    color.setXYZ(i,color.getX(i)*(1+sheen),color.getY(i)*(1+sheen*1.23),color.getZ(i)*(1+sheen*1.17));
  }
  return result;
}

export function fittedSeats(parent: T.Group, seats: Placement[], road: boolean) {
  const cloth = cushions(parent, seats, road);
  const unit = new T.InstancedMesh(joinery(road), veneer(), seats.length);
  unit.name = 'Pressed timber chair frames';
  unit.receiveShadow = true;
  const frame = new T.Matrix4();
  seats.forEach((s, i) => unit.setMatrixAt(i, seatMatrix(frame, s, road)));
  parent.add(unit);
  // A coach can fold the rearmost seats flat. They form the same suffix
  // in both batches, leaving all priority seats and instance IDs intact.
  const normal=cloth?.count??0;
  return (stowed:number)=>{
    unit.count=seats.length-stowed;
    if(cloth)cloth.count=normal-stowed;
  };
}
