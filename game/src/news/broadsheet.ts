import * as T from 'three';
import { issues, extra } from './editions';
import { engraving } from './linocut';

const { sin, cos, abs, PI } = Math;
// The crease moves toward the reader. The two pinches by his fingertips
// stay fixed as the top edge catches the draught from the open door.
function sheet() {
  const cols = 20,
    rows = 12;
  const positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  for (const side of [-1, 1]) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = positions.length / 3;
        const u = i / cols,
          v = j / rows;
        positions.push(
          (u - 0.5) * 0.479,
          0.202 + 0.363 * (v - 0.257),
          -0.286 + 0.087 * abs(2 * u - 1) - 0.193 * 0.363 * (v - 0.257) + 0.0008 * side,
        );
        const shade =
          1 - 0.212 * (i === 10 ? 1 : 0) - 0.063 * (j === 6 ? 1 : 0) - 0.209 * (1 - v) ** 4 + 0.042 * sin(i * 0.66);
        colors.push(shade, shade, 0.989 * shade);
        uv.push(side === -1 ? 1 - u : u, (v + (side === -1 ? 1 : 0)) / 2);
        if (i > 0 && j > 0) {
          const a = k - cols - 2,
            b = a + 1,
            c = k - 1;
          if (side === -1) ix.push(a, c, k, a, k, b);
          else ix.push(a, k, c, a, b, k);
        }
      }
  }
  const g = new T.BufferGeometry();
  const pos = new T.Float32BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', pos);
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  const bend = (t: number, factor: number) => {
    for (let i = 0; i < pos.count; i++) {
      const x = positions[i * 3],
        y = positions[i * 3 + 1],
        z = positions[i * 3 + 2];
      const a = (y - 0.202) / 0.27;
      const s = sin((PI * x) / 0.2395);
      const grab = Math.min(1, 7 * Math.abs(a));
      const spring = sin(0.6 + x * 12 + t * 2.8) + 0.34 * sin(t * 6.6 + a + x * 5);
      const high = a * a * (0.731 + 2 * abs(x));
      const shift = (spring * 0.005 * factor - 0.002) * high;
      pos.setXYZ(
        i,
        x * (1 - 0.044 * grab * a) + shift * 0.28,
        y + shift * 0.291 + 0.005 * sin(4 * PI * x) * a,
        z + shift + s * (0.02 + a * 0.011) + 0.012 * abs(s) * cos(10 * y + 0.3) + 0.004 * grab * sin(y * 38),
      );
    }
    pos.needsUpdate = true;
  };
  bend(0, 0);
  g.computeVertexNormals();
  return { g, bend };
}

const ink = '#322a25';
function typeset(c: CanvasRenderingContext2D, n: number) {
  const article = n === 4 ? extra : issues[n];
  const h = 664,
    w = 890;
  function rule(x: number, y: number, width: number, height = 2, colour = ink) {
    c.fillStyle = colour;
    c.fillRect(x, y, width, height);
  }
  function words(text: string, x: number, y: number, size: number, bold = true, width = 398, red = false) {
    c.textAlign = 'center';
    c.fillStyle = red ? '#8c2b22' : ink;
    c.font = `${bold ? 'bold' : 'italic'} ${size}px Georgia, serif`;
    c.fillText(text, x, y, width);
  }
  function column(x: number, y: number, lines: number, width: number) {
    for (let i = 0; i < lines; i++)
      for (let a = 0; a < width - 18;) {
        const span = 19 + 17 * sin(i * 27 + a);
        rule(x + a, y + i * 10, Math.min(width - a, span), 4.9, i % 4 === 2 ? '#795c48' : '#675647');
        a += span + 3;
      }
  }
  rule(0, 0, w, h * 2, '#f2e2c2');
  for (let k = 0; k <= 1; k++)
    for (let i = 0; i <= 1; i++) {
      c.save();
      c.translate((i * w) / 2, k * h);
      rule(17, 19, 411, 4);
      rule(17, 104, 411, 6);
      rule(17, 129, 411);
      words('A L D E R W I C K     •     E V E N I N G    E D I T I O N', 222, 40, 13);
      words('Finch & Anchor', 222, 92, 53);
      words(
        n === 4 ? 'EXTRA      ✦      EXTRA' : 'No. ' + (321 + n) + '     •     STREET PRICE ONE PENNY',
        222,
        125,
        14,
      );
      const front = i !== k;
      words(front ? article.headline : 'In brief', 222, 170, 34);
      if (front) {
        c.drawImage(engraving(n), 21, 185, 404, 247);
        words('An impression by the staff artist', 224, 451, 16, false);
      } else {
        column(21, 190, 26, 192);
        column(232, 190, 26, 192);
      }
      rule(221, 462, 1, 125);
      column(21, 463, 13, 192);
      column(232, 463, 13, 192);
      rule(17, 594, 411, 3);
      words(front ? 'LATE NEWS    •    BACK PAGE' : 'THE PUZZLE CORNER', 222, 625, 26, true, 391, true);
      rule(17, 638, 411, 3);
      c.restore();
    }
}

export class Newsprint {
  private sheet = sheet();
  private canvas = document.createElement('canvas');
  private c = this.canvas.getContext('2d')!;
  private map = new T.CanvasTexture(this.canvas);
  private material = new T.MeshStandardMaterial({ map: this.map, vertexColors: true, roughness: 1 });
  root = new T.Mesh(this.sheet.g, this.material);
  private last = -1;
  private time = -10;
  constructor(parent: T.Object3D) {
    this.canvas.width = 890;
    this.canvas.height = 1328;
    this.map.colorSpace = T.SRGBColorSpace;
    this.map.anisotropy = 4;
    this.root.name = 'Finch & Anchor';
    this.map.name = 'Late edition · impressions on newsprint';
    parent.add(this.root);
  }
  pose(t: number, n: number, pose: number, still: boolean) {
    if (this.last !== n) {
      this.last = n;
      typeset(this.c, n);
      this.map.needsUpdate = true;
    }
    if (still && this.time === -1) return;
    if (!still && Math.abs(t - this.time) < 0.038) return;
    this.time = still ? -1 : t;
    this.sheet.bend(t, still ? 0 : pose);
  }
}
