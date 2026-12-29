// Line engravings printed on the corner of each passenger's slip.
// No external artwork or fonts. Keep the ink area inside the aperture.
type Art = (d: string, fill?: string, width?: number) => string;
const ink = '#183e41',
  gold = '#e9a437',
  cream = '#ffedc5',
  red = '#be533e',
  blue = '#649894';
const cut: Art = (d, fill = 'none', width = 2.6) =>
  `<path d="${d}" fill="${fill}" stroke="${ink}" stroke-width="${width}"/>`;
const disc = (cx: number, cy: number, r: number, c = ink, w = 1.7) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" stroke="${ink}" stroke-width="${w}"/>`;
const fold = (x: number, y: number, angle: number, d: string) =>
  `<g transform="translate(${x},${y}) rotate(${angle})">${d}</g>`;
const series = (n: number, make: (i: number) => string) => Array.from({ length: n }, (_, i) => make(i)).join('');
function pins() {
  return (
    series(6, (i) => fold(49, 61, (i - 2.6) * 19, cut('M0 0V-39') + disc(0, -39, 3.6, i % 3 === 1 ? gold : cream))) +
    cut('M14 67C14 45 27 42 49 46C73 40 85 53 85 65C84 84 68 85 50 82C28 86 14 81 14 67Z', red) +
    cut('M50 46Q28 60 44 83M53 46Q70 60 56 83M36 45Q12 62 29 83M67 45Q90 62 69 82', 'none', 1.6) +
    cut('M50 45l-8 -6l8 2l4 -6v7l9 -1l-7 6l-12 6Z', blue, 1.8)
  );
}
function tape() {
  const spool = (x: number) =>
    disc(x, 50, 10, cream) + series(6, (i) => fold(x, 50, 60 * i, cut('M0 -6V-10'))) + disc(x, 50, 2.5);
  return fold(
    50,
    50,
    -12,
    fold(
      -50,
      -50,
      0,
      cut('M13 22H87Q91 22 91 26V74Q91 78 87 78H13Q9 78 9 74V26Q9 22 13 22Z', red) +
        cut('M14 28H86V64H14Z', cream) +
        cut('M18 33H55M66 33H82', 'none', 2) +
        cut('M28 39H72A11 11 0 0 1 72 61H28A11 11 0 0 1 28 39Z', blue) +
        spool(28) +
        spool(72) +
        cut('M20 78L24 68H76L80 78Z', gold, 2) +
        cut('M43 46h14v8H43Z', ink, 1) +
        disc(30, 73, 1.2) +
        disc(70, 73, 1.2),
    ),
  );
}
function china() {
  return (
    series(5, (i) =>
      fold(
        0,
        77 - i * 9,
        0,
        cut('M12 -10H88Q82 4 66 4H34Q18 4 12 -10Z', i % 2 ? blue : cream, 2) + cut('M22 -4H78', 'none', 1.2),
      ),
    ) +
    cut('M15 31C14 16 87 16 85 31C84 43 14 43 15 31Z', cream, 2) +
    cut('M25 31Q51 22 74 31Q50 38 25 31Z', gold, 1.7) +
    series(4, (i) => disc(41 + i * 6, 30, 1.1))
  );
}
function shoes() {
  const shoe =
    cut('M-30 1C-30 -10 -9 -4 -4 -16L5 -16L16 -10Q26 -13 30 -18L33 -3V5H-30Z', ink) +
    cut('M-30 5H34V9H17L16 5H2L-4 9H-30Z', gold, 1.8) +
    cut('M-18 -5L-6 -12L0 -19L12 -13L3 5H-11Z', cream, 1.8) +
    cut('M-5 -12l7 4M-8 -8l7 5M-12 -4l7 5', 'none', 1.6);
  return fold(47, 38, -15, shoe) + fold(54, 70, 4, shoe);
}
function drawing() {
  return fold(
    48,
    51,
    -11,
    cut('M20 16H75V85H20Z', red) +
      cut('M17 13H72V82H17Z', cream) +
      series(6, (i) => cut(`M${23 + 8 * i} 17v-9`, 'none', 3)) +
      cut('M18 71L71 61L44 48Z', blue, 1.6) +
      cut(
        'M19 53L25 50V38L30 37V50L39 47V26H42V22H45V29H48V46H54V36L59 34V49L71 44M25 65L62 58M23 76L50 72',
        'none',
        1.6,
      ) +
      fold(80, 51, 23, cut('M-4 -30H4V23L0 32L-4 23Z', gold, 1.9) + cut('M-4 -21H4M-4 22H4M0 21V-19', 'none', 1.4)),
  );
}
function map() {
  return (
    cut('M13 25L38 17L61 26L87 17V74L61 83L38 75L13 83Z', cream) +
    cut('M38 17V74L61 83V26Z', gold, 1.5) +
    cut('M22 23V80M30 22V77M70 22V78M78 21V77M13 35L38 26L61 36L87 27M13 68L38 59L61 67L87 58', 'none', 1) +
    cut('M17 63L42 54L57 59L57 49L78 42', 'none', 3.6) +
    disc(18, 63, 4.1, red) +
    cut('M75 52C70 44 61 38 61 31C61 13 88 13 88 31Q88 38 75 52Z', red, 1.7) +
    disc(75, 31, 5, cream)
  );
}
function ribbon() {
  return (
    cut('M44 48Q40 73 23 82L34 81L40 87Q52 71 51 53Q53 74 68 84L71 75L81 76Q63 62 60 44Z', gold) +
    cut('M46 39Q8 3 14 49Q9 74 45 54L54 54Q88 73 85 48Q93 4 53 39Z', red) +
    cut('M21 38Q34 38 44 47M58 47Q67 37 78 36M26 56L41 49M74 57L58 49') +
    cut('M42 37Q51 34 59 38V55Q49 59 42 55Z', cream)
  );
}
function mic() {
  return fold(
    49,
    51,
    21,
    cut('M-3 8L-4 29H-18Q-21 29 -21 34H21Q21 29 18 29H4L3 9Z', blue) +
      cut('M-22 -18V-10A22 22 0 0 0 22 -10V-18', 'none', 4) +
      cut('M-15 -25A15 15 0 0 1 15 -25V-10A15 15 0 0 1 -15 -10Z', gold) +
      series(4, (i) => cut(`M-14 ${5 * i - 26}H-5M14 ${5 * i - 26}H5`)) +
      disc(0, -4, 2, cream),
  );
}
function bread() {
  const roll = (x: number, angle: number) =>
    fold(
      x,
      52,
      angle,
      cut('M-10 18V-17C-10 -35 10 -38 10 -20V15Z', gold) + cut('M-3 -20l10 -5M-3 -11l10 -5M-3 -2l10 -5'),
    );
  return (
    roll(35, -19) +
    roll(57, 11) +
    roll(68, 21) +
    cut('M20 45L29 49L37 45L44 48L55 43L62 47L74 45L82 48L74 81L25 84Z', cream) +
    cut('M68 48L63 81M81 49L70 53L74 81', 'none', 1.4) +
    disc(44, 64, 10, red) +
    cut('M39 68l-1 -8l5 4l6 -7l1 11Z', gold, 1.4)
  );
}
const impressions = [pins, tape, china, shoes, drawing, map, ribbon, mic, bread];
export function imprint(i: number) {
  return `<svg class="wk-engraving" viewBox="0 0 100 100" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="50" r="46" fill="#f1d798"/><path d="M16 81H83M27 85H72" stroke="${ink}" stroke-width="1.4" opacity=".53"/>${impressions[i]()}</svg>`;
}
