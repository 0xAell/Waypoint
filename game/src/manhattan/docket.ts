import type { Mesh, MeshStandardMaterial, CanvasTexture } from 'three';
import { week } from './roster';
import type { Duty } from './duty';
import { clock, two } from './sheet';

/** Print a new work order when the duty changes. The first departure and the
 * return to the same curb must be on the slip. Keep the canvas and UV layout
 * for the two ticket rolls, mug and spring clip across shifts. */
export function printDocket(d: Duty, enamel = 0) {
  const book = d.model.station.getObjectByName('Line card, ticket stock and mug') as Mesh;
  const map = (book.material as MeshStandardMaterial).map as CanvasTexture;
  const g = (map.image as HTMLCanvasElement).getContext('2d')!;
  const ink = '#123b40',
    red = '#9a3828',
    paper = '#f9e7be';
  const write = (x: number, y: number, t: string, size: number, color = ink, width = 192, mono = false) => {
    g.fillStyle = color;
    g.font = '700 ' + size + (mono ? 'px "Overpass Mono", monospace' : 'px "Barlow Condensed", sans-serif');
    g.fillText(t, x, y, width);
  };
  g.save();
  g.translate(8, 8);
  g.textBaseline = 'middle';
  g.fillStyle = paper;
  g.fillRect(-6, -6, 652, 462);
  g.strokeStyle = '#ba985c';
  g.lineWidth = 3;
  g.strokeRect(10, 10, 620, 430);
  g.fillStyle = red;
  g.fillRect(24, 22, 118, 57);
  write(36, 54, d.line.code, 49, paper, 93);
  write(154, 57, d.line.name.toUpperCase(), 44, ink, 262);
  write(448, 39, 'WAYPOINT   •   M 13', 23, red, 157);
  write(448, 65, d.slot === undefined ? 'MANHATTAN' : week[d.slot].day.toUpperCase(), 18, ink, 158, true);
  const first = d.timetable.findIndex((t) => t.stop.uptown);
  const legs = [d.timetable.slice(0, first), d.timetable.slice(first)];
  for (let side = 0; side < 2; side++) {
    const x = 22 + side * 303,
      leg = legs[side];
    g.fillStyle = ink;
    g.fillRect(x, 91, 293, 30);
    write(x + 9, 108, side ? 'MADISON AV   ↑' : 'FIFTH AV   ↓', 21, paper);
    write(x + 194, 108, 'DUE', 18, paper, 88, true);
    leg.forEach(({ due, stop }, i) => {
      const y = 135 + 24.3 * i;
      if (i % 2 === 0) {
        g.fillStyle = '#eed7a8';
        g.fillRect(x, y - 12, 293, 24);
      }
      const last = side && i === leg.length - 1;
      write(x + 5, y, two(i + 1 + (side ? first : 0)), 17, red, 25, true);
      write(x + 36, y, stop.name, 21, last ? red : ink, 148);
      write(x + 193, y, clock(d.start + due), 18, last ? red : ink, 94, true);
    });
    if (leg.length < 9) {
      g.fillStyle = '#926242';
      g.fillRect(x, 330, 291, 2);
      write(x + 7, 360, side ? 'RETURN TO FIFTH AV' : 'CROSS TO MADISON AV', 25, red, 271);
      write(x + 7, 395, `VIA  E ${side ? d.line.north : d.line.south} ST`, 27);
    }
  }
  const shadow = g.createLinearGradient(0, 0, 0, 44);
  shadow.addColorStop(0, '#713e2180');
  shadow.addColorStop(1, '#713e2100');
  g.fillStyle = shadow;
  g.fillRect(191, 0, 261, 44);
  g.restore();
  if (enamel) {
    // A glaze band on the same cup shares the atlas with the route.
    g.save();
    g.translate(512, 616);
    const brim = enamel === 2 ? '#fcb832' : '#ffedbf';
    const enamelInk = enamel === 2 ? '#842e22' : '#156867';
    g.fillStyle = enamelInk;
    g.fillRect(-500, -140, 1000, 280);
    g.fillStyle = brim;
    for (const y of [-120, -107, 100, 113]) g.fillRect(-500, y, 1000, 6);
    for (const sign of [-1, 1]) {
      g.save();
      g.scale(sign, 1);
      for (let i = 0; i < 4; i++) g.fill(new Path2D(`M${94 - i * 8} ${i * 30 - 61}h167l-32 16H${88 - i * 8}Z`));
      g.restore();
    }
    g.fill(new Path2D('M-84 -87L-35 -57Q0 -64 35 -57L84 -87C84 36 49 71 0 99C-49 71 -84 36 -84 -87Z'));
    g.fillStyle = enamelInk;
    g.fill(new Path2D('M-66 -49L0 -15L66 -49Q57 46 0 80Q-57 46 -66 -49Z'));
    g.fillStyle = brim;
    for (const x of [-29, 29]) {
      g.beginPath();
      g.arc(x, 1, 20, 0, Math.PI * 2);
      g.fill();
    }
    g.fill(new Path2D('M-13 25H13L0 52Z'));
    g.restore();
  }
  map.needsUpdate = true;
}
