import { roundSheet } from './conductor';
import { counter } from './counter';
import { atlas } from './atlas';
import type { Walker } from '../inside/quays';
import { whaleNames } from './album';
import { sketch } from './wildlife';
import { icon, crest } from '../ui/glyphs';
import type { Passage } from './route';
import type { Profile } from '../core/profile';

import { primary, secondary, request, two, closeX } from './buttons';
export { primary, secondary, request, two, closeX } from './buttons';
import { collection, tickets } from './ledger';
const notes = [
  'She knows the mail round by heart. Even on her day off, she slows down at every roof.',
  'Miss Linnet borrowed her name for the quietest bird in the hat. Now they both answer when she calls.',
  'Keeps that ticket tied on tight. It’s the first thing he ever paid for himself.',
];
export function fullPrint(i: number) {
  return `<section class="lightbox" aria-label="Dave’s photographs">
   <figure class="field-notes">
     <div class="field-print"><img alt="${whaleNames[i]} in the rafters"></div>
     <figcaption>
       <div class="wild-heading"><small>Dave’s field notes</small><span>${two(i + 1)} / 03</span></div>
       <b>${whaleNames[i]}</b>
       <p>${notes[i]}</p>
       <div class="wild-end">
        ${request('save-whale', icon('export') + ' Save photo', 'save-whale')}
        ${sketch(i)}
       </div>
     </figcaption>
   </figure>
   <nav aria-label="Photographs">
   ${secondary('plate:' + ((i + 2) % 3), icon('left') + 'Previous')}
   ${primary('put-away', icon('book') + 'Journal')}
   ${secondary('plate:' + ((i + 1) % 3), 'Next' + icon('right'))}
   </nav></section>`;
}

export function journal(p: Passage, pos: Walker, page: number, profile: Profile, collecting = false) {
  const tabs = ['Map', 'Keepsakes', 'Tickets', 'Options'];
  const blocks = [() => atlas(p, pos), () => collection(p), () => tickets(p), () => counter(p, profile), () => roundSheet(p, collecting)];
  return `<div class="book-cover"><div class="book-inner" role="dialog" aria-label="Driver’s journal" aria-modal="true">
    <header>${crest}<div><span class="mini">Line 13</span><h2>Driver’s journal</h2></div>
    <nav aria-label="Journal pages">${tabs.map((n, i) => `<button data-do="tab:${i}" ${i === (page === 4 ? 1 : page) ? 'class="selected" aria-current="page"' : ''}>${n}</button>`).join('')}</nav>
    ${closeX('Close journal')}</header>
    <div class="pages">${blocks[page]()}</div>
    <footer><small>${p.safe ? 'Saved on this device' : 'Session only'}</small>${request('title', 'Main menu', 'text-link')}${primary('walk', 'Back to town')}</footer>
  </div></div>`;
}
