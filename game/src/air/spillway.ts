import { lerp, Rng, smooth } from '../core/math';
import type { Landscape, Point } from '../core/scenery';
import type { GroundLight } from './ground-light';
import { seaLevel, type Shoal } from './survey';

const { abs, cos, sin, sqrt, hypot, PI } = Math;
export const spout: Point = [5.35, 0.693, 10.672];
export const surface = -0.289;
export const drop = 9.81 / 2;
type Terrain = (x: number, z: number) => number;
export type Millstream = {
  origin: Point;
  impact: Point;
  speed: number;
  duration: number;
  scale: number;
  route: Point[];
  crossing?: Point;
};

// Cast one water particle from the lip of the mill and solve for its
// first meeting with the surveyed bank. On the islands a faster jet
// clears the low shelf of rocks and falls all the way to the sea.
export function millstream(site: Shoal, zone: number, ground: Terrain, lane: Terrain,
  occupied: (x: number, z: number) => boolean): Millstream {
  const scale = site.village!.scale;
  const a = sin(site.yaw), b = cos(site.yaw);
  const [x, y, z] = spout;
  const origin: Point = [
    site.x + (x * b + z * a) * scale,
    site.height + seaLevel + (y + surface) * scale,
    site.z + (z * b - x * a) * scale,
  ];
  const speed = zone === 1 ? 4.886 : 2.824;
  const at = (t: number): Point => [origin[0] + a * t * speed, origin[1] - t * t * drop, origin[2] + b * t * speed];
  let lower = 0, upper = sqrt((origin[1] - seaLevel) / drop);
  if (zone !== 1) for (let i = 0; i < 21; i++) {
    const t = (lower + upper) * 0.5;
    const [u, v, w] = at(t);
    if (v > ground(u, w)) lower = t;
    else upper = t;
  }
  const impact = at(upper);
  const result: Millstream = { origin, impact, speed, duration: upper, scale, route: [impact] };
  if (zone === 1) return result;

  // Keep clear of occupied lots. Cross the towpath in the middle of
  // a span between two lamps, then pass under a timber footbridge.
  const [start, , bank] = impact, side = Math.sign(start);
  const near = Math.floor(bank / 8) * 8 + 4;
  let end = near;
  for (let i = 1; i < 20 && occupied(start, end); i++)
    end = near + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 8;
  const road = lane(start, end), stop = road + side * 8;
  result.crossing = [road, ground(road, end), end];
  const count = Math.ceil(abs(stop - start) / 1.599);
  for (let j = 1; j <= count; j++) {
    const v = j / count;
    const px = lerp(start, stop, v);
    const wiggle = (1.783 * sin(bank + 8 * v) + 0.661 * sin(21 * v + x)) * sin(PI * v);
    const pz = lerp(bank, end, smooth(0, 1, v)) + wiggle;
    result.route.push([px, ground(px, pz), pz]);
  }
  result.route.push(result.crossing);
  const beach = road - side * 11.452;
  result.route.push([beach, ground(beach, end), end]);
  return result;
}

// Avoid planting a tree in the water. Return the offset to the nearest
// part of the race so a trunk can be shifted onto the nearer bank.
export function waterGap(streams: Millstream[], x: number, z: number, radius: number) {
  let gap = radius, push = 0;
  for (const { route, impact } of streams) {
    if (abs(impact[2] - z) > 58 || x * impact[0] < 0) continue;
    for (let i = 1; i < route.length; i++) {
      const [u, , v] = route[i - 1], [s, , t] = route[i];
      const along = Math.min(1, Math.max(0, (x - u) / (s - u)));
      const dz = z - lerp(v, t, along);
      const near = hypot(x - lerp(u, s, along), dz) - (i <= 2 ? 1.697 : 0);
      if (near < gap) {
        gap = near;
        push = (dz < 0 ? -1 : 1) * (radius - near);
      }
    }
  }
  return push;
}

// Small bridges sit astride the towpath. Both the end sills and the
// lower points of the posts follow the bank beneath each corner.
function footbridge(p: Landscape, light: GroundLight, at: Point, ground: Terrain, lane: Terrain, snow: boolean) {
  const [x, , z] = at, { b } = p, sides = [-1, 1];
  const yaw = Math.atan((lane(x, z + 2.61) - lane(x, z - 2.61)) / 5.22);
  const a = sin(yaw), c = cos(yaw);
  const floor = (u: number, v: number) => ground(x + u * c + v * a, z + v * c - u * a);
  const span = 2.897 / c;
  const sill = (v: number) => Math.max(floor(-1.069, v), floor(1.069, v), floor(0, v));
  const start = sill(-span), end = sill(span);
  const height = (v: number) => lerp(start, end, (v / span + 1) * 0.5) + 0.189 + 0.264 * (1 - (v / span) ** 2);
  const post = snow ? '#2a384e' : '#7c3d2e';
  const deck = snow ? ['#aca5b2', '#77849d'] : ['#cf955d', '#b5734c'];
  p.place([x, 0, z], yaw, () => {
    const planks = 18, width = span * 2 / planks;
    for (let j = 0; j < planks; j++) {
      const v = -span + (j + 0.5) * width;
      const pitch = Math.atan((height(v - 0.2) - height(v + 0.2)) / 0.4);
      b.block([0, height(v) - 0.11, v], [2.735, 0.219, width + 0.013], deck[j % 2], [pitch, 0, 0], 0.472);
    }
    for (const d of sides) {
      const u = d * 1.137;
      for (const v of [-span, span]) {
        const depth = height(v) - Math.min(floor(u - 0.252, v), floor(u + 0.252, v)) + 0.534;
        b.block([u, height(v) - depth * 0.5, v], [0.476, depth, 0.508], '#544455');
      }
      for (let j = 0; j <= 4; j++) {
        const v = span * (j / 2 - 1), y = height(v), next = v + span / 2;
        b.block([u, y + 0.373, v], [0.166, 1.617, 0.166], post, undefined, 0.337);
        b.block([u, y + 1.136, v], [0.198, 0.137, 0.198], '#f5b562');
        if (j === 4) continue;
        for (const k of [-0.228, 0.447, 1.034]) b.rail([u, y + k, v], [u, height(next) + k, next],
          k < 0 ? 0.266 : 0.129, k > 0.8 && snow ? '#d7d4d8' : post);
      }
    }
  });
  light.cast(x, z, 2.644, 1.761);
}

export function rockpools(p: Landscape, light: GroundLight, stream: Millstream,
  ground: Terrain, lane: Terrain, snow: boolean) {
  const { route, crossing, impact } = stream;
  if (!crossing) return;
  const r = new Rng(abs(impact[2]) * 172.481);
  const stone = snow ? ['#374255', '#536589', '#575979'] : ['#79504b', '#a0735f', '#71514a'];
  const bank = snow ? ['#26344d', '#2d4b51', '#3e536b'] : ['#446633', '#778638', '#90a434'];
  const rock = (x: number, z: number, w: number) => {
    const y = ground(x, z), h = r.range(0.53, 1.42) * w;
    p.b.clump([x, y + 0.17 * h, z], [w, h, 0.88 * w], r.pick(stone), [0.28, x, -0.138], 0.339);
    if (r.chance(0.711))
      p.b.clump([x, y + 0.894 * h, z], [w * 0.841, h * 0.431, w * 0.793],
        snow && r.chance(0.382) ? '#c6dae9' : r.pick(bank), [-0.061, z, 0.227], 0.527);
    light.cast(x, z, w * 1.173, h);
  };
  for (let i = 0; i < 15; i++) {
    const a = i * 2 * PI / 15 + r.range(-0.179, 0.179);
    const x = impact[0] + 3.561 * cos(a), z = impact[2] + 2.831 * sin(a);
    if (abs(x) < abs(impact[0]) && abs(z - impact[2]) < 1.584) continue;
    rock(x, z, r.range(0.461, 1.273));
  }
  for (const d of [-1, 1]) for (let j = 3; j < route.length - 2; j++) {
    const [x, , z] = route[j];
    if (r.chance(0.743)) rock(x, z + d * r.range(1.286, 2.614), r.range(0.443, 1.471));
  }
  footbridge(p, light, crossing, ground, lane, snow);
}
