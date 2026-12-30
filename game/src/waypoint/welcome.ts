import { wordmark } from './lettering.ts';

/** Shared with the HTML prepaint so a first click can arrive before WebGL. */
export const openingTrack = 117;

/** Shared record links are hints for the cabinet. A city duty link such as
 * #ride/13M/local belongs to the route map rather than the record library. */
export function isJukeboxLink(hash: string) {
  return /^#(?:(?:songs|notes|first|trips)(?:\/|$)|ride\/\d+(?:\.|$))/i.test(hash);
}

export function welcome(plate = 'arrival') {
  return `<div class="wp-arrival">
    <h1 aria-label="Waypoint">${wordmark(plate)}</h1>
    <div class="wp-rail" aria-hidden="true">
      <svg viewBox="0 0 100 22" fill="none" stroke="currentColor">
        <path d="M0 11h40l10-9 10 9h40M16 15h24l10 6 10-6h24"/>
        <path d="m50 5 4 6-4 6-4-6z" fill="currentColor"/>
      </svg>
    </div>
    <button class="wp-play" type="button" data-choice="wp-play">
      <svg width="16" height="19" viewBox="0 0 16 19" fill="currentColor" aria-hidden="true"><path d="M1 2Q1 0 3 1L15 8.4Q16.7 9.5 15 10.6L3 18Q1 19 1 17Z"/></svg>
      <span>Play</span>
    </button>
  </div>
  <i class="wp-pip" aria-hidden="true" hidden></i>`;
}
