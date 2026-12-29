import { wordmark } from './lettering.ts';
import { icon } from '../ui/glyphs.ts';
import { safe } from '../album/symbols.ts';

/** The first frame and the live departure board share their type, measurements
 * and action names. Building this once also keeps early taps on slow links. */
export const lineMark = `<svg viewBox="0 0 100 64" fill="none" class="wpt-mark" aria-hidden="true">
 <path d="M8 10 31 54 50 21 69 54 92 10" stroke="#e9bb71" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"/>
 <g fill="#fff2d6"><circle cx="8" cy="10" r="6"/><circle cx="92" cy="10" r="6"/></g>
 <path d="M50 11 58 21 50 31 42 21Z" fill="#ef7048" stroke="#fff2d6" stroke-width="2"/>
</svg>`;

export function departureCard(story = 'Start story', detail = 'The Long Aisle', selector = '', mast = 'service') {
  return `<div class="t-wrap wpt-board">
    <div class="wpt-mast">
      <div class="brand">${lineMark}<span>Line 13</span></div>
      <h1><span>Waypoint</span>${wordmark(mast)}</h1>
      <p class="t-tag">Drive the night bus.<br>See where a song takes you.</p>
    </div>
    <div class="wpt-boardings">
      <button class="btn city-start" data-choice="city-start"><b>13</b><span>Drive Manhattan<small>Fifth Avenue &amp; Madison Avenue</small></span>${icon('arrow')}</button>
      <button class="btn night-start" data-choice="night-start">${icon('record')}<span>Songs Between Stops<small>89 worlds · Drive or ride</small></span>${icon('arrow')}</button>
      <button class="btn primary story-start" data-choice="story-start">${icon('doors')}<span>${safe(story)}<small>${safe(detail)}</small></span>${icon('arrow')}</button>
    </div>
    ${selector}
    <div class="t-actions">
      <button class="btn secondary big" data-choice="big">${icon('clock')}Night shift</button>
      <button class="btn secondary practice-start" data-choice="practice-start">${icon('wheel')}Free drive</button>
    </div>
    <div class="wpt-hand">
      <button class="wpt-book" data-choice="wpt-book" aria-haspopup="dialog">${icon('map')}<span>My passport</span><small aria-label="Journey stamps"></small></button>
      <button class="wpt-seat" data-choice="wpt-seat" title="Let the ghost drive you through Between Banks, Amber Junction and Lantern Marsh">
        <span class="wpt-seat-art" aria-hidden="true"></span>
        <span>Take a window seat<small>3 stops · 9 min ride</small></span>
        <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="none" stroke="currentColor"/><path d="M13 10v12l9-6z"/></svg>
      </button>
    </div>
  </div>`;
}
