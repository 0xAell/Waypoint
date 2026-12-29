// Dies for the nine fares, cut into the same oval. The common ground
// and short cross-hatching hold their weight on a phone at 55px wide.
const hash = (y: number, x: number, width: number, count: number) =>
  Array.from({ length: count }, (_, i) => `M${x + (i % 3) * 5} ${y + i * 3}h${width - i * 4}`).join('');
const paper = '#ffefc8';
const ink = 'currentColor';
function cut(d: string, fill = ink) {
  return `<path d="${d}" fill="${fill}"/>`;
}
function line(d: string, stroke = ink, width = 1.8) {
  return `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
}
function round(x: number, y: number, r: number, fill = ink) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
}
function tower(x: number, y: number, k = 1) {
  return (
    `<g transform="translate(${x},${y}) scale(${k})">` +
    cut('M-9 0v-26l-3 1 12-18 12 18-3-1V0z') +
    line('M0-46V-57l9 3-9 2') +
    round(0, -19, 6, paper) +
    line('M0-23v4l3 1M-2 0v-6q2-6 4 0v6M-6-28h12', ink) +
    line('M-2 0v-6q2-6 4 0v6M-6-28h12', paper) +
    '</g>'
  );
}
const oar = () => cut('M35 51l94-1-14 15q-30 4-66 0z') + line('M44 54h78M55 59h16m6 0h20', paper, 2.4);
const wake = (x: number, y: number) => line(`M${x} ${y} q6-3 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0`, ink, 1.65);
const whale = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">` +
  cut('M0 13Q0 0 19 1Q34 0 54 13Q74 25 90 9Q77 12 74 -3Q85 -10 92 2Q101 -9 112 -4Q108 9 97 9Q82 45 22 35Q0 31 0 13Z') +
  line('M3 18Q23 32 44 27M8 25l1-3m6 7 1-4m6 6 1-4m5 5 1-4m6 5 2-5m5 4 2-4', paper, 1.6) +
  round(30, 14, 3.7, paper) +
  round(30.8, 14.2, 2.24) +
  line('M43 21q8 9 19 6l-8-6M48 13l2 1m5 1 2 1m5 2 2 1M13 9l7-3', paper, 2.3) +
  '</g>';
const star = (x: number, y: number, k: number) =>
  `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -15L4 -3 15 0 3 3 0 15 -3 3 -15 0 -4 -3Z"/>`;

// Three left boots are easier to lose than a pair.
const shoe = (x: number, y: number, k: number, deg: number) =>
  `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${k})">` +
  cut('M32 0v32H21v-5l-7 5H0q-3-9 16-11l2-21Z') +
  line('M3 28h10l9-6 7 1M17 5h16M15 16l5 1m-4-6 5 1', paper, 2.1) +
  '</g>';
const vignettes = [
  () =>
    tower(82, 54, 0.82) +
    cut('M46 51V40l11-10 10 9v-5l6-2v20M87 51V34l9-6 8 6v6l12-3v15Z') +
    line('M52 42v4m6-5v5m6-4v4M92 38v5m6-5v5m6-1v4m6-2v2', paper, 2) +
    oar() +
    wake(37, 68) +
    wake(45, 72) +
    star(57, 22, 0.47) +
    star(109, 26, 0.35),
  () =>
    cut('M47 37C54 13 100 2 122 42Q111 34 103 41Q90 32 82 38Q72 29 63 36Q57 31 47 37Z') +
    line('M87 13l-8 40q-1 8 6 8q6 1 6-5', ink, 3.3) +
    line('M65 32q9-12 16-13m20 15q-4-10-10-13', paper, 2.2) +
    line('M40 32l-3 5m12 4-4 8m8 1-2 4m14-13-5 9m39-5-4 8m17-8-6 10m20-9-4 6M21 50h15v8H26M53 22l-2 4m67 1-2 4') +
    wake(35, 62) +
    wake(38, 67) +
    wake(46, 72),
  () =>
    whale(27, 29, 0.94) +
    shoe(53, 14, 0.34, -6) +
    shoe(72, 13, 0.39, 13) +
    shoe(88, 17, 0.34, 9) +
    line('M43 29 38 22m2 7-7-4M26 69h38m16-1h21m-41 6h25') +
    cut('M97 60l14-4 3 8-14 4Z') +
    line('M98 61l7 1 5-4', paper, 1.7),
  () =>
    `<g transform="rotate(-9 78 42)">` +
    cut('M44 18h70v48H44z') +
    line('M45 20l34 27 34-27M45 64l26-25m41 25-25-24', paper, 2.5) +
    round(79, 45, 7, paper) +
    round(79, 45, 5) +
    '</g>' +
    line('M22 42h16m-13 5h11m-6 5h7') +
    round(110, 23, 17, paper) +
    cut('M109 5 114 18 126 19 115 26 120 39 109 30 96 36 104 25 95 17 106 18Z') +
    star(130, 38, 0.38),
  () =>
    round(84, 34, 26) +
    round(84, 34, 23, paper) +
    round(84, 34, 21) +
    round(84, 34, 18, paper) +
    line('M84 21v13l9 4', ink, 3.4) +
    cut('M101 14 93 27l8 2-6 8 12-10-8-4 9-8Z') +
    whale(33, 41, 0.8) +
    star(43, 30, 0.69) +
    star(121, 37, 0.4),
  () =>
    shoe(47, 18, 1.36, 16) +
    shoe(79, 31, 1.25, -15) +
    star(99, 19, 0.65) +
    star(42, 29, 0.51) +
    star(114, 41, 0.52) +
    line('M29 43l11 1m-12 5h6m87 4h9m-95 7h18m-3 8h26m4 0h21M57 73h38'),
  () =>
    cut('M44 20 92 11 117 27 110 43 48 49 33 33Z') +
    cut('M49 52 108 46Q90 66 56 63Z') +
    line('M44 40l13 2 42-6 11-4M42 27l15 5 33-16', paper, 1.7) +
    round(70, 38, 7.8, paper) +
    round(70, 38, 5) +
    line('M58 55l29-3', paper) +
    round(108, 48, 20) +
    round(108, 48, 17, paper) +
    round(108, 48, 15) +
    round(108, 48, 13, paper) +
    line('M108 38v10l10-2', ink, 2.2) +
    round(108, 48, 2.2) +
    line('M48 68h33m-20 4h27'),
  () =>
    tower(51, 46, 0.54) +
    tower(114, 46, 0.54) +
    cut('M22 44H141V60H124Q120 45 108 60H100Q83 35 64 60H56Q47 46 40 60H25Z') +
    line('M22 40H138M54 22Q76 51 110 23M58 26V41M66 33V41M77 35V41M91 33V41M106 27V41') +
    wake(34, 64) +
    wake(37, 70) +
    star(82, 21, 0.5),
  () =>
    cut('M47 28l26-18 7 5 8-5 25 18-3 29-29 16-31-16Z') +
    line(
      'M57 24 52 38 72 53 57 57 80 72 66 39 80 22M103 24l5 14-20 15 15 4-23 15 14-33-14-17M56 44l12 12M105 43 93 55',
      paper,
      2,
    ) +
    cut('M75 36 97 28 101 40 78 48Z', paper) +
    line('M75 36l13 4 9-12', ink, 1.5) +
    star(36, 37, 0.5) +
    star(121, 42, 0.44),
];
export function die(i: number) {
  return `<svg class="fare-art" aria-hidden="true" viewBox="0 0 160 85" fill="currentColor">
   <ellipse cx="80" cy="42" rx="77" ry="40" fill="none" stroke="currentColor" stroke-width="1.5"/>
   <ellipse cx="80" cy="42" rx="73" ry="37" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="1.3 2.1"/>
   <g opacity=".33">${line(hash(36, 23, 22, 5) + hash(39, 113, 23, 5), ink, 1.2)}</g>
   ${vignettes[i]()}
   </svg>`;
}
