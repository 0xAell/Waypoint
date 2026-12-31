import * as T from 'three';
import { Rng } from '../core/math';
import { canvasTexture } from '../core/builder';
import { Panels, tooth, disc, type Region, type Brush, inset, region } from './panels';
import { brass, half, ink, PI, type XYZ, type Paint } from './art';
import { localFrame } from './broadsides';

const stories = [
  'First Boat Home',
  'The Quiet Engines',
  'Rain on Maple St.',
  'Two Short, One Long',
  'A Visitor at Ten',
  'Blow North',
  'Tide Almanac',
  'The Lost Minute',
  'The Lamp Keeper',
  'A Coat of Blue',
  'Marmalade at Sea',
  'A Pocket of Stars',
  'Aunt May’s Loaf',
  'An Ordinary Bus',
  'A Small Repair',
  'The Depth of Puddles',
  'Bread for Whales',
  'The Tuesday Post',
  'Pines and Plums',
  'My Little Compass',
  'Lantern Walks',
  'The Yellow Balloon',
  'A Room for Rain',
  'The Blue Lunchbox',
];
const blends = [
  ['Ceylon', 'ORANGE PEKOE'],
  ['Coast', 'SEA & CITRUS'],
  ['Ember', 'CHERRY SMOKE'],
  ['Keemun', 'BLACK TEA'],
  ['Hearth', 'APPLE & CLOVE'],
  ['Linden', 'FLOWER & LEAF'],
  ['Midnight', 'NIGHT BLEND'],
  ['Ginger', 'GINGER ROOT'],
  ['March', 'GREEN TEA'],
  ['Mallow', 'WILD FLOWERS'],
  ['Harbour', 'BREAKFAST'],
  ['Pine', 'PINE & MINT'],
];
const drawers = [
  ['Flora', 'Gardens', 'Vines'],
  ['Leaves', 'First flush', 'Black teas'],
  ['Blends', 'Orchard', 'Winter'],
  ['Citrus', 'Roots', 'Spices'],
  ['Tools', 'Linen', 'Silver'],
  ['Teapots', 'Jugs', 'Cups'],
  ['A – D', 'E – H', 'I – L'],
  ['M – P', 'Q – T', 'U – Z'],
  ['Coast', 'Hill', 'Station'],
  ['Nature', 'Arts', 'Atlases'],
  ['Readers', 'Members', 'Projects'],
  ['Ink', 'Cards', 'Binding'],
];
const links = [
  '#244246',
  '#8c3e29',
  '#193832',
  '#28374d',
  '#793829',
  '#4f292c',
  '#93613a',
  '#642e27',
  '#26716c',
  '#472a31',
  '#643857',
  '#285346',
];
const ivory = '#ffe5af',
  leaf = '#e4ad5d',
  leather = '#763b2d';
const width = 1536,
  height = 1424;
function spine(c: Brush, id: number) {
  const hue = links[id % links.length],
    mark = id % 2 ? '#431926' : '#14242c';
  c.fillStyle = hue;
  c.fillRect(0, 0, 96, 344);
  const v = c.createLinearGradient(0, 0, 96, 0);
  v.addColorStop(0, '#271828ce');
  v.addColorStop(0.23, '#f1b77039');
  v.addColorStop(0.61, '#51182f0e');
  v.addColorStop(1, '#1f1329bb');
  c.fillStyle = v;
  c.fillRect(0, 0, 96, 344);
  c.lineWidth = 1.8;
  for (const d of [-1, 1]) {
    for (const y of [117, 126, 150]) {
      c.fillStyle = mark;
      c.fillRect(0, 172 + y * d + 2, 96, 7);
      c.fillStyle = leaf;
      c.fillRect(1, 172 + y * d, 94, 4);
      c.fillStyle = ivory;
      c.fillRect(4, 172 + y * d, 89, 1.65);
    }
    c.fillStyle = leaf;
    c.fillRect(48 + 33 * d, 63, 2, 220);
  }
  c.fillStyle = id % 3 === 0 ? leather : mark;
  c.fillRect(22, 62, 52, 220);
  c.strokeStyle = leaf;
  c.strokeRect(22, 63, 51, 218);
  c.save();
  c.translate(48, 174);
  c.rotate(half);
  c.font = '700 31px "Barlow Condensed",sans-serif';
  c.textAlign = 'center';
  c.fillStyle = ivory;
  c.fillText(stories[id], 0, 9.6, 203);
  c.restore();
  disc(c, 48, 309, 9, leaf);
  disc(c, 48, 309, 5, mark);
  disc(c, 48, 309, 3, ivory);
  c.fillStyle = leaf;
  c.fillRect(40, 30, 16, 6);
  tooth(c, 96, 344, 0.44);
}
function strain(c: Brush, i: number) {
  const [name, type] = blends[i];
  c.fillStyle = links[i];
  c.fillRect(0, 0, 256, 162);
  c.beginPath();
  c.roundRect(12, 6, 232, 150, 47);
  c.fillStyle = ivory;
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = links[i];
  c.beginPath();
  c.roundRect(19, 13, 218, 136, 38);
  c.stroke();
  c.fillStyle = links[i];
  c.font = 'italic 700 44px Georgia,serif';
  c.textAlign = 'center';
  c.fillText(name, 128, 93, 187);
  c.font = '700 17px "Overpass Mono",monospace';
  c.fillText(type, 128, 122, 184);
  c.fillStyle = leather;
  c.fillRect(51, 38, 42, 2.5);
  c.fillRect(163, 38, 42, 2.5);
  for (let j = -1; j <= 1; j++) {
    c.beginPath();
    c.ellipse(128 + j * 13, 39, 5, 11, -0.77 * j, 0, 2 * PI);
    c.fill();
  }
  tooth(c, 256, 162, 0.31);
}

// Stationery is printed in two inks at the station. The recipe and a
// discarded book plate are two views of the same little house on the hill.
function slip(c: Brush, id: number) {
  const w = 512,
    h = 252,
    title = ['Driver’s blend', 'The house at No. 9', 'By weight'][id];
  const sea = '#1b424a',
    red = '#9a3c2c',
    butter = '#f2d699';
  c.fillStyle = butter;
  c.fillRect(0, 0, w, h);
  c.textAlign = 'center';
  for (const q of [8, 15]) {
    c.strokeStyle = q === 8 ? red : sea;
    c.lineWidth = q === 8 ? 4 : 2;
    c.strokeRect(q, q, w - 2 * q, h - 2 * q);
  }
  const rule = (x: number, y: number, length: number, color = red) => {
    c.fillStyle = color;
    c.fillRect(x, y, length, 3);
  };
  if (id === 1) {
    c.fillStyle = sea;
    c.fillRect(22, 22, 468, 145);
    disc(c, 101, 76, 31, butter);
    disc(c, 113, 62, 29, sea);
    for (let j = 0; j < 21; j++) disc(c, 35 + ((j * 93) % 433), 30 + ((j * 71) % 95), (j % 3) + 1, butter);
    for (let j = 0; j < 2; j++) {
      c.beginPath();
      c.moveTo(22, 165);
      c.lineTo(22, 149);
      for (let i = 0; i <= 32; i++)
        c.lineTo(22 + (468 * i) / 32, 133 + j * 16 - 13 * Math.cos(i * 0.27 + j * 4) - 13 * Math.sin(i * 0.43 + j));
      c.lineTo(490, 165);
      c.fillStyle = j === 0 ? '#536554' : '#102b36';
      c.fill();
    }
    c.fillStyle = butter;
    c.fillRect(277, 79, 98, 68);
    c.fillRect(301, 42, 16, 31);
    c.fillStyle = red;
    c.beginPath();
    c.moveTo(326, 37);
    c.lineTo(392, 84);
    c.lineTo(260, 84);
    c.fill();
    c.fillRect(307, 99, 35, 51);
    c.fillStyle = sea;
    c.fillRect(286, 103, 13, 21);
    c.fillRect(353, 103, 13, 21);
    rule(266, 150, 110, butter);
    rule(260, 156, 120, butter);
    c.fillStyle = butter;
    c.font = '700 17px Georgia';
    c.fillText('9', 324, 124);
    c.beginPath();
    c.ellipse(233, 143, 11, 13, 0, 0, PI * 2);
    c.fill();
    disc(c, 234, 126, 9, butter);
    for (const n of [225, 239]) {
      c.beginPath();
      c.moveTo(n + 4, 110);
      c.lineTo(n - 1, 123);
      c.lineTo(n + 6, 120);
      c.fill();
    }
    c.strokeStyle = butter;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(229, 154);
    c.bezierCurveTo(203, 156, 211, 133, 190, 143);
    c.stroke();
    c.fillStyle = red;
    c.font = 'italic 700 45px Georgia,serif';
    c.fillText(title, 256, 216, 425);
  } else {
    c.fillStyle = sea;
    c.font = 'italic 700 57px Georgia,serif';
    c.fillText(title, 256, 79, 420);
    rule(64, 98, 148);
    rule(300, 98, 148);
    for (let j = -2; j <= 2; j++) {
      c.fillStyle = j % 2 === 0 ? red : sea;
      c.beginPath();
      c.ellipse(256 + j * 14, 98, 4, 8, j * 0.61, 0, 2 * PI);
      c.fill();
    }
    c.font = '600 36px "Barlow Condensed", sans-serif';
    c.fillStyle = red;
    c.fillText(id === 0 ? 'Black tea, cloves & orange' : 'Tea · chicory · dried fruit', 256, 151, 432);
    c.font = 'italic 31px Georgia,serif';
    c.fillStyle = sea;
    c.fillText(id === 0 ? 'One cup for you. One to share.' : 'Bring your own tin.', 256, 203, 427);
  }
  tooth(c, w, h, 0.5);
}
let library: T.MeshLambertMaterial;
function ledger() {
  if (library) return library;
  const map = canvasTexture(width, height, (c) => {
    for (let i = 0; i < 3; i++) inset(c, i * 512, 1169, 512, 252, () => slip(c, i));
    for (let i = 0; i < stories.length; i++) inset(c, (i % 16) * 96, i < 16 ? 0 : 344, 96, 344, () => spine(c, i));
    for (let i = 0; i < 12; i++) {
      inset(c, (i % 6) * 256, 688 + Math.floor(i / 6) * 162, 256, 162, () => strain(c, i));
      drawers[i].forEach((s, k) => {
        inset(c, i * 128, 1015 + k * 50, 128, 50, () => {
          c.fillStyle = '#e4c491';
          c.fillRect(0, 0, 128, 50);
          c.fillStyle = '#241e1e';
          c.font = '700 28px "Barlow Condensed",sans-serif';
          c.textAlign = 'center';
          c.fillText(s, 64, 36, 112);
          tooth(c, 128, 50, 0.39);
        });
      });
    }
    // Endpapers for the books left in stacks beside the register.
    for (let i = 0; i < 3; i++) {
      inset(c, 768 + i * 256, 344, 256, 344, () => {
        c.fillStyle = links[i * 3];
        c.fillRect(0, 0, 256, 344);
        c.strokeStyle = leaf;
        c.lineWidth = 2;
        for (const x of [9, 17, 28]) c.strokeRect(x, x, 256 - x * 2, 344 - x * 2);
        c.fillStyle = ivory;
        c.textAlign = 'center';
        c.font = 'italic 700 32px Georgia,serif';
        const title = [
          ['One', 'Sleepless Sea'],
          ['History of', 'Alderwick'],
          ['A Song for', 'the Shore'],
        ][i];
        c.fillText(title[0], 128, 92, 186);
        c.fillText(title[1], 128, 133, 186);
        c.beginPath();
        c.arc(128, 219, 58, 0, 2 * PI);
        c.stroke();
        c.fillStyle = leaf;
        for (let j = 0; j < 12; j++) {
          const a = (j * PI) / 6;
          disc(c, 128 + 48 * Math.sin(a), 219 + 48 * Math.cos(a), j % 3 ? 2.3 : 4.1, leaf);
        }
        c.beginPath();
        c.moveTo(128, 182);
        c.lineTo(158, 228);
        c.lineTo(128, 221);
        c.lineTo(105, 232);
        c.closePath();
        c.fill();
        c.fillRect(99, 237, 61, 3);
        tooth(c, 256, 344, 0.4);
      });
    }
  });
  return (library = new T.MeshLambertMaterial({ map, vertexColors: true }));
}
export class Catalogue {
  readonly labels = new Panels();
  private volumes = 0;
  private blends = 0;
  readonly rng = new Rng(2807);
  constructor(readonly p: Paint) {}
  finish() {
    const mesh=this.labels.hang(this.p.group, ledger());
    mesh.name = 'Titles · infusions · lending drawers';
    return mesh;
  }
  card(i: number, k: number, at: ReturnType<typeof localFrame>, y: number, z: number) {
    const u = 0.078,
      v = 0.024;
    this.labels.quad(
      at(-u, y - v, z),
      at(u, y - v, z),
      at(u, y + v, z),
      at(-u, y + v, z),
      '#fff1cd',
      region(i * 128 + 2, 1017 + k * 50, 124, 46, width, height),
      1.76,
    );
  }
  print(id: number, x: number, y: number, z: number, yaw: number) {
    const at = localFrame([x, y, z], [0, yaw, 0]),
      w = 0.246,
      h = 0.121,
      b = this.p.b;
    b.box(0.532, 0.281, 0.024, '#3f2820', at(0, 0, -0.018), [0, yaw, 0]);
    b.box(0.507, 0.257, 0.021, brass, at(0, 0, -0.011), [0, yaw, 0]);
    this.labels.quad(
      at(-w, -h, 0),
      at(w, -h, 0),
      at(w, h, 0),
      at(-w, h, 0),
      '#fffaf2',
      region(id * 512 + 2, 1171, 508, 248, width, height),
      1.44,
    );
  }
  book(x: number, y: number, z: number, a: number, w: number, h: number, tilt = 0) {
    const id = (this.volumes++ * 11 + 7) % stories.length,
      b = this.p.b;
    const j = this.rng.range(0.171, 0.234),
      cover = links[id % links.length];
    const tr: XYZ = [0, a, tilt],
      rot = localFrame([x, y + 0.5 * h, z], tr);
    b.box(w - 0.006, h - 0.011, j - 0.009, '#d4b98a', rot(0, 0, 0), tr);
    b.box(w, h, 0.027, cover, rot(0, 0, j * 0.5 - 0.012), tr);
    for (const s of [-1, 1]) b.box(0.005, h, j + 0.009, cover, rot(s * (w * 0.5 - 0.002), 0, -0.003), tr);
    const rect: Region = region((id % 16) * 96 + 2, id < 16 ? 2 : 346, 92, 340, width, height);
    // Turn the title over the convex spine in three bands.
    for (let n = -1; n < 2; n++) {
      const u = (n - 0.5) / 3,
        v = u + 1 / 3;
      const p = (du: number, sign: number) =>
        rot(du * w, sign * (h - 0.002) * 0.5, j * 0.5 + 0.002 + (1 - 4 * du * du) * 0.006);
      this.labels.quad(
        p(u, -1),
        p(v, -1),
        p(v, 1),
        p(u, 1),
        '#fff7df',
        [rect[0] + (u + 0.5) * rect[2], rect[1], rect[2] / 3, rect[3]],
        1.398,
      );
    }
  }
  tin(x: number, y: number, z: number, a: number, h: number) {
    const n = (this.blends++ * 7 + 4) % 12,
      b = this.p.b,
      c = links[n];
    const at = localFrame([x, y, z], [0, a, 0]);
    b.cyl(0.062, 0.062, h, c, [x, y + h * 0.5, z], undefined, 14);
    for (const k of [0.009, h - 0.023]) b.cyl(0.064, 0.064, 0.008, brass, [x, y + k, z], undefined, 14);
    b.cyl(0.064, 0.065, 0.021, leaf, [x, y + h - 0.007, z], undefined, 14);
    b.cyl(0.04, 0.036, 0.003, leather, [x, y + h + 0.001, z], undefined, 12);
    b.cyl(0.012, 0.012, 0.009, brass, [x, y + h + 0.007, z], undefined, 9);
    const rect: Region = region((n % 6) * 256 + 3, 691 + Math.floor(n / 6) * 162, 250, 156, width, height);
    const fn = (k: number, t: number): XYZ => {
      const u = (k / 10 - 0.5) * 2.27;
      return at(0.0627 * Math.sin(u), h * 0.487 + 0.084 * t, 0.0627 * Math.cos(u));
    };
    for (let k = 0; k < 10; k++) {
      this.labels.quad(
        fn(k, -0.5),
        fn(k + 1, -0.5),
        fn(k + 1, 0.5),
        fn(k, 0.5),
        '#ffedce',
        [rect[0] + (rect[2] * k) / 10, rect[1], rect[2] * 0.1, rect[3]],
        1.845,
      );
    }
  }
  stack(x: number, y: number, z: number, a: number, ix: number) {
    const b = this.p.b,
      h = 0.056;
    const n = ix % 3,
      rows = 3 + (ix % 2);
    for (let i = 0; i < rows; i++) {
      const tr: XYZ = [0, a + 0.131 * Math.sin(i * 3.53 + ix) - 0.09 * i, 0];
      const center: XYZ = [x + 0.011 * Math.sin(ix * 3 + i), y + (i + 0.5) * h, z];
      const pt = localFrame(center, tr),
        cover = links[(i + ix) % links.length];
      b.box(0.239, h - 0.009, 0.314, '#d2b780', center, tr);
      for (const s of [-1, 1]) b.box(0.25, 0.006, 0.324, cover, pt(0, s * (h - 0.006) * 0.5, 0), tr);
      b.box(0.011, h, 0.323, cover, pt(-0.12, 0, 0), tr);
      for (const q of [-1, 1]) b.box(0.012, h + 0.001, 0.008, brass, pt(-0.121, 0, 0.114 * q), tr);
      b.box(0.023, 0.001, 0.079, i % 2 ? ink : leather, pt(0.051, 0.012, 0.164), tr);
      if (i === rows - 1) {
        const at = (u: number, v: number) => pt(u * 0.122, h * 0.5 + 0.001, v * 0.16);
        this.labels.quad(
          at(-1, 1),
          at(1, 1),
          at(1, -1),
          at(-1, -1),
          '#fff9eb',
          region(770 + n * 256, 346, 252, 340, width, height),
          1.33,
        );
      }
    }
  }
}
