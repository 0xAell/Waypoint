import * as T from 'three';
import { Builder } from '../../core/builder';

// A flush sill, grab rails and a painted destination board. No door or
// button blocks the centre of the aisle; the carpet meets the tile here.
export function vestibule(width: number, height: number) {
  const b = new Builder('indexed');
  const dark = '#26191a',
    wood = '#53312b',
    grain = '#7a5140',
    gold = '#c39251',
    trim = '#ebc78c';
  const top = height / 2;
  for (const s of [-1, 1]) {
    const x = s * (width / 2 - 0.049);
    b.box(0.108, height, 0.131, dark, [x, 0, 0.027]);
    b.box(0.089, height, 0.113, wood, [x, 0, 0.051]);
    b.box(0.043, height, 0.012, grain, [x, 0, 0.11]);
    for (const offset of [-0.035, 0.035]) b.box(0.006, height, 0.009, gold, [x + offset, 0, 0.112]);
    for (const y of [-0.98, -0.89, 0.736, 0.82, 1.008]) {
      b.box(0.136, 0.026, 0.151, dark, [x, y, 0.044]);
      b.box(0.129, 0.018, 0.155, trim, [x, y, 0.044]);
    }
    const rail = x - s * 0.055;
    b.cyl(0.019, 0.019, 1.217, gold, [rail, -0.032, 0.155]);
    b.cyl(0.021, 0.021, 0.499, '#682c23', [rail, -0.052, 0.155]);
    for (const y of [-0.636, -0.295, 0.196, 0.568]) {
      b.cyl(0.026, 0.026, 0.027, trim, [rail, y, 0.155]);
      if (Math.abs(y) > 0.51) b.cyl(0.018, 0.018, 0.118, gold, [rail, y, 0.114], [Math.PI / 2, 0, 0]);
    }
    b.box(0.398, 0.073, 0.12, wood, [x - s * 0.115, top - 0.175, 0.037], [0, 0, s * -0.769]);
    b.box(0.387, 0.013, 0.011, trim, [x - s * 0.115, top - 0.175, 0.101], [0, 0, s * -0.769]);
  }
  b.box(width, 0.125, 0.125, wood, [0, top - 0.048, 0.037]);
  b.box(width, 0.008, 0.136, trim, [0, top - 0.106, 0.038]);
  b.box(width, 0.016, 0.17, dark, [0, -top + 0.006, 0.056]);
  for (let j = 0; j < 4; j++)
    b.box(width, 0.013, 0.014, j === 0 ? trim : gold, [0, -top + 0.012, 0.012 + j * 0.04]);
  for (const d of [-1, 1]) b.box(0.007, 0.013, 0.51, gold, [0.237 * d, -top + 0.004, 0.382]);
  b.box(1.08, 0.189, 0.112, dark, [0, top - 0.11, 0.068]);
  b.box(1.054, 0.175, 0.018, gold, [0, top - 0.11, 0.131]);
  b.box(1.042, 0.16, 0.019, '#151d21', [0, top - 0.11, 0.135]);
  for (const d of [-1, 1]) b.ball(0.012, trim, [0.49 * d, top - 0.11, 0.149]);
  const panel = document.createElement('canvas');
  panel.width = 1280;
  panel.height = 160;
  const g = panel.getContext('2d')!;
  g.fillStyle = '#182320';
  g.fillRect(0, 0, 1280, 160);
  g.fillStyle = '#fae5b0';
  g.font = 'bold 88px Georgia, serif';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.fillText('LANTERN  ARCADE', 639, 84, 986);
  for (const x of [72, 1208]) {
    g.beginPath();
    g.moveTo(x, 38);
    g.lineTo(x + 14, 70);
    g.lineTo(x + 37, 80);
    g.lineTo(x + 14, 90);
    g.lineTo(x, 122);
    g.lineTo(x - 14, 90);
    g.lineTo(x - 37, 80);
    g.lineTo(x - 14, 70);
    g.closePath();
    g.fill();
  }
  const tex = new T.CanvasTexture(panel);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const sign = new T.Mesh(
    new T.PlaneGeometry(0.933, 0.117),
    new T.MeshBasicMaterial({ map: tex, fog: false, toneMapped: false }),
  );
  sign.position.set(0, top - 0.11, 0.147);
  const woodwork = new T.Mesh(b.geometry(), new T.MeshBasicMaterial({ vertexColors: true, fog: false }));
  woodwork.add(sign);
  return {
    woodwork,
    dispose() {
      tex.dispose();
      sign.geometry.dispose();
      sign.material.dispose();
      woodwork.geometry.dispose();
      woodwork.material.dispose();
    },
  };
}
