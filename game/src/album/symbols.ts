import { icon } from '../ui/glyphs.ts';

const d = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  route: 'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2ZM8 3v15m8 3V6',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
  headphones: 'M3 16v-4a9 9 0 0 1 18 0v4M3 14q0-2 2-2h2v8H5q-2 0-2-2ZM21 14q0-2-2-2h-2v8h2q2 0 2-2Z',
  jukebox: 'M4 21V10a8 8 0 0 1 16 0v11H4ZM7 11v-1a5 5 0 0 1 10 0v1M4 12h16M7 16h10M9 19h6M12 7v2',
  tape: 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM8 8h8a2.5 2.5 0 1 1 0 5H8a2.5 2.5 0 1 1 0-5ZM8 8a2.5 2.5 0 1 1 0 5m8-5a2.5 2.5 0 1 0 0 5M6 20l2-4h8l2 4',
  stars: 'M10 2Q11 10 18 11Q11 12 10 20Q9 12 2 11Q9 10 10 2ZM19 2V7M16.5 4.5H21.5M19 15V21M16 18H22',
  steps:
    'M8 3 6 5Q4 8 6 12l4-1 1-5Q11 2 8 3ZM6 15l1 2 3-1v-2ZM17 7l2 2q2 3 0 7l-4-1-1-5Q14 6 17 7ZM19 19l-1 2-3-1v-2Z',
  stand:
    'M12 7a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 1 0 0 4.8ZM6 14l2.4-4a2 2 0 0 1 1.7-1h3.8a2 2 0 0 1 1.7 1l2.4 4M10 11v4l-1.6 6M14 11v4l1.6 6M10 15h4',
  ticket: 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4ZM15 5v2m0 4v2m0 4v2M7 12h4',
  turn: 'M3 4v5h5M3 9q3-6 9-6a9 9 0 1 1-8 13',
  download: 'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',
  glow: 'M3 6h18M3 12h7m4 0h7M3 18h10m-9-3h5',
  film: 'M3 6Q3 4 5 4H19Q21 4 21 6V18Q21 20 19 20H5Q3 20 3 18ZM7 4V20M17 4V20M3 9H7M3 15H7M17 9H21M17 15H21M7 12H17',
  record:
    'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM6 12a6 6 0 0 1 6-6M18 12a6 6 0 0 1-6 6',
  note: 'M8 17.5V6l12-3v12M8 9l12-3M8 17.5a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0ZM20 15a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0Z',
  heart: 'M12 21 3.7 12.3C-1.4 6.6 6.1-.8 12 6c5.9-6.8 13.4.6 8.3 6.3Z',
  seat: 'M5 14 3 5c-.6-3 4.2-4 5-1l2 8h8a2 2 0 1 1 0 4H7c-1 0-1.8-.8-2-2ZM12 16v5M8 21h8',
  queue: 'M3 5H21M3 11h10M3 17h9M18 13v8M14 17h8',
  next: 'M5 5l11 7-11 7zM19 5v14',
  before: 'M19 5 8 12l11 7zM5 5v14',
  hold: 'M9 5v14M15 5v14',
  go: 'M6.5 4 20 12 6.5 20Z',
  lines: 'M3 16V5C3 4 4 3 5 3h14c1 0 2 1 2 2v11c0 1-1 2-2 2H5c-1 0-2-1-2-2ZM7 13h4m3 0h3M8 21h8',
  rest: 'M20 14a9 9 0 1 1-10-11 8.4 8.4 0 0 0 10 11Z',
  pane: 'M3 19V5c0-1 1-2 2-2h14c1 0 2 1 2 2v14c0 1-1 2-2 2H5c-1 0-2-1-2-2ZM3 16l5-5 6 6m-2-2 4-4 5 5M17 7a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
  friend: 'M15.5 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3.5 20a8.1 6.7 0 0 1 12-5.8M19 13v8M15 17h8',
  detail: 'M4 10V5h5M15 5h5v5M20 14v5h-5M9 19H4v-5M15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0Z',
  loop: 'M20 7h-12a5 5 0 0 0-4.9 5m13-9 4 4-4 4M4 17h12a5 5 0 0 0 4.9-5m-13 9-4-4 4-4',
  search: 'M16.7 9.8a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
  close: 'M5 5l14 14M5 19 19 5',
  fold: 'M4 8l8 8 8-8',
  radio:
    'M5.2 5.2A9 9 0 0 0 5.2 18.8M8 8a5.6 5.6 0 0 0 0 8m8-8a5.6 5.6 0 0 1 0 8m2.8 2.8a9 9 0 0 0 0-13.6M13.4 12a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 1 1 2.8 0Z',
};
export function mark(key: keyof typeof d | Parameters<typeof icon>[0]) {
  if (!(key in d)) return icon(key as Parameters<typeof icon>[0]);
  return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d[key as keyof typeof d]}"/></svg>`;
}
export function safe(s: string) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
export const btn = (key: string, label: string, shape: Parameters<typeof mark>[0], copy = '', className = '') =>
  `<button type="button" data-night="${key}" class="${className}" aria-label="${safe(label)}" title="${safe(label)}">${mark(shape)}${copy ? '<span>' + copy + '</span>' : ''}</button>`;
