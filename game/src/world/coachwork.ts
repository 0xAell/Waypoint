import * as THREE from 'three';
import { Builder } from '../core/builder';
import type { Rng } from '../core/math';
import { pumpkinCarriage } from './carriage';
import { FleetPanels, fleetNumber, panels as print } from './fleetFinish';

export interface Bumper { start: number; end: number; z: number; loose: boolean }
type Point = [number, number, number];
type Section = [height: number, halfWidth: number, nose: number, tail: number];

/** Join the beltline, windows and roof along the same contours. The glass
 * tapers into the roof, so the posts stay flush even after a side impact. */
export function greenhouse(b: FleetPanels, van: boolean, paint: string) {
  const pane = 'glass', seal = '#141f27', strip = '#a7b1b8';
  const belt: Section = van ? [1.18, .875, -1.66, 2.24] : [.965, .877, -1.111, 1.53];
  const top: Section = van ? [2.012, .808, -1.056, 2.22] : [1.454, .723, -.438, .949];
  const crown: Section = van ? [2.084, .733, -.97, 2.14] : [1.517, .637, -.311, .82];
  const section = (t: number) => belt.map((x, i) => x + (top[i] - x) * t) as Section;
  const panels = new Map<string, number[]>();
  function quad(a: Point, b: Point, c: Point, d: Point, col: string, reverse: boolean) {
    let vs = panels.get(col);
    if (!vs) panels.set(col, vs = []);
    if (reverse) vs.push(...a, ...c, ...b, ...a, ...d, ...c);
    else vs.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  function band(lo: Section, hi: Section, glass: boolean, rim: string) {
    for (const k of [-1, 1]) {
      // Each edge has the same panel sequence at the sill and roof.
      // Door posts use constant positions along the car to stay upright.
      const side = ([y, w, nose, tail]: Section) => {
        const seams = !glass ? [nose, tail] :
          van ? [nose, nose + .078, -.19, -.08, tail] :
            [nose, nose + .078, .078, .157, .804, .831, tail - .098, tail];
        return seams.map((z): Point => [k * w, y, z]);
      };
      const lower = side(lo), upper = side(hi);
      const colors = !glass ? [rim] : van ? [paint, pane, seal, paint]
        : [paint, pane, seal, pane, seal, pane, paint];
      colors.forEach((color, i) => {
        if (color === pane) {
          const cell = van ? print.cab : i === 1 ? print.side : print.quarter;
          b.panel(cell, lower[i], upper[i], upper[i + 1], lower[i + 1], k < 0, 0, 1);
        } else quad(lower[i], upper[i], upper[i + 1], lower[i + 1], color, k < 0);
      });
      const end = ([y, w, f, r]: Section, u: number): Point => [u * w, y, k < 0 ? f : r];
      for (const [l, r] of [[-1, -.91], [-.91, 0], [0, .91], [.91, 1]]) {
        const pillar = Math.abs(l) === 1 || Math.abs(r) === 1;
        const color = !glass ? rim : pillar ? paint : pane;
        if (color === pane) {
          // Split glass in the van doors. Keep a single continuous scene
          // behind the centre seam of a saloon windscreen.
          const cell = k < 0 ? print.front : van ? print.vanRear : print.rear;
          const u = (v: number) => van && k > 0 ? (v - l) / (r - l) : .5 + k * v / 1.82;
          b.panel(cell, end(lo, l), end(hi, l), end(hi, r), end(lo, r), k > 0, u(l), u(r));
        } else quad(end(lo, l), end(hi, l), end(hi, r), end(lo, r), color, k > 0);
      }
    }
  }
  band(belt, section(.026), false, strip);
  band(section(.026), section(.084), false, van ? paint : seal);
  band(section(.084), section(.92), true, seal);
  band(section(.92), section(.948), false, seal);
  band(section(.948), top, false, paint);
  band(top, crown, false, paint);
  const [y, w, f, r] = crown;
  quad([-w, y, f], [-w, y, r], [w, y, r], [w, y, f], paint, false);
  for (const [color, positions] of panels) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    b.add(geo, color);
  }
}

export const PAINTS = ['#9f433b', '#386777', '#bfb6a6', '#445064', '#62745b', '#b8783b', '#78535a', '#c1cbc4'];

export const carBody = (rng: Rng, kind: 'car' | 'van' | 'taxi' | 'coach', badge?: number, batch=false) => {
  const b = new FleetPanels(batch ? 'indexed' : 'flat');
  const fleet = fleetNumber(rng, badge);
  const l = new Builder(batch ? 'indexed' : 'flat');
  const bumpers: Bumper[] = [];
  const color = kind === 'taxi' ? '#e0a92e' : badge === undefined ? rng.pick(PAINTS) : PAINTS[badge % PAINTS.length];
  if (kind === 'coach') {
    pumpkinCarriage(b, l);
    return { b, l, bumpers };
  }
  const van = kind === 'van';
  const side = new THREE.Shape();
  if (van) {
    side.moveTo(-2.2, 0.35);
    side.lineTo(-2.25, 1.05);
    side.lineTo(-1.63, 1.159);
    side.lineTo(2.2, 1.159);
    side.lineTo(2.25, 0.35);
  } else {
    side.moveTo(-2.15, 0.32);
    side.quadraticCurveTo(-2.255, .775, -1.985, .841);
    side.lineTo(-1.067, .943);
    side.lineTo(1.52, .943);
    side.lineTo(2.05, .889);
    side.quadraticCurveTo(2.22, .72, 2.12, .32);
  }
  // Leave actual openings for the wheels. Only the surrounding panels
  // can crumple when this car is hit.
  for (const z of [1.35, -1.35]) {
    side.lineTo(z + .416, .33);
    side.absarc(z, .33, .416, 0, Math.PI, false);
  }
  side.closePath();
  b.extrude(side, 1.7, color, [0.85, 0, 0], [0, -Math.PI / 2, 0], 0.04, 6);
  greenhouse(b, van, color);
  // Recessed grille, sill strips, wing mirrors, split glazing, side
  // repeaters and paired bumper mouldings share the two original batches.
  const front = van ? -2.275 : -2.213, back = van ? 2.29 : 2.203;
  for (const z of [front, back]) {
    const start = b.vertexCount;
    b.add(new THREE.BoxGeometry(1.77, .135, .118, 10, 1, 1), '#35343a', [0, .448, z]);
    b.box(1.76, .025, .134, '#999893', [0, .504, z]);
    bumpers.push({ start, end: b.vertexCount, z, loose: false });
    const k = Math.sign(z), out = z + k * .068;
    b.box(.518, .153, .061, '#302d2b', [0, .604, z + k * .034]);
    b.panel(fleet.plate, [-.236,.542,out],[-.236,.664,out],[.236,.664,out],[.236,.542,out], k > 0, k < 0 ? 1 : 0, k < 0 ? 0 : 1);
    if (z > 0) b.box(.29,.027,.069,'#9c9988',[0,.688,z + .026]);
  }
  b.box(.866, .195, .051, '#161b22', [0, .753, front]);
  for (const k of [-1,1]) b.box(.113,.029,.021,'#aba99e',[k * .098,.772,front - .045],[0,0,k * .217]);
  b.cyl(.081,.081,.034,'#aea897',[0,.763,front - .052],[Math.PI / 2,0,0],10);
  b.cyl(.054,.054,.026,'#3d504d',[0,.763,front - .069],[Math.PI / 2,0,0],10);
  b.box(.136, .089, .04, '#aaaca7', [0, van ? 1.054 : .807, back - .027]);
  if (!van) {
    b.box(1.56,.052,.184,color,[0,.898,2.021]);
    b.box(1.484,.016,.065,'#999e9e',[0,.864,2.122]);
  } else {
    b.box(.029,.62,.056,'#2a3039',[0,.908,2.27]);
    b.box(.174,.059,.085,'#31363e',[.157,.873,2.289]);
    for (const k of [-1,1]) {
      b.box(.074,.097,3.18,'#354147',[k * .639,2.116,.557]);
      for (const z of [-.667,1.972]) b.box(.175,.112,.154,'#202630',[k * .639,2.095,z]);
    }
    for (const z of [-.667,1.972]) b.box(1.763,.086,.133,'#9aa2a3',[0,2.171,z]);
  }
  for (let j = 0; j < 3; j++) b.box(.85, .014, .052, '#77818b', [0, .693 + j * .057, front - .01]);
  for (const k of [-1, 1]) {
    b.box(.028, .085, 1.856, '#262c30', [k * .893, .351, 0]);
    for (const z of [-1.35, 1.35]) {
      const arch = new THREE.RingGeometry(.362, .452, 14, 1, 0, Math.PI);
      b.add(arch, '#3c4042', [k * .895, .33, z], [0,k * Math.PI / 2,0]);
    }
    const beltY = van ? 1.18 : .965;
    b.box(.022, .035, 3.668, '#736b61', [k * .889, .802, 0]);
    b.box(.029, .017, 3.656, '#c2b9a9', [k * .892, .819, 0]);
    if (kind === 'taxi') {
      const x = k * .901;
      b.panel(print.checks,[x,.633,-.963],[x,.766,-.963],[x,.766,.963],[x,.633,.963], k < 0);
    }
    b.box(.019, .54, .012, '#1b212b', [k * .894, .644, van ? -.13 : .12]);
    b.box(.019, .49, .012, '#1b212b', [k * .894, .632, -.89]);
    b.box(.019, .498, .012, '#1b212b', [k * .894, .636, .923]);
    for (const pos of (van ? [-.31, .1] : [-.033, .758])) {
      b.box(.022, .068, .202, '#252b32', [k * .893, beltY - .079, pos]);
      b.box(.036, .028, .173, '#bfc4c7', [k * .91, beltY - .072, pos]);
    }
    b.box(.146, .054, .076, '#202730', [k * .919, beltY + .053, -.767]);
    b.box(.186, .107, .133, color, [k * 1.012, beltY + .113, -.767], [0, -.16 * k, 0]);
    b.box(.148, .079, .018, '#8ba0ae', [k * 1.001, beltY + .112, -.701], [0, -.16 * k, 0]);
    l.box(.029, .055, .135, '#ff9e32', [k * .893, .703, -1.785], undefined, 1.35);
    if (van) {
      b.box(.02, .825, .026, '#252528', [k * .012, 1.6, 2.237]);
      b.box(.018, .662, .023, '#323640', [k * .889, .866, .03]);
      b.box(.026, .822, .022, '#323640', [k * .842, 1.599, .03], [0,0,k * .081]);
      b.box(.082, .143, .073, '#71818a', [k * .768, .943, back - .019]);
      b.box(.082, .143, .068, '#71818a', [k * .722, 1.938, 2.23]);
      const x0 = k * .884, x1 = k * .836;
      b.panel(fleet.van,[x0,1.242,.317],[x1,1.918,.317],[x1,1.918,1.865],[x0,1.242,1.865], k < 0, k > 0 ? 1 : 0, k > 0 ? 0 : 1);
      b.box(.035,.036,1.877,'#696e70',[k * .877,1.107,1.11]);
      b.box(.059,.057,.159,'#313943',[k * .897,1.095,.921]);
    } else {
      b.box(.021, .11, .011, '#252528', [k * .894, .83, 1.044], [.34, 0, 0]);
    }
  }
  for (const z of [-1.35, 1.35]) {
    b.box(1.54, .14, .21, '#13141a', [0, .349, z]);
    // Back the open arch so the headlights cannot shine through the car.
    b.cyl(.36, .36, 1.423, '#0a0d11', [0, .368, z], [0, 0, Math.PI / 2], 18);
    const lining = new THREE.CylinderGeometry(.371, .371, 1.789, 14, 1, true, 0, Math.PI);
    lining.index!.array.reverse();
    lining.computeVertexNormals();
    b.add(lining, '#0c1119', [0,.33,z], [0,0,Math.PI / 2]);
  }
  for (const x of [-0.6, 0.6]) {
    const sign = Math.sign(x);
    for (const z of [front, back]) b.box(.359, .158, .079, '#242833', [x, .733, z]);
    const lens = new THREE.CircleGeometry(.091, 12);
    b.cyl(.105,.105,.022,'#95968e',[x - sign * .029,.732,front - .041],[Math.PI / 2,0,0],12);
    l.add(lens, '#fff4de', [x - sign * .029, .732, front - .055], [0,Math.PI,0], [1.108, .674, 1], 2.835);
    l.box(.243, .017, .032, '#fffadc', [x - sign * .028, .801, front - .037], undefined, 2.3);
    l.box(.266, .051, .038, '#ff260c', [x - sign * .025, .756, back + .037], undefined, 2.4);
    l.box(.264, .023, .026, '#df130a', [x - sign * .024, .696, back + .041], undefined, 1.94);
    for (const z of [front - .038, back + .038]) l.box(.037, .112, .025, '#ff9126', [x + sign * .138, .733, z], undefined, 1.28);
  }
  if (kind === 'taxi') {
    b.box(.696,.049,.313,'#282b2c',[0,1.551,.196]);
    b.box(.621,.186,.213,'#6d5939',[0,1.66,.192]);
    for (const k of [-1,1]) {
      const z = .192 + .111 * k;
      b.panel(print.taxi,[-.298,1.574,z],[-.298,1.746,z],[.298,1.746,z],[.298,1.574,z], k > 0, k < 0 ? 1 : 0, k < 0 ? 0 : 1);
    }
  }
  return { b, l, bumpers };
};

// Far enough away the seams, spokes and chrome bezels would only shimmer.
// Keep the same window layout, roof height, livery, lamps and tyre patches.
export function distantCar(rng:Rng,kind:'car'|'taxi'|'van') {
  const b=new FleetPanels('indexed')
  const van=kind==='van', color=kind==='taxi'?'#e0a92e':PAINTS[0]
  const top=van?1.18:.965,front=van?-2.275:-2.213,back=van?2.29:2.203
  const fleet=fleetNumber(rng,0)
  greenhouse(b,van,color)
  b.box(1.754,top-.36,back-front,color,[0,(top+.36)*.5,(front+back)*.5])
  for(const z of [front,back]){
    const k=Math.sign(z), out=z+k*.068
    b.box(1.769,.133,.115,'#484547',[0,.452,z])
    b.panel(fleet.plate,[-.236,.542,out],[-.236,.664,out],[.236,.664,out],[.236,.542,out],k>0,k<0?1:0,k<0?0:1)
  }
  for(const s of [-1,1]){
    b.cyl(.332,.332,1.837,'#13161b',[0,.336,s*1.35],[0,0,Math.PI/2],9)
    for (const k of [-1,1]) b.add(new THREE.CircleGeometry(.196,8),'#899096',[s*.92,.336,k*1.35],[0,s*Math.PI/2,0])
    b.box(.23,.105,.12,color,[s*.955,top+.11,-.767])
    if(van) {
      const h=.884*s,l=.836*s
      b.panel(fleet.van,[h,1.242,.317],[l,1.918,.317],[l,1.918,1.865],[h,1.242,1.865],s<0,s>0?1:0,s>0?0:1)
    }else if(kind==='taxi'){
      const x=.901*s
      b.panel(print.checks,[x,.633,-.963],[x,.766,-.963],[x,.766,.963],[x,.633,.963],s<0)
    }
  }
  if(kind==='taxi'){
    b.box(.625,.193,.211,'#e5b034',[0,1.66,.192])
    for(const k of [-1,1]){
      const z=.192+.111*k
      b.panel(print.taxi,[-.298,1.574,z],[-.298,1.746,z],[.298,1.746,z],[.298,1.574,z],k>0,k<0?1:0,k<0?0:1)
    }
  }
  return b.geometry()
}
