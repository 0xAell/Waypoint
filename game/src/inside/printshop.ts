import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { plate } from './plates';
import { Rng } from '../core/math';
import { PI, Paint, brass, type XYZ } from './art';
import { ease, plate as panel } from '../core/joinery';

// Ink on paper. The two plates are also the front and back of a turning page.
type Pen = CanvasRenderingContext2D;
export function paper(g: Pen, width: number, height: number) {
  const rand = new Rng(1966);
  const v = g.createLinearGradient(0, 0, width, 0);
  v.addColorStop(0, '#d5b880');
  v.addColorStop(0.08, '#ffecc1');
  v.addColorStop(0.64, '#fae5be');
  v.addColorStop(1, '#e9ce99');
  g.fillStyle = v;
  g.fillRect(0, 0, width, height);
  for (let i = 0; i < 5700; i++) {
    g.fillStyle = i % 2 ? '#5f402319' : '#ffffff54';
    g.fillRect(rand.range(0, width), rand.range(0, height), rand.range(0.6, 4.1), 1.3);
  }
}

function line(g: Pen, text: string, x: number, y: number, size: number, ink: string, serif = true) {
  g.font = `${serif ? 'italic' : '600'} ${size}px ${serif ? 'Georgia,serif' : '"Barlow Condensed", sans-serif'}`;
  g.textAlign = 'center';
  g.fillStyle = ink;
  g.fillText(text, x, y);
}
export function paw(g: Pen, x: number, y: number, angle: number, scale: number) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale);
  g.beginPath();
  g.ellipse(0, 4, 17, 10, 0, 0, PI * 2);
  g.fill();
  for (let j = 0; j < 4; j++) {
    g.beginPath();
    g.ellipse(12 * (j - 1.5), -15 + Math.abs(j - 1.5) * 4, 4.8, 6.6, (j - 1.5) * 0.39, 0, PI * 2);
    g.fill();
  }
  g.restore();
}
export type LeafKind = 'left' | 'start' | 'end' | 'back';
export function printLeaf(g: Pen, kind: LeafKind, number?: number) {
  g.save();
  paper(g, 512, 674);
  const ink = '#243846',
    red = '#a24432';
  g.strokeStyle = '#9e7845';
  g.lineWidth = 1.9;
  g.strokeRect(20, 19, 472, 636);
  if (kind === 'left' || kind === 'back') {
    line(g, 'THE NIGHT READER', 256, 110, 28, red, false);
    g.fillStyle = red;
    paw(g, 256, 228, 0.16, 2.25);
    const text =
      kind === 'left'
        ? ['Every night,', 'the woman at', 'number nine left a', 'saucer on the step.']
        : ['And one morning,', 'when she opened', 'the door,', 'there he was.'];
    text.forEach((s, i) => line(g, s, 256, 327 + i * 59, 43, ink));
    line(g, number ? String(number) : kind === 'left' ? '12' : '14', 256, 622, 23, red, false);
  } else {
    plate(g, kind === 'end');
    line(g, kind === 'start' ? 'Just in case.' : 'The end', 256, 553, 43, ink);
    line(g, number ? String(number) : kind === 'start' ? '13' : '15', 256, 622, 23, red, false);
  }
  for (const side of [-1, 1]) {
    g.save();
    g.translate(256, 615);
    g.scale(side, 1);
    g.fillStyle = red;
    g.beginPath();
    g.ellipse(47, 0, 13, 3, 0, 0, 2 * PI);
    g.fill();
    g.fillRect(54, -0.7, 69, 1.4);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(78, s * 4, 11, 2.8, s * 0.36, 0, 2 * PI);
      g.fill();
    }
    g.restore();
  }
  if (number) {
    g.restore();
    return;
  }
  const left = kind === 'left' || kind === 'back';
  const crease = g.createLinearGradient(left ? 512 : 0, 0, left ? 418 : 94, 0);
  crease.addColorStop(0, '#31170c69');
  crease.addColorStop(0.277, '#60492929');
  crease.addColorStop(0.67, '#fffcce1f');
  crease.addColorStop(1, '#ffffff00');
  g.fillStyle = crease;
  g.fillRect(0, 0, 512, 674);
  g.restore();
}
function page(kind: LeafKind, side: T.Side = T.FrontSide) {
  const map = canvasTexture(768, 1011, (g) => {
    g.scale(1.5, 1.5);
    printLeaf(g, kind);
  });
  const hinged = kind === 'start' || kind === 'back';
  return new T.Mesh(
    new T.PlaneGeometry(0.244, 0.322, hinged ? 26 : 1, hinged ? 11 : 1),
    new T.MeshBasicMaterial({ map, side }),
  );
}
export function lendingCard(parent: T.Group) {
  const map = canvasTexture(512, 668, (g) => {
    paper(g, 512, 668);
    const ink = '#1c3a42',
      red = '#9f4136';
    line(g, 'ALDERWICK   •   LENDING DESK', 256, 65, 34, ink, false);
    line(g, 'The Night Reader', 256, 119, 36, red);
    const rng = new Rng(39);
    g.strokeStyle = '#456979';
    g.lineWidth = 1.5;
    for (let i = 0; i <= 14; i++) {
      const y = 146 + i * 34;
      g.strokeRect(39, y, 434, 0.5);
      if (i === 14) break;
      if (!i) {
        line(g, 'ISSUED', 155, 170, 22, ink, false);
        line(g, 'BORROWER', 373, 170, 22, ink, false);
      } else {
        line(
          g,
          `DEC  ${('0' + (12 + (i % 2))).slice(-2)}    /    YR  ${String(i).padStart(2, '0')}`,
          151,
          y + 25,
          24,
          ink,
          false,
        );
        g.fillStyle = i === 13 ? red : ink;
        paw(g, rng.range(309, 422), y + 19, rng.range(-0.36, 0.31), rng.range(0.58, 0.91));
      }
    }
    g.fillStyle = ink;
    g.fillRect(268, 146, 1.9, 477);
  });
  const slip = new T.Mesh(new T.PlaneGeometry(0.312, 0.407), new T.MeshBasicMaterial({ map }));
  slip.rotation.x = -PI / 2;
  slip.position.y = 0.009;
  parent.add(slip);
  const stamp = canvasTexture(384, 112, (g) => {
    g.strokeStyle = '#ab382c';
    g.lineWidth = 11;
    g.strokeRect(7, 7, 370, 98);
    line(g, 'CHECKED IN', 192, 82, 73, '#ab382c', false);
  });
  const seal = new T.Mesh(
    new T.PlaneGeometry(0.215, 0.061),
    new T.MeshBasicMaterial({ map: stamp, transparent: true }),
  );
  seal.rotation.set(-PI / 2, -0.23, 0, 'YXZ');
  seal.position.set(-0.03, 0.012, 0.108);
  parent.add(seal);
  return seal;
}
export function pictureBook() {
  const group = new T.Group();
  const p = new Paint(),
    b = p.b;
  const flat: XYZ = [PI / 2, 0, 0];
  panel(b, 0.536, 0.348, 0.021, 0.014, '#153737', [0, -0.026, 0], flat, 0.003);
  panel(b, 0.522, 0.339, 0.004, 0.011, '#bf9654', [0, -0.016, 0], flat, 0.001);
  for (const s of [-1, 1]) {
    ease(b, 0.247, 0.011, 0.329, 0.003, '#e5c995', [s * 0.126, -0.006, 0]);
    for (const h of [-0.012, -0.009, -0.004]) {
      b.box(0.241, 0.0006, 0.33, '#b78c58', [s * 0.127, h, 0]);
    }
    for (const d of [-1, 1]) {
      b.box(0.027, 0.004, 0.014, brass, [s * 0.249, -0.015, d * 0.162]);
      b.box(0.011, 0.004, 0.025, brass, [s * 0.257, -0.015, d * 0.153]);
    }
  }
  b.box(0.019, 0.003, 0.036, '#952d28', [-0.079, -0.009, 0.17]);
  b.cyl(0.011, 0.011, 0.344, '#0e302e', [0, -0.018, 0], flat, 15);
  group.add(p.finish());
  const left = page('left'),
    right = page('end');
  left.position.x = -0.125;
  right.position.x = 0.125;
  left.rotation.x = right.rotation.x = -PI / 2;
  const hinge = new T.Group(),
    front = page('start'),
    back = page('back');
  front.rotation.x = -PI / 2;
  back.rotation.x = PI / 2;
  back.rotation.z = PI;
  front.position.set(0.125, 0.001, 0);
  back.position.set(0.125, -0.001, 0);
  hinge.position.y = 0.003;
  hinge.add(front, back);
  // Coloured contact along the paper folds, strongest next to the hinge.
  // Never ask the shadow map to resolve a two millimetre air gap.
  const lay = new T.Mesh(
    new T.PlaneGeometry(1, 0.322),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: canvasTexture(160, 128, (g) => {
        const gradient = g.createLinearGradient(0, 0, 160, 0);
        gradient.addColorStop(0, '#2c1610c8');
        gradient.addColorStop(0.21, '#3e21159e');
        gradient.addColorStop(0.8, '#4f27123f');
        gradient.addColorStop(1, '#522e1f00');
        g.fillStyle = gradient;
        g.fillRect(0, 0, 160, 128);
        const end = g.createLinearGradient(0, 0, 0, 128);
        end.addColorStop(0, '#0000');
        end.addColorStop(0.077, '#000');
        end.addColorStop(0.924, '#000');
        end.addColorStop(1, '#0000');
        g.globalCompositeOperation = 'destination-in';
        g.fillStyle = end;
        g.fillRect(0, 0, 160, 128);
      }),
    }),
  );
  lay.rotation.x = -PI / 2;
  lay.visible = false;
  group.add(left, right, hinge, lay);
  // Integrate the changing tangent from the gutter to the free edge.
  // Both sides use the same arc lengths, so the paper cannot elongate
  // and the print stays registered when the hand lets go of the corner.
  let last = -1;
  const turn = (value: number) => {
    if (value === last) return;
    last = value;
    const amount = Math.sin(value * PI);
    hinge.rotation.z = PI * value;
    const shadow = 0.237 * Math.cos(PI * value) + 0.068 * amount;
    lay.visible = amount > 0.002;
    if (lay.visible) {
      lay.position.set(shadow * 0.5, 0.00085, 0.006 * amount);
      lay.scale.x = shadow;
      lay.material.opacity = Math.min(1, amount * 5) * (0.29 + 0.61 * Math.abs(shadow) * 4);
      front.material.color.setScalar(1 - 0.226 * amount);
      back.material.color.setScalar(1 - 0.108 * amount);
    } else {
      front.material.color.setScalar(1);
      back.material.color.setScalar(1);
    }
    for (const sheet of [front, back]) {
      const side = sheet === front ? 1 : -1;
      const position = sheet.geometry.attributes.position,
        uv = sheet.geometry.attributes.uv;
      for (let i = 0; i < position.count; i++) {
        const u = side === 1 ? uv.getX(i) : 1 - uv.getX(i);
        const v = uv.getY(i);
        const slope = amount * (0.62 + 0.291 * (0.5 - v) + 0.29 * (0.5 - value));
        const bend = amount * 1.07,
          angle = slope - u * bend;
        const x = bend > 0.000001 ? (Math.sin(slope) - Math.sin(angle)) / bend : u;
        const lift = bend > 0.000001 ? (Math.cos(angle) - Math.cos(slope)) / bend : 0;
        position.setXYZ(i, side * (x - 0.5) * 0.244, (v - 0.5) * 0.322, side * lift * 0.244);
      }
      position.needsUpdate = true;
      sheet.geometry.computeBoundingSphere();
    }
  };
  return { group, turn };
}
