import * as T from 'three';
import { Rng, smooth, lerp } from '../core/math';
import { Landscape, type Point } from '../core/scenery';
import { fruitLine } from './survey';
import { exhaust } from './exhaust';
import type { Flight } from './courier';

const { PI, cos, sin } = Math;
const half = PI / 2, sides = [-1, 1];
const rail = 0.313, gauge = 0.819, radius = 0.783;
const ink = '#292538', steel = '#554450', gold = '#efb061', brass = '#b47e42', milk = '#ffe3ac';
const emerald = '#184952', claret = '#982633', red = '#cc3426';
const stack: Point = [3.446, 5.286, 0];

// The masonry carries both the arches and a deep cut into the far
// hillsides. The abutments have to clear the drive rods at either end.
function arch(p: Landscape, centre: number) {
  const { b } = p, opening = 11.361;
  const n = 22, sand = ['#a06a52', '#c48867', '#8f5745', '#b47661'];
  const point = (i: number, r: number, z: number): Point => {
    const a = PI - i * PI / n;
    return [centre + cos(a) * r, -14.417 + sin(a) * r, z];
  };
  for (let i = 0; i < n; i++) {
    const a = point(i, opening, 2.791), q = point(i + 1, opening, 2.791);
    const c = point(i + 1, opening, -2.791), d = point(i, opening, -2.791);
    b.facet(a, q, [q[0], -0.721, q[2]], '#954e3d', 0.934, [a[0], -0.721, a[2]], 0.595);
    b.facet(c, d, [d[0], -0.721, d[2]], '#8e4b44', 0.895, [c[0], -0.721, c[2]], 0.621);
    b.facet(a, d, c, '#533643', 0.524, q);
    const outer = opening + (i === n / 2 || i === n / 2 - 1 ? 1.522 : 1.178);
    b.facet(point(i, opening, 2.817), point(i + 1, opening, 2.817), point(i + 1, outer, 2.817),
      sand[i % 4], 1.122, point(i, outer, 2.817), 0.693);
    b.rail(point(i, outer, 2.852), point(i + 1, outer, 2.852), 0.243, '#e9a57a');
  }
}

function viaduct(p: Landscape) {
  const { b, l } = p;
  for (let j = -3; j <= 3; j++) arch(p, 26 * j);
  for (let j = -3; j <= 4; j++) {
    const x = 26 * j - 13;
    b.block([x, -16.793, 0], [3.302, 32.98, 5.592], '#934e48', undefined, 0.361);
    b.block([x, -25.431, 0], [4.446, 14.871, 6.48], '#67414a', undefined, 0.45);
    for (const y of [-25.7, -19.123, -17.973, -14.467, -2.212])
      b.block([x, y, 0], [4.722, 0.437, 6.837], y < -16 ? '#bd7861' : '#e49a64');
    for (const z of sides) {
      b.block([x, -8.403, z * 2.884], [1.911, 11.899, 0.419], '#74424a');
      b.block([x, -8.009, z * 3.104], [1.11, 10.692, 0.34], '#bd6951');
      b.block([x, -1.647, z * 2.976], [2.422, 1.241, 0.952], '#dfac77');
    }
  }
  b.block([0, -0.649, 0], [206, 1.332, 6.237], '#774145');
  b.block([0, -0.149, 0], [206, 0.284, 6.531], '#dfa673');
  b.block([0, -1.024, 0], [206, 0.218, 6.398], '#e1aa75');
  for (let i = -123; i <= 123; i++)
    b.block([i * 0.826, 0.087, 0], [0.257, 0.167, 2.643], i % 2 ? '#472e34' : '#714331');
  for (const d of sides) {
    b.block([0, rail - 0.078, d * gauge], [205, 0.156, 0.166], steel);
    b.block([0, rail - 0.012, d * gauge], [205, 0.024, 0.23], '#988477');
    const edge = 2.949 * d;
    b.block([0, 0.439, edge], [173, 0.184, 0.153], emerald);
    b.block([0, 1.132, edge], [173, 0.158, 0.197], gold);
    for (let j = -28; j <= 28; j++) {
      const x = j * 3.053;
      b.block([x, 0.613, edge], [0.161, 1.252, 0.166], emerald);
      if (j % 4 === 0) {
        b.column([x, 1.316, edge], 0.132, 2.618, ink, undefined, 6);
        l.block([x, 2.841, edge], [0.443, 0.613, 0.443], '#ffbd62', undefined, 0.687, 3.411);
        b.cone([x, 3.273, edge], 0.459, 0.424, claret);
      }
    }
    // Waiting rooms for the apple pickers and stacks of empty crates.
    const end = 96.089 * d;
    b.block([end, -13.706, 0], [13.81, 27.221, 6.183], '#8a5248', undefined, 0.54);
    b.block([end + d * 5.234, 0.868, 0], [0.668, 1.716, 2.616], red);
    b.block([end + d * 5.214, 1.34, 0], [0.718, 0.324, 2.794], milk);
    p.place([d * 85.31, 0, -4.584], 0, () => {
      b.block([0, -9.13, 0], [35.48, 20.16, 5.854], '#885744', undefined, 0.53);
      b.block([0, 1.015, 0], [35.619, 0.346, 6.061], milk);
      b.block([0, 2.628, -0.864], [22.42, 3.05, 3.679], '#e09755');
      for (let j = -4; j <= 4; j++) {
        const x = j * 2.368;
        b.block([x, 3.066, 2.641], [0.181, 3.944, 0.194], emerald);
        b.block([x, 2.619, 0.972], [1.857, 1.932, 0.227], emerald);
        l.block([x, 2.703, 1.086], [1.586, 1.676, 0.086], gold, undefined, 0.619, 1.696);
        b.block([x, 2.609, 1.155], [0.136, 1.923, 0.083], '#773e32');
      }
      for (const k of sides) {
        b.block([0, 5.496, k * 1.584], [25.43, 0.475, 3.64], '#933226', [k * 0.43, 0, 0]);
        for (let j = 0; j < 6; j++)
          b.block([k * (12.56 + (j % 3) * 1.26), 1.621 + Math.floor(j / 3) * 0.856, 1.223],
            [1.123, 0.829, 1.484], j % 2 ? '#9c5921' : '#c2824a', undefined, 0.549);
      }
    });
  }
}

function carriage(p: Landscape, r: Rng, mail: boolean) {
  const { b, l } = p;
  const coat = mail ? claret : '#136265';
  b.block([0, 1.228, 0], [10.934, 0.359, 2.573], ink);
  b.block([0, 1.717, 0], [10.446, 0.913, 2.943], coat, undefined, 0.574);
  b.block([0, 2.942, 0], [10.307, 1.612, 2.869], milk, undefined, 0.663);
  b.block([0, 2.186, 0], [10.552, 0.089, 3.017], brass);
  b.block([0, 3.638, 0], [10.552, 0.141, 3.025], coat);
  b.block([0, 3.801, 0], [10.874, 0.264, 3.206], steel);
  b.block([0, 3.974, 0], [10.646, 0.186, 2.72], '#8f7570');
  for (let q = -1; q <= 1; q++) {
    const x=q * 3.628;
    b.block([x, 4.104, 0], [.833,.198,.882], '#383946');
    for(let j=-2;j<=2;j++)b.block([x+j*.16,4.206,0],[.104,.051,.839],'#756260');
  }
  for(let i=-5;i<=5;i++)b.block([i*.96,4.066,0],[.045,.045,2.741],'#7b6360');
  for(const k of sides){
    const z=k*1.471;
    b.block([0,3.937,z],[10.721,.118,.396],'#664d50',[k*.463,0,0]);
    b.block([0,3.707,1.55*k],[10.782,.053,.159],brass);
    b.block([0,1.521,1.478*k],[10.434,.052,.035],gold);
    for(const d of sides) {
      const x=d*5.208;
      b.block([x,2.586,1.451*k],[.069,2.14,.097],brass);
      b.block([x*.95,2.836,1.483*k],[.128,1.157,.099],coat);
      b.block([x*.961,2.836,1.553*k],[.03,.744,.041],gold);
      l.round([x*.946,3.37,1.522*k],[.064,.083,.064],'#ffd585',undefined,1,2);
    }
  }
  for (const side of sides) {
    for (const x of [-4.103, -2.813, 2.813, 4.103]) {
      b.column([x, rail + 0.462, gauge * side], 0.462, 0.248, ink, [half, 0, 0], 9);
      b.column([x, rail + 0.462, 0.948 * side], 0.23, 0.126, steel, [half, 0, 0], 7);
    }
    for (let j = -3; j <= 3; j++) {
      const x = j * 1.377;
      if (mail && Math.abs(j) < 2) {
        b.block([x, 2.463, 1.481 * side], [1.379, 2.159, 0.119], claret, undefined, 0.742);
        if (j === 0) {
          const z = 1.578 * side;
          b.block([0, 2.637, z], [2.583, 1.327, 0.072], milk);
          for (const d of sides)
            b.rail([0, 2.514, z + side * 0.041], [1.266 * d, 3.216, z + side * 0.041], 0.103, claret);
        }
        continue;
      }
      b.block([x, 2.891, 1.431 * side], [1.186, 1.333, 0.169], steel);
      l.block([x, 2.851, 1.529 * side], [1.023, 1.126, 0.043], '#ffbf5d', undefined, 0.724, 2.338);
      const shade=(mail ? .241 : .076+.249*Math.pow(Math.cos(j*4+side),2));
      b.block([x,3.433-.5*shade,1.56*side],[1.034,shade,.03],mail?'#815548':'#9f674b');
      b.block([x,3.436-shade,1.577*side],[1.067,.037,.054],brass);
      b.block([x,2.265,1.546*side],[1.076,.069,.117],brass);
      if (mail || r.chance(0.154)) continue;
      const h = r.range(2.525, 2.934);
      b.clump([x, h, 1.586 * side], [0.223, 0.248, 0.161], ink);
      b.round([x,h-.428,1.568*side],[.293,.331,.107],r.pick([emerald, claret, ink]));
      b.round([x+.156,h-.032,1.603*side],[.089,.099,.053],ink);
      b.block([x,h-.223,1.608*side],[.311,.086,.046],j%2?'#4a292a':'#183e42');
      if (r.chance(0.438)) b.block([x, h + 0.126, 1.596 * side], [0.56, 0.112, 0.164], ink);
    }
    b.block([side * 5.356, 2.168, 0], [0.46, 2.118, 1.572], ink);
  }
}

function engine(p: Landscape) {
  const { b, l } = p;
  b.block([0, 1.56, 0], [11.04, 0.417, 2.81], ink);
  b.block([0, 1.838, 0], [10.658, 0.363, 3.061], claret);
  b.block([0, 2.051, 0], [10.652, 0.146, 3.093], gold);
  b.column([1.647, 2.864, 0], 1.168, 6.757, emerald, [0, 0, half], 16);
  for (const x of [-1.598, -0.337, 1.326, 2.837, 4.657])
    b.column([x, 2.864, 0], 1.187, 0.129, brass, [0, 0, half], 16);
  b.column([4.953, 2.864, 0], 1.079, 0.311, steel, [0, 0, half], 18);
  b.column([5.147, 2.864, 0], 0.837, 0.151, ink, [0, 0, half], 18);
  b.column([5.251, 2.864, 0], 0.415, 0.088, brass, [0, 0, half], 12);
  l.column([5.321, 2.864, 0], 0.323, 0.13, '#ffe89b', [0, 0, half], 12, 3.893);
  b.column([stack[0], 4.234, 0], 0.464, 1.933, ink);
  b.column([stack[0], 4.692, 0], 0.541, 0.82, claret);
  b.column([stack[0], 5.188, 0], 0.636, 0.196, gold);
  b.column([stack[0], 5.288, 0], 0.536, 0.03, ink);
  b.column([1.223,3.987,0],.695,.334,'#9c5c35',undefined,18);
  b.column([1.223,4.146,0],.732,.08,brass,undefined,18);
  b.round([1.223,4.092,0],[.687,.424,.687],brass);
  b.column([1.223,4.529,0],.133,.109,ink,undefined,12);
  b.column([3.446,4.203,0],.57,.096,brass,undefined,16);
  b.column([3.446,4.555,0],.548,.062,'#802125',undefined,12);
  b.column([-.914,4.205,0],.234,.566,brass,undefined,12);
  b.column([-.914,4.426,0],.291,.113,gold,undefined,12);
  b.column([-.914,4.511,0],.184,.105,ink,undefined,12);
  b.block([-3.326, 3.101, 0], [3.488, 2.641, 2.924], red, undefined, 0.658);
  b.block([-3.312, 4.531, 0], [4.173, 0.217, 3.37], gold);
  b.block([-3.312, 4.712, 0], [4.393, 0.219, 3.443], emerald);
  b.block([-3.312, 4.839, 0], [4.282, 0.121, 2.914], emerald);
  for(let j=0;j<27;j++){
    const a=j*2*Math.PI/27;
    b.column([5.118,2.864+.957*cos(a),.957*sin(a)],.038,.034,brass,[0,0,half],6);
  }
  for (const d of sides) {
    b.block([-3.326,2.696,d*1.443],[3.431,.048,.083],gold);
    b.block([-3.326,4.228,d*1.472],[3.52,.108,.103],claret);
    b.block([-3.326,4.613,d*1.743],[4.135,.066,.031],brass);
    b.block([-3.326,4.832,d*1.542],[4.249,.112,.413],'#185059',[.383*d,0,0]);
    b.block([-4.953,3.497,d*1.472],[.109,1.964,.066],gold);
    b.block([-1.682,3.497,d*1.472],[.109,1.964,.066],gold);
    b.rail([-1.595,3.23,d*1.279],[4.788,3.23,d*1.279],.067,brass,8);
    for(let j=0;j<5;j++)b.rail([j*1.438-1.047,3.23,d*.998],[j*1.438-1.047,3.23,d*1.327],.052,gold,6);
    for(let j=0;j<3;j++) {
      const z=d*(.777+j*.148);
      b.rail([-1.56,2.395,z],[.517,2.395,z],.074,'#693835',7);
      b.rail([.517,2.395,z],[.76,2.092,z],.072,'#693835',7);
    }
    b.block([5.27, 1.159, d * 0.92], [0.784, 0.416, 0.613], red);
    b.column([4.143, rail + 0.454, d * gauge], 0.454, 0.223, ink, [half, 0, 0], 9);
    b.block([-3.328, 3.497, d * 1.469], [2.893, 1.243, 0.116], ink);
    l.block([-3.328, 3.497, d * 1.555], [2.708, 1.108, 0.047], '#ffd463', undefined, 0.744, 2.34);
    b.block([-3.328, 3.497, d * 1.606], [0.151, 1.234, 0.094], claret);
    b.round([-2.662,3.474,d*1.601],[.203,.216,.113],ink);
    b.round([-2.486,3.474,d*1.62],[.083,.081,.052],ink);
    b.block([-2.58,3.568,d*1.62],[.574,.057,.15],ink);
    b.block([-2.66,3.66,d*1.617],[.386,.136,.14],emerald);
    b.block([-2.662, 3.147, d * 1.61], [0.561, 0.436, 0.104], emerald);
    b.rail([-1.769, 2.431, d * 1.142], [4.644, 2.431, d * 1.142], 0.102, gold);
  }
}

function motion(p: Landscape) {
  const drive = new Landscape(), link = new Landscape();
  const { b } = drive;
  b.column([0, 0, 0], radius, 0.269, ink, [half, 0, 0], 16);
  b.column([0, 0, 0], radius * 0.859, 0.313, red, [half, 0, 0], 16);
  for (let i = 0; i < 6; i++)
    b.block([0, 0, 0], [radius * 1.656, 0.071, 0.336], '#6c2730', [0, 0, PI * i / 6]);
  b.column([0, 0, 0], radius * 0.24, 0.369, brass, [half, 0, 0], 8);
  b.column([0.353, 0, 0], 0.108, 0.546, milk, [half, 0, 0], 8);
  const source = drive.b.finish(drive.root)!;
  const wheels = new T.InstancedMesh(source.geometry, source.material, 10);
  wheels.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const rods = [-4.228, -2.534, -0.84, 0.854, 2.548];
  for (const d of sides)
    link.b.block([-0.84, 0, d * 1.146], [7.038, 0.169, 0.15], gold);
  const driveRods = link.finish();
  p.root.add(wheels, driveRods);
  const matrix = new T.Matrix4();
  return {
    wheels,
    move(travel: number) {
      const angle = -travel / radius;
      driveRods.position.set(0.353 * cos(angle), rail + radius + 0.353 * sin(angle), 0);
      matrix.makeRotationZ(angle);
      for (let i = 0; i < 10; i++) {
        matrix.setPosition(rods[i % 5], rail + radius, i < 5 ? gauge : -gauge);
        wheels.setMatrixAt(i, matrix);
      }
      wheels.instanceMatrix.needsUpdate = true;
    },
  };
}

const run = (s: number) => lerp(-46, 94, smooth(fruitLine.crossing - 267, fruitLine.crossing + 57, s));
function steam() {
  const count = 29;
  const puffs = exhaust(count);
  const m = new T.Matrix4();
  return {
    puffs,
    update(s: number, t: number) {
      const travel = run(s);
      for (let j = 0; j < count; j++) {
        const a = (j / count + 0.00831 * s + t * 0.113) % 1;
        const sz = (1.718 + a * 9.81) * (0.893 + 0.222 * cos(j * 1.81));
        const x = stack[0] + run(s - a * 71.3) - travel;
        const y = stack[1] + 9.63 * a + a * 0.883 * sin(3 * j + t * 2.19);
        const density = 0.674 * smooth(1, 0.151, a);
        m.makeScale(sz, sz, density).setPosition(x, y, 1.39 * a * cos(j * 4.2 + t));
        puffs.setMatrixAt(j, m);
      }
      puffs.instanceMatrix.needsUpdate = true;
    },
  };
}

/** The mail train seen in the air route also runs below the arcade.
 * Keep one wheel gauge, drive mechanism and carriage set for both. */
export function mailStock(){
  const cars = new Landscape(), r = new Rng(774);
  engine(cars);
  for (let i = 0; i < 4; i++) {
    cars.place([-11.193 * (i + 1), 0, 0], 0, () => carriage(cars, r, i === 0));
    cars.b.block([-11.193 * (i + 0.5), 1.262, 0], [1.36, 0.269, 1.007], ink);
  }
  const stroke = motion(cars), train = cars.finish();
  train.name = 'Rolling stock';
  return {train, stroke, stack, rail, gauge};
}

export function appleExpress() {
  const p = new Landscape();
  viaduct(p);
  const { train, stroke } = mailStock(), plume = steam();
  const root = p.finish();
  root.position.set(0, fruitLine.height, -fruitLine.crossing);
  root.name = 'The apple express';
  train.add(plume.puffs);
  root.add(train);
  let way = 1;
  return {
    root, train, wheels: stroke.wheels,
    choose(visit: number) {
      way = visit % 2 ? -1 : 1;
      train.rotation.y = way > 0 ? 0 : PI;
    },
    update(t: number, f: Flight) {
      const d = fruitLine.crossing - f.s;
      root.visible = d < 482 && d > -58;
      if (!root.visible) return;
      const travel = run(f.s);
      train.position.x = way * travel;
      stroke.move(travel + 46);
      plume.update(f.s, t);
    },
  };
}
