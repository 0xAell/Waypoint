import './windowPost.css';

/** A pair of apartment-window woodcuts on the conductor's ticket stock.
 * Both use the same four plates, with a second ink for wet and winter runs.
 * Pure markup, so a render here never starts the engine or consumes a draw. */
export function woodcut(park: boolean, weather: number) {
  const frost = weather === 3,
    dark = weather === 2;
  const [ink, stone, trees, sky, light, paint] = [
    ['#103e49', '#619da0', '#9aaf64', '#ffd67f', '#fff2c4', '#c25d3a'],
    ['#132f49', '#4e7088', '#3c737d', '#dfa585', '#ffe39d', '#c76440'],
    ['#12263f', '#344c69', '#205267', '#26516b', '#ffe0a0', '#ae6044'],
    ['#183f51', '#76a4b0', '#3c7782', '#b7d7de', '#fbf1d7', '#d04d31'],
  ][weather];
  const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const box = (x: number, y: number, w: number, h: number, fill = ink) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
  const shape = (path: string, color = ink) => `<path fill="${color}" d="${path}"/>`;
  const ball = (x: number, y: number, r: number, c = light) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const block = (x: number, y: number, n: number, lit = stone) =>
    box(x, y, n * 10 + 7, 152, lit) +
    box(x - 2, y - 2, 11 + n * 10, 4) +
    box(x + 3, y - 7, n * 4, 5) +
    repeat(9, (f) =>
      repeat(n, (j) =>
        box(x + 5 + j * 10, y + 6 + f * 13, 5, 8, (f * 5 + j * 32 + x) % 7 < (dark ? 4 : 1) ? light : ink),
      ),
    );
  const skyline = repeat(16, (i) => {
    const x = i * 24 - 9,
      h = 26 + ((i * 17) % 36) + (i === 6 ? 19 : 0);
    return box(x, 112 - h, 28, h, stone) + box(x + 3, 106 - h, 13, 6, stone) + box(x + 6, 97 - h, 1, 14, stone);
  });
  const elm = (x: number, y: number, scale: number, front = false) => {
    const boughs = (color: string) =>
      ball(0, -57, 27, color) +
      ball(-19, -46, 17, color) +
      ball(16, -38, 20, color) +
      ball(29, -50, 10, color) +
      ball(-13, -63, 16, color);
    return `<g transform="translate(${x},${y}) scale(${scale})">
      ${!frost ? boughs(front ? ink : trees) : ''}
      ${!frost && !front ? shape('M-36-45Q-33-60-28-58Q-30-78-13-77Q0-92 15-78Q-6-82-8-65Q-15-71-21-53Q-31-55-36-45', light) : ''}
      ${shape('M-4 1L-2-29L-20-52L-21-66L-18-52L-11-45L-9-53L-10-42L-3-36L-2-53L-11-68L-2-57L0-79L2-48L18-68L13-59L22-61L11-56L2-41L3-28L20-43L23-54L22-44L34-48L20-40L2-21L5 1', front && !frost ? stone : ink)}
    </g>`;
  };
  const cab = `<g transform="translate(102 143)">${shape('M0 0L5-11L14-12L23-24H56L70-13L88-10L91 1H0Z', dark ? paint : '#e4a041')}
     ${shape('M21-13L27-21H39V-13ZM43-13V-21H54L64-13Z') + box(33, -27, 14, 3, ink) + box(36, -26, 8, 2, light) + box(84, -8, 7, 4, light) + ball(21, 0, 7, ink) + ball(21, 0, 3, stone) + ball(71, 0, 7, ink) + ball(71, 0, 3, stone)}</g>`;
  // Pilasters around the park wall, storefronts opposite. Bus window rails
  // are outside the image whenever the player chooses the full screen.
  const wall =
    repeat(34, (i) => box(i * 11, 126, 2, 16)) +
    box(0, 126, 360, 1.7) +
    box(0, 132, 360, 1.7) +
    box(0, 139, 360, 7) +
    repeat(
      6,
      (i) =>
        box(i * 70 + 14, 120, 8, 26) +
        box(i * 70 + 12, 118, 12, 3, frost ? light : ink) +
        ball(i * 70 + 18, 114, 4, ink),
    );
  const detail = park
    ? box(0, 105, 360, 55, frost ? light : trees) +
      repeat(11, (i) => elm(i * 35, 110 + ((i * 2) % 7), 0.56 + (i % 3) / 10)) +
      shape('M53 139L188 114Q133 128 344 117L360 149Z', stone) +
      shape('M122 133Q139 97 197 102Q255 103 269 133H240Q181 89 143 133Z') +
      elm(29, 141, 1.74) +
      elm(285, 142, 1.59) +
      elm(0, 150, 1.65, true) +
      elm(360, 146, 1.8, true) +
      wall
    : block(-4, 61, 6, paint) +
      block(69, 35, 4) +
      block(122, 72, 8) +
      block(220, 19, 5, paint) +
      block(286, 45, 8) +
      box(0, 97, 360, 40) +
      repeat(
        14,
        (i) =>
          box(i * 26, 101, 20, 27, i % 4 === 0 || dark ? light : stone) +
          box(i * 26, 107, 20, 2) +
          box(i * 26 + 11, 102, 2, 27),
      ) +
      box(117, 88, 99, 11, paint) +
      shape('M124 88H212L219 104H119Z', paint) +
      repeat(5, (i) => box(126 + i * 18, 88, 6, 16, light)) +
      box(0, 130, 360, 5, stone) +
      box(0, 135, 360, 21, weather === 1 ? stone : ink) +
      elm(65, 132, 1.16) +
      elm(275, 133, 0.81) +
      cab;
  const air =
    weather === 1
      ? repeat(135, (i) => shape(`M${(i * 89) % 361} ${(i * 91) % 151}l-3.4 11h.85l3.4-11z`, stone))
      : frost
        ? repeat(93, (i) => ball((i * 311) % 359, (i * 101) % 148, 0.6 + (i % 3) * 0.53))
        : dark
          ? repeat(30, (i) => ball((i * 93) % 360, (i * 31) % 51, 0.88))
          : shape('M153 50q6-7 12-3q14-15 22 0l21 3M84 32q11-10 19-3q9-2 13 3Z', light);
  return `<svg viewBox="0 0 360 160" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    ${box(0, 0, 360, 160, sky) + ball(park ? 221 : 149, 43, 24) + (dark ? ball(park ? 234 : 161, 35, 20, sky) : '') + skyline + detail + air + box(0, 149, 360, 11, ink)}
    ${box(park ? 106 : 298, 70, 3, 79) + shape(`M${park ? 100 : 292} 54h15l-3 17h-9z`) + ball(park ? 107 : 299, 61, 5) + ball(park ? 107 : 299, 52, 2, ink)}
    ${shape('M0 0H360V160H0ZM8 138Q8 147 19 147H341Q352 147 352 138V31Q352 8 329 8H31Q8 8 8 31Z')}
    ${box(8, 151, 344, 1.5, stone) + box(121, 151, 118, 4, stone) + box(132, 151, 96, 1.5, light)}
  </svg>`;
}
