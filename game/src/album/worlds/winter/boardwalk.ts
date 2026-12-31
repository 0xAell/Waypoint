import { Vector3 } from 'three';
import type { Builder } from '../../../core/builder';
import { rod, surface } from '../forms';
import { pigment } from '../pigment';
import { brass, fir, forest, gold, ice, pitch, rust, tea } from '../post/paint';
import type { V, World } from '../world';
import {
  atGarden,
  bench,
  centre,
  deck,
  landing,
  radius,
  rail,
  rampHeight,
  reach,
  seats,
  start,
  origin,
} from './veranda';
import { lawn } from '../post/lawns';
import { coords } from '../post/grounds';
import type { Pin } from '../world';

export function besideGarden(pin: Pin) {
  const { u, d } = coords({ x: pin.matrix.elements[12], z: pin.matrix.elements[14] });
  return Math.abs(u - lawn.u) > lawn.width * 0.5 + 6.43 || Math.abs(d - lawn.d) > lawn.depth * 0.5 + 5.23;
}
const level = (x: number, d: number) => rampHeight(x, d) - deck;
const courses = [0x895034, 0x834631, 0x77412b, 0x935c3b, 0x9b5e43, 0x804b36];

function flooring(b: Builder) {
  // Three staggered runs of boards. No shared corner straddles a change
  // in pitch, and the seam belongs to the deck rather than the street.
  const row = (a: number, d: number, index: number) => {
    const sample = (x: number, t: number): V => [x, level(x, t), centre - t];
    const end = reach + 0.105;
    const gap = 0.007;
    for (let i = 0; i < 3; i++) {
      const left = i === 0 ? -end : -end + (end * 2 * i) / 3 + ((index % 3) - 1) * 0.9;
      const right = i === 2 ? end : -end + (end * 2 * (i + 1)) / 3 + ((index % 3) - 1) * 0.9;
      surface(b, courses[(index * 7 + i * 3) % courses.length], 4, 1, (u, v) =>
        sample(left + u * (right - left) - gap * (u - 0.5), a + v * (d - a - gap)),
      );
    }
    surface(b, pitch, 6, 1, (u, v) => {
      const p = sample(end * (u * 2 - 1), a + v * (d - a));
      p[1] -= 0.034;
      return p;
    });
  };
  for (const [from, to, n] of [
    [start, landing, 22],
    [landing, rail, 18],
  ]) {
    for (let j = 0; j < n; j++) row(from + ((to - from) * j) / n, from + ((to - from) * (j + 1)) / n, j);
  }
  // An inlay crosses the grain at the two edges of the level platform.
  for (const x of [-3.77, 3.77]) {
    for (const sign of [-1, 1]) {
      const px = x + sign * 0.065;
      rod(b, [px, level(px, start) + 0.001, centre - start], [px, 0.001, centre - landing], 0.012, brass, 5);
      b.box(0.026, 0.014, rail - landing, brass, [px, 0.003, centre - 0.5 * (rail + landing)]);
    }
  }
  for (const side of [-1, 1]) {
    const x = side * reach;
    surface(b, forest, 2, 1, (u, v) => {
      const d = u < 0.5 ? start + 2 * u * (landing - start) : landing + (u - 0.5) * 2 * (rail - landing);
      return [x + side * 0.103, level(x, d) - 0.862 * (side === -1 ? v : 1 - v), centre - d];
    });
    const z0 = centre - start - 0.46,
      z1 = centre - landing;
    for (const h of [0.148, 0.756, 0.891]) {
      const wood = h > 0.8 ? brass : forest;
      rod(b, [x, level(x, start + 0.46) + h, z0], [x, h, z1], 0.048, wood);
      rod(b, [x, h, z1], [x, h, radius], 0.048, wood);
    }
    for (let i = 0; i <= 8; i++) {
      const d =
        i < 4
          ? start + 0.46 + (landing - start - 0.46) * i * 0.25
          : landing + (rail - landing) * (i - 4) * 0.25;
      const h = level(x, d);
      b.box(0.094, 0.914, 0.102, forest, [x, h + 0.443, centre - d]);
      b.box(0.125, 0.061, 0.119, brass, [x, h + 0.893, centre - d]);
      if (i < 8) {
        b.box(0.141, 0.077, 0.147, ice, [x, h + 0.935, centre - d]);
        const slot = i < 4 ? (landing - start - 0.46) / 4 : (rail - landing) / 4;
        for (const j of [1, 2, 3]) {
          const post = d + j * 0.25 * slot;
          b.box(0.033, 0.599, 0.049, fir, [x, level(x, post) + 0.451, centre - post]);
        }
      }
    }
  }
}

function seat(b: Builder) {
  const z = centre - bench.d,
    h = bench.height;
  for (const s of [-1, 1]) {
    const x = s * (bench.half - 0.205);
    for (const f of [-1, 1]) {
      const foot = z + f * 0.251;
      b.box(0.154, 0.052, 0.153, forest, [x, 0.026, foot]);
      b.box(0.072, h, 0.081, fir, [x, h * 0.5, foot]);
      b.box(0.106, 0.042, 0.104, brass, [x, 0.105, foot]);
    }
    rod(b, [x, 0.12, z - 0.252], [x, 0.328, z + 0.246], 0.043, forest);
    rod(b, [x, 0.12, z + 0.246], [x, 0.328, z - 0.252], 0.043, forest);
    rod(b, [x, 0.24, z + 0.193], [x, 1.112, z + 0.333], 0.047, forest);
    b.box(0.14, 0.065, 0.719, forest, [x, h - 0.081, z]);
    b.box(0.093, 0.258, 0.086, forest, [x, h + 0.094, z - 0.237]);
    b.box(0.127, 0.061, 0.624, copper, [x, h + 0.219, z]);
    b.ball(0.071, brass, [x, h + 0.22, z - 0.297], 1, 7);
  }
  for (let i = 0; i < 5; i++) {
    b.box(bench.half * 2, 0.062, 0.112, courses[(i + 3) % 6], [0, h - 0.031, z + 0.124 * (i - 2)]);
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.637 + 0.138 * i;
    b.box(
      bench.half * 2 - 0.018,
      0.118,
      0.058,
      i % 2 ? tea : rust,
      [0, y, z + 0.173 + 0.024 * i],
      [0.17, 0, 0],
    );
    for (const s of [-1, 1]) b.box(0.026, 0.037, 0.029, brass, [s * 1.193, y, z + 0.143 + 0.024 * i]);
  }
  b.box(bench.half * 2, 0.031, 0.074, gold, [0, 1.112, z + 0.251]);
  b.box(bench.half * 2.007, 0.051, 0.091, ice, [0, 1.15, z + 0.251]);
}
const copper = 0x994f32;
export function boardwalk(w: World) {
  const timber = pigment(w, 'wood');
  const baseShader = timber.onBeforeCompile;
  timber.customProgramCacheKey = () => 'winter-boards-1';
  timber.onBeforeCompile = (shader, renderer) => {
    baseShader.call(timber, shader, renderer);
    shader.uniforms.rink = { value: new Vector3(origin.x, deck, origin.z) };
    shader.fragmentShader =
      /*glsl*/ `
      uniform vec3 rink;
      float lobe(vec2 offset,float reach){
        float k=max(0.,1.-dot(offset,offset)/reach);
        return k*k;
      }
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        /*glsl*/ `
      vec3 rel=location-rink;
      vec2 boards=vec2(-rel.z,rel.x);
      float row=abs(boards.x);
      vec2 lampPad=vec2(row-6.8,rel.x-8.53);
      vec2 stool=abs(lampPad);
      vec2 edgePt=vec2(row-10.32,rel.x-5.91);
      float amber=1.37*lobe(edgePt,36.)+.81*lobe(boards-vec2(0.,6.67),24.)
            +.85*lobe(lampPad,13.);
      vec3 hot=vec3(1.,.59,.284)*amber+vec3(.097,.128,.218);
      vec3 norm=transpose(mat3(viewMatrix))*normal;
      float grazing=1.-clamp(dot(normalize(cameraPosition-location),norm),0.,1.);
      outgoingLight+=hot*(diffuseColor.rgb*(.52+.36*abs(norm.y))+.049*grazing*grazing);
      float track=lobe(vec2(row-10.19,0.),.16);
      if(rel.y<.021&&norm.y>.69){
        vec2 lower=max(vec2(0.),stool-vec2(1.29,.312));
        vec2 foot=abs(stool-vec2(1.19,.251));
        float feetMask=lobe(foot,.027);
        float shade= .61*lobe(lower,.638)+.289*feetMask+.49*lobe(vec2(0.,rel.x-5.91),.07)+.27*track;
        vec2 frostPatch=texture2D(field,boards*vec2(.36,.12)).rg;
        float drift=max(track,1.-smoothstep(.0,.381,abs(rel.x-5.91)));
        float snow=smoothstep(.57,.84,drift*.64+.63*frostPatch.y+.27*(tint-.5));
        outgoingLight=mix(outgoingLight,vec3(.212,.266,.336)*(1.+.27*tint)+.06*hot,snow*.74);
        outgoingLight*=1.-min(.91,shade);
      }
      #include <opaque_fragment>
    `,
      );
  };
  const base = [atGarden()];
  w.piece('Garden · approach boards', base, flooring, {
    far: 121,
    pigment: timber,
    cast: false,
    reflect: false,
  });
  w.piece(
    'Garden · waiting bench',
    seats.map(x => atGarden(x)),
    seat,
    { far: 94, pigment: timber },
  );
}
