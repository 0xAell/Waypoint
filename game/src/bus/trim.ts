import * as T from 'three';
import { Builder, roundedRect } from '../core/builder';
import { dressPanel, rubbedMetal } from './cabFinish';
import { ease, plate } from '../core/joinery';
import { smooth } from '../core/math';
import { Paint, curve } from '../inside/art';
import { counter } from '../inside/approach';
import { press } from '../inside/fare';
import { crest } from './hardware';
import { pack } from './packing';

const ink = '#182228',
  rubber = '#272624',
  metal = '#837f73',
  board = '#303f3e',
  ivory = '#dac39f';
const upright: [number, number, number] = [Math.PI / 2, 0, 0];

/** A shorter counter on the service coach keeps both the step and the
 * kerb visible to the driver. Keep the mechanical register, drum, lamp
 * and spring keys in the same arrangement as the one in the long aisle. */
export function driverPartition(deck: number) {
  const group = new T.Group();
  group.name = 'Driver partition';
  const fare = new Paint();
  press(fare, true);
  // Only the timber wall is made to measure for the road cab. The machine
  // and its lamp are separate parts, already sitting in the register frame.
  const key = fare.group.children.find(o => o instanceof T.Group);
  if (key) key.name = 'Register key';
  const lamp = new T.MeshBasicMaterial({ vertexColors: true });
  const pilotLight = fare.l.mesh(lamp, false);
  pilotLight.name = 'Register pilot light';
  const machine = fare.group;
  machine.add(pilotLight);
  const size = .713, x = -.083, z = -4.65;
  machine.rotation.y = Math.PI;
  machine.scale.setScalar(size);
  machine.position.set(x + counter.x * size, deck, z + counter.z * size);
  machine.traverse(o => {
    if (o instanceof T.Mesh && o.geometry.attributes.color) pack(o.geometry);
  });
  const b = new Builder();
  const half = Math.PI / 2;
  const axis: [number, number, number] = [0, 0, half];
  const left: [number, number, number] = [0, -half, 0];
  const plated = '#ae8756', brass = '#b39161', teak = '#523328', blue = '#293e3e';
  const rail = x - .087 * size;
  const cap = deck + .973 * size;
  // Stop short of the rear screen. The passenger needs room here
  // to swing a stick around the post before reaching the first seat.
  const front = -4.938, back = -4.06, middle = (front + back) / 2;
  const span = back - front;
  ease(b, .052, cap - deck, span, .008, teak, [rail, (cap + deck) / 2, middle]);
  for (const d of [-1, 1]) {
    b.box(.009, .436, span - .052, blue, [rail + d * .023, deck + .302, middle]);
    b.box(.008, .011, span - .051, metal, [rail + d * .025, deck + .523, middle]);
    b.box(.008, .005, span - .051, brass, [rail + d * .025, deck + .504, middle]);
    for (const y of [.21, .58, .85])
      b.cyl(.006, .006, .005, brass, [rail + d * .028, deck + y * size, back - .066], axis, 7);
  }
  // Latching panel. The three existing rows of fixing heads under the
  // register line up with those on the wider service hatch.
  const hatch = back - .284;
  b.box(.009, .349, .349, ink, [rail + .026, deck + .295, hatch]);
  b.box(.008, .333, .333, '#354544', [rail + .031, deck + .295, hatch]);
  for (const h of [.165, .425]) b.box(.018, .038, .042, plated, [rail + .035, deck + h, hatch - .166]);
  b.cyl(.021, .022, .015, ink, [rail + .035, deck + .295, hatch + .131], axis, 12);
  b.cyl(.014, .014, .021, brass, [rail + .036, deck + .295, hatch + .131], axis, 12);
  b.box(.005, .018, .004, ink, [rail + .046, deck + .295, hatch + .131]);
  b.box(.067, .052, span + .005, ink, [rail, deck + .051, middle]);
  b.box(.071, .012, span + .004, plated, [rail, deck + .087, middle]);
  b.box(.058, .036, span - .005, ink, [rail, cap - .009, middle]);
  b.box(.051, .011, span - .019, brass, [rail, cap + .012, middle]);
  // Keep the boarding grip down on the counter. Fix the full-height
  // stanchion to the rear screen, clear of both the step and the view
  // down the aisle to the priority seats.
  for (const end of [front, back]) {
    const h = cap + (end === back ? .09 : .033);
    b.cyl(.017, .018, h - deck, brass, [rail, (h + deck) / 2, end]);
    b.cyl(.028, .034, .079, ink, [rail, deck + .04, end]);
    for (const y of [deck + .102, cap + .019]) b.cyl(.024, .024, .016, metal, [rail, y, end], undefined, 10);
  }
  b.ball(.021, plated, [rail, cap + .038, front], 1, 9);
  curve(b, [[rail, cap, -4.401], [rail, cap + .067, -4.4], [rail, cap + .093, -4.355],
    [rail, cap + .096, -4.335], [rail, cap + .096, -4.141], [rail, cap + .095, -4.123],
    [rail, cap + .088, back]], .014, plated, 14);
  // Tightly wrapped oxblood handhold, bound at both ends. The crossing
  // runs along the driver's side, leaving the rider's palm on smooth hide.
  const grip = [rail, cap + .096, -4.238] as const;
  b.cyl(.016, .016, .192, '#5e312e', [...grip], upright, 14);
  for (const d of [-1,1]) {
    b.cyl(.017, .017, .006, ink, [rail, grip[1], grip[2] + d*.095], upright, 14);
    b.cyl(.0165, .0165, .004, plated, [rail, grip[1], grip[2] + d*.09], upright, 14);
  }
  for (let i=-7; i<=7; i++)
    b.box(.0012,.0015,.006,'#b59372',[rail-.0154,grip[1]+.004,grip[2]+i*.011],[.14,0,0]);
  b.cyl(.024, .024, .046, ink, [rail, cap + .088, back], undefined, 10);
  b.cyl(.02, .022, .025, metal, [rail, cap + .028, -4.4], undefined, 10);
  // The service hatch and its cooling slots face the driver.
  const face = x - .161 * size, height = deck + size * (counter.y + .027);
  plate(b, .229, .213, .008, .016, '#172f31', [face - .001, height, z], left);
  plate(b, .219, .202, .006, .013, '#2a4744', [face - .006, height, z], left);
  const die = new Builder();
  crest(die, die, [0, 0, 0], .12, 1);
  b.merge(die, [face - .009, height + .032, z], -half);
  for (let i = 0; i < 5; i++) {
    b.box(.004, .005, .134, ink, [face - .011, height - .014 - i * .011, z]);
    b.box(.004, .0018, .133, '#52645d', [face - .011, height - .011 - i * .011, z]);
  }
  for (const a of [-1, 1]) for (const d of [-1, 1])
    b.cyl(.004, .005, .006, plated, [face - .009, height + .089 * a, z + .092 * d], axis, 7);
  const wall = b.mesh(rubbedMetal(), false);
  dressPanel(pack(wall.geometry),'brushed');
  group.add(wall, machine);
  // Pulse the register once as each new rider passes the threshold.
  // Outbound traffic crosses the same point in the opposite direction.
  const last = new WeakMap<T.Object3D, number>();
  let elapsed = 1;
  function update(dt: number, riders: T.Object3D[], entry: number, doors: number) {
    if (doors > .7) for (const rider of riders) {
      const p = rider.position;
      if (Math.abs(p.z - entry) > .26) continue;
      if ((last.get(rider) ?? p.x) > .884 && p.x <= .884) elapsed = 0;
      last.set(rider, p.x);
    }
    if (elapsed < 1) {
      elapsed = Math.min(1, elapsed + dt);
      const stroke = smooth(0, .074, elapsed) * (1 - smooth(.102, .237, elapsed));
      if (key) key.position.y = -.022 * stroke;
      lamp.color.setScalar(1 + 2.1 * stroke);
    }
    return elapsed;
  }
  let paused=false
  function hold(active:boolean,clock:number,reduced:boolean){
    if(active)lamp.color.setScalar(reduced?1.94:1.66+.45*Math.cos(clock*6))
    else if(paused)lamp.color.setScalar(1)
    paused=active
  }
  return { group, update,hold };
}

/** Driver's window reveal seen at arm's length. The rounded swept outline
 * shares a tangent with the metal pressing on the outside of the cab. */
function seal(b: Builder, w: number, h: number, r: number, border: number, z: number, c: string) {
  const frame = roundedRect(-w / 2, -h / 2, w, h, r) as T.Shape;
  frame.holes.push(
    roundedRect(-w / 2 + border, -h / 2 + border, w - 2 * border, h - 2 * border, r - border, new T.Path()) as T.Path,
  );
  b.extrude(frame, 0.016, c, [0, 1.81, z], undefined, 0.0019, 7);
}

export function cabTrim(b: Builder,urban=false) {
  seal(b, 2.318, 1.178, 0.238, 0.047, -5.501, ink);
  seal(b, 2.295, 1.155, 0.226, 0.007, -5.482, metal);
  seal(b, 2.27, 1.129, 0.213, 0.008, -5.48, rubber);
  // Central web, two pieces of weather strip and captive fasteners.
  b.box(0.052, 1.143, 0.045, ink, [0, 1.815, -5.492]);
  b.box(0.033, 1.12, 0.053, '#3b4b4b', [0, 1.811, -5.487]);
  for (const d of [-1, 1]) {
    b.box(0.004, 1.1, 0.008, metal, [d * 0.018, 1.811, -5.46]);
    b.box(0.012, 1.08, 0.007, ink, [d * 0.026, 1.811, -5.462]);
    b.box(0.631, 0.086, 0.116, '#362f29', [d * 0.764, 2.449, -5.428]);
    b.box(0.615, 0.057, 0.041, board, [d * 0.764, 2.452, -5.36]);
    b.box(0.612, 0.008, 0.044, metal, [d * 0.764, 2.465, -5.36]);
    for (let n = 0; n < 9; n++) {
      b.box(0.023, 0.045, 0.006, ink, [d * (0.512 + 0.063 * n), 2.444, -5.339], [0, 0, 0.39 * d]);
    }
    // Side panel leather trim, window runner and wind deflector.
    if (d < 0) {
      b.box(0.052, 0.051, 0.882, board, [1.173 * d, 1.219, -4.73]);
      b.box(0.022, 0.049, 0.914, metal, [1.151 * d, 1.218, -4.734]);
      b.box(0.146, 0.711, 0.268, board, [-1.101, 0.983, -5.294]);
      b.box(0.125, 0.121, 0.203, '#203139', [-1.098, 1.283, -5.27]);
      b.box(urban ? 0.025 : 0.041, urban ? 0.135 : 0.212, 0.18, '#182329', [-1.169, urban ? 1.31 : 1.353, -5.213]);
      b.box(0.038, 0.055, 0.942, ink, [-1.192, 1.273, -4.66]);
      b.box(0.024, 0.053, 0.901, ink, [-1.194, 2.42, -4.668]);
      b.box(0.03, 0.902, 0.043, ink, [-1.189, 1.85, -5.189]);
      b.box(0.03, 0.864, 0.042, metal, [-1.189, 1.847, -5.145]);
      // The city outboard switch bank needs room for a gloved hand.
      // The runner and both grips land on the shorter sliding leaf.
      // The rear position of the adjustable driver's eye needs the
      // full leading pane to keep the split mirror in sight.
      const setback = urban ? .394 : 0;
      b.box(0.026, 1.113, 0.031, '#3d3931', [-1.192, 1.854, -4.882+setback]);
      b.box(0.041, 1.09, 0.022, ink, [-1.189, 1.858, -4.866+setback]);
      b.cyl(0.019, 0.016, 0.149, metal, [-1.137, 1.528, -4.82+setback], undefined, 12);
      b.cyl(.0193,.0185,.071,'#653830',[-1.137,1.528,-4.82+setback],undefined,12);
      for (const d of [-1,1]) {
        b.cyl(.0197,.0197,.003,'#ae9063',[-1.137,1.528+d*.036,-4.82+setback],undefined,12);
        b.cyl(.0199,.0199,.003,ink,[-1.137,1.528+d*.039,-4.82+setback],undefined,12);
      }
      for (const v of [-1, 1]) {
        b.box(0.076, 0.019, 0.04, rubber, [-1.167, 1.529 + 0.052 * v, -4.833+setback]);
        b.cyl(0.021, 0.021, 0.021, ink, [-1.137, 1.531 + 0.062 * v, -4.82+setback]);
      }
      b.box(0.112, 1.163, 0.151, board, [-1.158, 1.813, -5.352], [0, 0.623, 0]);
      b.box(0.119, 1.148, 0.016, '#59463c', [-1.151, 1.823, -5.418], [0, 0.623, 0]);
      b.box(0.034, 0.497, 0.056, metal, [-1.124, 1.763, -5.265], [0, 0.466, 0]);
      for (const f of [-1, 1]) b.box(0.044, 0.029, 0.071, rubber, [-1.128, 1.759 + 0.224 * f, -5.271], [0, 0.466, 0]);
      for (let n = 0; n < 14; n++) {
        b.box(0.02, 0.003, 0.028, '#252930', [-1.109, 1.624 + 0.023 * n, -5.244], [0, 0.436, 0]);
      }
      for (const f of [-1, 1]) {
        b.cyl(0.018, 0.024, 0.045, ink, [-1.144, 1.805 + 0.422 * f, -5.259], [1.571, 0, 0], 14);
        b.cyl(0.016, 0.016, 0.006, metal, [-1.144, 1.805 + 0.422 * f, -5.235], upright, 16);
        b.box(0.022, 0.004, 0.014, rubber, [-1.144, 1.805 + 0.422 * f, -5.235], [0, 0, -0.187 * f]);
      }
    }
  }
  rolledVisor(b);
  for (let i = 0; i < 4; i++) {
    const y = 1.298 + i * 0.337;
    b.cyl(0.008, 0.008, 0.007, '#b4a688', [0, y, -5.457], upright, 10);
    b.box(0.01, 0.002, 0.009, ink, [0, y, -5.455], [0, 0, 0.527 * i]);
  }
}

export function rolledVisor(b: Builder) {
  // Visor mounting bracket, rolled blind, cloth binding and two thumb clips.
  b.cyl(0.033, 0.033, 0.901, metal, [-0.586, 2.381, -5.407], [0, 0, 1.571], 16);
  b.cyl(0.027, 0.027, 0.948, ink, [-0.586, 2.381, -5.407], [0, 0, 1.571], 12);
  plate(b, 0.861, 0.099, 0.036, 0.017, board, [-0.586, 2.383, -5.347], [0.143, 0, 0]);
  b.box(0.857, 0.013, 0.032, ink, [-0.586, 2.342, -5.342], [0.143, 0, 0]);
  b.box(0.791, 0.002, 0.004, '#958461', [-0.586, 2.353, -5.329], [0.143, 0, 0]);
  for (const d of [-1, 1]) {
    const a = -0.586 + d * 0.354;
    const trunnion = -.586 + d * .466;
    b.box(.039, .051, .094, '#433631', [trunnion, 2.381, -5.446]);
    b.cyl(.032, .032, .043, metal, [trunnion, 2.381, -5.408], [0, 0, Math.PI / 2], 12);
    b.cyl(.021, .021, .047, '#bd955f', [trunnion, 2.381, -5.408], [0, 0, Math.PI / 2], 8);
    b.box(.045, .033, .066, '#695744', [a, 2.4, -5.373], [.2, 0, 0]);
    b.box(0.051, 0.037, 0.047, ivory, [a, 2.408, -5.319], [0.277, 0, 0]);
    b.box(0.038, 0.013, 0.034, '#584839', [a, 2.419, -5.294], [0.285, 0, 0]);
    b.cyl(0.008, 0.009, 0.018, metal, [a, 2.403, -5.296], upright, 10);
  }
}
