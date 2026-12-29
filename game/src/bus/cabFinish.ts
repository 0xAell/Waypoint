import * as T from 'three';
import { softenHeadlights } from '../core/builder';
import { Rng } from '../core/math';
import { streetLit } from './passingLamps';
import { painted } from '../core/pigment';

type Cut = 'walnut' | 'hide' | 'brushed';
const stock = new Map<Cut, T.DataTexture>();

// A continuous slice of veneer, pebbled calfskin or drawn metal. The masks
// live in object space, so the grain stays put as the coach and wrists turn.
// All three tiles together occupy 0.75 MiB before mipmaps.
function grain(cut: Cut) {
  const existing = stock.get(cut);
  if (existing) return existing;
  const w = cut === 'walnut' ? 512 : 256, h = 65536 / w;
  const bytes = new Uint8Array(w * h * 4);
  const random = new Rng(cut === 'walnut' ? 32483 : cut === 'hide' ? 9402 : 60223);
  const field = Float32Array.from({ length: 128 * 128 }, () => random.next() - .5);
  const smooth = (t: number) => t * t * (3 - 2 * t);
  // Frequencies divide the dimensions of the lattice. The cut therefore
  // repeats without a hard edge, including at the ends of the curled grain.
  const sample = (u: number, v: number, a: number, b: number) => {
    const x = u * a, y = v * b, i = Math.floor(x), j = Math.floor(y);
    const dx = smooth(x - i), dy = smooth(y - j);
    const x0 = i & (a - 1), x1 = (i + 1) & (a - 1);
    const y0 = (j & (b - 1)) * 128, y1 = ((j + 1) & (b - 1)) * 128;
    const top = field[x0 + y0] * (1 - dx) + field[x1 + y0] * dx;
    const bottom = field[x0 + y1] * (1 - dx) + field[x1 + y1] * dx;
    return top + (bottom - top) * dy;
  };
  const tau = 2 * Math.PI;
  for (let y = 0; y < h; y++) {
    const draw = random.next() - .5;
    for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, i = 4 * (y * w + x);
      const speck = random.next() - .5;
      let tone: number;
      if (cut === 'walnut') {
        const bend = .083 * sample(u,v,4,2) + .026 * sample(u,v,8,4) + .009 * sample(u,v,32,8);
        const band = v + bend + .019 * Math.sin(tau * (u + 2*v));
        const fold = Math.max(0, Math.cos(tau * (band * 9 + .14 * sample(u, band, 4, 16))));
        const pore = sample(u,band,64,128);
        tone = .829 + .192 * sample(u,band,8,32) + .144 * sample(u,band,4,128)
          + speck * .056 - .133 * fold ** 4 - .102 * Math.max(0, pore * 3);
      } else if (cut === 'hide') {
        const pits = sample(u,v,64,64);
        const press = sample(u + pits * .004, v - pits * .01, 32, 32);
        const crease = Math.max(0, 1 - 14 * Math.abs(press));
        tone = .893 + .13 * pits + .077 * sample(u,v,8,8) - .097 * crease + .055 * speck;
      } else {
        const marks = sample(u,v,8,128);
        tone = .908 + .076 * draw + .091 * marks + .093 * sample(u,v,4,4)
          + .053 * speck - (marks < -.423 ? .101 : 0);
      }
      const intensity = Math.min(255, Math.round(tone * 255));
      bytes[i] = intensity;
      bytes[i+1] = cut === 'walnut' ? intensity * .97 : intensity;
      bytes[i+2] = cut === 'walnut' ? intensity * .93 : intensity;
      bytes[i+3] = 255;
    }
  }
  // Unfinished parts in the same draw sample a single neutral chip.
  if (cut === 'walnut') bytes[0] = bytes[1] = bytes[2] = 218;
  const map = new T.DataTexture(bytes,w,h);
  map.name = 'Coachwork · ' + cut;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  map.anisotropy = 3;
  stock.set(cut,map);
  return map;
}

// Project after packing. A slightly oblique cut gives side faces grain,
// without the six hard seams of a different projection for each face.
export function dressPanel(geometry: T.BufferGeometry, cut: Cut, timberTones?: string[]) {
  const p = geometry.getAttribute('position');
  const c = geometry.getAttribute('color');
  const code = (r: number, g: number, b: number) =>
    (Math.round(r * 1023) << 20) | (Math.round(g * 1023) << 10) | Math.round(b * 1023);
  const wood = timberTones && new Set(timberTones.map(ink => {
    const { r, g, b } = new T.Color(ink);
    return code(r, g, b);
  }));
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (wood && !wood.has(code(c.getX(i),c.getY(i),c.getZ(i)))) {
      uv[2*i] = .5 / 512;
      uv[2*i+1] = .5 / 128;
    } else if (cut === 'walnut') {
      uv[2*i] = (x + .47*z + .041*y) * .89;
      uv[2*i+1] = (y + .68*z + .014*x) * 4.68;
    } else if (cut === 'hide') {
      uv[2*i] = (x + .63*y - .08*z) * 6.4;
      uv[2*i+1] = (z - .73*y + .21*x) * 6.4;
    } else {
      uv[2*i] = (z + .68*x + .045*y) * 4.32;
      uv[2*i+1] = (y + .087*x + .021*z) * 6.65;
    }
  }
  geometry.setAttribute('uv', new T.BufferAttribute(uv,2));
  return geometry;
}

let timber: T.MeshLambertMaterial | undefined;
export function veneer() {
  if (!timber) {
    timber = new T.MeshLambertMaterial({ vertexColors: true, map: grain('walnut') });
    timber.name = 'Quarter-cut walnut';
    timber.color.setRGB(1.17, 1.17, 1.17);
    painted(timber);
    streetLit(timber, 'wood');
  }
  return timber;
}

let metal: T.MeshStandardMaterial | undefined;
export function rubbedMetal() {
  if (!metal) {
    metal = new T.MeshStandardMaterial({
      vertexColors: true, map: grain('brushed'), roughness: .49, metalness: .117,
    });
    metal.name = 'Hand-rubbed enamel and brass';
    metal.color.setRGB(1.072, 1.072, 1.072);
    softenHeadlights(metal);
    streetLit(metal, 'brass');
  }
  return metal;
}

let leather: T.MeshStandardMaterial | undefined;
export function gloveLeather() {
  if (!leather) {
    leather = new T.MeshStandardMaterial({ vertexColors: true, map: grain('hide'), roughness: .592, metalness: .013 });
    leather.name = 'Oxblood driving leather';
    leather.color.setRGB(1.068, 1.068, 1.068);
    painted(leather, 23);
    streetLit(leather, 'leather');
  }
  return leather;
}
