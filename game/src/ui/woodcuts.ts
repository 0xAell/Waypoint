/** The same eleven blocks of type appear on the conductor’s map and
 * the small printed slip for each stop. Local coordinates are 120 × 88. */
const ink = '#173e47',
  white = '#fff0c9',
  wall = '#f7d690',
  light = '#ffc34f',
  brick = '#c15133',
  shade = '#277072',
  night = '#163749',
  tree = '#336558',
  moss = '#94ab70';
function path(d: string, fill = 'none', w = 2, stroke = ink) {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
}
const detail = (d: string, c = ink, w = 1.7) => path(d, 'none', w, c);
const solid = (d: string, c = ink) => path(d, c, 0);
function dot(x: number, y: number, r: number, fill = light, w = 2, stroke = ink) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
}
function repeat(n: number, fn: (i: number) => string) {
  return Array.from({ length: n }, (_, i) => fn(i)).join('');
}
function windows(start: number, y: number, n: number, step = 9, h = 10, colour = night) {
  return repeat(n, (i) => solid(`M${start + step * i} ${y}h4v${h}h-4z`, colour));
}
const clock = (x: number, y: number, r: number) =>
  dot(x, y, r, white, 2.2) + detail(`M${x} ${y - r * 0.62}v${r * 0.62}l${r * 0.55} ${r * 0.23}`);
function pine(x: number, y: number, s: number, wash = tree) {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    detail('M0 2V-13', ink, 3) +
    path('M-12 -7L-5 -17H-10L-4 -27H-7L0 -43L7 -27H4L10 -17H5L12 -7Q0 -3 -12 -7Z', wash) +
    detail('M0 -34L-3 -27M-2 -21L-5 -17M-4 -12L-6 -10', wall, 1.2) +
    '</g>'
  );
}
function water(y: number) {
  return detail(`M7 ${y}h21m6 0h55m6 0h17M20 ${y + 4}h14m10 0h33m6 0h13`, shade, 2.3);
}
const ground = detail('M5 78H115M21 82H52M78 82H99', ink, 2.45);
const blocks = [
  // The old booking office and the potting shed roof behind it.
  () =>
    path('M11 45L18 33H101L109 45V77H11Z', brick) +
    path('M11 45H109V77H11Z', wall) +
    solid('M11 48H109V52H11ZM11 72H109V76H11Z', shade) +
    windows(16, 56, 3, 9, 13) +
    windows(82, 56, 3, 9, 13) +
    path('M38 77V38Q60 5 82 38V77Z', white) +
    path('M35 39Q60 0 85 39L81 42Q60 10 39 42Z', shade) +
    path('M48 77V61C48 45 72 45 72 61V77Z', night) +
    detail('M60 52V77M49 62H71', light, 2.5) +
    detail('M8 44H35M85 44H112M60 17V5', ink, 2.4) +
    solid('M61 5L74 8L61 12Z', brick) +
    clock(60, 37, 8.5) +
    ground,
  () =>
    pine(21, 76, 0.89) +
    pine(96, 76, 1.1, moss) +
    path('M45 77L48 42H72L75 77Z', brick) +
    path('M52 77V45H68V77Z', wall) +
    windows(54, 58, 2, 8, 17) +
    path('M42 25H78V49H42Z', wall) +
    path('M39 26L60 7L81 26Z', shade) +
    detail('M60 3V20M40 50H80M42 53H78', ink, 2.3) +
    clock(60, 37, 11.1) +
    dot(60, 4, 2.2) +
    ground,
  () =>
    path('M12 77V45L28 25H89L108 45V77Z', wall) +
    path('M12 45H108V68H12Z', night) +
    windows(20, 45, 3, 23, 20, wall) +
    windows(90, 45, 1, 2, 20, wall) +
    path('M6 43L24 24H96L114 43Q107 56 96 45Q87 56 78 45Q69 56 60 45Q51 56 42 45Q33 56 24 45Q15 56 6 43Z', white) +
    repeat(3, (i) => solid(`M${8 + i * 36} 43l${17 - i * 12} -18h11l${-12 + i * 12} 18q-7 10 -16 0Z`, brick)) +
    repeat(9, (i) => dot(20 + i * 10, 63, 4.7, [brick, moss, light][i % 3], 1.4)) +
    path('M14 77V67H105V77Z', shade) +
    detail('M36 67V77M60 67V77M84 67V77') +
    ground,
  () =>
    path('M13 75V39H37V55H81V36H107V75Z', wall) +
    path('M12 42V33H38V42ZM80 38V30H108V38Z', shade) +
    path('M34 74L39 40H80L85 74H73V60A14 14 0 0 0 45 60V74Z', white) +
    solid('M45 74V60A14 14 0 0 1 73 60V74Z', night) +
    detail('M58 14V38M49 24Q58 41 67 24M53 20H63', ink, 2.9) +
    dot(58, 13, 3.1, wall) +
    detail('M21 27V11M94 25V9') +
    solid('M22 10L36 15L22 21ZM95 8L110 12L95 18Z', brick) +
    windows(19, 48, 2, 8, 17) +
    windows(88, 44, 2, 8, 19) +
    water(76),
  () =>
    path('M8 53H112V61H8Z', wall) +
    repeat(2, (i) => path(`M${24 + i * 66} 73V17h7v56Z`, brick) + dot(27.5 + i * 66, 16, 3.6)) +
    detail('M7 51Q18 47 27 19Q60 75 93 19Q100 48 114 51', ink, 2.8) +
    detail('M36 32V52M44 40V52M52 46V52M60 48V52M68 46V52M76 40V52M84 32V52M11 66H15M104 66H109') +
    path('M16 72L20 63H34L38 72ZM82 72L86 63H100L104 72Z', shade) +
    water(74),
  () =>
    solid('M55 25L10 36L13 16ZM65 25L108 4L113 26Z', light) +
    path('M42 71L51 32H69L78 71Z', white) +
    solid('M49 42H71L74 55H46Z', brick) +
    path('M49 29V17H71V29Z', light) +
    path('M46 17L60 7L74 17Z', brick) +
    detail('M60 7V2M45 31H75M60 18V28', ink, 2.7) +
    solid('M56 70V64A4 4 0 1 1 64 64V70Z') +
    path('M14 73L29 64L37 66L51 60L56 67L67 66L78 63L100 73Z', tree) +
    water(75),
  () =>
    solid('M7 66L28 31L38 39L67 9L89 45L101 38L114 66Z', '#95b09a') +
    path('M46 32L67 9L85 37L73 31L69 34L62 28L59 33L54 29Z', white, 1.4) +
    pine(25, 77, 1.08) +
    pine(43, 75, 1.36, moss) +
    pine(68, 76, 1.12) +
    pine(87, 76, 1.3, shade) +
    pine(103, 77, 0.77) +
    ground,
  () =>
    pine(17, 76, 0.98) +
    pine(101, 76, 0.89, moss) +
    detail('M48 51L45 63L52 73L43 77M51 73L58 77M74 54L69 64L74 71L65 76M74 72L80 76', ink, 3.9) +
    path('M29 36H92V58H29Z', wall) +
    windows(39, 41, 2, 10, 13) +
    windows(69, 41, 2, 10, 13) +
    path('M78 21V10H86V28ZM22 37L44 16H81L100 37Z', brick) +
    path('M44 34L60 10L77 34Z', shade) +
    dot(60, 26, 4) +
    detail('M87 8Q91 3 97 6Q103 8 107 5', shade) +
    ground,
  () =>
    path('M17 66V30H32V51H86V29H102V67Z', wall) +
    path('M12 30L24 6L37 30ZM81 29L94 4L107 29Z', brick) +
    path('M40 60V40H45V45H52V40H67V45H74V40H79V60Z', white) +
    path('M50 39V20H70V39Z', wall) +
    path('M47 21L60 4L73 21Z', shade) +
    windows(23, 36, 1, 2, 13) +
    windows(92, 34, 1, 2, 13) +
    windows(54, 24, 2, 8, 9) +
    path('M8 77Q11 61 24 64Q51 44 79 60Q100 55 112 77Z', tree) +
    solid('M48 76L59 61L65 61L61 76Z', wall) +
    ground,
  () =>
    pine(17, 77, 0.9) +
    pine(98, 76, 1.13) +
    path('M25 77V31H46V49H78L90 59V77Z', white) +
    path('M22 33L35 10L50 33ZM46 49L61 40H80L93 58H46Z', brick) +
    detail('M35 4V17M30 8H40M71 61V76', ink, 2.35) +
    solid('M31 77V63A5 5 0 0 1 41 63V77Z') +
    windows(32, 38, 1, 5, 11) +
    windows(53, 61, 2) +
    path('M78 77V70A6 6 0 1 1 90 70V77Z', wall) +
    ground,
  () =>
    path('M24 75V50L43 32L65 51L84 30L104 48V75Z', white) +
    path('M19 49L43 27L65 45L84 25L109 47L104 52L84 33L65 53L43 35L24 53Z', shade) +
    windows(38, 54, 3, 8, 12) +
    windows(77, 50, 2, 10, 12) +
    path('M12 63Q4 49 14 42Q6 29 21 27Q24 9 36 19Q56 15 52 30Q63 36 56 46Q58 56 43 57Q40 71 26 63Z', brick) +
    detail('M32 75V35M32 49L20 37M32 55L44 40', ink, 3.3) +
    ground,
];

export function stopMark(index: number) {
  return `<g stroke-linejoin="round" stroke-linecap="round">${blocks[index]()}</g>`;
}
export function stopArt(index: number) {
  return `<svg viewBox="0 0 120 88" width="120" height="88" class="stop-art" aria-hidden="true">${stopMark(index)}</svg>`;
}
