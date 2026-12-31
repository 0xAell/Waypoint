import * as T from 'three';
import { canvasTexture, type Builder } from '../../../core/builder';
import { clamp01, smooth } from '../../../core/math';
import letters from '../../letters.json';
import { tilt, type World } from '../world';
import { type Fixtures, writing } from './items';
import { brass, cream, fir, forest, gold, pitch, postPin, tea } from './paint';

// The library and the desk have the same letter. Here the eight leaves
// correspond to the dates on the slatted roadside calendar.
const note = letters['117'];
const rose = '#87251d',
  ink = '#172f2e',
  line = '#b38152';
type Ink = CanvasRenderingContext2D;

function foot(c: Ink, x: number, y: number, left: number) {
  c.save();
  c.translate(x, y);
  c.rotate(0.72 + left * 0.1745);
  c.scale(left, 1);
  c.fillStyle = rose;
  c.beginPath();
  c.moveTo(-26, 8);
  c.bezierCurveTo(-31, -26, -51, -90, -1, -90);
  c.bezierCurveTo(51, -90, 28, -20, 17, 8);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(-25, 20);
  c.lineTo(18, 20);
  c.bezierCurveTo(31, 83, -36, 74, -25, 20);
  c.fill();
  c.restore();
}

function compose(c: Ink, day: number) {
  const stock = c.createLinearGradient(0, 0, 0, 640);
  for (const [offset, shade] of [
    [0, '#996244'],
    [0.11, '#e2c192'],
    [0.21, '#f8e1bf'],
    [0.61, '#fff1d3'],
    [0.91, '#f0c594'],
    [0.993, '#ffe9b5'],
  ] as const)
    stock.addColorStop(offset, shade);
  c.fillStyle = stock;
  c.fillRect(0, 0, 1080, 640);
  c.lineWidth = 5;
  c.strokeStyle = ink;
  c.strokeRect(25, 55, 1030, 558);
  c.lineWidth = 2;
  c.strokeStyle = line;
  c.strokeRect(14, 44, 1052, 581);
  c.fillStyle = ink;
  c.fillRect(26, 56, 1028, 85);
  c.fillStyle = '#ffe8bc';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 46px Georgia,serif';
  c.fillText('C A L E N D A R    R O A D', 540, 105);
  c.fillStyle = rose;
  c.font = 'bold 246px Georgia,serif';
  c.fillText(String(day), 218, 366, 322);
  c.font = 'bold 44px "Barlow Condensed",sans-serif';
  c.fillStyle = ink;
  c.fillText('D E C E M B E R', 219, 206, 296);
  c.fillStyle = line;
  c.fillRect(407, 172, 3, 408);
  c.fillRect(68, 513, 305, 2);
  for (let n = 0; n < 8; n++) {
    c.fillStyle = n <= day - 24 ? rose : line;
    c.beginPath();
    c.arc(86 + n * 38, 557, n <= day - 24 ? 11 : 6, 0, 2 * Math.PI);
    c.fill();
  }
  c.fillStyle = ink;
  c.textAlign = 'left';
  c.font = 'italic 53px Georgia,serif';
  const text = note[day - 24];
  if (text) {
    const lines: string[] = [];
    let row = '';
    for (const word of text.split(' ')) {
      const next = row ? row + ' ' + word : word;
      if (row && c.measureText(next).width > 538) {
        lines.push(row);
        row = word;
      } else row = next;
    }
    if (row) lines.push(row);
    for (let i = 0; i < lines.length; i++) {
      const y = 354 + (i - (lines.length - 1) / 2) * 65;
      c.fillStyle = '#b482544f';
      c.fillRect(454, y + 29, 547, 2);
      c.fillStyle = ink;
      c.fillText(lines[i], 462, y, 535);
    }
  } else {
    for (const [x, y, s] of [
      [514, 461, -1],
      [659, 424, 1],
      [695, 297, -1],
      [857, 278, 1],
    ])
      foot(c, x, y, s);
    c.font = 'italic 54px Georgia,serif';
    c.fillText('For Marek', 705, 481);
  }
  // A lifted lower corner and a shadow under the binding.
  c.fillStyle = '#b98854';
  c.beginPath();
  c.moveTo(962, 640);
  c.lineTo(1075, 506);
  c.lineTo(1080, 640);
  c.fill();
  c.fillStyle = '#f1d1a2';
  c.beginPath();
  c.moveTo(969, 640);
  c.lineTo(985, 536);
  c.lineTo(1080, 514);
  c.fill();
  c.fillStyle = ink;
  c.font = 'bold 44px Georgia,serif';
  c.fillText('›', 1001, 561);
}

const spine = 1.764,
  z = writing.z - 0.267,
  tiltX = 0.222,
  width = 0.826,
  height = 0.49;
export function daybook(b: Builder) {
  const x = writing.x;
  b.box(1.053, 0.096, 0.56, forest, [x, 0.982, z + 0.067]);
  b.box(1.084, 0.021, 0.584, brass, [x, 1.028, z + 0.067]);
  for (const s of [-1, 1]) {
    const u = x + 0.478 * s;
    b.box(0.063, 0.636, 0.074, fir, [u, 1.347, z]);
    b.cyl(0.042, 0.071, 0.127, brass, [u, 1.643, z]);
    b.ball(0.056, gold, [u, 1.748, z], 1, 9);
    b.box(0.157, 0.207, 0.208, fir, [u, 1.127, z]);
  }
  b.cyl(0.022, 0.022, 1.04, brass, [x, spine + 0.016, z], tilt(Math.PI / 2), 11);
  for (let i = 0; i < 10; i++) {
    const k = i / 9 - 0.5;
    b.torus(
      0.031,
      0.0065,
      brass,
      [x + width * k * 0.925, spine + 0.007, z],
      [0, Math.PI / 2, 0],
    );
  }
  b.box(
    0.913,
    0.57,
    0.042,
    pitch,
    [x, spine - 0.258, z + 0.013],
    [-tiltX, 0, 0],
  );
  for (let i = 0; i < 6; i++) {
    b.box(
      0.857,
      0.504,
      0.005,
      cream,
      [x, spine - 0.241, z + 0.033 + 0.004 * i],
      [-tiltX, 0, 0],
    );
  }
  b.box(0.993, 0.128, 0.072, tea, [x, 1.118, z + 0.124]);
  b.box(0.937, 0.031, 0.081, gold, [x, 1.118, z + 0.129]);
}

function print(w: World) {
  const ink = w.site.texture(canvasTexture(1080, 640, () => {}));
  const c = (ink.image as HTMLCanvasElement).getContext('2d')!;
  const paper = w.site.material(
    new T.MeshBasicMaterial({ map: ink, side: T.DoubleSide }),
  );
  paper.color.setRGB(0.921, 0.85, 0.757);
  paper.customProgramCacheKey = () => 'winter-desk-ink';
  paper.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      /*glsl*/ `
      #include <map_fragment>
      if(!gl_FrontFacing)diffuseColor.rgb=mix(vec3(.79,.508,.319),diffuseColor.rgb,.08);
    `,
    );
  };
  let current = 0;
  return {
    paper,
    draw(day: number) {
      if (current === day) return;
      current = day;
      compose(c, day);
      ink.needsUpdate = true;
    },
  };
}

export function calendar(w: World, items: Fixtures) {
  if (typeof document === 'undefined') return;
  const leaf = new T.PlaneGeometry(width, height, 2, 17);
  leaf.translate(0, -height / 2, 0);
  const top = print(w),
    under = print(w);
  const anchor = postPin(writing.x, spine, z + 0.009).matrix;
  const desk = new T.Group();
  desk.name = 'Post · daybook';
  anchor.decompose(desk.position, desk.quaternion, desk.scale);
  const page = new T.Mesh(leaf, top.paper);
  const next = new T.Mesh(leaf.clone(), under.paper);
  const place = page.geometry.attributes.position;
  next.rotation.x = -tiltX;
  page.position.z = 0.004;
  next.position.z = -0.002;
  desk.add(next, page);
  w.site.root.add(desk);
  let last = -1;
  w.site.move.push(() => {
    const on = w.site.focus.distanceToSquared(desk.position) < 14 * 14;
    desk.visible = on;
    if (!on) return;
    const t = w.reduced ? 0 : items.flip;
    top.draw(items.day);
    next.visible = t !== 0;
    if (t !== 0) under.draw(items.day === 31 ? 24 : items.day + 1);
    if (t === last) return;
    last = t;
    // Bend around the wire rather than rotating a stiff billboard.
    // A short lag at the trailing edge keeps arc length inextensible.
    let y = 0,
      z = 0;
    for (let j = 0; j <= 17; j++) {
      const part = j / 17;
      const wind = clamp01(t - 0.072 * Math.sin(t * Math.PI) * part);
      const a = tiltX + (2 * Math.PI - 2 * tiltX) * smooth(0, 1, wind);
      if (j) {
        y -= (Math.cos(a) * height) / 17;
        z += (Math.sin(a) * height) / 17;
      }
      for (let i = 0; i < 3; i++) {
        place.setY(3 * j + i, y);
        place.setZ(3 * j + i, z);
      }
    }
    place.needsUpdate = true;
    leaf.computeBoundingSphere();
  });
}
