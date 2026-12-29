import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, canvasTexture, glow } from '../core/builder';
import { plate } from '../core/joinery';
import type { Scuffs } from './scuffs';
import { Rng } from '../core/math';
import { softSprite } from '../world/props';
import { BUS } from './physics';
import { pack } from './packing';
import { paintWaypoint, waypoint } from './waypoint';
import { bays, bead, gilt, ink, nickel, rubber, steel, type Metalwork, type Point } from './coachwork';

const half = Math.PI * .5;
const axis: Point = [0, 0, half];

/** Interrupt the longer brass rails at the wheel openings. */
function stripes({ paint, metal, dark }: Metalwork, side: number) {
  const strip = (height: number, width: number, inset: number, tone: string, gap: number) => {
    for (const { from, to } of bays(side)) {
      for (const [low, high] of [[-5.5, BUS.front - gap], [BUS.front + gap, BUS.rear - gap], [BUS.rear + gap, 5.5]]) {
        const a = Math.max(low, from), b = Math.min(high, to);
        if (b > a) metal.box(.018, width, b - a, tone, [side * inset, height, (a + b) * .5]);
      }
    }
  };
  strip(1.055, .022, 1.262, gilt, .306);
  strip(.367, .057, 1.262, steel, .639);
  strip(.379, .012, 1.273, nickel, .639);
  // Glazing rail, rivets at the joint, and the gutter under the roof.
  for (const { from, to, windows } of bays(side)) {
    metal.box(.023, .04, to - from, steel, [side * 1.261, 2.454, (from + to) / 2]);
    for (const [a, b] of windows) {
      for (const z of [a + .063, (a + b) / 2, b - .063]) {
        metal.cyl(.009, .012, .014, '#c49656', [side * 1.257, 1.187, z], axis, 7);
        metal.cyl(.008, .01, .009, '#a37c56', [side * 1.257, 2.514, z], axis, 7);
      }
    }
  }
  paint.box(.026, .055, 10.904, '#873127', [side * 1.256, 2.723, 0]);
  metal.box(.021, .018, 10.904, gilt, [side * 1.258, 2.692, 0]);
  dark.box(.032, .021, 10.89, '#453933', [side * 1.256, 2.761, 0]);
  metal.box(.014, .012, 10.86, nickel, [side * 1.274, 2.768, 0]);
}

function vents({ paint, metal, dark }: Metalwork, side: number, z: number, w: number, h: number, n: number) {
  const y = .721;
  const turn: Point = [0, side * half, 0];
  plate(dark, w, h, .026, .039, '#211c23', [side * 1.262, y, z], turn);
  bead(metal, w, h, .039, [[.009, -.004], [.002, .009], [-.009, .012]], '#ac8c67', [side * 1.268, y, z], turn);
  for (let i = 0; i < n; i++) {
    const at = y - h / 2 + .029 + (h - .058) / n * (i + .5);
    paint.box(.034, .023, w - .054, '#8d3127', [side * 1.275, at, z], [0, 0, side * .551]);
    metal.box(.005, .005, w - .056, '#d29669', [side * 1.294, at + .002, z]);
  }
  for (const d of [-1, 1]) for (const k of [-1, 1])
    metal.cyl(.008, .008, .009, nickel, [side * 1.28, y + k * (h / 2 - .022), z + d * (w / 2 - .021)], axis, 7);
}

function lockers(kit: Metalwork, side: number) {
  const { metal, dark } = kit;
  const turn: Point = [0, side * half, 0];
  vents(kit, side, 4.412, 1.053, .354, 6);
  if (side < 0) vents(kit, side, -4.092, .518, .375, 7);
  const covers = side > 0 ? [[-1.533, 1.375], [1.532, 1.381], [4.41, 1.313]] : [[4.41, 1.313]];
  for (const [z, width] of covers) {
    bead(dark, width, .602, .047, [[.006, 0], [.002, .008], [-.004, .002]], '#551d22', [side * 1.254, .72, z], turn);
    for (const d of [-1, 1]) {
      const place = z + d * width * .39;
      metal.box(.012, .054, .089, steel, [side * 1.263, .448, place]);
      metal.cyl(.012, .012, .104, nickel, [side * 1.273, .436, place], [half, 0, 0], 8);
    }
    plate(dark, .204, .058, .017, .018, ink, [side * 1.261, .96, z], turn);
    metal.box(.026, .017, .158, gilt, [side * 1.278, .965, z]);
    for (const d of [-1, 1]) metal.box(.031, .03, .018, steel, [side * 1.27, .958, z + d * .073]);
  }
}

function markers(kit: Metalwork) {
  const { metal, dark } = kit, lamps = new Builder();
  for (const side of [-1, 1]) {
    const turn: Point = [0, side * half, 0];
    for (const z of [-5.282, -3.748, .018, 3.785, 5.271]) {
      // The centre doorway also carries a small courtesy lamp.
      plate(dark, .175, .079, .026, .024, rubber, [side * 1.264, 2.593, z], turn, 0);
      plate(metal, .154, .063, .012, .021, nickel, [side * 1.279, 2.593, z], turn, 0);
      plate(lamps, .13, .044, .013, .013, z > 5 ? '#ff3c22' : '#ff9322', [side * 1.291, 2.593, z], turn, 0);
      lamps.box(.009, .023, .117, z > 5 ? '#ff5228' : '#ffb33b', [side * 1.296, 2.599, z], undefined, 2.97);
    }
    for (const z of [-5.265, 5.262]) {
      plate(dark, .179, .096, .021, .029, rubber, [side * 1.264, .647, z], turn, 0);
      plate(lamps, .137, .058, .019, .019, '#ff8f27', [side * 1.283, .647, z], turn, 0);
      lamps.box(.012, .018, .114, '#ffbc56', [side * 1.29, .654, z], undefined, 2.46);
    }
    for (const end of [-1, 1]) {
      const x = end < 0 ? 1.136 : 1.012;
      const y = end < 0 ? 2.803 : 2.802;
      plate(dark, .141, .077, .051, .024, rubber, [x * side, y, end * 5.565], undefined, 0);
      plate(lamps, .105, .05, .021, .019, end < 0 ? '#ffa123' : '#ff3321', [x * side, y, end * 5.593], undefined, 0);
      lamps.box(.077, .029, .014, end < 0 ? '#ffbf53' : '#ff391c', [x * side, y + .004, end * 5.601], undefined, 2.98);
    }
  }
  lamps.box(.394, .014, .061, '#ffd48d', [0, .948, 5.592], undefined, 2.42);
  const lamp = lamps.mesh(glow, false);
  pack(lamp.geometry);
  lamp.name = 'Marker lenses';
  return lamp;
}

function lettering(scuffs: Scuffs) {
  const letters = canvasTexture(1408, 224, (g, w, h) => {
    const rng = new Rng(161);
    g.font = '700 171px "Barlow Condensed"';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // Space each letter by its advance so the I sits snug against the L
    // and the narrow numerals keep their proper spacing.
    const title = 'LINE 13';
    const advances = [...title].map(c => c === ' ' ? 59 : g.measureText(c).width + 8);
    const start = -.5 * advances.reduce((a, b) => a + b);
    for (const [y, color] of [[119, '#4f2025'], [112, '#f5d796']] as const) {
      g.fillStyle = color;
      g.save();
      g.translate(w / 2, y);
      g.scale(-330 / start, 1);
      let pen = start;
      for (const [i, advance] of advances.entries()) {
        g.fillText(title[i], pen + advance / 2, 0);
        pen += advance;
      }
      g.restore();
      for (const d of [-1, 1]) {
        g.save();
        g.translate(w / 2, y);
        g.scale(d, 1);
        for (let i = 0; i < 4; i++) {
          const a = 352 + i * 6, b = 662 - 48 * i, v = -51 + 28 * i;
          g.beginPath();
          g.moveTo(a, v);
          g.lineTo(b, v);
          g.lineTo(b - 22, v + 13);
          g.lineTo(a + 3, v + 13);
          g.closePath();
          g.fill();
        }
        g.restore();
      }
    }
    // A single coachbuilder's roundel in the existing space between
    // LINE and 13. It wears, dents and folds with the signwritten panel.
    const space = title.indexOf(' ');
    const advance = -330 / start;
    const centre = w / 2 + (start + advances.slice(0, space).reduce((a, b) => a + b, 0) + advances[space] / 2) * advance;
    const r = Math.min(38, advances[space] * advance * .485);
    g.beginPath();
    g.arc(centre, h / 2, r, 0, 2 * Math.PI);
    g.fillStyle = waypoint.bottle;
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = waypoint.gold;
    g.stroke();
    paintWaypoint(g, centre - r * .82, h / 2 - r * .82 * .64, r * 1.64);
    // Tiny breaks in the signwriter's enamel, below the resolution of a
    // distant shot. Work in cloth space to avoid flickering along an edge.
    g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 2400; k++) {
      g.globalAlpha = rng.range(.13, .62);
      g.fillRect(rng.range(0, w), rng.range(0, h), rng.range(.6, 2.5), rng.range(.6, 1.5));
    }
  });
  // Match both the grid and the diagonals on the folding lower panel.
  // Keep the same letter spacing when extending the transparent margins.
  const span = BUS.rear - BUS.front - 1.24, z = (BUS.front + BUS.rear) / 2;
  const sheet = new T.PlaneGeometry(span, .8, Math.ceil(span / .148), 6);
  const { position, uv } = sheet.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, .5 + (position.getX(i) + z) / 4.45, .5 + (position.getY(i) - .004) / .663);
  }
  const banner = new T.Mesh(sheet, new T.MeshLambertMaterial({
    map: letters, emissiveMap: letters, emissive: '#79705c', transparent: true, depthWrite: false,
  }));
  banner.name = 'Signwritten flank';
  scuffs.sign(banner.material);
  banner.position.set(-1.26, .72, z);
  banner.rotation.y = -half;
  return banner;
}

/** A single roll of woven cloth supplies the three destination cases
 * and the board above the back seats. Keep light falloff in cloth space. */
export function windBlind(canvas: HTMLCanvasElement, text: string, line='13') {
  const g = canvas.getContext('2d')!;
  const { width: w, height: h } = canvas;
  const cloth = g.createLinearGradient(0, 0, 0, h);
  cloth.addColorStop(0, '#081119');
  cloth.addColorStop(.168, '#132326');
  cloth.addColorStop(.689, '#172d2e');
  cloth.addColorStop(1, '#0b1219');
  g.fillStyle = cloth;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#d6a364';
  g.fillRect(237, 31, 5, h - 62);
  g.textAlign = 'left';
  g.font = '800 226px "Barlow Condensed"';
  g.fillStyle = '#ffedbf';
  g.fillText(line, 25, 211, 188);
  const name = text.toUpperCase();
  const font = '700 184px "Barlow Condensed"';
  g.font = font;
  const span = w - 306;
  const size = Math.min(184, Math.round(184 * span / Math.max(1, g.measureText(name).width)));
  g.font = `700 ${size}px "Barlow Condensed"`;
  g.textAlign = 'center';
  g.fillStyle = '#ffecc4';
  g.fillText(name, (w + 242) / 2, h * .5 + .348 * size, span);
  // Slightly foxed selvage, with cotton threads catching lower light.
  const rng = new Rng(417);
  for (let j = 0; j < h; j += 3) {
    g.fillStyle = `rgba(37,23,11,${rng.range(.054,.138)})`;
    g.fillRect(0, j, w, 1);
  }
  for (let i = 0; i < 4400; i++) {
    g.fillStyle = i % 3 ? '#ffe9bc17' : '#0c0b1827';
    g.fillRect(w * rng.next(), h * rng.next(), 2, 1.5);
  }
  const shadow = g.createLinearGradient(0, 0, w, 0);
  shadow.addColorStop(0, '#070c1193');
  shadow.addColorStop(.044, '#070c1100');
  shadow.addColorStop(.953, '#070c1100');
  shadow.addColorStop(1, '#070c1193');
  g.fillStyle = shadow;
  g.fillRect(0, 0, w, h);
}

function numberPlate() {
  const map = canvasTexture(480, 162, (g, w, h) => {
    const field = g.createLinearGradient(0, 0, 0, h);
    field.addColorStop(0, '#ffe399');
    field.addColorStop(.5, '#ffd074');
    field.addColorStop(1, '#d79736');
    g.fillStyle = field;
    g.fillRect(0, 0, w, h);
    g.lineWidth = 3.5;
    g.strokeStyle = '#402e27';
    g.beginPath();
    g.roundRect(6, 6, w - 12, h - 12, 12);
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 136px "Barlow Condensed"';
    g.fillStyle = '#ffedac';
    g.fillText('WPT 013', w / 2, 90, w - 74);
    g.fillStyle = '#1d2128';
    g.fillText('WPT 013', w / 2, 85, w - 74);
    for (const x of [22, w - 22]) {
      g.beginPath();
      g.arc(x, 81, 6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#81775e';
      g.fillRect(x - 4, 79, 8, 3);
      g.fillStyle = '#1d2128';
    }
  });
  const badge = new T.Mesh(new T.PlaneGeometry(.664, .224, 9, 3), new T.MeshBasicMaterial({ map }));
  badge.name = 'Registration';
  badge.position.set(0, .782, 5.595);
  return badge;
}

export function dressCoach(body: T.Group, kit: Metalwork, scuffs: Scuffs) {
  for (const side of [-1, 1]) {
    stripes(kit, side);
    lockers(kit, side);
  }
  const fittings = [markers(kit), lettering(scuffs), numberPlate()];
  body.add(...fittings);
  return fittings;
}

/** Pressed-glass lenses. Each flute reflects the bulb slightly differently
 * and the perimeter is darker where the light meets the reflector. */
export function lensMap(tail: boolean) {
  return canvasTexture(288, 288, (g, w, h) => {
    const map = g.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = (i + .5) / w * 2 - 1, y = (j + .5) / h * 2 - 1;
      const r = Math.hypot(x, y);
      const groove = Math.sin(i * .478) * .5 + .5;
      const ring = Math.pow(.5 + .5 * Math.cos(104 * r), 2);
      const rim = Math.exp(-340 * (r - .883) ** 2);
      const bulb = Math.exp(-4.3 * (x * x + (y - .046) ** 2));
      const grid = .5 + .5 * Math.cos(.576 * i) * Math.cos(.576 * j);
      const v = tail ? (.328 + .368 * bulb + .238 * ring + .158 * grid + .172 * rim)
        : (.43 + .338 * bulb + .182 * groove + .046 * Math.sin(j * .19) + .142 * rim);
      const at = 4 * (j * w + i);
      const t = r > .953 ? v * .66 : v;
      map.data[at] = map.data[at + 1] = map.data[at + 2] = t * 255;
      map.data[at + 3] = 255;
    }
    g.putImageData(map, 0, 0);
  });
}

export function tailLenses(body: T.Group, tail: T.Material, reverse: T.Material) {
  const rear: T.BufferGeometry[] = [], backup: T.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const x = s * 1.021;
    for (const [y, r] of [[.94, .083], [.748, .073]])
      rear.push(new T.CircleGeometry(r, 24).translate(x, y, 5.607));
    backup.push(new T.PlaneGeometry(.123, .039).translate(x, .614, 5.602));
  }
  const red = new T.Mesh(mergeGeometries(rear), tail);
  const white = new T.Mesh(mergeGeometries(backup), reverse);
  red.name = 'Tail and brake lenses';
  white.name = 'Reverse lenses';
  body.add(red, white);
  return [red, white];
}

export function tailReflections(root: T.Group) {
  const mat = new T.MeshBasicMaterial({
    map: softSprite, color: '#ff291c', transparent: true, depthWrite: false,
    blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  const geo = new T.PlaneGeometry(1.34, 3.15);
  for (const x of [-1, 1]) {
    const stain = new T.Mesh(geo, mat);
    stain.rotation.x = -Math.PI / 2;
    stain.position.set(x, .085, 5.8);
    stain.renderOrder = 2;
    root.add(stain);
  }
  return mat;
}
