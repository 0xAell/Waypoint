import { icon } from '../ui/glyphs';
import { stopArt } from '../ui/woodcuts';
import { STOPS } from '../world/route';
import { lines } from './lines';
import { chapters, type Passage } from './route';
import { request } from './buttons';
import './porter.css';

export const hats = ['No hat', 'Cheese', 'Goggles', 'Raincloud'];

function wardrobe(p: Passage) {
  const change = p.luggage.includes(3);
  return `<div class="buckle-rail">
     ${request('punchCall', `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="8" width="26" height="20" rx="6"/><path stroke-linecap="round" d="M8 8V4h16v4M11 14v3m10-3v3M12 22q4 3 8 0"/></svg> Greet`)}
     ${
       change
         ? `<button data-do="outfit" type="button" title="Change Buckle’s hat">
      <span aria-live="polite" class="tailor" aria-atomic="true">${stitch(p)}</span>${icon('right')}</button>`
         : '<span>Catch all three cases on a drive to bring Buckle a hat.</span>'
     }
    </div>`;
}
export function stitch(p: Passage) {
  return `<small>Change hat</small> ${hats[p.costume]}`;
}
export function seatTwelve(p: Passage) {
  const drives = chapters
    .slice(0, p.stage)
    .map(
      (
        c,
        i,
      ) => `<button type="button" data-do="repeat:${i}" aria-label="Replay to ${c.destination}. ${p.arches[i]} of 3 lights. ${p.luggage[i]} of 3 cases.">${stopArt(c.to % STOPS.length)}
  <b>${c.destination}</b>
  <span title="Amber lights">${icon('lamp')}${p.arches[i]}/3</span>
  <span title="Recovered cases">${icon('case')}${p.luggage[i]}/3</span>
  ${icon('right')}
 </button>`,
    )
    .join('');
  return `<section class="coat-check" aria-label="Lost property">
  <header><span class="locker" aria-hidden="true">12</span><div><small>Row twelve</small><h2>${p.scarf ? 'Buckle' : 'Green wool'}</h2></div></header>
  ${
    !p.scarf
      ? `<blockquote aria-live="polite"><b>Nell</b> ${lines.nell.loose[0]}</blockquote>
    ${request('take-scarf', 'Pick up the scarf ' + icon('right'), 'scarf-job')}`
      : wardrobe(p) + (p.scarf === 1 ? request('go:0', 'Return to Professor Tock ' + icon('right'), 'scarf-job') : '')
  }
  ${drives ? `<div class="return-stubs"><small>Replay a drive <i>Best scores</i></small>${drives}</div>` : ''}
  <footer>
  ${request('prologue', icon('restart') + ' Replay opening')}
  ${request('walk', 'Back to aisle ' + icon('right'))}
  </footer>
 </section>`;
}
