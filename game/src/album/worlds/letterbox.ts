import { CanvasTexture, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { dies } from '../tickets/dies';
import type { Motion } from './world';
import type { Builder } from '../../core/builder';
import { clamp, smooth } from '../../core/math';
import { rod, stem, twig } from './forms';
import { halos } from './air';
import { tau, tilt, up, type World, type Pin } from './world';
const night = 0x211e29,
  brass = 0xe89e46,
  copper = 0xac6126,
  cream = 0xffedd0,
  card = 0xfff6dc,
  wood = 0x834228;
const coats = [
  [0xcf332b, 0x9b4224, 0x713020, 0xf69846],
  [0x25628c, 0x301f29, 0x281d25, 0xc6672d],
  [0x13746d, 0xdd7924, 0xb2571d, 0xffb754],
  [0x8b2539, 0x584a46, 0x3b3840, 0xc7af93],
] as const;
type Coats = (typeof coats)[number];

/** The passing coach drives the glance, even in reverse or on a layover.
 * Use metres in the animal’s own sideways and forward directions. */
export function postGaze(along: number, depth: number, t: number, reduced: boolean) {
  if (reduced) return { notice: 0, azimuth: -0.131, tilt: 0, nod: -0.08, wag: 0.14 };
  const r = Math.hypot(along, depth);
  const notice = 1 - smooth(19, 42, r);
  const glance = clamp(Math.atan2(along, Math.max(3, depth)), -0.874, 0.874);
  return {
    notice,
    azimuth: notice * glance + (1 - notice) * Math.sin(0.76 * t) * 0.195,
    tilt: 0.188 * Math.sin(1.73 * t + 0.17) * (0.167 + notice * 0.83),
    nod: notice * (-0.145 - 0.041 * Math.sin(3.04 * t)) + (1 - notice) * (0.073 + 0.12 * Math.sin(0.75 * t)),
    wag: 0.103 + (0.141 + 0.517 * notice) * Math.sin(7.83 * t) + 0.073 * Math.sin(3.24 * t),
  };
}

function pillar(b: Builder, l: Builder, [paint]: Coats) {
  const x = 0.409,
    z = -0.131;
  b.cyl(0.404, 0.428, 0.093, night, [x, 0.046, z], undefined, 12);
  b.cyl(0.334, 0.384, 0.11, night, [x, 0.143, z], undefined, 12);
  b.cyl(0.314, 0.337, 1.218, paint, [x, 0.804, z], undefined, 14);
  for (const [h, r, metal] of [
    [0.245, 0.347, copper],
    [0.329, 0.344, brass],
    [1.346, 0.34, copper],
    [1.378, 0.352, brass],
    [1.453, 0.416, night],
    [1.485, 0.408, brass],
  ]) {
    b.cyl(r, r, 0.032, metal, [x, h, z], undefined, 14);
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * (i + 0.5)) / 16;
    if (Math.cos(a) > 0.72) continue;
    b.cyl(0.008, 0.015, 0.977, copper, [x + 0.323 * Math.sin(a), 0.835, z + 0.323 * Math.cos(a)], undefined, 5);
  }
  b.cyl(0.421, 0.412, 0.049, paint, [x, 1.521, z], undefined, 16);
  b.ball(0.389, paint, [x, 1.538, z], [1, 0.459, 1], 12);
  b.cyl(0.092, 0.152, 0.106, night, [x, 1.734, z], undefined, 8);
  b.cyl(0.139, 0.111, 0.231, brass, [x, 1.887, z], undefined, 6);
  l.cyl(0.131, 0.129, 0.186, cream, [x, 1.891, z], undefined, 6, 2.063);
  b.cyl(0.044, 0.187, 0.119, night, [x, 2.031, z], undefined, 7);
  b.ball(0.049, brass, [x, 2.112, z], 1, 8);
  b.box(0.518, 0.177, 0.119, copper, [x, 1.227, z + 0.291]);
  b.box(0.459, 0.094, 0.04, night, [x, 1.237, z + 0.34]);
  b.box(0.534, 0.038, 0.201, paint, [x, 1.322, z + 0.327], [0.14, 0, 0]);
  b.box(0.426, 0.404, 0.071, brass, [x, 0.801, z + 0.302]);
  b.box(0.391, 0.367, 0.072, night, [x, 0.801, z + 0.313]);
  // Lit collection clock above a raised brass envelope.
  l.cyl(0.112, 0.112, 0.03, cream, [x, 0.852, z + 0.348], up, 12, 1.31);
  for (let i = 0; i < 12; i++) {
    b.box(
      i % 3 ? 0.007 : 0.013,
      0.014,
      0.006,
      night,
      [x + Math.sin((i * tau) / 12) * 0.093, 0.852 + Math.cos((i * tau) / 12) * 0.093, z + 0.369],
      tilt((-i * tau) / 12),
    );
  }
  b.box(0.186, 0.08, 0.019, brass, [x, 0.687, z + 0.362]);
  for (const s of [-1, 1]) rod(b, [x + s * 0.081, 0.724, z + 0.374], [x, 0.681, z + 0.374], 0.008, wood, 5);
  // Enamel plaque beneath the dial, flush with the collection case.
  b.box(0.269, 0.224, 0.055, brass, [x, 0.469, z + 0.297]);
  b.box(0.251, 0.209, 0.049, night, [x, 0.469, z + 0.305]);
  for (const s of [-1, 1]) b.ball(0.007, brass, [x + s * 0.112, 0.469, z + 0.331], 1, 5);
  // Overflow parcels, string knots and two paper tags.
  for (let i = 0; i < 3; i++) {
    const w = [0.561, 0.471, 0.331][i],
      d = [0.458, 0.487, 0.313][i],
      h = [0.237, 0.154, 0.172][i];
    const a = [0.119, 0.314, 0.477][i],
      p = 1.043 + i * 0.037;
    b.box(w, h, d, i === 1 ? 0xad5838 : 0xe4a564, [p, a, 0.194]);
    b.box(0.021, h + 0.007, d + 0.007, cream, [p + 0.041, a, 0.194]);
    b.box(w + 0.007, h + 0.007, 0.021, cream, [p, a, 0.167]);
    b.box(0.104, 0.068, 0.008, card, [p - 0.071, a, 0.199 + 0.5 * d], tilt(0.136));
  }
  for (const s of [-1, 1]) b.torus(0.037, 0.008, cream, [1.159 + s * 0.034, 0.579, 0.167], [1.091, 0, s * 0.141]);
}

function pet(b: Builder, [paint, fur, shadow, cheek]: Coats) {
  b.ball(0.209, fur, [0, 0.22, -0.101], [1.021, 0.921, 1.139], 10);
  b.ball(0.189, fur, [0, 0.391, 0.019], [0.939, 1.419, 0.949], 11);
  b.ball(0.121, cream, [0, 0.396, 0.131], [1, 1.81, 0.79], 9);
  for (const s of [-1, 1]) {
    b.ball(0.108, fur, [s * 0.173, 0.146, -0.057], [0.984, 1.16, 1.433], 9);
    b.ball(0.063, cream, [s * 0.213, 0.052, 0.062], [0.97, 0.814, 1.719], 8);
    twig(b, cheek, [s * 0.103, 0.363, 0.102], [s * 0.116, 0.081, 0.161], 0.068, 0.041, 8);
    twig(b, cream, [s * 0.113, 0.182, 0.141], [s * 0.116, 0.066, 0.172], 0.052, 0.049, 8);
    b.ball(0.069, cream, [s * 0.112, 0.048, 0.202], [0.83, 0.704, 1.414], 9);
    for (let k = -1; k <= 1; k++)
      b.ball(0.017, shadow, [s * 0.116 + k * 0.031, 0.033, 0.288 - 0.009 * Math.abs(k)], [0.719, 0.779, 0.67], 5);
  }
  b.cyl(0.163, 0.182, 0.068, paint, [0, 0.549, 0.061], undefined, 11);
  b.cyl(0.179, 0.184, 0.016, brass, [0, 0.521, 0.061], undefined, 11);
  b.cyl(0.042, 0.042, 0.016, brass, [0, 0.479, 0.247], up, 8);
  b.ball(0.019, paint, [0, 0.479, 0.254], 1, 6);
}
function letterCarrier(b: Builder, l: Builder, [paint, fur, shadow, cheek]: Coats) {
  b.ball(0.199, fur, [0, 0.123, 0.043], [1.079, 0.993, 0.968], 13);
  b.ball(0.141, cream, [0, 0.073, 0.129], [1.23, 0.779, 1.125], 10);
  for (const s of [-1, 1]) {
    const x = s * 0.148;
    // A retriever waiting by the box with an envelope in its mouth.
    // Long folded ears read clearly from the cab and on approach.
    twig(b, shadow, [x * 0.863, 0.227, 0.023], [x * 1.361, 0.172, 0.029], 0.069, 0.081, 9);
    b.ball(1, shadow, [s * 0.204, 0.119, 0.044], [0.067, 0.15, 0.089], 10);
    twig(b, cheek, [s * 0.203, 0.193, 0.119], [s * 0.217, 0.032, 0.115], 0.013, 0.002, 6);
    b.ball(0.067, cheek, [s * 0.117, 0.123, 0.16], [0.802, 1.22, 0.68], 8);
    b.ball(0.046, night, [s * 0.091, 0.142, 0.201], [0.727, 1, 0.697], 9);
    l.ball(0.011, cream, [s * 0.091 - 0.006, 0.155, 0.231], 1, 6, 1.184);
    b.ball(0.057, cream, [s * 0.066, 0.068, 0.251], [1.261, 0.942, 1.181], 9);
    b.ball(0.026, cheek, [s * 0.102, 0.211, 0.166], [1.28, 0.617, 0.737], 6);
    for (let i = 0; i < 3; i++)
      b.ball(0.006, shadow, [s * (0.069 + i * 0.019), 0.051 + 0.011 * (i % 2), 0.313 - i * 0.005], 1, 4);
  }
  b.ball(0.05, cream, [0, 0.19, 0.212], [0.729, 2.02, 0.491], 9);
  b.ball(0.053, night, [0, 0.116, 0.304], [1.271, 0.799, 0.694], 9);
  b.ball(0.104, shadow, [0, -0.004, 0.181], [0.919, 0.462, 0.836], 7);
  // All four paper edges and the flap move with the jaw.
  b.box(0.326, 0.186, 0.009, card, [0, -0.06, 0.258], [0.042, 0, 0]);
  for (const s of [-1, 1]) {
    rod(b, [s * 0.157, 0.03, 0.269], [0, -0.069, 0.268], 0.006, 0xb18a56, 5);
  }
  for (let i = 0; i < 8; i++)
    b.box(0.021, 0.01, 0.011, i % 2 ? 0xb02428 : 0x477192, [-0.144 + i * 0.041, -0.148, 0.26], tilt(0.276));
  b.cyl(0.026, 0.026, 0.009, paint, [0, -0.067, 0.275], up, 9);
  b.ball(0.011, brass, [0, -0.067, 0.278], 1, 6);
}

// The ticket, collection box and delivered letter use the same metal die.
// Paint a single small plate on arrival. All postal stops share that print.
export function postage(ctx: CanvasRenderingContext2D, number: number, Die = Path2D) {
  ctx.save();
  ctx.fillStyle = '#f4d799';
  ctx.fillRect(0, 0, 192, 192);
  ctx.fillStyle = ['#2b4860', '#1d5e56', '#7a2439', '#743925'][number % 4];
  ctx.fillRect(5, 5, 182, 182);
  ctx.strokeStyle = '#ffebba';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 168, 168);
  ctx.translate(16, 16);
  ctx.scale(2.5, 2.5);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = 3.64;
  ctx.stroke(new Die(dies[number]));
  ctx.restore();
}

function enamel(w: World, pillars: Pin[], heads: Pin[], follow: Motion) {
  const ink = w.site.material(new MeshBasicMaterial({ color: 0xf6e5ca }));
  if (typeof document !== 'undefined' && typeof Path2D === 'function') {
    const c = document.createElement('canvas');
    c.width = c.height = 192;
    const ctx = c.getContext('2d');
    if (ctx) {
      postage(ctx, w.place.number);
      const print = w.site.texture(new CanvasTexture(c));
      print.colorSpace = SRGBColorSpace;
      print.anisotropy = 2;
      ink.map = print;
      ink.customProgramCacheKey = () => 'collector-plate-1';
      ink.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', 'vMapUv=position.xy+.5;');
      };
    }
  }
  const mark = (_: Builder, l: Builder) => l.add(new PlaneGeometry(1, 1), 0xffffff);
  w.piece('Collection district', w.offset(pillars, 0.409, 0.469, 0.204, 0.193), mark, { emission: ink });
  w.piece('Postage', heads, mark, {
    emission: ink,
    motion(q, o, f, i, p) {
      follow(q, o, f, i, p);
      o.position.set(0.103, -0.076, 0.268).applyQuaternion(o.quaternion);
      o.rotateX(0.042);
      o.scale.setScalar(0.071);
    },
  });
}

export function mail(w: World, pins: Pin[]) {
  const colours = coats[(w.place.number + Math.floor(w.place.number / 9)) % coats.length];
  w.piece('Pillar box', pins, (b, l) => pillar(b, l, colours));
  // One revolution per performance. The short hand advances one hour.
  // Each route sets the starting hour from its number.
  const face = w.offset(pins, 0.409, 0.852, 0.246);
  w.piece(
    'Collection minute',
    face,
    (b) => {
      rod(b, [0, -0.017, 0], [0, 0.084, 0], 0.008, night, 5);
      b.cyl(0.013, 0.013, 0.011, copper, [0, 0, 0.019], up, 7);
    },
    {
      motion: (w, o) => {
        o.rotation.z = -tau * (w.reduced ? 0 : w.p);
      },
    },
  );
  w.piece('Collection hour', face, (b) => rod(b, [0, -0.009, 0.011], [0, 0.059, 0.011], 0.012, night, 5), {
    motion: (w, o) => {
      o.rotation.z = (-tau * ((w.place.number % 12) + (w.reduced ? 0 : w.p))) / 12;
    },
  });
  const sit = w.offset(pins, -0.487, 0, 0.013);
  const follow = (w: World, i: number) => {
    const m = sit[i].matrix.elements;
    const x = w.site.focus.x - m[12],
      z = w.site.focus.z - m[14];
    return postGaze(x * m[0] + z * m[2], Math.abs(x * m[8] + z * m[10]), w.t + (Math.abs(m[14]) % 7), w.reduced);
  };
  w.piece('Post dog', sit, (b) => pet(b, colours));
  const heads = w.offset(sit, 0, 0.57, 0.076);
  const nodAtBus: Motion = (w, o, _f, i) => {
    const { nod, azimuth, tilt } = follow(w, i);
    o.rotation.set(nod, azimuth, tilt, 'YXZ');
  };
  w.piece('Undelivered letter', heads, (b, l) => letterCarrier(b, l, colours), { motion: nodAtBus });
  enamel(w, pins, heads, nodAtBus);
  w.piece(
    'Flagging tail',
    w.offset(sit, -0.083, 0.193, -0.192),
    (b) => {
      const point = (t: number): [number, number, number] => [
        -t * 0.624,
        0.077 * t + 0.033 * Math.sin(t * 7),
        -0.16 * Math.sin(t * 3.341),
      ];
      const hair = (t: number) => 0.046 + 0.041 * Math.sin(3.05 * t);
      stem(
        b,
        colours[1],
        (t) => point(t * 0.746),
        (t) => hair(t * 0.746),
        13,
        9,
      );
      stem(
        b,
        cream,
        (t) => point(0.741 + t * 0.259),
        (t) => hair(0.741) * (1 - 0.96 * t * t),
        8,
        9,
      );
      for (let j = -1; j <= 1; j++) {
        twig(b, cream, [-0.46, 0.041 + j * 0.019, -0.113], [-0.593, 0.093 + j * 0.043, -0.005], 0.048, 0.005);
        twig(b, colours[2], [-0.316, 0.084 - j * 0.009, -0.162], [-0.482, 0.004 + j * 0.062, -0.118], 0.057, 0.005);
      }
    },
    {
      motion: (w, o, _f, i) => {
        const { notice, wag } = follow(w, i);
        o.rotation.set(0, wag * 0.481, -0.21 * notice - 0.438 * wag, 'ZXY');
      },
    },
  );
  halos(w, w.offset(pins, 0.409, 1.89, -0.131), 0xffd092, 0.996, 0.921, 0.276, undefined, 91);
  w.glow(w.offset(pins, 0.216, 1.81, 0.099), 0xffdfae, 3.9, () => 0.816);
}
