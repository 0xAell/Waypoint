/**
 * Hand lettering for the station window. Brass edges catch the same light
 * across the whole name. The O carries the needle from the driver's compass.
 * Keep it as inline geometry so the first frame and the offline build agree.
 */
const nameplate = `
  M3 13 L33 13 30 16 Q26 17 29 25 L52 85 66 44 58 23 Q55 16 48 15 L47 13 79 13 78 15 Q70 16 74 26 L94 84 112 25 Q114 16 104 15 L103 13 129 13 128 15 Q121 17 118 25 L90 111 88 115 85 111 68 53 48 111 45 116 42 111 13 26 Q10 17 4 16 Z
  M104 97 Q111 95 116 84 L142 26 145 21 148 26 174 85 Q178 94 184 96 L185 98 154 98 155 96 Q164 95 160 86 L154 72 127 72 121 86 Q117 94 127 96 L128 98 103 98 Z
  M129 67 152 67 141 40 Z
  M166 26 199 26 198 28 Q189 29 195 38 L213 65 228 38 Q234 28 223 28 L223 26 248 26 247 28 Q240 29 235 37 L215 70 215 92 Q215 102 223 106 L209 119 196 106 Q203 101 203 92 L203 71 181 39 Q175 29 167 28 Z
  M248 26 H279 C317 26 316 68 284 71 L273 69 V67 C298 69 299 31 276 31 H269 V85 Q269 95 280 96 L281 98 247 98 248 96 Q257 95 257 85 V38 Q257 29 249 28 Z
  M351 23 C400 23 405 99 349 100 C296 100 300 23 351 23 Z
  M348 28 C311 28 319 95 352 95 C389 95 383 28 348 28 Z
  M395 26 H428 L427 28 Q418 29 418 39 V85 Q418 95 427 96 L428 98 H395 L396 96 Q405 95 405 85 V39 Q405 29 396 28 Z
  M433 26 H454 L506 78 505 38 Q505 29 495 28 L495 26 H522 L521 28 Q512 29 512 38 L511 101 508 101 450 42 451 85 Q451 95 462 96 L462 98 H434 L435 96 Q444 95 444 85 V39 Q444 29 434 28 Z
  M530 22 Q536 26 549 26 H587 Q598 26 605 22 L601 43 599 42 Q599 32 586 32 H574 V86 Q574 95 585 96 L585 98 H550 L551 96 Q561 95 561 86 V32 H544 Q534 32 529 44 H527 Z`;
export function wordmark(plate = 'service') {
  const metal='wp-metal-'+plate;
  return `<svg class="wpt-lettering" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 609 126" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${metal}" x1="0" y1="0" x2=".06" y2="1">
        <stop stop-color="#c7a06a"/><stop offset=".18" stop-color="#fff3d0"/><stop offset=".5" stop-color="#f4deaf"/><stop offset=".77" stop-color="#c49662"/><stop offset=".91" stop-color="#edce94"/><stop offset="1" stop-color="#aa764b"/>
      </linearGradient>
    </defs>
    <path d="${nameplate}" transform="translate(0 2)" fill="#5f3424" stroke="#2c1917" stroke-width="3" fill-rule="evenodd"/>
    <path d="${nameplate}" fill="url(#${metal})" fill-rule="evenodd" stroke="#fff2c9" stroke-width=".66" stroke-linejoin="bevel"/>
    <g stroke="#995122" stroke-width="1" opacity=".67">
      <path d="M17 19 46 101M62 18 89 98M145 31 172 92M188 37 208 70V106M261 31V93M409 31V93M454 33 505 85M565 33V93"/>
    </g>
    <g transform="translate(350 62) rotate(22)">
      <path d="M0 -53 4 -8 0 2 -4 -8Z" fill="#fff3cd"/>
      <path d="M0 51 4 7 0 -1 -4 7Z" fill="#c69a67"/>
      <path d="M-18 0 -4 -2 0 -11 4 -2 18 0 4 2 0 11 -4 2Z" fill="#eeca8c"/>
      <path d="M0 -6 4.6 0 0 6 -4.6 0Z" fill="#9a3332"/>
      <path d="M0 -6 4.6 0 -0.9 -1.4 -4.6 0Z" fill="#eb9370"/>
    </g>
  </svg>`;
}
