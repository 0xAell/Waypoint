// Engraved trades on the reverse of a conductor's pass. Draw the
// same line weights at both sizes and reserve solid ink for the pivot.
const marks = [
  // A key wound too far, a copper trap, a kedge anchor.
  'M16 9a9.5 9.5 0 1 0 .01 0M16 9V4m-6-1h12v3H10zm6 10v6l4 2M7 8l-2 3m20-3 2 3',
  'M4 9h4v9a4 4 0 0 0 8 0v-4a6 6 0 0 1 6-6h4m0 5h-4a1 1 0 0 0-1 1v4a9 9 0 0 1-18 0V9H2m1-4h6v4H3zM26 6h3v9h-3zM12 3c0 3 5 4 5 7a2.5 2.5 0 0 1-5 0Z',
  'M16 4a3 3 0 1 0 .01 0M16 11v17M9 13h14M4 18q0 8 12 10 12-2 12-10M2 21l2-4 4 3m16 0 4-3 2 4',
  // A parade lamp, a moth, Dave's folding camera.
  'M12 9V6a4 4 0 0 1 8 0v3M6 12l5-4h10l5 4-3 2H9zm3 2 2 11h10l2-11M9 27h14M16 15v7m-3-4h6',
  'M15 13C10 5 2 5 3 11s2 9 7 9c-7 6 1 11 5 1m2-8c5-8 13-8 12-2s-2 9-7 9c7 6-1 11-5 1M13 4q3 2 3 6 0-4 3-6M16 12v12M8 13l2 2m14-2-2 2',
  'M3 10h7l2-4h8l2 4h7v16H3zm13 2a6 6 0 1 0 .01 0M6 13h2m8 2a3 3 0 0 0-3 3M5 7h3',
  // Kitchen, ballroom, return post, night shift.
  'M4 16h24c0 6-5 10-12 10S4 22 4 16zm5 12h14M8 13q-3-3 0-6m5 6q3-3 0-7m6 10 5-10a3 3 0 1 1 2 1L21 16',
  'M16 3c-6 1-10 4-10 7v6q1 6 7 5h6q6 1 7-5v-6c0-3-4-6-10-7zm-3 18v4m6-4v4M9 28q7-6 14 0M11 14l5-5m-3 8 8-8M5 5V1M3 3h4',
  'M4 9h24v16H4zm0 0 12 10L28 9M4 25l8-9m16 9-8-9M11 5h10',
  'M16 4a12 12 0 1 0 .01 0M16 12a4 4 0 1 0 .01 0M16 4V1m0 19v10M4 16H1m3 0h8m8 0h11M5 5l8 8m14 14-8-8m8-14-8 8M5 27l8-8',
  'M8 12V3h16v9M8 23H4V12h24v11h-4M8 19h16v10H8zM11 22h10m-10 4h7m5-11h1',
  // The little double-loop key in Mrs Moss’s tin.
  'M14 12a5.8 5.8 0 1 1-3-3 5.8 5.8 0 1 1 3 3zm-.9-.9L28 26m-3-3 4-4m-7 1 4-4M7 14h2m5-7v2',
  'M12 7a5 5 0 1 1 8 0M14 7V4h4v3M16 9a10 10 0 1 0 .01 0M13 13l3 6 7-2M16 11v1M8 19h1m14 0h1M16 26v1',
];
export function seal(index: number) {
  return `<svg class="guild-seal" viewBox="-7 -7 46 46" aria-hidden="true" fill="none" stroke="currentColor">
    <path stroke-opacity=".54" d="M-4 6 6-4h20l10 10v20L26 36H6L-4 26Z"/>
    <path stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="${marks[index]}"/>
  </svg>`;
}
