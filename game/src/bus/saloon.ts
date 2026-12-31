import * as T from 'three';
import { Builder } from '../core/builder';
import { ease, plate } from '../core/joinery';
import { luggage } from './luggage';
import { fittedSeats } from './fittings';
import { carpet, saloonLine } from './runner';
import { deck, lastTread, rackOffset, runnerRadius } from './aisle-fit';
import { rowPlates, roadRows } from './rowPlates';
import { handholds, rackHeight } from './grips';
import type { Seat } from './model';
import { BUS } from './physics';

export {deck};
export const bench = [-3.109, -1.991, -1.198, -0.391, 0.418, 1.232, 2.027, 2.835, 3.619, 4.394, 5.164] as const;
const ink = '#17252a',
  edge = '#554039',
  rubber = '#212528',
  brass = '#a78152',
  copper = '#99744e',
  warm = '#b39970',
  blue = '#293c3d';
const half = Math.PI * 0.5;
const zAxis: [number, number, number] = [half, 0, 0];
const xAxis: [number, number, number] = [0, 0, half];

// Height, longitudinal half-span and the inboard face of the front
// pressing. The lower shoulder admits the tread at full steering lock.
// Above the seat pan the side draws back to give the passenger elbow room.
export const housing = [
  [.337, .616, .596], [.42, .627, .596], [.51, .634, .607],
  [.621, .629, .639], [.682, .622, .663], [.701, .614, .679],
  [.733, .609, .692], [.777, .601, .695], [.825, .586, .707],
  [.895, .56, .724], [.942, .533, .728], [1.011, .485, .728],
  [1.067, .432, .728], [1.106, .37, .728], [1.12, .321, .728],
] as const;

/** An open-ended well with a dark rubber lining. Build the deck up to
 * the edges instead of passing a continuous plank through the wheels. */
function wellSkin(b: Builder, side: number, z: number, lining: boolean) {
  const vertices: number[] = [], faces: number[] = [];
  const reverse = (side < 0) !== lining;
  for (const [y, halfSpan, inboard] of housing) {
    const span = halfSpan - (lining ? .007 : 0);
    const x = side * ((z > 0 ? .602 : inboard) + (lining ? .005 : 0));
    const edge = side * 1.204;
    const n = vertices.length / 3;
    vertices.push(edge, y, z - span, x, y, z - span, x, y, z + span, edge, y, z + span);
    if (n) for (let k = n; k < n + 3; k++) {
      if (reverse) faces.push(k - 4, k, k - 3, k - 3, k, k + 1);
      else faces.push(k - 4, k - 3, k, k - 3, k + 1, k);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  b.add(g, lining ? '#191a20' : blue);
}

// Close the triangular gaps above each tyre. The lower edge follows
// the same pressing as the wheel box, with its outer seam hidden under
// the flat wall beside the arch. The exterior skirt faces away from us.
function archReturns(b: Builder, side: number, z: number) {
  const vertices: number[] = [], faces: number[] = [];
  for (const d of [-1, 1]) {
    const x = side * 1.163, edge = z + d * .645;
    for (let i = 1; i < housing.length; i++) {
      const [y, span] = housing[i];
      const n = vertices.length / 3;
      vertices.push(x, y, edge, x, y, z + d * (span - .002));
      if (i === 1) continue;
      if (side === d) faces.push(n - 2, n, n - 1, n - 1, n, n + 1);
      else faces.push(n - 2, n - 1, n, n - 1, n + 1, n);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  b.add(g, '#345552');
}

function wheelBox(b: Builder, side: number, z: number) {
  const twin = z > 0;
  const inner = twin ? 0.602 : 0.728;
  const boxWidth = 1.195 - inner;
  wellSkin(b, side, z, false);
  wellSkin(b, side, z, true);
  archReturns(b, side, z);
  const x = side * inner;
  const a = x + side * boxWidth / 2;
  for (let n = 9; n < housing.length; n++) {
    const [h0, span0] = housing[n - 1];
    const [h1, span1] = housing[n];
    const length = Math.hypot(span1 - span0, h1 - h0);
    const angle = Math.atan2(h1 - h0, span0 - span1);
    for (const d of [-1, 1]) {
      const at: [number, number, number] = [a, (h0 + h1) / 2, z + d * (span1 + span0) / 2];
      b.box(boxWidth, .013, length + .003, rubber, at, [angle * d, 0, 0]);
      at[0] = x + side * .018;
      b.box(.033, .011, length + .004, warm, at, [angle * d, 0, 0]);
    }
  }
  for (let j = 0; j < 5; j++) {
    b.box(.006, .014, .525, '#122026', [x - side * .003, .953 + .029 * j, z]);
  }
  for (const d of [-1, 1]) b.cyl(.01, .011, .008, '#927455', [x, .956, z + .339 * d], xAxis, 7);
  b.box(boxWidth, 0.035, 0.651, edge, [a, 1.133, z]);
  b.box(boxWidth - 0.011, 0.014, 0.629, '#6e4935', [a, 1.158, z]);
  for (const d of [-1, 1]) b.box(boxWidth, 0.073, 0.032, brass, [a, 1.186, z + 0.311 * d]);
  // A retaining lip keeps the book and the mail on the shelf on bends.
  b.box(.014, .047, .592, edge, [x + .008 * side, 1.173, z]);
  b.box(.017, .005, .592, warm, [x + .008 * side, 1.197, z]);
}
// Both doorposts stand in the recess beside the centre steps. A pair
// against the rear wheel housing follows the jog of the aisle there.
export const uprights = [
  [.814, -.793], [1.037, .705], [.574, 2.722], [.574, 3.177]
] as const;
const overhead = (row: number, side: number) => side < 0 || (row !== 3 && row !== 4);
const plateZ = (row: number) => bench[row] + .025;
// Turned plugs close the open ends facing the driver and the rear bench.
// The inboard collars fit between the ceiling lights and the row plaques.
function railPlug(b: Builder, x: number, y: number, z: number, end: number) {
  const axis: [number,number,number] = [half*end,0,0];
  b.lathe([[.019,-.025],[.021,-.021],[.021,.001],[.018,.005],[.012,.005],[.012,0]],
    '#987450',[x,y,z],axis,10);
  b.cyl(.0128,.0128,.004,ink,[x,y,z+.002*end],zAxis,10);
  b.cyl(.008,.008,.003,warm,[x,y,z+.0045*end],zAxis,10);
  b.box(.011,.0019,.001,edge,[x,y,z+.0061*end],[0,0,.41*end]);
}

/** A soft highlight from the strip lights, baked into the hanging rails.
 * Their finish belongs to the same batch as the roof and the wheel wells.
 * No extra shader, material, texture or per-frame work for the saloon. */
export function burnishRails(cabin: T.BufferGeometry) {
  const {position, color, normal} = cabin.attributes;
  // Precisely identify the two tube finishes, excluding other fittings.
  const stock = new Map([copper, '#aa8656', '#af8951', '#b38e58'].map(hex => {
    const c = new T.Color(hex);
    return [Math.fround(c.r), [Math.fround(c.g), Math.fround(c.b)]];
  }));
  for (let i=0; i<position.count; i++) {
    const y = position.getY(i), x = position.getX(i);
    if (y < .41 || y > 2.61 || Math.abs(x) < .38 || position.getZ(i) < -3.34) continue;
    const tone = stock.get(color.getX(i));
    if (!tone || color.getY(i) !== tone[0] || color.getZ(i) !== tone[1]) continue;
    const ny = normal.getY(i), nz = normal.getZ(i);
    const inside = -Math.sign(x) * normal.getX(i);
    // Shift the bright shoulder along each curved face. The underside
    // reflects the darker aisle. Small wear patches on posts are warmer.
    const horizontal = y > 2.475 && Math.abs(nz) < .01;
    const warmEdge = Math.max(0, horizontal ? .945 * inside - .326 * ny : .82 * inside - .57 * nz);
    const catchlight = warmEdge ** 12;
    const wear = y > .86 && y < 1.74 ? .095 * Math.sin(3.57 * (y - .86)) : 0;
    const value = .718 + ny * .162 + catchlight * .45 + wear;
    color.setXYZ(i, color.getX(i)*value + catchlight*.029,
      color.getY(i)*value + catchlight*.038, color.getZ(i)*value + catchlight*.044);
  }
}

function gantry(parent: T.Group, b: Builder) {
  const pivots: [number, number][] = [];
  // Match the long interior's socket finish and grab straps. A standing
  // passenger has room beneath the crossbar and between the hand posts.
  for (const side of [-1, 1]) {
    const x = rackOffset * side;
    // Break the rack over the middle doors. Leave the headroom by the
    // centre aisle clear and access to the actuators above the steps.
    const runs = side < 0 ? [[-3.31, 5.335]] : [[-3.31, -.767], [.68, 5.335]];
    for (const [from, to] of runs)
      b.cyl(.015, .016, to - from, copper, [x, rackHeight, (from + to) / 2], zAxis, 9);
    railPlug(b,x,rackHeight,-3.31,-1);
    railPlug(b,x,rackHeight,5.335,1);
    if (side > 0) for (const z of [-.793, .705]) {
      b.box(.034, .179, .048, ink, [x, 2.594, z]);
      b.cyl(.023, .023, .067, brass, [x, rackHeight, z], zAxis, 8);
    }
    for (let i = 0; i < roadRows; i++) {
      if (!overhead(i, side)) continue;
      const z = plateZ(i);
      b.box(.273, .023, .027, copper, [side * .702, rackHeight, z]);
      b.box(.031, .086, .032, edge, [side * .845, 2.543, z]);
      b.box(.028, .144, .033, brass, [side * .845, 2.617, z]);
      if (i % 2 === 0) {
        b.box(.034, .179, .048, ink, [x, 2.594, z]);
        b.cyl(.024, .024, .055, warm, [x, rackHeight, z], zAxis, 8);
      } else {
        pivots.push([side * .818, bench[i] + .154]);
      }
    }
    // Brace the front verticals against the far edge of the wheel boxes.
    // This keeps the mirror's sightline to the priority seats open.
    b.add(new T.CylinderGeometry(.019,.019,1.346,10,6), '#af8951', [side * 1.114,1.838,-2.723]);
    b.cyl(0.025, 0.026, 0.094, edge, [side * 1.114, 1.219, -2.723]);
    b.cyl(.016, .016, .541, brass, [side * .846, rackHeight, -2.723], xAxis, 9);
    const bar = side * .428;
    for (const [u, z] of uprights) {
      if (u * side < 0) continue;
      b.add(new T.CylinderGeometry(.017,.019,rackHeight-deck,9,8),'#b38e58',[u,(deck+rackHeight)/2,z]);
      for (const y of [.44, 1.32, rackHeight - .009]) b.cyl(.027, .028, .042, edge, [u, y, z], undefined, 9);
      if (u !== x) b.cyl(.014, .014, Math.abs(u - x), '#bc965e', [(u + x) / 2, rackHeight, z], xAxis, 8);
    }
    b.cyl(.017, .018, 8.375, '#aa8656', [bar, 2.568, .977], zAxis, 12);
    for (const end of [-1,1]) railPlug(b,bar,2.568,.977 + end*8.375/2,end);
    for (let i = 0; i < 6; i++) {
      const z = -2.74 + i * 1.476;
      b.box(.026, .121, .034, '#766142', [bar, 2.627, z]);
      b.cyl(.023,.023,.045,'#6c5040',[bar,2.568,z],zAxis,9);
      // Run each crossmember into a dark socket on the hanger.
      b.box(.727,.035,.052,'#967857',[side*.798,2.632,z]);
      b.box(.032,.043,.054,'#3c3632',[bar,2.632,z]);
    }
    for (const z of [BUS.front, BUS.rear]) wheelBox(b, side, z);
  }
  luggage(parent, b);
  return handholds(parent, b, pivots);
}

/** Single bays beside four wheel covers and a clear area at the centre
 * entrance. Reserve six priority pairs and a continuous rear passage. */
export function carriage(parent: T.Group, b: Builder, seats: Seat[]) {
  const seat = (x: number, i: number, vip = false) =>
    seats.push({ x, y: deck, z: bench[i], vip, narrow: i === 0, taken: false });
  for (let i = 0; i < 10; i++) {
    if (i === 7 || i === 8) {
      seat(-0.378, i);
      continue;
    }
    for (const side of [-1, 1]) {
      if ((i === 3 || i === 4) && side === 1) continue;
      const vip = i === 1 || i === 2 || i === 3 || i === 4;
      if (i !== 0) seat(side * 0.944, i, vip);
      seat(side * (i === 0 ? .49 : .503), i, vip);
    }
  }
  for (const x of [-0.912, -0.456, 0, 0.456, 0.912]) seat(x, 10);
  carpet(parent, -3.9, 5.069, saloonLine, () => runnerRadius, deck + .011, {z:lastTread, direction:1});
  const fold=fittedSeats(parent, seats, true);
  const rear=seats.filter(s=>s.z===bench[10]||s.z===bench[9]&&s.x>0);
  // Retain the occupied prefix of the folding assembly. Recheck on
  // service changes and when the last seated rider steps off. The two
  // instance counts and the set of selectable places always move together.
  let extended=false, folded=0;
  function refit(){
    if(!extended && !folded)return;
    let drop=0;
    if(extended)for(let i=rear.length-1;i>=0;i--){
      const chair=rear[i];
      if(chair.taken||chair.visitor)break;
      drop++;
    }
    if(drop===folded)return;
    for(let j=1;j<=rear.length;j++){
      if(j<=drop)rear[rear.length-j].stowed=true;
      else delete rear[rear.length-j].stowed;
    }
    fold(drop);
    folded=drop;
  }
  function lounge(open:boolean) {
    extended=open;
    refit();
  }
  rowPlates(parent, b, roadRows, 0, 2.446, plateZ, .837, overhead);
  // Kick plate, brass edging and a jog around the rear lockers.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const x = side * (0.24 + 0.014 * i);
      b.box(0.009, 0.004, 6.15, i ? ink : copper, [x, deck + 0.015, -0.824]);
    }
  }
  plate(b, 0.308, 0.079, 0.015, 0.011, brass, [-0.752, 1.124, -3.667]);
  return {swing:gantry(parent,b),lounge,refit};
}

const windows = [
  Array.from({ length: 6 }, (_, i) => [-3.9 + i * 1.5, -2.54 + i * 1.5]),
  [[-3.7, -2.36], [-2.2, -0.86], [0.86, 2.2], [2.34, 3.68], [3.82, 5.16]],
] as const;
export const windowBays = (side:number) => windows[side < 0 ? 0 : 1];

// The seam along the sill is also the anchor for each sliding window.
export function innerSkin(b: Builder) {
  const clear = [
    [-5.5, BUS.front - .618],
    [BUS.front + .618, BUS.rear - .618],
    [BUS.rear + .618, 5.5],
  ];
  b.box(1.204, .08, 11, '#4c4640', [0, deck - .04, 0]);
  // The fixed screen behind the driver has its own roof stanchion.
  // Its top rail carries on at cushion height beside the wheel box.
  const screen = -3.716, post = -.949;
  b.box(.843, .799, .072, '#233e40', [-.741, .825, screen]);
  b.box(.861, .026, .082, '#a37645', [-.741, 1.224, screen]);
  b.box(.864, .043, .086, '#513229', [-.741, 1.251, screen]);
  b.cyl(.017, .018, 1.404, '#c79349', [post, 1.974, screen]);
  for (const y of [1.302, 2.662]) {
    b.cyl(.029, .033, .058, ink, [post, y, screen]);
    b.cyl(.031, .031, .009, '#bc9057', [post, y + (y > 2 ? -.023 : .023), screen]);
  }
  for (const side of [-1, 1]) {
    for (const [a, c] of clear)
      b.box(.598, .08, c - a, '#4c4640', [side * .901, deck - .04, (a + c) * .5]);
    const spans =
      side < 0
        ? [[-5.46, 5.46]]
        : [
            [-5.46, -5.051],
            [-3.849, -0.702],
            [0.702, 5.46],
          ];
    for (const [start, end] of spans) {
      const len = end - start,
        z = (start + end) * 0.5;
      for (const [a, c] of clear) {
        // Terminate the kick plate outside the widest part of the well
        // so that its brass lip never shows through the rubber lining.
        const low = Math.max(start, a + .019), high = Math.min(end, c - .019);
        if (high <= low) continue;
        const mid = (high + low) * .5, span = high - low;
        b.box(.031, .7, span, '#345552', [1.176 * side, .765, mid]);
        b.box(.06, .103, span, '#291e26', [1.154 * side, .484, mid]);
        b.box(.029, .021, span, brass, [1.149 * side, .555, mid]);
      }
      b.box(.031, .07, len, '#345552', [1.176 * side, 1.15, z]);
      // The chair frames extend to 1.16 m. Recess the sill and its
      // brass rubbing strip clear of the outer posts and coat sleeves.
      b.box(.027, .123, len, '#3e2730', [1.184 * side, 1.203, z]);
      b.box(.014, .038, len, '#673e2f', [1.173 * side, 1.234, z]);
      b.box(.014, .01, len, '#b39869', [1.17 * side, 1.21, z]);
      b.box(.039, .037, len, '#725541', [1.181 * side, 1.277, z]);
    }
    const bays = windowBays(side);
    const ledges = side < 0 ? [[-4.05, 5.461]] : [[-3.74, -.812], [.812, 5.461]];
    for (const [start, end] of ledges) {
      const length = end - start, z = (start + end) / 2;
      b.box(.048, .06, length, '#493931', [1.18 * side, 2.449, z]);
      b.box(.206, .059, length, '#a28565', [1.095 * side, 2.573, z], [0, 0, side * -.755]);
      b.box(.04, .053, length, edge, [1.027 * side, 2.626, z]);
    }
    for (const [a, d] of bays) {
      const z = (a + d) / 2;
      b.box(0.031, 0.029, d - a, '#292934', [1.193 * side, 2.084, z]);
      b.box(0.039, 0.015, d - a, '#aa8765', [1.191 * side, 2.074, z]);
      b.box(0.044, 0.06, d - a - 0.19, ink, [1.191 * side, 2.385, z]);
      b.box(.022, .041, d - a - .16, ink, [1.19 * side, 1.294, z]);
      for (const s of [-1, 1]) {
        const u = z + (d - a) * 0.5 * s;
        b.box(0.033, 0.915, 0.054, ink, [1.191 * side, 1.847, u]);
        b.box(.028, 1.18, .045, '#6a453a', [1.189 * side, 1.851, u + .037 * s]);
        b.box(.009, .967, .023, '#b5905f', [1.171 * side, 1.852, u + .035 * s]);
        for (const p of [-1, 1]) {
          b.box(0.039, 0.038, 0.105, ink, [1.189 * side, 1.842 + p * 0.505, u - s * 0.039], [s * p * 0.785, 0, 0]);
          b.cyl(.013, .013, .007, '#d2a86f', [1.169 * side, 1.842 + p * .46, u + .035 * s], xAxis, 8);
        }
        b.box(.051, .051, .123, '#513734', [side * 1.178, 2.08, u - s * .134]);
        b.box(.017, .027, .083, brass, [side * 1.146, 2.074, u - s * .134]);
      }
    }
    // Each bulb has a gasket, an opal diffuser and a service latch.
    for (let i = 0; i < 6; i++) {
      const z = -3.096 + 1.437 * i;
      b.box(0.204, 0.034, 1.443, ink, [side * 0.722, 2.673, z]);
      b.box(0.188, 0.029, 1.432, brass, [side * 0.722, 2.659, z]);
      b.box(0.201, 0.064, 0.067, '#584735', [side * 0.722, 2.642, z + 0.662]);
      for (const s of [-1, 1]) b.box(0.012, 0.052, 1.415, edge, [side * 0.722 + 0.089 * s, 2.646, z]);
      b.box(0.396, 0.049, 0.134, '#bda780', [0, 2.663, z - 0.091]);
      for (let n = 0; n < 6; n++) b.box(0.313, 0.023, 0.009, '#5b4637', [0, 2.637, z - 0.046 - 0.018 * n]);
    }
    // Lined hatch over the rear route board.
    b.cyl(0.017, 0.017, 0.219, '#a28055', [side * 0.446, 2.571, 5.387], undefined, 9);
    b.box(0.056, 0.044, 0.093, '#775d3a', [side * 0.446, 2.661, 5.381]);
  }
  // Line both end walls behind the pressed lower panels. The service
  // grille at the front is visible from the cab when checking the door.
  b.box(2.39, .741, .016, blue, [0, .774, -5.486]);
  b.box(2.39, .741, .008, blue, [0, .774, 5.5]);
  ease(b, .962, .792, .172, .038, blue, [.683, .817, -5.407]);
  b.box(.959, .081, .175, ink, [.688, .472, -5.401]);
  b.box(.958, .022, .03, brass, [.684, .518, -5.31]);
  b.box(.943, .013, .182, edge, [.685, 1.205, -5.398]);
  plate(b, .661, .289, .027, .033, ink, [.688, .837, -5.33]);
  for (let i = 0; i < 8; i++) b.box(.618, .01, .022, '#677570', [.688, .731 + .03 * i, -5.313]);
  for (const d of [-1, 1]) for (const k of [-1, 1])
    b.cyl(.008, .009, .012, warm, [.688 + d * .351, .843 + k * .161, -5.32], zAxis, 7);
  b.box(1.582, 0.35, 0.049, ink, [0, 2.45, 5.397]);
  b.box(1.527, 0.311, 0.031, brass, [0, 2.453, 5.362]);
  b.box(1.485, 0.297, 0.028, ink, [0, 2.453, 5.337]);
  b.box(2.34, 0.059, 0.062, ink, [0, 1.324, 5.458]);
  b.box(2.346, 0.089, 0.089, edge, [0, 1.244, 5.451]);
}
