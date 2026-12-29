import { icon } from '../ui/glyphs';
import { stopArt } from '../ui/woodcuts';
import type { Timetable } from '../inside/timetable';
import { STOPS } from '../world/route';
import { lines, stopKeys } from './lines';
import { two, request } from './buttons';
import './schedule.css';

export function scheduleDesk() {
  return `<section class="run-slip" aria-label="Row five timetable">
  <header>
   <div><small></small><h2></h2></div>
  </header>
  <article>
   <div class="signal-box" aria-hidden="true"></div>
   <p aria-live="polite"></p>
  </article>
  <div class="station">
    <button type="button" data-do="station:-1" aria-label="Previous stop">${icon('left')}</button>
    <button type="button" data-do="station:0" aria-label="Play stop announcement">${icon('sound')} <span></span></button>
    <button type="button" data-do="station:1" aria-label="Next stop">${icon('right')}</button>
  </div>
  <div class="paper-copy" hidden>${request('save-sheet', icon('export') + ' Save both sides')}</div>
  <footer>${request('walk', 'Put back')} ${request('turn-sheet', icon('restart') + '<span>Turn over</span>')}</footer>
 </section>`;
}

export function scheduleText(desk: HTMLElement, sheet: Timetable) {
  const n = sheet.picked,
    back = sheet.back;
  const name = back ? 'Driver 001' : n < 0 ? 'Nell’s round' : STOPS[(n + 1) % STOPS.length].name;
  desk.querySelector('small')!.textContent = back
    ? 'On the back'
    : n < 0
      ? 'Row five'
      : sheet.count === stopKeys.length
        ? 'All stops called'
        : `Call ${two(n + 1)}   /   11`;
  desk.querySelector('h2')!.textContent = name;
  desk.querySelector<HTMLElement>('.signal-box')!.innerHTML = stopArt(back ? 5 : n < 0 ? 0 : (n + 1) % STOPS.length);
  desk.querySelector('p')!.textContent = back
    ? sheet.message
    : n < 0
      ? 'Choose a stop on the timetable to hear Nell call it out.'
      : lines.stops[stopKeys[n]][0];
  desk.querySelector<HTMLElement>('.station')!.hidden = back;
  desk.querySelector<HTMLElement>('.paper-copy')!.hidden = !back;
  desk.querySelector('.station span')!.textContent = n < 0 ? 'First stop' : 'Play again';
  desk.querySelector('footer span')!.textContent = back ? 'Timetable' : 'Turn over';
}
