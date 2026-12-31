import * as T from 'three';
import { Builder, canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { deck } from './aisle-fit';
import { paintWaypoint } from './waypoint';

// The first of the coach's runners is boot rubber. The outer ribs run
// into the metal scraper on the sill, the red line turns into the aisle.
let rubber: T.MeshLambertMaterial;
function press() {
  if (rubber) return rubber;
  const map = canvasTexture(704, 576, (p, width, height) => {
    const rng = new Rng(175924);
    p.fillStyle = '#131d22';
    p.fillRect(0, 0, width, height);
    p.translate(width / 2, height / 2);
    p.lineJoin = 'round';
    function band(w: number, h: number, r: number, color: string, edge?: string, wire = 2) {
      p.beginPath();
      p.roundRect(-w / 2, -h / 2, w, h, r);
      p.fillStyle = color;
      p.fill();
      if (edge) {
        p.lineWidth = wire;
        p.strokeStyle = edge;
        p.stroke();
      }
    }
    band(696, 568, 18, '#23252a', '#60615b');
    band(672, 548, 13, '#282e30', '#14191c', 6);
    band(655, 531, 9, '#283435', '#a48150', 4);
    band(643, 519, 6, '#18272a', '#513830');
    p.lineCap = 'round';
    for (let i = -17; i <= 17; i++) {
      // Broken herringbone bends away from the brass centre insert.
      const x = i * 18;
      for (let j = -4; j <= 3; j++) {
        const y = j * 64;
        const drift = (Math.abs(i) + j + 9) % 2 === 1 ? 7 : -7;
        for (const [offset, paint, weight] of [
          [1, '#10181c', 10],
          [-1, '#51605b', 10],
          [1, '#334042', 8],
        ] as const) {
          p.beginPath();
          p.moveTo(x + drift + offset, y + 5);
          p.lineTo(x - drift + offset, y + 56);
          p.lineWidth = weight;
          p.strokeStyle = paint;
          p.stroke();
        }
      }
    }
    // An enamelled, worn tread in the same two colours as the inlaid
    // line outside. The mark stays readable in either direction.
    band(499, 158, 78, '#141e22');
    band(488, 149, 74, '#563634', '#b68247', 4);
    band(472, 133, 66, '#132a2b', '#d2a665');
    for (const sign of [-1, 1]) {
      p.save();
      p.scale(sign, 1);
      for (let i = -2; i <= 2; i++) {
        const end = 222 - Math.abs(i) * 17;
        p.fillStyle = '#bb8d51';
        p.fillRect(83 - Math.abs(i) * 3, i * 12 - 1.5, end - 83, 3);
      }
      p.restore();
    }
    paintWaypoint(p, -70, -45, 140);
    const polish = p.createRadialGradient(4, 0, 36, 23, 0, 397);
    polish.addColorStop(0, 'rgba(229,196,157,.11)');
    polish.addColorStop(0.7, 'rgba(134,84,71,.04)');
    polish.addColorStop(1, 'rgba(6,8,12,.32)');
    p.fillStyle = polish;
    p.fillRect(-width / 2, -height / 2, width, height);
    // No repeated texture or noise changing from frame to frame.
    for (let i = 0; i < 4200; i++) {
      const x = rng.range(-340, 340),
        y = rng.range(-262, 262);
      p.fillStyle = rng.chance(0.67) ? 'rgba(239,219,171,.16)' : 'rgba(16,11,17,.32)';
      p.fillRect(x, y, rng.range(0.64, 2.21), rng.chance(0.055) ? rng.range(3, 13) : rng.range(0.64, 3));
    }
  });
  rubber = new T.MeshLambertMaterial({ map });
  return rubber;
}

// Fixed stanchion on the heater side of the front step. The swinging
// leaves have their own handles, which mustn't take the rider's weight.
// From the pilot's eye the full diameter, including both collars,
// falls just ahead of the quarter-light. The roof and the grip share
// the same centre, with room behind the upright for a winter glove.
export const stepRail = { x: 0.624, z: -5.138, radius: 0.019, grasp: 1.661 } as const;

function stanchion(b: Builder) {
  const { x, z, radius } = stepRail;
  const copper = '#bd8e51',
    bright = '#e1bd7a',
    bronze = '#684531',
    rubber = '#2b2321';
  const cap = 2.646;
  b.add(new T.CylinderGeometry(radius, radius, cap - deck, 18, 9), copper, [x, (cap + deck) * 0.5, z]);
  for (const [base, sign] of [
    [deck, 1],
    [cap, -1],
  ]) {
    b.cyl(0.044, 0.047, 0.018, rubber, [x, base + 0.009 * sign, z], undefined, 16);
    b.cyl(0.042, 0.042, 0.009, bright, [x, base + 0.021 * sign, z], undefined, 16);
    b.cyl(0.031, 0.031, 0.088, bronze, [x, base + 0.067 * sign, z], undefined, 16);
    for (const rise of [0.043, 0.097])
      b.cyl(0.032, 0.032, 0.007, copper, [x, base + rise * sign, z], undefined, 16);
    b.cyl(0.022, 0.022, 0.028, bright, [x, base + 0.119 * sign, z], undefined, 16);
  }
  for (const y of [1.072, 1.855]) {
    b.cyl(0.022, 0.022, 0.045, bronze, [x, y, z], undefined, 16);
    for (const d of [-1, 1]) b.cyl(0.023, 0.023, 0.006, bright, [x, y + 0.018 * d, z], undefined, 16);
  }
}

export function footboard(parent: T.Group, b: Builder, at: number) {
  stanchion(b);
  // Inboard edge clears the fare partition. The mat sits on the flat
  // part of the deck, below the moving gliders even when the bus kneels.
  const width = 1.034,
    length = 0.846,
    middle = 0.89 - length / 2;
  const plate = new T.PlaneGeometry(width, length).rotateY(Math.PI / 2).rotateZ(Math.PI / 2);
  const rug = new T.Mesh(plate, press());
  rug.name = 'Boarding mat';
  rug.position.set(middle, deck + 0.006, at);
  rug.receiveShadow = true;
  parent.add(rug);
  b.box(length + 0.009, 0.005, width + 0.009, '#17171a', [middle, deck + 0.0025, at]);
  for (const s of [-1, 1]) {
    const z = at + s * (width * 0.5 + 0.006);
    b.box(length + 0.016, 0.008, 0.014, '#3b2c22', [middle, deck + 0.004, z]);
    b.box(length + 0.012, 0.004, 0.011, '#ac8859', [middle, deck + 0.008, z]);
    for (let i = 0; i <= 5; i++)
      b.cyl(0.004, 0.005, 0.004, '#e4be82', [middle + (i - 2.5) * 0.155, deck + 0.01, z], undefined, 7);
    // Two rubbed brass clamps where the mat meets the grooved insert.
    b.box(0.019, 0.011, 0.155, '#9e784f', [0.883, deck + 0.005, at + s * 0.364]);
    for (const sign of [-1, 1])
      b.cyl(0.005, 0.006, 0.004, '#e4be82', [0.883, deck + 0.011, at + s * 0.364 + 0.055 * sign], undefined, 8);
  }
}
