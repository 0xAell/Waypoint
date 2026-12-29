import * as T from 'three';
import { canvasTexture, type Builder } from '../core/builder';

// Nell has eleven rows visible from the street. Keep the signs, screws
// and type identical right up to the unscheduled twelfth row.
export const roadRows = 11;
let atlas: T.MeshBasicMaterial | undefined;

function enamel() {
  if (atlas) return atlas;
  // One atlas for all numbered enamel plates. Each rack carries numbers on both sides.
  const map = canvasTexture(768, 288, (c, w, h) => {
    c.fillStyle = '#142126';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 2;
    c.font = '700 69px "Barlow Condensed", sans-serif';
    for (let i = 0; i < 12; i++) {
      const x = (i % 6) * 128,
        y = Math.floor(i / 6) * 144;
      // A shallow rolled edge and two slotted screws. These are printed
      // into the existing enamel atlas so all twelve rows still batch.
      const lacquer = c.createLinearGradient(x, y, x + 12, y + 140);
      lacquer.addColorStop(0, '#4d5b57');
      lacquer.addColorStop(.08, '#303f3f');
      lacquer.addColorStop(.25, '#213236');
      lacquer.addColorStop(.84, '#18282b');
      lacquer.addColorStop(1, '#172124');
      c.fillStyle = lacquer;
      c.fillRect(x + 3, y + 4, 122, 136);
      c.strokeStyle = '#937752';
      c.strokeRect(x + 5, y + 6, 118, 132);
      c.strokeStyle = '#b49965';
      c.strokeRect(x + 9, y + 11, 110, 122);
      c.fillStyle = '#f5e6c5';
      c.fillText(String(i + 1).padStart(2, '0'), x + 64, y + 73);
      for (const u of [16, 112]) {
        c.fillStyle = '#b39a6a';
        c.beginPath();
        c.arc(x + u, y + 72, 3.4, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#352f29';
        c.fillRect(x + u - 3, y + 71, 6, 2);
      }
    }
  });
  map.anisotropy = 4;
  atlas = new T.MeshBasicMaterial({ map });
  return atlas;
}

export function rowPlates(
  parent: T.Group,
  rail: Builder,
  rows: number,
  x: number,
  y: number,
  at: (row: number) => number,
  lateral = 0.574,
  include?: (row: number, side: number) => boolean,
) {
  const positions: number[] = [],
    uv: number[] = [];
  for (let i = 0; i < rows; i++)
    for (const side of [-1, 1]) {
      if (include && !include(i, side)) continue;
      const xx = x + side * lateral,
        z = at(i);
      rail.box(0.178, 0.142, 0.043, '#896d4c', [xx, y, z]);
      const u = (i % 6) / 6,
        w = u + 1 / 6,
        a = 1 - Math.floor(i / 6) * 0.5,
        b = a - 0.5;
      for (const face of [1, -1])
        for (const [dx, dy] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [1, 1],
          [0, 1],
          [0, 0],
        ]) {
          positions.push(xx + face * (dx - 0.5) * 0.163, y + (dy - 0.5) * 0.124, z + face * 0.023);
          uv.push(dx ? w - 0.002 : u + 0.002, dy ? a - 0.004 : b + 0.004);
        }
    }
  const plates = new T.BufferGeometry();
  plates.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  plates.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const rack = new T.Mesh(plates, enamel());
  rack.name = 'row-numbers';
  parent.add(rack);
}
