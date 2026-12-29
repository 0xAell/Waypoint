import { Rng } from '../core/math';

type Pen = CanvasRenderingContext2D;
const navy = '#172e3c',
  milk = '#ffe9ba',
  gold = '#f6b859',
  red = '#b64b32',
  nut = '#793424';

function chisel(g: Pen) {
  const cut = (d: string, ink: string) => {
    g.fillStyle = ink;
    g.fill(new Path2D(d));
  };
  const stroke = (d: string, ink: string, width = 2) => {
    g.lineWidth = width;
    g.strokeStyle = ink;
    g.stroke(new Path2D(d));
  };
  const dot = (x: number, y: number, r: number, ink: string, h = r, angle = 0) => {
    g.fillStyle = ink;
    g.beginPath();
    g.ellipse(x, y, r, h, angle, 0, Math.PI * 2);
    g.fill();
  };
  const box = (x: number, y: number, w: number, h: number, ink: string) => {
    g.fillStyle = ink;
    g.fillRect(x, y, w, h);
  };
  return { cut, stroke, dot, box };
}

/** Keep the tail rings, white bib and paws legible at book scale. */
export function ginger(g: Pen, x: number, y: number, scale: number, day: boolean) {
  const { dot, cut, stroke } = chisel(g);
  const amber = day ? '#eb8a37' : '#102736';
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.lineCap = 'round';
  const bend = 'M-10 0C-53 7-91-10-80-40Q-73-59-61-44';
  stroke(bend, amber, 13);
  if (day) {
    g.setLineDash([7, 13]);
    stroke(bend, nut, 13);
    g.setLineDash([]);
    stroke('M-80-39Q-73-59-61-44', milk, 13);
  }
  cut('M-16-72Q-8-84 13-77C36-73 21-29 33-9L38-1H-36C-51-16-35-47-16-72', amber);
  if (day) {
    cut('M-40-15Q-42-39-21-42L-11-41Q-36-34-32-12M-31-53l6-10q16 2 16 12l-13-5-7 6M-38-46l4-6q15 1 18 5z', nut);
    cut('M-4-62Q13-70 22-62L25-27Q12-8-4-62', milk);
    stroke('M-36-23Q-19-43-9-17l-3 9 12 2M15-30l2 22', nut, 2.5);
    for (const xx of [-8, 13, 31]) dot(xx, -4, 9, milk, 5);
  }
  cut('M-24-100L-29-128L-8-116Q4-119 19-115L38-130L35-100Q45-73 15-65C-16-60-37-76-24-100', amber);
  if (day) {
    cut('M-23-120l4 14 9-6zm44 8 10 5 3-16z', nut);
    cut(
      'M-13-115l10 15-2-17 6 1 5 17 4-18 7 1-5 17 14-12Q7-127-13-115M-26-86l10 2-6 4 7 3-7 1M36-87l-8 2 5 4-7 3 6 1',
      nut,
    );
    dot(7, -78, 14, milk, 12);
    stroke('M-13-91q5 5 10 0m19 0q5 5 10 0M7-81v3m-6 1q3 3 6-2 3 5 6 2', navy, 2.7);
    cut('M2-83q5-3 10 0l-5 5z', nut);
    stroke('M-6-82l-32-3m32 7-27 4m52-7 26-6m-27 9 24 1', milk, 1.7);
  } else {
    dot(-7, -89, 3, gold, 4);
    dot(20, -89, 3, gold, 4);
  }
  g.restore();
}

function street(g: Pen, day: boolean) {
  const { cut, stroke, dot, box } = chisel(g);
  // The long sea wall, the headland and the lighthouse set this lane
  // only a few houses back from the water.
  cut('M28 237l62-40 40 18 84-24 48 34 32-12v96H28Z', day ? '#ce7460' : '#315674');
  cut('M43 237l44-17 65 22 32-8 84-6 49-8v73H32Z', day ? '#91464a' : '#294355');
  box(29, 241, 298, 62, day ? '#7fa3a3' : '#206177');
  const r = new Rng(117);
  for (let i = 0; i < 50; i++)
    box(r.range(35, 259), r.range(242, 281), r.range(2, 21), r.range(0.6, 2), r.chance(0.36) ? milk : navy);
  cut('M128 222l3-41h8l5 42-16-1', milk);
  cut('M132 181h6l3 5v5l-12-5zm-2 18 11 4 1 8-12-6z', red);
  box(128, 174, 14, 8, navy);
  box(130, 175, 10, 4, gold);
  box(126, 181, 18, 2, navy);
  cut('M125 174l10-9 10 9z', navy);
  if (!day) cut('M128 177l-78-13v27z', '#ffe3a244');
  for (const [x, y, k] of [
    [37, 259, 0.92],
    [80, 286, 0.73],
    [204, 259, 0.63],
    [245, 241, 0.87],
    [273, 265, 1],
  ]) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    const fire = r.chance(0.5) ? '#813c3b' : '#b95839';
    const wall = day ? (r.chance(0.6) ? '#ffcb8a' : '#c98658') : '#346073';
    cut('M-6 117V7L25-21L57 3V117Z', wall);
    box(50, 0, 29, 117, day ? '#9b5044' : '#25394b');
    box(10, -28, 7, 29, day ? '#90413a' : navy);
    box(8, -28, 11, 3, navy);
    cut('M-11 9L25-25H62L87 6H55L25-18L-4 10Z', day ? fire : navy);
    stroke('M-8 9L25-25H62M25-25l32 31H85', day ? milk : '#89bad1', 2);
    for (let i = 0; i < 4; i++) {
      const xx = 6 + (i % 2) * 21,
        yy = 12 + 31 * Math.floor(i / 2);
      box(xx, yy, 11, 19, navy);
      const color = !day && r.chance(0.74) ? gold : day && r.chance(0.56) ? milk : '#376179';
      box(xx + 1, yy + 1, 4, 14, color);
      box(xx + 7, yy + 1, 3, 14, color);
      box(xx - 2, yy + 19, 15, 2, day ? milk : '#7ca0a2');
      box(xx, yy + 7, 11, 2, navy);
    }
    box(18, 76, 16, 32, day ? red : navy);
    g.restore();
  }
  cut('M32 355l247-20 47 50H32Z', day ? '#db8b52' : '#225065');
  stroke('M51 358L302 339M141 360l66-6m-51 8 32-3', day ? milk : '#e9ba78', 2);
  for (let i = 0; i < 15; i++) {
    const x = 52 + 15 * i,
      y = 362 - i;
    box(x, y - 17, 3, 22, navy);
    dot(x + 1.5, y - 19, 2.4, navy);
  }
  stroke('M42 351l241-16', navy, 3);
}

function nine(g: Pen, day: boolean) {
  const { box, stroke, cut, dot } = chisel(g);
  cut('M273 102l45-23 153 30v264H273Z', day ? '#b75d40' : '#18394b');
  for (let i = 0; i < 16; i++) {
    const x = 276 + (i % 2) * 8,
      y = 105 + i * 17;
    box(x, y, 18, 6, day ? '#863835' : '#346171');
    box(421 + (i % 3) * 8, y, 14, 7, day ? '#94413c' : '#25475b');
  }
  box(269, 103, 11, 266, navy);
  box(271, 93, 3, 270, day ? gold : '#6a9da1');
  cut('M253 153l108-73 119 69v11L359 105l-95 62z', navy);
  cut('M273 145l89-52 96 56-2 7-95-53-92 54z', day ? milk : '#b87549');
  cut('M297 368V228C297 124 435 124 435 228V368Z', navy);
  stroke('M304 363V225C304 132 428 132 428 225V363', day ? '#F9BE75' : '#b68858', 6);
  cut('M312 215C316 146 414 146 420 215Z', day ? milk : '#f8a04a');
  for (const x of [321, 341, 366, 391, 411]) stroke(`M366 216L${x} 162`, navy, 4);
  // A brass knob and letter slot below a five pane fanlight.
  box(313, 221, 106, 148, day ? milk : red);
  if (day) {
    cut('M326 355V276Q326 259 345 259H380V360Z', '#f3ab55');
    cut('M314 222l52 9v112l-52 25z', nut);
    stroke('M323 234l34 4v101l-34 16z', '#b65833', 3);
    box(351, 287, 4, 9, gold);
    dot(355, 290, 4, milk);
    cut('M372 345h41l11 26h-87z', gold);
    box(402, 232, 7, 122, '#cc6940');
  } else {
    box(322, 230, 88, 128, nut);
    box(327, 235, 78, 118, '#a83a26');
    box(339, 289, 55, 8, '#4d2020');
    box(338, 286, 57, 5, gold);
    stroke('M334 306h27v39h-27zM370 306h27v39h-27z', '#cd6231', 2);
    dot(407, 279, 4, gold);
    dot(405, 277, 1.6, milk);
  }
  g.save();
  g.font = 'bold ' + (day ? 25 : 36) + 'px Georgia,serif';
  g.textAlign = 'center';
  g.fillStyle = milk;
  g.fillText('9', day ? 340 : 366, day ? 270 : 272);
  g.restore();
  box(294, 366, 155, 14, day ? nut : '#090f1f');
  box(292, 365, 160, 5, day ? milk : '#de8c57');
  box(275, 381, 191, 18, day ? '#79392b' : '#132635');
  box(274, 381, 194, 6, day ? milk : '#c6734c');
  box(256, 399, 215, 20, day ? '#6b4137' : '#0b2133');
  box(254, 399, 222, 6, day ? milk : '#c98251');
  if (day) cut('M361 358l57 1L291 449l-157-7z', '#ffdc9990');
  // Porch lamp suspended from a crook. The lamp lights only the pavement.
  stroke('M291 171q-34-19-35 10v16m5-22 23-16', navy, 6);
  cut('M236 204l20-14 18 14-4 32h-28z', navy);
  box(244, 207, 22, 23, day ? '#8e7761' : '#ffcb65');
  box(247, 208, 7, 18, day ? '#d19c73' : milk);
  box(256, 207, 3, 23, navy);
  dot(256, 237, 4, navy);
  if (!day) {
    const grad = g.createRadialGradient(256, 218, 1, 256, 218, 66);
    grad.addColorStop(0, '#fff9b894');
    grad.addColorStop(1, '#ffad3900');
    g.fillStyle = grad;
    g.fillRect(185, 148, 141, 140);
  }
  // Nasturtiums climb the wall.
  const r = new Rng(153);
  for (const [x, y] of [
    [288, 349],
    [434, 327],
    [411, 162],
    [285, 169],
  ]) {
    for (let i = 0; i < 26; i++) {
      dot(
        x + r.range(-15, 16),
        y + r.range(-36, 24),
        r.range(2, 8),
        r.chance(0.5) ? '#245452' : day ? '#739559' : '#4d7771',
        r.range(2, 10),
        r.range(0, 3),
      );
    }
    for (let i = 0; i < 7; i++) {
      const xx = x + r.range(-16, 14),
        yy = y + r.range(-21, 21);
      dot(xx, yy, 5, red);
      dot(xx, yy, 2, gold);
    }
  }
}

/** Two blocks struck from one drawing. Ink traps and worn grain stay
 * registered as the light changes. The cat is already there on page 13. */
export function plate(g: Pen, day: boolean) {
  g.save();
  const { cut, dot, box, stroke } = chisel(g),
    r = new Rng(159);
  const frame = new Path2D();
  frame.roundRect(46, 67, 420, 400, [194, 194, 8, 8]);
  g.strokeStyle = '#91452a';
  g.lineWidth = 10;
  g.stroke(frame);
  g.strokeStyle = milk;
  g.lineWidth = 6;
  g.stroke(frame);
  g.clip(frame);
  const horizon = g.createLinearGradient(0, 76, 0, 284);
  horizon.addColorStop(0, day ? '#ec8050' : '#10223b');
  horizon.addColorStop(0.72, day ? '#ffdc8c' : '#315875');
  horizon.addColorStop(1, day ? milk : '#d89871');
  g.fillStyle = horizon;
  g.fillRect(28, 35, 452, 445);
  if (!day) for (let i = 0; i < 48; i++) dot(r.range(47, 286), r.range(78, 232), r.range(0.8, 2), milk);
  dot(191, 161, 37, milk);
  if (!day) {
    dot(181, 136, 4, '#f3d8a7');
    dot(202, 142, 9, '#f3d8a7');
    dot(176, 157, 8, '#f3d8a7');
    stroke('M144 135l12 1m-17 14 9 1M161 120l4 4M223 118l-4 6m15 6-7 5', gold, 1.8);
  }
  for (const [x, y, v] of [
    [88, 162, 0.53],
    [178, 188, 0.8],
    [220, 108, 0.56],
  ]) {
    g.save();
    g.translate(x, y);
    g.scale(v, v);
    cut('M-51 0q12-8 25-6 5-11 13-9 22-24 41 1 16-4 18 9L75 0Z', day ? '#fff6cfbd' : '#90bec785');
    box(-14, 5, 80, 2, day ? milk : '#b6d6df');
    g.restore();
  }
  if (day)
    for (const [x, y] of [
      [144, 145],
      [192, 165],
      [161, 132],
      [235, 146],
    ])
      stroke(`M${x} ${y}q12-1 13 4 3-8 12-8`, navy, 2.3);
  street(g, day);
  box(40, 363, 427, 120, day ? '#df9760' : '#244659');
  for (let i = 0; i < 90; i++)
    box(r.range(26, 439), r.range(364, 477), r.range(4, 42), r.range(1, 4), i % 2 ? '#07213344' : '#ffd29450');
  nine(g, day);
  dot(301, 431, 54, '#13283078', 10);
  dot(308, 420, 48, '#a1b0a0', 12);
  dot(308, 417, 48, milk, 12);
  dot(308, 417, 37, day ? '#6c9a9d' : '#3e768d', 7);
  dot(307, 419, 31, day ? '#f7da98' : '#8eb7bd', 5);
  dot(313, 418, 16, milk, 2.5);
  dot(day ? 167 : 90, day ? 426 : 376, day ? 83 : 37, '#071a3277', day ? 12 : 6);
  ginger(g, day ? 193 : 104, day ? 425 : 375, day ? 1.14 : 0.496, day);
  // Scatter short flecks rather than RGB noise. There is no moving grain.
  for (let i = 0; i < 3660; i++)
    box(r.range(45, 466), r.range(66, 470), r.range(0.36, 3.37), r.range(0.33, 1.7), i % 2 ? '#ffde9b27' : '#23171822');
  g.restore();
}
