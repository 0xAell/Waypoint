import type { Choice } from './events';

// Three inks and unprinted stock per destination. All plates share the
// same bleed. A narrower crop still keeps the subject centred on a phone.
const palette: Record<Choice, string[]> = {
  tour: ['#132838', '#486e86', '#ffb358', '#ffebc5'],
  chance: ['#143442', '#447e85', '#f5b454', '#ffeec3'],
  works: ['#232832', '#7b5c49', '#ed8736', '#ffedbe'],
  local: ['#122e38', '#488278', '#aec688', '#fae8b3'],
  whales: ['#11283c', '#296782', '#e29c80', '#ffedc2'],
  break: ['#113747', '#608f92', '#c86740', '#fae4a2'],
  tide: ['#17354f', '#186c80', '#7dc2b3', '#fff0c9'],
  past: ['#3b2335', '#92504d', '#edaa55', '#ffe4b0'],
  future: ['#122e45', '#32727b', '#b4d2ae', '#ffe7af'],
  alpine: ['#133448', '#427187', '#db825e', '#fff0d3'],
  ember: ['#3f233b', '#9f3a3d', '#e77739', '#ffd98c'],
};

export function postmark(id: Choice) {
  const [ink, half, gold, paper] = palette[id];
  const path = (d: string, fill = ink) => `<path d="${d}" fill="${fill}"/>`;
  const disc = (x: number, y: number, r: number, fill = paper) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const repeat = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const beam = (d: string, stroke = paper, w = 1) =>
    `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="none"/>`;
  const edge = (kind: number) =>
    repeat(18, (i) => {
      const x = i * 18 - 8,
        h = kind === 0 ? 13 + ((i * 17) % 31) : 14 + ((i * 7) % 18);
      return (
        path(`M${x} 95v-${h}h4v-4h10v4h5v${h}Z`, kind ? ink : half) +
        repeat(2, (j) => path(`M${x + 4 + j * 6} ${103 - h}h3v4h-3Z`, (i + j) % 3 === 0 ? gold : kind ? half : paper))
      );
    });
  const cloud = (x: number, y: number, s = 1) =>
    `<g transform="translate(${x} ${y}) scale(${s})">${path('M-22 2Q-17 -2 -8 -1Q-6 -9 1 -8Q7 -8 8 -4Q15 -7 18 0L31 2Z', paper)}</g>`;
  const birds = (x: number, y: number) =>
    repeat(3, (i) => beam(`M${x + i * 12} ${y + Math.cos(i * 3) * 5}q3 0 5 3q2 -4 6 -4`, ink, 1.65));
  const bus = (x: number, y: number, size: number) => `<g transform="translate(${x} ${y}) scale(${size})">
    ${path('M-29 -17 Q-28 -23 -22 -23 H24 Q29 -22 29 -18 V-2 H-29Z', paper)}
    ${path('M-29 -6H29V-2H-29Z', gold)}
    ${repeat(6, (i) => path(`M${-26 + i * 7} -19h5v9h-5Z`))}
    ${path('M17 -19H26V-10H17Z')}
    ${disc(-18, -2, 4, ink) + disc(19, -2, 4, ink) + disc(-18, -2, 1.38, paper) + disc(19, -2, 1.38, paper)}
    </g>`;
  const pine = (x: number, s: number) =>
    `<g transform="translate(${x} 92) scale(${s})">${path('M-11 0L-5 -13H-9L-3 -25H-6L0 -42L6 -25H3L9 -13H5L11 0Z')}</g>`;
  let art = '';
  switch (id) {
    case 'tour':
      art =
        path('M0 0H304V92H0Z', half) +
        disc(168, 51, 42, ink) +
        disc(168, 51, 36, gold) +
        beam('M37 48Q163 -42 262 27M17 41Q120 -19 225 11', paper, 1.3) +
        repeat(8, (i) => disc(68 + i * 20, 11 + Math.abs(4 - i) ** 2 * 1.17, 2.1)) +
        path('M0 60L56 29L83 47L109 25L194 82L249 38L311 75V92H0Z', paper) +
        path('M0 60L56 29L48 42L64 39L92 57L107 40L98 45L109 25L170 76L224 55L251 49L292 63L310 71V93H0Z') +
        path('M0 86L99 79L171 77L303 83V92H0Z', gold) +
        pine(22, 1.55) +
        pine(40, 1.01) +
        pine(267, 1.34) +
        pine(279, 1.81) +
        path('M24 92L134 79L215 79L255 92Z', paper) +
        bus(164, 79, 1.31) +
        birds(228, 23);
      break;
    case 'works':
      art =
        disc(197, 36, 29) +
        cloud(65, 25, 0.78) +
        edge(0) +
        edge(1) +
        path('M0 80L130 74H304V93H0Z', half) +
        bus(109, 76, 1.07) +
        path('M169 94V38H174V94ZM125 22H215V61H125Z') +
        beam('M205 40H137L154 27M137 40L154 54', gold, 6) +
        repeat(3, (i) => {
          const x = 138 + i * 34;
          return (
            `<g transform="translate(${x} 87) scale(${0.69 + i * 0.21})">` +
            path('M-12 0H12L10 -4H-10Z') +
            path('M-9 -4L-2 -29H2L9 -4Z', gold) +
            path('M-6 -14L-5 -19H5L6 -14Z', paper) +
            '</g>'
          );
        });
      break;
    case 'whales':
      art =
        path('M0 0H304V92H0Z', half) +
        disc(167, 41, 39) +
        disc(175, 35, 34, gold) +
        path('M0 64H61L77 61H0ZM216 49H304V52H239Z', paper) +
        path(
          'M68 22 Q83 17 94 23Q110 15 123 19Q109 27 99 28C121 51 170 17 198 29Q227 33 226 44Q223 56 174 58Q136 59 99 36L89 28Q82 31 68 22Z',
        ) +
        path('M104 36Q165 74 224 46Q213 59 175 59L165 64Q154 71 135 74Q155 61 155 56Q124 49 104 36Z') +
        path('M165 46Q190 52 218 46Q207 54 174 55Z', half) +
        disc(189, 43, 1.4) +
        beam('M178 34Q202 30 216 40', half, 2) +
        path('M0 15H29V40H48V69H72V83H211V71H239V55H257V21H273V12H304V95H0Z') +
        repeat(7, (i) =>
          path(`M${i * 6} ${48 + (i % 3) * 8}h2v4h-2ZM${263 + i * 6} ${30 + (i % 2) * 9}h2v7h-2Z`, paper),
        );
      break;
    case 'tide':
      art =
        disc(196, 34, 24) +
        cloud(85, 23, 0.79) +
        birds(110, 35) +
        path('M0 60Q29 41 44 44L60 25L72 43Q89 36 101 59H304V99H0Z', half) +
        path('M0 55L55 48L80 59L104 54L134 51L196 58L256 42L304 55V99H0Z', ink) +
        path('M185 49L187 24H193L195 49ZM184 19L190 14L196 19Z') +
        path('M186 20H194V23H186Z', gold) +
        repeat(6, (i) =>
          path(
            `M0 ${59 + i * 6}q20 -7 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0v6H0Z`,
            [gold, half, paper, half, gold, ink][i],
          ),
        ) +
        bus(137, 61, 0.94) +
        beam('M99 66Q142 57 173 64T221 66', paper, 2.1);
      break;
    case 'alpine':
      art =
        disc(102, 33, 23) +
        cloud(223, 24, 0.86) +
        path('M0 53L43 25L65 40L84 34L105 46L173 9L190 21L202 17L304 77V92H0Z', half) +
        path(
          'M96 50L173 9L190 21L202 17L255 49L204 26L199 32L178 20L190 42L171 26L156 40L163 24L138 41L144 32Z',
          paper,
        ) +
        path('M0 49L87 64L133 71L209 51L243 58L304 36V96H0Z') +
        path('M132 68H304V92H102L185 78Z', half) +
        beam('M169 73H237M186 77H204M191 83H267', paper, 1.3) +
        repeat(9, (i) => pine(1 + i * 10, 1.85 - i * 0.14) + pine(304 - i * 9, 1.62 - i * 0.12)) +
        bus(108, 80, 0.67);
      break;
    case 'ember':
      art =
        disc(145, 57, 54) +
        disc(203, 18, 8, half) +
        beam('M69 65Q150 49 219 3', half, 2) +
        path('M0 0H59L73 9L77 42L93 38L103 65L138 70L151 58L193 50L208 36L236 36L243 20L270 9L304 8V92H0Z', half) +
        path('M0 0H39L49 28L57 28L67 70L92 62L104 73L166 86L203 68L209 50L230 51L238 43L252 40L258 22L304 8V92H0Z') +
        path('M128 34H154L166 38L145 42L117 38H99L123 36Z') +
        path('M134 35H151L158 38H130Z', gold) +
        beam('M81 37H112M84 40H105', paper, 1.2) +
        path('M80 92L122 75L152 70L182 62L165 72L138 78L139 92Z', gold);
      break;
    case 'past':
      art =
        disc(117, 42, 40) +
        edge(0) +
        path('M0 86H78V34H82V28H99V36H106V86H139V47H146V27H151V20H155V8H157V20H161V27H165V47H173V90H0Z') +
        repeat(5, (i) => path(`M${147 + i * 4} ${i === 2 ? 29 : 38}h2v32h-2Z`, gold)) +
        edge(1) +
        path('M179 85V52Q180 27 203 27H217V31H204Q183 31 183 55V85Z') +
        disc(216, 34, 5) +
        bus(128, 86, 0.63);
      break;
    case 'future':
      art =
        disc(186, 36, 29) +
        cloud(106, 18, 0.87) +
        repeat(9, (i) => {
          const x = 8 + 35 * i,
            y = 49 - 17 * Math.sin(i * 4);
          return path(`M${x} 92v-${y}h10v${y}Z`, half) + path(`M${x - 12} ${92 - y}q15 -17 36 0z`, ink);
        }) +
        beam('M-2 36Q95 87 194 44T310 43', ink, 7) +
        beam('M-2 36Q95 87 194 44T310 43', paper, 2) +
        path('M190 90Q183 36 153 26Q187 28 193 48Q204 18 230 11Q204 32 204 92Z') +
        path('M144 27Q153 10 176 15Q182 5 210 13L240 9Q225 28 176 30Z', half) +
        birds(104, 31) +
        bus(123, 53, 0.52) +
        edge(1);
      break;
    case 'break':
      art =
        path('M0 0H304V92H0Z', half) +
        repeat(24, (i) =>
          beam(`M151 48L${151 + 153 * Math.cos(i * 0.262)} ${48 + 154 * Math.sin(i * 0.262)}`, ink, 1.6),
        ) +
        disc(151, 46, 41) +
        disc(151, 46, 37, gold) +
        path('M101 90L154 38Q152 16 169 14L165 25L172 30L185 21Q187 40 166 46L128 95Z') +
        disc(133, 30, 12, ink) +
        disc(133, 30, 8) +
        disc(133, 30, 6, half) +
        path('M177 50L215 73L206 86L168 60ZM201 21L219 12L223 19L206 28ZM97 35L70 27L74 16L100 28Z', paper);
      break;
    default: {
      const leafy = id === 'local';
      art =
        disc(182, 36, 31) +
        cloud(96, 26, 0.71) +
        edge(0) +
        edge(1) +
        path('M0 82Q76 77 131 74T304 75V93H0Z') +
        repeat(7, (i) => {
          const x = 24 + i * 43;
          return path(`M${x} 81v-23h3v23Z`, ink) + disc(x, 58 + (i % 3) * 4, leafy ? 16 : 9, leafy ? half : ink);
        }) +
        path('M22 89L177 78L231 78L54 93Z', half) +
        bus(153, 81, 1.32) +
        birds(125, 23) +
        (leafy ? path('M6 69V5H116L75 14L69 32L29 39L31 70ZM260 0H304V55H283V22Z') : '');
    }
  }
  return `<span class="ms-engraving" aria-hidden="true"><svg viewBox="0 0 304 92" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="304" height="92" fill="${gold}"/>${art}</svg></span>`;
}
