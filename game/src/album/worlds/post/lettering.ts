import * as T from 'three';
import { canvasTexture, type Builder } from '../../../core/builder';
import { type Pin, type World, up } from '../world';
import { desk, entry } from './grounds';
import { brass, forest, gold, pitch, postPin, tea, warm } from './paint';

type Ink = CanvasRenderingContext2D;
const offset = entry - desk;

export function printAt(
  w: World,
  name: string,
  pin: Pin,
  width: number,
  height: number,
  pixels: [number, number],
  draw: (c: Ink, width: number, height: number) => void,
  far: number,
  flat = false,
) {
  if (typeof document === 'undefined') return;
  const ink = w.site.texture(canvasTexture(pixels[0], pixels[1], draw));
  const surface = w.site.material(new T.MeshBasicMaterial({ map: ink }));
  const object = new T.Mesh(new T.PlaneGeometry(width, height), surface);
  object.name = 'Post · ' + name;
  pin.matrix.decompose(object.position, object.quaternion, object.scale);
  if (flat) object.rotateX(-Math.PI / 2);
  w.site.root.add(object);
  w.site.move.push(() => {
    object.visible = w.site.focus.distanceToSquared(object.position) < far * far;
  });
  return object;
}

// Use measured advances so a fallback typeface never clips the end of a line.
function words(
  c: Ink,
  text: string,
  font: string,
  width: number,
  baseline: number,
  fill: string,
) {
  c.font = font;
  c.textAlign = 'center';
  const pieces = Array.from(text);
  const sizes = pieces.map(letter => c.measureText(letter).width);
  const tracking =
    (width - sizes.reduce((sum, w) => sum + w, 0)) / (pieces.length - 1);
  let pen = (c.canvas.width - width) * 0.5;
  c.fillStyle = fill;
  pieces.forEach((letter, i) => {
    c.fillText(letter, pen + sizes[i] * 0.5, baseline);
    pen += sizes[i] + tracking;
  });
}

function plaque(c: Ink, w: number, h: number) {
  const glaze = c.createLinearGradient(0, 0, 0, h);
  glaze.addColorStop(0, '#0c1c22');
  glaze.addColorStop(0.38, '#294547');
  glaze.addColorStop(0.57, '#112f35');
  glaze.addColorStop(1, '#0e2026');
  c.fillStyle = glaze;
  c.fillRect(0, 0, w, h);
  for (const gap of [5, 15]) {
    c.lineWidth = gap === 5 ? 5 : 2;
    c.strokeStyle = '#d59045';
    c.strokeRect(gap, gap, w - 2 * gap, h - 2 * gap);
  }
  for (const x of [70, w - 70]) {
    c.save();
    c.translate(x, h / 2);
    c.fillStyle = '#f4bb6c';
    c.rotate(Math.PI / 4);
    c.fillRect(-18, -18, 36, 36);
    c.fillStyle = '#17343b';
    c.fillRect(-11, -11, 22, 22);
    c.fillStyle = '#f9d79c';
    c.fillRect(-7, -7, 14, 14);
    c.restore();
  }
  words(c, 'NIGHT OFFICE', 'bold 119px Georgia,serif', 1017, 148, '#07151a');
  words(c, 'NIGHT OFFICE', 'bold 119px Georgia,serif', 1017, 144, '#ffe3a3');
}

function lintel(c: Ink, w: number, h: number) {
  c.fillStyle = '#592124';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#b36946';
  c.fillRect(0, 4, w, 3);
  c.fillRect(0, h - 6, w, 3);
  words(c, 'LETTERS  •  PARCELS', 'bold 59px Georgia,serif', 914, 79, '#f8c383');
}

function casing(b: Builder, l: Builder) {
  for (const side of [-1, 1]) {
    const x = offset + side * 0.862;
    b.cyl(0.019, 0.019, 0.225, brass, [x, 3.049, 3.518]);
    b.cyl(0.041, 0.041, 0.032, gold, [x, 3.002, 3.518]);
  }
  b.box(2.478, 0.432, 0.125, forest, [offset, 2.785, 3.511]);
  b.box(2.412, 0.39, 0.142, pitch, [offset, 2.785, 3.511]);
  b.box(2.484, 0.035, 0.151, brass, [offset, 2.587, 3.511]);
  b.box(2.551, 0.046, 0.222, gold, [offset, 2.986, 3.521]);
  b.box(2.591, 0.045, 0.236, tea, [offset, 3.023, 3.527]);
  l.box(2.385, 0.012, 0.018, warm, [offset, 2.963, 3.612], undefined, 0.82);
  for (const dx of [-1.15, 1.15])
    for (const dy of [-0.139, 0.139])
      b.cyl(0.009, 0.012, 0.01, brass, [offset + dx, 2.785 + dy, 3.588], up, 8);
}

export function signs(w: World, wood: T.Material) {
  w.piece('Post · rail sign', [postPin()], casing, { far: 112, pigment: wood });
  printAt(
    w,
    'enamel',
    postPin(offset, 2.785, 3.585),
    2.392,
    0.367,
    [1280, 196],
    plaque,
    87,
  );
  printAt(
    w,
    'lintel',
    postPin(offset, 2.786, 0.179),
    2.112,
    0.245,
    [1024, 119],
    lintel,
    52,
  );
}
