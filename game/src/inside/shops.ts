import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { disc, inset, region, tooth, unlit, type Brush } from './panels';

export const trades = [
  'milliner', 'bakery', 'tea', 'wharf', 'oil', 'photo', 'press', 'dancing',
  'silver', 'antique', 'chandler', 'time', 'cards', 'office', 'stage', 'lights',
  'moon', 'soup', 'kettle', 'mail', 'stamps', 'lost', 'coats', 'cases', 'parasols', 'parcels',
] as const;
export type Trade = (typeof trades)[number];

// Facades follow the order on the two quays, then the four depot counters.
// Fine signs have their own lettering. Keeping all lettering on one plate
// also keeps shop names crisp when the player looks along either street.
export const names = [
  'Hat Check', 'Bread & Butter', 'Tea at High Tide', 'Pier Nine', 'Lamp Oil',
  'Dave’s Darkroom', 'Canal Press', 'The Waltz', 'Silver Room', 'Morrow’s', 'Old Quay',
  'Tock & Daughter', 'Postcards', 'Harbour Master', 'Footlights', 'Wick & Son', 'Paper Moons',
  'Bowls on Legs', 'The Kettle', 'Night Mail', 'Stamps', 'Lost Property',
  'Coat Room', 'Left Luggage', 'Umbrellas', 'Messengers',
];

export const trim = [
  // Joinery, paint in shadow, canvas, linework, upstairs brickwork.
  ['#235958', '#0d3338', '#29847d', '#f1c885', '#873f34'],
  ['#8f3530', '#4f1d22', '#b4442d', '#ffdb8f', '#78604c'],
  ['#34516b', '#152e45', '#38618a', '#ffc977', '#395a62'],
  ['#654253', '#381e33', '#963850', '#ffdca0', '#674048'],
  ['#69512f', '#3c2b22', '#bb7330', '#ffda83', '#34515e'],
  ['#286161', '#103a45', '#247377', '#ffdb90', '#393c50'],
];
const which = [3, 1, 0, 2, 4, 3, 0, 1, 2, 4, 5, 0, 1, 2, 3, 4, 5, 1, 0, 1, 2, 5, 3, 2, 1, 0];
export const paintFor = (i: number) => trim[which[i]];
const stock = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 3, 10, 6, 3, 7, 4, 5, 11, 2, 12, 12, 13, 0, 13, 14, 12,
];

function fascia(c: Brush, index: number) {
  const [, base, , rim] = paintFor(index);
  const background = c.createLinearGradient(0, 4, 0, 96);
  background.addColorStop(0, '#1d1117');
  background.addColorStop(0.37, base);
  background.addColorStop(0.85, base);
  background.addColorStop(1, '#190f15');
  c.fillStyle = background;
  c.fillRect(0, 0, 512, 96);
  c.lineJoin = 'round';
  c.strokeStyle = rim;
  for (const k of [5, 9]) {
    c.globalAlpha = k === 5 ? 0.85 : 0.45;
    c.lineWidth = k === 5 ? 2 : 1;
    c.beginPath();
    c.moveTo(22, k);
    c.lineTo(490, k);
    c.quadraticCurveTo(490, 20, 512 - k, 20);
    c.lineTo(512 - k, 76);
    c.quadraticCurveTo(490, 76, 490, 96 - k);
    c.lineTo(22, 96 - k);
    c.quadraticCurveTo(22, 76, k, 76);
    c.lineTo(k, 20);
    c.quadraticCurveTo(22, 20, 22, k);
    c.closePath();
    c.stroke();
  }
  c.globalAlpha = 1;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const formal = [0, 1, 2, 7, 8, 9, 11, 15, 18, 22, 24].includes(index);
  const title = index === 7 || index === 2 ? names[index] : names[index].toUpperCase();
  c.font = formal
    ? (index === 2 || index === 7 ? 'italic ' : '') + 'bold 51px Georgia, "Times New Roman", serif'
    : '700 61px "Barlow Condensed", sans-serif';
  const width = Math.min(c.measureText(title).width, 409);
  c.fillStyle = '#120e13';
  c.fillText(title, 257.3, 54.6, 409);
  c.fillStyle = '#b66a34';
  c.fillText(title, 256.8, 51.5, 409);
  const gilding = c.createLinearGradient(0, 11, 0, 73);
  gilding.addColorStop(0, '#fff3c2');
  gilding.addColorStop(0.67, rim);
  gilding.addColorStop(1, '#e7994c');
  c.fillStyle = gilding;
  c.fillText(title, 256, 50, 409);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(256 + side * (126 + width * 0.24), 48);
    c.scale(side, 1);
    c.fillStyle = rim;
    c.rotate(Math.PI / 4);
    c.fillRect(-4, -4, 8, 8);
    c.rotate(-Math.PI / 4);
    for (const y of [-12, 12]) disc(c, 0, y, 2.4, rim);
    for (const d of [-1, 1]) c.fillRect(d * 11, -1, d * Math.max(0, 94 - width * 0.24), 2);
    c.restore();
  }
  tooth(c, 512, 96, 0.32);
}

function watch(c: Brush, x: number, y: number, r: number, a: number) {
  disc(c, x + 2, y + 3, r + 2, '#3c2124');
  disc(c, x, y, r, '#c08c4b');
  disc(c, x, y, r * 0.84, '#744128');
  disc(c, x, y, r * 0.78, '#ffd689');
  c.save();
  c.translate(x, y);
  c.fillStyle = '#552c25';
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    c.fillRect(-0.67, -0.71 * r, 1.34, r * 0.16);
  }
  c.rotate(a);
  c.fillRect(-1.2, -r * 0.54, 2.4, 0.66 * r);
  c.rotate(2.51);
  c.fillRect(-1.7, -r * 0.43, 3.4, 0.49 * r);
  c.restore();
}

function shelves(c: Brush, rng: Rng, i: number) {
  // These painted shelves are well inside the bay. The front row of
  // merchandise, counter and lamps are solid models, giving real parallax.
  const dark = i === 5 || i === 7;
  const wash = c.createLinearGradient(0, 0, 0, 316);
  wash.addColorStop(0, '#251923');
  wash.addColorStop(0.48, dark ? '#903535' : '#ba5e2f');
  wash.addColorStop(1, '#4a2824');
  c.fillStyle = wash;
  c.fillRect(0, 0, 512, 320);
  for (let x = 0; x < 512; x += 14) {
    c.fillStyle = '#39192326';
    c.fillRect(x, 0, 2.7, 320);
    c.fillStyle = '#e69e492b';
    c.fillRect(x + 3, 0, 1.4, 320);
  }
  for (const x of [95, 257, 415]) {
    const g = c.createRadialGradient(x, 117, 5, x, 138, 141);
    g.addColorStop(0, dark ? '#ff834d' : '#ffc15a');
    g.addColorStop(1, '#f4883000');
    c.fillStyle = g;
    c.fillRect(x - 143, 0, 286, 320);
  }
  const palette = ['#682e23', '#bd4924', '#a65625', '#19504b', '#404448', '#8a512c', '#d08a49', '#713234'];
  const bg = '#3e2423';
  for (const y of [101, 177, 251]) {
    c.fillStyle = '#35152444';
    c.fillRect(0, y - 6, 512, 39);
    c.fillStyle = bg;
    c.fillRect(0, y, 512, 12);
    c.fillStyle = '#b46c34';
    c.fillRect(0, y, 512, 3.8);
    c.fillStyle = '#f7b456';
    c.fillRect(0, y - 0.8, 512, 1.9);
    for (let x = 8; x < 493;) {
      const mode = [0, 3, 4, 7, 8, 9, 11, 14].includes(i) ? (i + x % 3) % 3 : i;
      const col = rng.pick(palette), h = rng.int(22, 54);
      const w = rng.int(16, 28);
      if (i === 10) {
        const r = rng.int(16, 28);
        watch(c, x + r, y - r, r, rng.range(-2.3, 2.3));
        x += r * 2 + 13;
      } else if (mode === 1) {
        // Rye flour, preserve jars and wrapped cheeses, no finished loaves.
        const ht = rng.int(20, 39);
        const colour = rng.pick(['#9c3921', '#e38838', '#e0a35d', '#cd6537']);
        c.fillStyle = colour;
        c.beginPath();
        c.roundRect(x, y - ht, w, ht, 4);
        c.fill();
        c.fillStyle = '#61291d';
        c.fillRect(x - 1, y - ht - 3, w + 2, 5);
        c.fillStyle = '#f2c474';
        c.fillRect(x + 2, y - ht * 0.71, w - 4, ht * 0.36);
        c.fillStyle = '#ffdf8c80';
        c.fillRect(x + 3, y - ht + 4, 1.6, ht - 8);
        x += w + rng.int(2, 8);
      } else if (mode === 2) {
        c.fillStyle = col;
        c.beginPath();
        c.roundRect(x, y - h * 0.69, w * 0.83, h * 0.69, 5);
        c.fill();
        c.fillRect(x + w * 0.25, y - h, w * 0.31, h * 0.53);
        c.fillRect(x + 0.17 * w, y - h, w * 0.49, 3);
        c.fillStyle = '#ffd88f99';
        c.fillRect(x + w * 0.52, y - 0.58 * h, 1.8, h * 0.33);
        c.fillRect(x + w * 0.22, y - h * 0.45, w * 0.36, h * 0.21);
        x += w + rng.int(-1, 11);
      } else if (i === 12 || i === 13) {
        c.fillStyle = col;
        c.fillRect(x, y - h, w * 1.29, h);
        c.fillStyle = '#ffcd76';
        c.fillRect(x + w * 0.74, y - h, 3, h);
        c.fillRect(x, y - h * 0.54, w * 1.29, 2);
        c.fillStyle = '#603721';
        c.fillRect(x + 5, y - h + 3, 6, 5);
        x += w * 1.29 + 4;
      } else {
        const wid = rng.int(7, 17);
        c.fillStyle = col;
        c.fillRect(x, y - h, wid, h);
        c.fillStyle = '#f0bb65';
        c.fillRect(x + 1, y - h + 6, wid - 2, 2.1);
        c.fillRect(x + 2, y - 5, wid - 4, 1.3);
        x += wid + 1.4;
      }
    }
  }
  for (const x of [0, 164, 336, 505]) {
    c.fillStyle = '#4f251d';
    c.fillRect(x, 0, 9, 320);
    c.fillStyle = '#d4833c';
    c.fillRect(x + 1, 0, 2, 320);
  }
  const shadow = c.createRadialGradient(250, 150, 43, 250, 146, 264);
  shadow.addColorStop(0, '#f8a14333');
  shadow.addColorStop(1, '#1a0a15cf');
  c.fillStyle = shadow;
  c.fillRect(0, 0, 512, 320);
  tooth(c, 512, 320, 0.184);
}

function windowLight(c: Brush, i: number, door: boolean) {
  const dark = i % 5 === 0;
  const rng = new Rng(i + (door ? 13 : 611));
  const glow = c.createRadialGradient(127, 134, 15, 114, 163, 219);
  glow.addColorStop(0, dark ? '#577577' : door ? '#faba66' : '#ffe298');
  glow.addColorStop(0.47, dark ? '#2e4b5b' : door ? '#b66639' : '#f59a43');
  glow.addColorStop(1, dark ? '#1b2939' : '#773431');
  c.fillStyle = glow;
  c.fillRect(0, 0, 256, 320);
  for (let x = 0; x < 253; x += 12) {
    c.fillStyle = '#431c2121';
    c.fillRect(x, 0, 2.5, 320);
  }
  const silhouette = dark ? '#102132' : '#612c26';
  if (door) {
    c.fillStyle = silhouette;
    c.fillRect(25, 50, 2, 189);
    for (const y of [90, 168, 250]) {
      c.fillRect(-2, y, 68, 13);
      c.fillRect(173, y, 84, 11);
      for (let x = 183; x < 252; x += 18) c.fillRect(x, y, 12, -rng.range(16, 54));
    }
    const lamp = 81 + i % 4 * 29;
    c.fillRect(lamp - 2, 0, 4, 47);
    c.fillRect(lamp - 21, 47, 42, 5);
    disc(c, lamp, 59, 9, '#ffdb80');
    c.fillStyle = silhouette;
    if (i % 2) {
      for (let k = 0; k < 3; k++) c.fillRect(54 + k * 16, 249, 14, -rng.int(22, 65));
    } else {
      c.fillRect(83, 169, 49, 7);
      c.fillRect(104, 175, 6, 77);
      disc(c, 108, 154, 19, silhouette);
    }
    c.fillRect(0, 253, 256, 67);
  } else {
    if (!dark && i % 4 === 1) {
      c.fillStyle = silhouette;
      c.fillRect(134, 0, 2.5, 82);
      disc(c, 135, 108, 29, '#ffe1a3');
      c.fillStyle = '#733122';
      c.beginPath();
      c.ellipse(135, 100, 41, 22, 0, Math.PI, 2 * Math.PI);
      c.fill();
    }
    const curtain = i % 3 === 1 ? '#68252d' : '#6e3026';
    for (const side of [-1, 1]) {
      c.save();
      if (side < 0) {
        c.translate(256, 0);
        c.scale(-1, 1);
      }
      const width = rng.range(52, 94);
      for (let j = 0; j < 6; j++) {
        c.fillStyle = dark ? '#21304299' : curtain + '69';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(width - j * 9, 0);
        c.quadraticCurveTo(width - j * 10, 120, 29 - j * 4, 176);
        c.lineTo(width * 0.67 - j * 8, 320);
        c.lineTo(0, 320);
        c.closePath();
        c.fill();
      }
      c.fillStyle = dark ? '#191f30' : '#c17937';
      c.fillRect(1, 176, 30, 6);
      c.restore();
    }
    if (i === 2) {
      // A cat keeping watch behind the sash.
      c.fillStyle = silhouette;
      c.beginPath();
      c.moveTo(69, 320);
      c.quadraticCurveTo(64, 246, 103, 216);
      c.lineTo(95, 172);
      c.lineTo(118, 190);
      c.lineTo(146, 190);
      c.lineTo(169, 174);
      c.lineTo(165, 214);
      c.quadraticCurveTo(144, 252, 154, 320);
      c.fill();
      for (const x of [121, 144]) disc(c, x, 208, 3.8, '#ffd184');
      c.lineWidth = 11;
      c.strokeStyle = silhouette;
      c.beginPath();
      c.moveTo(141, 310);
      c.bezierCurveTo(222, 293, 184, 271, 211, 226);
      c.stroke();
    } else if (i === 4 || i === 13) {
      // A late reader bent over a book, and a cup on the table.
      c.save();
      if (i === 4) {
        c.translate(256, 0);
        c.scale(-1, 1);
      }
      disc(c, 85, 206, 29, silhouette);
      disc(c, 62, 180, 15, silhouette);
      c.beginPath();
      c.moveTo(66, 218);
      c.lineTo(112, 208);
      c.lineTo(122, 220);
      c.lineTo(109, 221);
      c.lineTo(102, 246);
      c.quadraticCurveTo(99, 281, 135, 306);
      c.lineTo(40, 317);
      c.quadraticCurveTo(39, 263, 66, 242);
      c.fill();
      disc(c, 103, 206, 3.8, '#e0974a');
      c.fillStyle = silhouette;
      c.fillRect(96, 284, 134, 22);
      c.fillRect(185, 259, 27, 26);
      c.beginPath();
      c.moveTo(124, 284);
      c.lineTo(114, 248);
      c.lineTo(158, 239);
      c.lineTo(169, 284);
      c.fill();
      c.restore();
    } else if ([3, 8, 10].includes(i)) {
      // Model boats in the windows overlooking the water.
      const x = i === 3 ? 96 : 164;
      c.fillStyle = silhouette;
      c.fillRect(x - 3, 171, 6, 117);
      c.beginPath();
      c.moveTo(x - 64, 278);
      c.lineTo(x + 60, 278);
      c.lineTo(x + 43, 307);
      c.lineTo(x - 47, 307);
      c.fill();
      for (const d of [-1, 1]) {
        c.beginPath();
        c.moveTo(x + 9 * d, 270);
        c.lineTo(x + 53 * d, 270);
        c.lineTo(x + 10 * d, d > 0 ? 183 : 207);
        c.fill();
      }
    } else if ([5, 9, 14].includes(i)) {
      const x = i === 9 ? 91 : 166;
      c.fillStyle = silhouette;
      c.fillRect(x - 5, 227, 10, 79);
      c.fillRect(x - 29, 297, 58, 10);
      disc(c, x, 232, 17, '#f1ac5b');
      c.fillStyle = silhouette;
      c.beginPath();
      c.moveTo(x - 42, 233);
      c.lineTo(x - 26, 171);
      c.lineTo(x + 26, 171);
      c.lineTo(x + 42, 233);
      c.fill();
      for (let k = 0; k < 4; k++) c.fillRect(235 - x + rng.int(-9, 9), 306 - k * 14, 67, 12);
    } else if ([7, 12, 15].includes(i)) {
      c.fillStyle = silhouette;
      for (const y of [189, 239, 301]) {
        c.fillRect(0, y, 256, 8);
        let x = 33;
        while (x < 215) {
          const w = rng.range(8, 18);
          c.fillRect(x, y, w, -rng.range(18, 41));
          c.fillStyle = '#eea36b77';
          c.fillRect(x + 2, y - 12, w - 4, 3);
          c.fillStyle = silhouette;
          x += w + rng.range(0.5, 6);
        }
      }
    } else {
      c.fillStyle = silhouette;
      c.fillRect(67, 273, 43, 49);
      c.fillRect(62, 270, 52, 9);
      for (let k = 0; k < 8; k++) {
        const a = rng.range(-1.1, 1.1);
        c.beginPath();
        c.ellipse(89 + Math.sin(a) * 29, 269 - Math.cos(a) * 32, 8, 36, a, 0, Math.PI * 2);
        c.fill();
      }
      for (let x = 161; x < 211; x += 15) c.fillRect(x, 320, 13, -rng.range(10, 58));
    }
    c.fillStyle = silhouette;
    c.fillRect(0, 0, 256, 17);
    c.fillRect(0, 306, 256, 17);
    c.fillRect(0, 116, 256, 9);
    c.fillRect(124, 3, 8, 320);
    for (let j = 0; j < 11; j++) {
      c.fillStyle = '#150e1821';
      c.fillRect(0, 0, 256, j * 5);
    }
  }
  tooth(c, 256, 320, 0.29);
}

/** The photographer, post office and print stalls use the same set of
 * tiny two- and three-colour prints in different mounts. */
function print(c: Brush, i: number) {
  const rng = new Rng(829 + i), w = 224, h = 96;
  const dark = ['#173d48', '#35304a', '#313954'][i % 3];
  const cream = '#ffe3a3', sunset = ['#ed9857', '#b64b32', '#547681'][i % 3];
  const sky = c.createLinearGradient(0, 74, 0, 0);
  sky.addColorStop(0, cream);
  sky.addColorStop(0.429, sunset);
  sky.addColorStop(1, i % 4 === 1 ? sunset : dark);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const x = rng.range(103, 177);
  disc(c, x, 33, 22, cream);
  for (let j = 0; j < 14; j++) disc(c, rng.next() * w, rng.range(0, 47), rng.range(0.37, 1.41), '#ffde97');
  c.fillStyle = dark;
  c.fillRect(0, 67, w, 30);
  for (let j = 0; j < 9; j++) {
    c.fillStyle = j % 2 ? cream : sunset;
    c.fillRect(x - 23 + rng.range(-11, 12), 69 + j * 3.2, rng.range(12, 46), 2.1);
  }
  const triangle = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + w, y);
    c.lineTo(x + w / 2, y - h);
    c.fill();
  };
  if (i < 3) {
    for (let j = 0; j < 9; j++) {
      const x = j * 24 - 6;
      c.fillStyle = dark;
      const top = rng.range(42, 64);
      c.fillRect(x, top, 27, 69 - top);
      triangle(x, top, 27, rng.range(8, 22), dark);
      c.fillStyle = cream;
      c.fillRect(x + 12, top + 3, 4, 6);
    }
    c.fillStyle = dark;
    c.fillRect(54, 21, 23, 40);
    triangle(48, 23, 36, 19, dark);
    disc(c, 65, 34, 8, cream);
  } else if (i < 6) {
    c.fillStyle = dark;
    c.beginPath();
    c.ellipse(72, 42, 42, 17, -0.11, 0, Math.PI * 2);
    c.fill();
    triangle(103, 41, 39, 21, dark);
    triangle(111, 29, 42, -14, dark);
    disc(c, 44, 44, 3.4, cream);
    for (let j = 0; j < 4; j++) disc(c, 61 + 12 * j, 33, 1.69, cream);
  } else {
    c.fillStyle = dark;
    c.fillRect(48, 22, 22, 46);
    c.fillRect(43, 22, 33, 6);
    triangle(38, 22, 41, 17, dark);
    c.fillStyle = cream;
    c.fillRect(51, 29, 16, 8);
    c.fillRect(47, 48, 24, 8);
    triangle(-19, 71, 133, 25, dark);
    triangle(103, 75, 34, 26, cream);
  }
  tooth(c, w, h, 0.361);
}

let sheets: ReturnType<typeof paintShops> | undefined;
function paintShops() {
  const rooms = canvasTexture(2048, 2048, (c) => {
    for (let i = 0; i < 16; i++) {
      inset(c, (i % 4) * 512, Math.floor(i / 4) * 320, 512, 320, () => shelves(c, new Rng(785 + i), i));
      inset(c, (i % 8) * 256, Math.floor(i / 8) * 320 + 1280, 256, 320, () => windowLight(c, i, false));
    }
  });
  const boards = canvasTexture(2048, 1024, (c) => {
    names.forEach((_, i) =>
      inset(c, (i % 4) * 512, Math.floor(i / 4) * 96, 512, 96, () => fascia(c, i)),
    );
    for (let i = 0; i < 9; i++) inset(c, i * 224, 580, 224, 96, () => print(c, i));
    for (let i = 0; i < 8; i++) inset(c, i * 256, 680, 256, 320, () => windowLight(c, i + 1, true));
  });
  return {
    inside: unlit(rooms), enamel: unlit(boards),
    room(i: number) {
      const j = stock[i];
      return region((j % 4) * 512 + 2, Math.floor(j / 4) * 320 + 2, 508, 316, 2048);
    },
    sash(i: number) {
      return region((i % 8) * 256 + 3, Math.floor(i / 8) * 320 + 1283, 250, 314, 2048);
    },
    print(i: number) {
      return region(i * 224 + 3, 582, 218, 92, 2048, 1024);
    },
    door(i: number) {
      return region((i % 8) * 256 + 3, 683, 250, 314, 2048, 1024);
    },
    name(i: number) {
      return region((i % 4) * 512 + 2, Math.floor(i / 4) * 96 + 2, 508, 92, 2048, 1024);
    },
  };
}

export function shopSheets() {
  return (sheets ??= paintShops());
}

let brick: T.MeshLambertMaterial | undefined;
export function masonry() {
  if (brick) return brick;
  const map = canvasTexture(512, 512, (c, w, h) => {
    const rng = new Rng(2711);
    c.fillStyle = '#a28a81';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 16; j++) {
      for (let i = -1; i < 8; i++) {
        const x = i * 64 + (j % 2 ? 32 : 0), y = j * 32;
        c.fillStyle = rng.pick(['#dac8bb', '#ece0d3', '#e8d0bf', '#deccbd', '#d5b6a4']);
        c.beginPath();
        c.roundRect(x + 1.1, y + 1.1, 62, 30, rng.range(1.8, 4.7));
        c.fill();
        c.fillStyle = '#fff1b585';
        c.fillRect(x + 3, y + 1.2, 56, 1.1);
        c.fillStyle = '#67282a45';
        c.fillRect(x + 5, y + 28, 55, 2);
      }
    }
    tooth(c, w, h, 0.44);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  brick = new T.MeshLambertMaterial({ map, vertexColors: true });
  return brick;
}
