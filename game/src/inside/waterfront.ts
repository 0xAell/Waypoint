import { Rng } from '../core/math';
type Pen = CanvasRenderingContext2D;
export const messages = {
  night: ['If the water reaches the bakery,', 'wait for the last upstairs light.', 'Count the chimneys twice.'],
  pier: ['A light means somebody’s in.', 'Two lights mean the kettle’s on.', 'Leave the engine running.'],
  press: ['The press sticks in cold weather.', 'Warm one ticket in your pocket.', 'Always worked for me.'],
  home: ['I’ll wait under the station clock.', 'You’ll know me by the coat.', 'It used to be blue.'],
  land: ['Gus leaves a loaf at the depot.', 'Please tell Nell to eat the crust', 'before the mice do.'],
  roam: ['A fine for every boat on board.', 'I appealed. One of the boats', 'was a hat.'],
  bridge: ['I found sand on the top step', 'and a crab in the change tray.', 'Keep the evening run.'],
};
export type Chapter = keyof typeof messages;
const navy = '#0c2939',
  tile = '#c55038',
  lamp = '#ffd278',
  chalk = '#fff0c0';

// Seven plates pulled from the same blocks. The permanent marks on the
// houses stay in register as windows light, the flood recedes and day breaks.
export function frontage(g: Pen, k: Chapter) {
  const day = ['land', 'roam', 'bridge'].includes(k),
    lit = k !== 'night',
    span = k === 'bridge' || k === 'home';
  const roofs = new Rng(1373),
    grain = new Rng(690);
  const pine = day ? '#276164' : '#19455a',
    ocean = day ? '#398489' : '#20516a',
    peak = day ? '#d38967' : '#38556c',
    mist = day ? '#efd48a' : '#587990',
    sky = day ? '#df7449' : '#173551',
    horizon = day ? '#ffd284' : '#9e8781';
  function block(d: string, fill: string, edge = '', w = 1) {
    const s = new Path2D(d);
    if (fill) {
      g.fillStyle = fill;
      g.fill(s);
    }
    if (edge) {
      g.lineWidth = w;
      g.strokeStyle = edge;
      g.stroke(s);
    }
  }
  function box(x: number, y: number, w: number, h: number, color: string) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function sun(x: number, y: number, r: number, color: string) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }
  function local(x: number, y: number, s: number, draw: () => void) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    draw();
    g.restore();
  }
  function seaPlane(phase: number) {
    return k === 'night' ? 263 + phase : k === 'pier' ? 276 + phase : k === 'press' ? 285 + phase : 294 + phase;
  }
  const tide = seaPlane(0);
  const x = day ? 390 : 170,
    y = day ? 156 : 107;
  g.save();
  g.beginPath();
  g.rect(0, 0, 700, 434);
  g.clip();
  g.lineJoin = g.lineCap = 'round';
  box(0, 0, 700, 434, sky);
  for (let b = 0; b < 4; b++) {
    const h = [55, 106, 143, 197][b];
    box(
      0,
      h,
      700,
      269 - h,
      [day ? '#f28d54' : '#234462', day ? '#f9a665' : '#386080', day ? '#ffc372' : mist, horizon][b],
    );
    for (let d = 0; d < 20; d++)
      box(
        grain.range(-20, 688),
        h + grain.range(-5, 5),
        grain.range(2, 57),
        grain.range(1, 3),
        day ? '#ec935e66' : '#24455a69',
      );
  }
  if (!day) {
    for (let j = 0; j < 68; j++) sun(grain.range(1, 698), grain.range(1, 133), grain.range(0.39, 1.96), chalk);
    for (const [a, b, s] of [
      [94, 71, 1.07],
      [622, 43, 0.85],
      [329, 134, 0.76],
      [423, 22, 0.71],
      [236, 32, 0.52],
      [303, 90, 0.29],
    ])
      local(a, b, s, () => block('M0-10L1.5-2L8 0L1.5 2L0 10L-2 2L-8 0L-2-2Z', lamp));
  }
  sun(x, y, day ? 79 : 62, '#f8c97133');
  sun(x, y, day ? 71 : 54, day ? chalk : '#ffdc93');
  for (let i = 0; i < 5; i++) {
    const yy = y + (i + 2) * 6;
    box(x - 77 + grain.range(0, 46), yy, grain.range(58, 109), grain.range(1.1, 3), day ? '#feb46599' : '#efa56776');
  }
  function cloud(a: number, b: number, s: number) {
    local(a, b, s, () => {
      block('M-64 2Q-61-4-46-5Q-35-22-22-16Q-2-48 22-22Q36-24 45-11Q63-16 72-4L89 2Z', day ? '#ffd891' : '#7894a2');
      block('M-25-3Q-20-11-4-10Q3-19 13-14Q32-18 40-5L69 2H-58Z', day ? '#f9b672' : '#4a7185');
      box(-84, 5, 179, 2, day ? '#ffd78c' : '#88a3a8');
      box(-52, 10, 72, 2, day ? '#ffd78c' : '#88a3a8');
    });
  }
  cloud(35, 89, 0.56);
  cloud(284, 104, 0.65);
  cloud(504, 71, 0.88);
  cloud(675, 120, 0.7);
  block('M0 156L64 132L120 151L205 188L273 144L298 148L362 163L470 122L556 174L653 141L700 150V284H0Z', peak);
  block('M0 183L57 163L130 176L217 211L318 171L364 187L401 184L456 169L487 165L555 190L662 160L700 170V286H0Z', ocean);
  for (let i = 0; i < 53; i++) {
    const a = grain.range(-8, 714),
      b = 198 + 16 * Math.sin(a * 0.024);
    box(a, b, grain.range(9, 20), 74, pine);
  }
  if (lit) block('M592 97L-1 132V194L593 102Z', day ? '#fff2ba55' : '#ffdf9743');
  // The long roof of Central with its clock just above the harbour.
  local(343, 214, 0.97, () => {
    block('M-55 71V-21L-38-33H38L55-21V71Z', navy);
    block('M-57-21H57V54H-57Z', pine);
    for (let i = -4; i <= 4; i++) box(i * 12 - 4, -14, 7, 18, lit ? lamp : sky);
    block('M-24 48V-53H24V48Z', navy);
    block('M-29-48L0-89L29-48Z', navy);
    block('M0-85L-24-50H-10Z', tile);
    box(-1, -101, 2, 21, navy);
    box(1, -99, 16, 7, tile);
    box(-18, -45, 36, 40, lit ? (day ? chalk : '#d68950') : pine);
    box(-4, -1, 8, 23, lit ? lamp : sky);
    for (const b of [-50, -7]) box(-25, b, 50, 3, navy);
    sun(0, -26, 15, navy);
    sun(0, -26, 11.8, chalk);
    block('M0-34V-26L6-25M-8-26h1M0-17v-1', '', navy, 2.1);
  });
  function home(a: number, b: number, s: number, i: number) {
    local(a, b, s, () => {
      const wall = roofs.pick([
          pine,
          day ? '#edba76' : '#a35c43',
          day ? '#b4523b' : '#1d5962',
          day ? '#e19453' : '#4c8181',
        ]),
        face = i === 1 || i === 4 ? tile : wall;
      const h = roofs.int(24, 36);
      box(-25, -h + 4, 9, h, navy);
      box(-27, -h, 13, 5, navy);
      block(`M-36 1L-1 -${h}L35 1H29V100H-32V1Z`, navy);
      block(`M-31 2L0 -${h - 4}L30 2V98H-31Z`, face);
      block(`M-39 2L0 -${h + 3}L38 2M-32 4H32`, '', navy, 4);
      for (const x of [-21, -4, 13]) {
        for (const y of [13, 38, 63]) {
          box(x - 2, y - 2, 13, 20, navy);
          const bright = roofs.next();
          const flame =
            (i === 1 && y === 13 && x === -4) || bright < (day ? 0.22 : k === 'press' ? 0.9 : lit ? 0.613 : 0.12);
          if (flame) box(x, y, 9, 15, bright < 0.36 ? lamp : chalk);
          box(x, y + 4, 9, 1.4, navy);
          box(x + 3.75, y, 1.45, 15, navy);
          box(x - 3, y + 16, 14, 2, navy);
        }
      }
      sun(-1, -10, 4.2, navy);
      if (lit) sun(-1, -10, 2.4, lamp);
      box(-33, 32, 66, 1.9, navy);
    });
  }
  for (const [i, a] of [-5, 44, 95, 140, 181, 230, 273, 408, 456, 497, 539, 655, 695].entries())
    home(a, roofs.range(197, 230), roofs.range(0.71, 0.958), i);
  block('M-5 268L236 259H465L564 273H700V310H-1Z', navy);
  // The quay lamp, its spiral paint and handrail.
  local(590, 103, 1, () => {
    block('M-46 183L-27 7H26L41 183Z', chalk, navy, 4);
    for (let j = 0; j < 3; j++) {
      const y = j * 48 + 22,
        a = 29 + j * 5;
      block(`M-${a} ${y + 16}L${a - 2} ${y}L${a} ${y + 20}L-${a + 2} ${y + 39}Z`, tile);
    }
    block('M5 9L25 12L39 180H5Z', '#17324257');
    for (const b of [69, 119, 167]) box(-9, b - 18, 8, 12, navy);
    box(-35, 2, 69, 11, navy);
    box(-20, -24, 41, 28, navy);
    box(-16, -21, 32, 23, lit ? lamp : mist);
    sun(0, -9, 7, lit ? chalk : pine);
    block('M-27-24L0-46L27-24Z', tile, navy, 3);
    block('M0-57V-44M-9-20V1M10-20V1M-32 0V-8H32V1M-25-8V1M26-8V1', '', navy, 2.4);
    sun(0, -55, 3.6, navy);
  });
  block('M482 303L495 271L537 258L552 261L586 247L646 259L674 250L708 258V323Z', navy);
  for (let d = 0; d < 70; d++) {
    const x = grain.range(8, 691),
      y = x < 473 ? grain.range(272, 294) : grain.range(276, 308);
    box(x, y, grain.range(5, 15), grain.range(1, 4), '#53726c99');
  }
  box(0, tide, 700, 446 - tide, ocean);
  box(0, tide, 700, 4, navy);
  for (let i = 0; i < 5; i++) {
    box(0, tide + i * 31, 700, 3 + i * 1.4, pine);
  }
  for (let i = 0; i < 366; i++) {
    const a = grain.range(-15, 700),
      b = grain.range(tide + 3, 435),
      r = grain.range(5, 33);
    const glint = Math.abs(a - x - grain.range(-36, 36)) < 30 || (lit && Math.abs(a - 578) < 17);
    box(
      a,
      b,
      r,
      grain.range(1.3, 4.3),
      glint ? (i % 2 ? lamp : chalk) : grain.pick([pine, '#d2e19d57', '#75a9a8', navy + '76']),
    );
  }
  for (let i = 0; i < 33; i++) {
    const a = grain.pick([30, 173, 257, 333, 402, 575]),
      b = grain.range(tide + 6, tide + 47);
    box(a + grain.range(-7, 8), b, grain.range(2, 18), grain.range(2, 4), lit ? '#dda158' : '#98ada1');
  }
  if (span) {
    const arc = 'M-12 309Q225 198 478 297';
    block(arc, '', navy, 14);
    block(arc, '', lamp, 2.3);
    for (let i = 0; i < 7; i++) {
      const u = i / 6,
        a = u * 456 + 3,
        b = 304 - 209 * u * (1 - u) - u * 13;
      box(a, b, 10, 324 - b, navy);
      box(a - 5, 321, 20, 4, navy);
      box(a, b - 23, 2, 20, navy);
      sun(a + 1, b - 23, 3, lit ? lamp : chalk);
    }
    local(211, 246, 1.12, () => {
      block('M-35-2V-22Q-35-28-27-28H28Q35-28 35-23V-2Z', tile, navy, 1.9);
      for (let i = 0; i < 6; i++) box(-31 + i * 11, -23, 8, 12, lamp);
      for (const x of [-23, 23]) {
        sun(x, 0, 5, navy);
        sun(x, 0, 2, chalk);
      }
      box(-35, -8, 71, 2, chalk);
    });
  }
  function boat(a: number, b: number, s: number, fold = false) {
    local(a, b, s, () => {
      block('M-47 2H53L38 20H-32Z', fold ? tile : navy);
      block('M-44 6H47', '', lamp, 3);
      box(-36, 22, 84, 2, navy);
      box(-13, 27, 41, 2, navy);
      block('M-5-68L-38-5H-5ZM2-49Q18-45 35-4H2Z', fold ? chalk : lamp, navy, 1.8);
      block('M3-42L13-37L26-19L4-25Z', tile);
      block('M-2-77V4M-13-2H42M-41 2L-3-52L48 0', '', navy, 1.6);
      block('M-1-75L22-71L-1-64Z', tile);
    });
  }
  if (k === 'roam')
    for (const [a, b, s] of [
      [75, 341, 0.58],
      [413, 307, 0.49],
      [486, 363, 0.73],
      [657, 331, 0.47],
    ])
      boat(a, b, s);
  boat(span ? 379 : 436, span ? 345 : 324, 0.84, true);
  boat(178, k === 'night' ? 356 : 369, 1.29);
  // Little gulls aloft in different weather.
  for (const [a, b, s] of [
    [293, 47, 0.87],
    [264, 53, 0.43],
    [279, 64, 0.54],
    [475, 120, 0.73],
  ])
    local(a, b, s, () => block('M-13-6Q-5-6 0 0Q2-8 13-9Q3-7 0 4Q-4-3-13-6Z', navy));
  block('M0 388L87 414L143 434H0ZM491 434L578 397L706 367V434Z', navy);
  for (const [a, b] of [
    [9, 361],
    [79, 388],
    [533, 392],
    [616, 366],
    [672, 346],
  ]) {
    box(a, b, 19, 80, navy);
    box(a, b, 19, 4, day ? lamp : '#6ba4a0');
    box(a + 3, b + 6, 3, 21, pine);
  }
  block('M535 401Q567 414 624 373Q648 379 692 348M0 367Q31 396 89 397', '', navy, 4);
  if (k === 'bridge')
    local(596, 406, 1.1, () => {
      block('M-14 0L-21-10L-16-10L-18-16M14 0L21-10L16-10L18-16M-16 7L0 0L16 7', '', tile, 4);
      sun(0, 0, 10, tile);
      sun(6, -8, 3.3, chalk);
      sun(-6, -8, 3.3, chalk);
    });
  // Grain here lives on the picture itself, even under the fold.
  for (let i = 0; i < 2300; i++)
    box(
      grain.range(0, 700),
      grain.range(0, 434),
      grain.range(0.5, 4.9),
      grain.range(0.3, 1.4),
      i % 2 ? '#ffebbb2b' : '#15252422',
    );
  g.restore();
}
