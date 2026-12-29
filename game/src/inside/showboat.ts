import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { Paint, brass, gold, half, ink, iron, PI, type XYZ } from './art';
import { disc, inset, Panels, region, tooth, unlit, type Brush } from './panels';

const tau = 2 * PI;
function polygon(c: Brush, paint: string, ...points: [number, number][]) {
  c.fillStyle = paint;
  c.beginPath();
  for (const point of points) c.lineTo(...point);
  c.closePath();
  c.fill();
}

function nightRun(c: Brush) {
  const rng = new Rng(4407), w = 1024, h = 576, horizon = 376;
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#142138');
  sky.addColorStop(0.45, '#406384');
  sky.addColorStop(0.663, '#e99066');
  sky.addColorStop(0.664, '#3f8191');
  sky.addColorStop(1, '#103241');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const x = 767, y = 176;
  const pool = c.createRadialGradient(x, y, 38, x, y, 243);
  pool.addColorStop(0, '#fbd77ea4');
  pool.addColorStop(1, '#ffd98500');
  c.fillStyle = pool;
  c.fillRect(0, 0, w, horizon);
  for (let j = 0; j < 63; j++) {
    const x = rng.range(7, w - 7), y = rng.range(0, 291);
    const r = j % 4 === 0 ? rng.range(6, 15) : rng.range(3, 8);
    polygon(c, '#ffecad', [x, y - r], [x + 2, y - 2], [x + r, y], [x + 2, y + 2], [x, y + r],
      [x - 2, y + 2], [x - r, y], [x - 2, y - 2]);
  }
  disc(c, x, y, 109, '#ffe193');
  disc(c, x - 6, y - 8, 97, '#ffecb5');
  for (let i = 0; i < 6; i++) disc(c, x + rng.range(-64, 52), y + rng.range(-60, 55), rng.range(3, 21), '#ffde902f');
  for (let i = 0; i < 33; i++) {
    const l = rng.range(-76, 878), y = rng.range(67, 287);
    c.fillStyle = '#ffd59a3e';
    c.beginPath();
    c.ellipse(l, y, rng.range(44, 136), rng.range(3, 12), -0.051, 0, tau);
    c.fill();
  }
  for (const j of [0, 1]) {
    const tint = j ? '#244052' : '#665166';
    const start = j ? -49 : -4;
    for (let i = start; i < 1024; i += 49) {
      if (j && i > 300 && i < 661) continue;
      const top = 342 - rng.range(0, j ? 32 : 96);
      c.fillStyle = tint;
      c.fillRect(i, top, 52, horizon - top);
      polygon(c, tint, [i - 4, top], [i + 18, top - rng.int(13, 32)], [i + 55, top]);
      c.fillStyle = '#efba63';
      for (let k = 0; k < 2; k++) for (let n = 0; n < 2; n++)
        if (rng.chance(0.69)) c.fillRect(i + 8 + 19 * k, top + 8 + n * 14, 7, 11);
    }
  }
  polygon(c, '#182e42', [0, 291], [94, 258], [177, 276], [237, 329], [314, 358], [347, 384], [0, 392]);
  polygon(c, '#ffd48b', [100, 265], [162, 265], [147, 123], [115, 123]);
  for (const [y, r] of [[198, 27], [141, 22]]) polygon(c, '#a8362a',
    [131 - r, y + 29], [131 + r, y + 29], [128 + r, y], [134 - r, y]);
  c.fillStyle = '#20273b';
  c.fillRect(96, 110, 70, 15);
  c.fillRect(117, 68, 28, 45);
  disc(c, 131, 91, 16, '#ffeaab');
  polygon(c, '#d55737', [97, 72], [131, 46], [165, 72]);
  polygon(c, '#ffe89b45', [136, 91], [488, 61], [488, 139]);
  for (let j = 0; j < 214; j++) {
    const yy = rng.range(horizon + 5, h), xx = rng.range(-36, w);
    const light = Math.abs(xx + 44 - x) < (yy - 339) * 0.465 + 24;
    c.fillStyle = light ? rng.pick(['#ffd985', '#f3af5a', '#fbe9ac']) : rng.pick(['#7dd5bd9c', '#2444527a', '#9fb7bc9d']);
    c.fillRect(xx, yy, rng.range(13, 114), rng.range(1.3, 6.1));
  }
  const rim = c.createRadialGradient(512, 288, 97, 509, 301, 599);
  rim.addColorStop(0.45, '#14152800');
  rim.addColorStop(1, '#120c26a9');
  c.fillStyle = rim;
  c.fillRect(0, 0, w, h);
  tooth(c, w, h, 0.52);
}

function printFilm() {
  return unlit(canvasTexture(1024, 1024, c => {
    inset(c, 0, 0, 1024, 576, () => nightRun(c));
    inset(c, 0, 576, 300, 280, () => {
      for (const [x, y, w] of [[7, 232, 253], [83, 244, 207], [32, 262, 173]]) {
        c.fillStyle = '#ffecb6';
        c.fillRect(x, y, w, 4);
      }
      polygon(c, '#421d29', [24, 178], [282, 175], [223, 230], [56, 230]);
      polygon(c, '#d65330', [25, 178], [282, 175], [251, 204], [46, 207]);
      c.fillStyle = '#ffce61';
      c.fillRect(14, 176, 271, 9);
      for (let k = 0; k < 6; k++) disc(c, 64 + 29 * k, 194, 5, '#ffde92');
      c.fillStyle = '#562831';
      c.fillRect(133, 18, 8, 159);
      polygon(c, '#ffebad', [34, 164], [124, 60], [124, 164]);
      polygon(c, '#ffb74a', [148, 39], [246, 161], [148, 161]);
      polygon(c, '#ffebad', [148, 87], [185, 87], [203, 108], [148, 108]);
      polygon(c, '#d85339', [142, 11], [202, 23], [142, 41]);
      disc(c, 39, 166, 14, '#152b31');
      c.fillStyle = '#152b31';
      c.fillRect(16, 151, 40, 8);
      c.fillRect(25, 143, 25, 13);
      disc(c, 47, 164, 2.7, '#ffe9ad');
    });
    inset(c, 344, 576, 344, 200, () => {
      c.lineWidth = 6;
      c.strokeStyle = '#16293a';
      for (const [x, y] of [[73, 123], [253, 87], [177, 42]]) {
        c.beginPath();
        c.moveTo(x - 53, y - 12);
        c.quadraticCurveTo(x - 24, y - 31, x, y);
        c.quadraticCurveTo(x + 23, y - 31, x + 53, y - 12);
        c.stroke();
      }
    });
    inset(c, 0, 860, 1024, 164, () => {
      c.fillStyle = '#ffe4a5';
      c.fillRect(0, 0, 1024, 164);
      c.strokeStyle = '#8e392d';
      c.lineWidth = 4;
      c.strokeRect(7, 7, 1010, 150);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#691c25';
      c.font = '800 95px "Barlow Condensed", sans-serif';
      c.fillText('STARLING PICTURES', 512, 61, 875);
      c.font = 'bold 33px "Barlow Condensed", sans-serif';
      c.fillText('WEDNESDAY     •     MATINÉE', 512, 127);
      for (const x of [57, 966]) {
        polygon(c, '#ab4229', [x, 34], [x + 22, 79], [x, 129], [x - 22, 79]);
        disc(c, x, 80, 7, '#ffe4a5');
      }
      tooth(c, 1024, 164, 0.397);
    });
  }));
}

/** Two cutouts ride on a painted panorama. Step their animation in
 * twelfths of a second independently of the moving cinema and its reels. */
export function project(group: T.Group) {
  const screen = new Panels(), stock = printFilm();
  screen.front(0, 1.643, 1.41, 4.469, 2.569, '#fff6e8', region(2, 2, 1020, 572, 1024), 1.32);
  screen.front(0, 3.348, 1.635, 4.943, 0.814, '#fff6ed', region(1, 861, 1022, 162, 1024), 1.158);
  screen.hang(group, stock);
  const boat = new Panels(), birds = new Panels();
  boat.front(0, 0.336, 0, 1.317, 1.286, '#ffeed9', region(2, 578, 296, 276, 1024), 1.321);
  birds.front(0, 0, 0, 1.452, 0.831, ink, region(346, 578, 340, 196, 1024));
  const skiff = boat.hang(group, stock), gulls = birds.hang(group, stock);
  return (t: number) => {
    const frame = Math.floor(t * 12) / 12;
    skiff.position.set(Math.sin(frame * 0.617) * 1.383, 0.916 + 0.071 * Math.cos(frame * 2.336), 1.436);
    skiff.rotation.z = 0.113 * Math.cos(frame * 1.73);
    gulls.position.set(Math.sin(frame * 0.723 + 1.81) * 1.339, 2.312 + 0.16 * Math.sin(frame * 1.123), 1.419);
    gulls.scale.y = 0.834 + 0.148 * Math.cos(frame * 5.218);
  };
}

function fabric(c: Brush, red: boolean) {
  const dye = red ? ['#b22727', '#d83b30', '#d94f38'] : ['#13545e', '#19726c', '#33837b'];
  for (let k = 0; k < 12; k++) {
    const x = k * 64;
    const shade = c.createLinearGradient(x, 0, x + 64, 0);
    shade.addColorStop(0, dye[0]);
    shade.addColorStop(0.416, dye[1 + k % 2]);
    shade.addColorStop(1, dye[0]);
    c.fillStyle = shade;
    c.fillRect(x, 0, 64, 512);
    c.fillStyle = '#fbc87b';
    c.fillRect(x, 0, 1.47, 512);
    for (let j = 0; j < 64; j++)
      for (const dx of [4, 60]) c.fillRect(x + dx, j * 8 + 1, 1, 4);
  }
  c.fillStyle = '#ffe3ab';
  c.fillRect(0, 228, 768, 56);
  c.fillStyle = '#b27845';
  for (const y of [234, 276]) c.fillRect(0, y, 768, 2);
  for (let j = 0; j < 12; j++) {
    const x = j * 64 + 31;
    polygon(c, dye[0], [x, 239], [x + 12, 256], [x, 274], [x - 12, 256]);
    disc(c, x, 256, 6, '#ebab4f');
    disc(c, x, 256, 2, '#fff4ce');
    for (const d of [-1, 1]) {
      polygon(c, '#f2b65f', [x - 28, 256 + d * 32], [x + 28, 256 + d * 32], [x, 256 + d * 78]);
      polygon(c, dye[1], [x - 17, 256 + d * 32], [x + 17, 256 + d * 32], [x, 256 + d * 62]);
      disc(c, x, 256 + d * 89, 5, '#f8d388');
    }
  }
  tooth(c, 768, 512, 0.512);
}

/** A hand-sewn envelope. The ribs follow the seams of the twelve
 * slightly raised panels all the way down to the burner cage. */
export function airlift(p: Paint) {
  const { b, l } = p;
  const cloth = new T.MeshLambertMaterial({ map: canvasTexture(768, 1024, c => {
    for (let i = 0; i < 2; i++) inset(c, 0, 512 * i, 768, 512, () => fabric(c, i === 1));
  }) });
  const profile = [
    [0.176, -1.956], [0.342, -1.883], [0.589, -1.701], [0.837, -1.488],
    [1.14, -1.208], [1.349, -0.929], [1.541, -0.589], [1.663, -0.251],
    [1.746, 0.101], [1.757, 0.513], [1.657, 0.896], [1.522, 1.223],
    [1.363, 1.473], [1.098, 1.726], [0.821, 1.904], [0.441, 2.029], [0.084, 2.084],
  ].map(([x, y]) => new T.Vector2(x, y));
  for (const s of [-1, 1]) {
    const x = s * 2.149, y = 6.613;
    const envelope = new T.LatheGeometry(profile, 60);
    const { position, uv } = envelope.attributes;
    for (let i = 0; i < position.count; i++) {
      const f = 1 - 0.023 * Math.cos(uv.getX(i) * 12 * tau);
      position.setX(i, position.getX(i) * f);
      position.setZ(i, position.getZ(i) * f);
      uv.setY(i, (s < 0 ? 0.502 : 0.002) + 0.496 * uv.getY(i));
    }
    envelope.computeVertexNormals();
    const globe = new T.Mesh(envelope, cloth);
    globe.position.set(x, y, 0);
    globe.castShadow = globe.receiveShadow = true;
    p.group.add(globe);
    for (const z of [-1, 1]) {
      for (const d of [-1, 1]) {
        const at: XYZ = [x + d * 0.334, 4.767, z * 0.149];
        b.cyl(0.028, 0.032, 0.357, brass, at, undefined, 5);
      }
    }
    for (let k = 0; k < 6; k++) {
      const a = k * PI / 3;
      b.box(0.024, 0.391, 0.031, iron, [x + 0.282 * Math.cos(a), 4.514, 0.282 * Math.sin(a)]);
    }
    for (let j = 0; j < 2; j++)
      b.add(new T.TorusGeometry(0.294, 0.035, 4, 14), brass, [x, 4.325 + j * 0.376, 0], [half, 0, 0]);
    b.cyl(0.121, 0.306, 0.134, brass, [x, 8.656, 0], undefined, 10);
    b.cyl(0.298, 0.236, 0.09, ink, [x, 4.278, 0], undefined, 12);
    l.add(new T.IcosahedronGeometry(0.182), gold, [x, 4.521, 0], undefined, [0.874, 1.284, 0.869], 2.537);
  }
}
