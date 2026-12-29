// The transit authority's stamp and a small, consistent set of dash controls.
export const crest = `<svg class="crest" viewBox="0 0 112 44" fill="currentColor" aria-hidden="true">
<path d="M2 10h26l3 5H6zM9 20h24l3 5H13zM16 30h22l3 5H20zM110 10H84l-3 5h25zm-7 10H79l-3 5h23zm-7 10H74l-3 5h21z"/>
 <path d="M31 7 44 37 56 15 68 37 81 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
 <circle cx="31" cy="7" r="4.5"/><circle cx="81" cy="7" r="4.5"/><path d="m56 7 6 8-6 8-6-8z"/></svg>`;

const glyph = {
  record: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM5.5 12A6.5 6.5 0 0 1 12 5.5M18.5 12a6.5 6.5 0 0 1-6.5 6.5',
  adjust: 'M3 5h4m4 0h10M3 12h11m4 0h3M3 19h6m4 0h8M7 3v4h4V3zm7 7v4h4v-4zm-5 7v4h4v-4z',
  gamepad: 'M7 6h10c2 0 3.2 1.4 3.8 4.2l1.1 5c.7 3.4-2.1 4.7-4.4 2l-1.4-1.7H7.9l-1.4 1.7c-2.3 2.7-5.1 1.4-4.4-2l1.1-5C3.8 7.4 5 6 7 6zm.2 3.4v3.3M5.6 11h3.2m6.6 1h.03m2.1-2h.03',
  case: 'M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M4 7h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2zM7 7v13M17 7v13M2 12h20M11 13v1h2v-1',
  export: 'M3 15v5h18v-5M12 3v12m-5-5 5 5 5-5',
  import: 'M3 15v5h18v-5M12 15V3M7 8l5-5 5 5',
  bin: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  add: 'M5 12h14M12 5v14',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  sound: 'M3 9h4l5-4v14l-5-4H3zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',
  quiet: 'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
  book: 'M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink: 'M9 3v6H3m12-6v6h6m0 6h-6v6M3 15h6v6',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  lamp: 'M9.5 18h5M10 21h4M9 15.5c0-2.5-3.5-3.5-3.5-7a6.5 6.5 0 0 1 13 0c0 3.5-3.5 4.5-3.5 7z',
  pause: 'M7 5h2v14H7zm8 0h2v14h-2z',
  exit: 'M6 6l12 12M6 18 18 6',
  wheel: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 11h20m-10 1v10m-9-9 7 5m11-5-7 5',
  doors: 'M4 21V4l7-1v17zm16 0V4l-7-1v17z',
  ticket: 'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zm13 2v2m0 2v2m0 2v2',
  horn: 'M2 10h5l9-5v14l-9-5H2zm17 0q3 2 0 4M7 14v5H5v-5',
  clock: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0M12 6v6l4 2',
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  check: 'm4 12 5 5 11-11',
  restart: 'M3 11a9 9 0 1 1 2 7M3 5v6h6',
};
export const icon = (key: keyof typeof glyph) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${glyph[key]}"/></svg>`;
