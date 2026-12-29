// Nine volume studies for the air-mail route. Run with node scripts/weather.mjs.
// The RGB channels encode incident sky, direct sunshine and transmission.
// Relighting in the game is one filtered sample, including on a phone.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const W = 512,
  H = 256,
  D = 94,
  L = W * H;
const pi = Math.PI;
const sat = (x) => Math.min(1, Math.max(0, x));
const ramp = (x, a, b) => {
  const y = sat((x - a) / (b - a));
  return y * y * (3 - 2 * y);
};
const mix = (x, y, f) => x + f * (y - x);
let seed = 7045;
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const table = new Float32Array(128 ** 3);
for (let i = 0; i < table.length; i++) table[i] = rnd() * 2 - 1;
function plane(k, j, x, y) {
  const l = (k + 1) & 127,
    i = j + 128;
  return mix(mix(table[j + k], table[j + l], x), mix(table[i + k], table[i + l], x), y);
}
function noise(x, y, z) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z);
  x -= i;
  y -= j;
  z -= k;
  const dx = x * x * (3 - 2 * x),
    dy = y * y * (3 - 2 * y);
  const u = i & 127,
    v = (j & 127) * 128,
    w = (k & 127) * 16384;
  // Include periodic wrap when the second Y sample crosses a tile.
  if ((j & 127) === 127) {
    const v1 = (i + 1) & 127,
      w1 = ((k + 1) & 127) * 16384;
    return mix(
      mix(mix(table[w + v + u], table[w + v + v1], dx), mix(table[w + u], table[w + v1], dx), dy),
      mix(mix(table[w1 + v + u], table[w1 + v + v1], dx), mix(table[w1 + u], table[w1 + v1], dx), dy),
      z * z * (3 - 2 * z),
    );
  }
  return mix(plane(u, v + w, dx, dy), plane(u, v + ((k + 1) & 127) * 16384, dx, dy), z * z * (3 - 2 * z));
}
const optical = new Float32Array(L * D),
  field = new Float32Array(L * D);

function billow(x, y, z, xr, yr, zr) {
  // Clamp the sampling window for every lobe. Smoother than subtracting a set
  // of spheres, cheaper than tracing all the lobes at every voxel.
  const fade = 0.17;
  const loX = Math.max(0, Math.floor((x - xr - fade + 1) * H));
  const hiX = Math.min(W, Math.ceil((x + xr + fade + 1) * H));
  const loY = Math.max(0, Math.floor((y - yr - fade + 0.5) * H));
  const hiY = Math.min(H, Math.ceil((y + yr + fade + 0.5) * H));
  const loZ = Math.max(0, Math.floor((z - zr - fade + 0.5) * D));
  const hiZ = Math.min(D, Math.ceil((z + zr + fade + 0.5) * D));
  const scl = (xr + yr + zr) / 3;
  for (let k = loZ; k < hiZ; k++) {
    const a = ((k + 0.5) / D - 0.5 - z) / zr;
    for (let j = loY; j < hiY; j++) {
      const b = ((j + 0.5) / H - 0.5 - y) / yr;
      const yz = b * b + a * a;
      let address = k * L + j * W + loX;
      for (let i = loX; i < hiX; i++) {
        const c = ((i + 0.5) / H - 1 - x) / xr;
        const r = scl * (1 - Math.sqrt(c * c + yz)),
          old = field[address];
        const f = Math.max(0, 0.052 - Math.abs(old - r));
        field[address++] = Math.max(r, old) + (f * f) / 0.208;
      }
    }
  }
}

function masses(index) {
  const tower = [0.229, 0.343, 0.144, 0.239, 0.213, 0.349, 0.145, 0.303, 0.216][index];
  const crest = (rnd() - 0.5) * 0.78;
  field.fill(-0.215);
  billow(0.026, -0.176, 0, 0.744, 0.145, 0.281);
  let x = -0.739;
  while (x < 0.741) {
    const df = (x - crest) * 1.836;
    const top = tower * Math.exp(-df * df);
    const radius = 0.062 + (0.12 + rnd() * 0.06) * (1 - x * x);
    const h = radius * 0.784 + top * (0.38 + 0.17 * rnd());
    const level = -0.138 + 0.065 * rnd() + top * 0.335;
    const z = 0.147 * (rnd() - 0.5);
    billow(x, level, z, radius, h, 0.252);
    for (let j = 0; j < 7; j++) {
      const a = rnd() * 2 * pi;
      const r = (0.063 + 0.049 * rnd()) * (1.07 - 0.396 * Math.abs(x));
      billow(
        x + cos(a) * radius * 0.868,
        level + h * sin(a) * 0.782,
        z - 0.18 + rnd() * 0.36,
        r,
        r * (0.94 + rnd() * 0.26),
        r * 1.296,
      );
    }
    x += 0.104 + 0.219 * rnd();
  }
  for (let j = 0; j < 26; j++) {
    const x = (rnd() - 0.5) * 1.61;
    const l = rnd() * 0.12 + 0.061;
    billow(x, -0.213 + rnd() * 0.153, (rnd() - 0.5) * 0.465, l, l * 0.681, l);
  }
  for (let j = 0; j < 10; j++) {
    const r = rnd() * 0.038 + 0.018;
    billow((rnd() - 0.5) * 1.774, -0.344 + rnd() * 0.192, rnd() * 0.54 - 0.27, r * 1.32, r * 0.756, r);
  }
}

function density(index) {
  let k = 0;
  for (let z = 0; z < D; z++)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++, k++) {
        const edge = field[k];
        if (edge < -0.133) {
          field[k] = 0;
          continue;
        }
        const u = x / H + 7.052 * index,
          v = y / H + 0.41 * index,
          w = z / D + index * 5.11;
        const shape =
          noise(u * 6.6, v * 7, w * 6.6) * 0.078 +
          noise(w * 12.5, u * 13.31, v * 14.1) * 0.042 +
          noise(u * 27.812, v * 26.1, w * 22.41) * 0.021 +
          noise(v * 52.7, w * 51.332, u * 49) * 0.012 +
          noise(w * 110, u * 107, v * 93.917) * 0.006;
        const body = ramp(edge + shape, -0.014, 0.09);
        const clip = sat(
          Math.min((H - 2 - y) / 21, (y - 1) / 19, (x - 1) / 20, (W - 2 - x) / 20, (z - 1) / 11, (D - 2 - z) / 11),
        );
        field[k] = clip * body;
      }
}
const picture = new Uint8Array(9 * L * 4);
const sky = new Float32Array(L * D);
function light() {
  optical.fill(0);
  sky.fill(0);
  // +X to the right, +Y towards the zenith, +Z away from the viewer.
  // Integrate a disc light and zenith cover back through the field.
  for (let z = D - 2; z >= 0; z--)
    for (let y = H - 3; y >= 0; y--) {
      let k = L * z + W * y;
      for (let x = 0; x < W - 3; x++, k++) {
        const next = k + L + W * 2 + 2;
        optical[k] = field[k] * 0.461 + optical[next] * 0.57 + optical[next + 1] * 0.16 + optical[next - W] * 0.27;
        sky[k] = field[k] * 0.175 + sky[k + W];
      }
    }
}
function trace(index) {
  const ox = (index % 3) * W,
    oy = Math.floor(index / 3) * H;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let trans = 1,
        up = 0,
        direct = 0,
        back = 0;
      for (let z = 0; z < D; z++) {
        const k = z * L + y * W + x,
          d = field[k];
        if (d === 0) continue;
        const alpha = 1 - Math.exp(-0.301 * d),
          a = alpha * trans;
        // Diffusion through thicker layers and a cooler soft core.
        const l = optical[k];
        up += a * (0.158 + 0.39 * (y / H) + 0.452 * Math.exp(-0.231 * sky[k]));
        direct += a * (0.732 * Math.exp(-0.866 * l) + 0.268 * Math.exp(-0.134 * l));
        back += a * (0.128 + 0.872 * Math.exp(-0.269 * l)) * Math.pow(trans, 0.14);
        trans *= 1 - alpha;
        if (trans < 0.002) break;
      }
      const o = (ox + x + (oy + H - 1 - y) * W * 3) * 4;
      if (trans > 0.997) continue;
      const a = 1 - trans;
      picture[o] = Math.round(255 * sat(up / a));
      picture[o + 1] = Math.round(255 * sat(direct / a));
      picture[o + 2] = Math.round(255 * sat(back / a));
      picture[o + 3] = Math.round(255 * sat(a));
    }
}
const cos = Math.cos,
  sin = Math.sin;
for (let i = 0; i < 9; i++) {
  console.time('Cloud ' + (1 + i));
  masses(i);
  density(i);
  light();
  trace(i);
  console.timeEnd('Cloud ' + (1 + i));
}

// Write an untagged linear RGBA texture. PNG left predictors compress
// smoothly varying light without rounding away its softer gradients.
const word = (n) => {
  const u = Buffer.alloc(4);
  u.writeUInt32BE(n);
  return u;
};
const chunk = (key, bytes) => {
  const data = Buffer.concat([Buffer.from(key), bytes]);
  return Buffer.concat([word(bytes.length), data, word(crc32(data))]);
};
const stride = 3 * W * 4;
const data = Buffer.alloc((stride + 1) * H * 3);
for (let y = 0; y < H * 3; y++) {
  const n = y * (stride + 1);
  data[n] = 1;
  for (let x = 0; x < stride; x++) {
    const i = y * stride + x;
    data[n + 1 + x] = picture[i] - (x > 3 ? picture[i - 4] : 0);
    if (x % 4 === 3 && (x < 4 || x >= stride - 4 || y === 0 || y === 3 * H - 1)) assert.equal(picture[i], 0);
  }
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', Buffer.concat([word(W * 3), word(H * 3), Buffer.from([8, 6, 0, 0, 0])])),
  chunk('IDAT', deflateSync(data, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
writeFileSync(fileURLToPath(new URL('../public/cumulus.png', import.meta.url)), png);
console.log(png.length + ' bytes');
