import { bindings } from '../core/bindings';
import { cast, type Passage } from './route';
import { icon } from '../ui/glyphs';
import { seal } from './seals';
import { two, request } from './logbook';
import { nellId } from '../inside/timepiece';
import type { Drawer } from '../inside/case';
import './pockets.css';

const owner = (i:number) => i === nellId ? {
  name:'Nell', colour:'#ffe297', keepsake:'The pocket watch',
  note:'Eleven thirteen. The night I nearly missed my first shift, Nell checked the same tyre three times.',
} : cast[i];

const under = [
  'Two little dots. A long stroke. Beneath them, in letters small enough to miss, “Dad”.',
  'The heel of the loaf, in exchange for a washer. I know who gets that piece.',
  'Port and Starboard share a line. Bite gets one all to herself.',
  'One boat. No fine. I think I’ll let the balloons off too.',
  '“For Mum.” There’s a moth stamped right where your thumb goes.',
  'Eight screws. Room in the middle for a whole family of whales.',
  'Follow the broken line from the river. You can just see the red roof.',
  'One name in his book. Mine. I’d better learn three steps by Tuesday.',
  'Sealed with the number of our line. I’ll wait until morning.',
  'Driver 001. And there it is, just under the stitching.',
  '“For Pip. I saw you running.” I’d worried about that tyre all the way home.',
];

export function pocketPage(pass: Passage, i: number, single = false) {
  const n = owner(i);
  const list = single ? [i] : cast.map((_, i) => i).filter((x) => pass.served.has(x));
  const k = list.indexOf(i);
  const circulate = (d: number) => list[(k + d + list.length) % list.length];
  return `<section class="pocket" style="--tint:${n.colour}" aria-label="Pip’s keepsakes">
   <header><span class="pocket-head">${icon('ticket')} Pip’s keepsakes</span>${single ? '' : '<span class="pocket-n">' + two(k + 1) + ' &nbsp;/&nbsp; ' + two(list.length) + '</span>'}${request('close-case', single ? icon('left') + ' Back' : icon('book') + ' Journal', 'pocket-back')}</header>
   <div class="pocket-bench">
     <div class="pocket-space" title="Drag to rotate, tap to turn over"></div>
     <div class="pocket-copy">
       <div class="pocket-seal">${seal(i === nellId ? 12 : i)}<div>Given by<b>${n.name}</b></div></div>
       <h2>${n.keepsake}</h2>
       <p aria-live="polite">${n.note}</p>
       <div class="pocket-options">
        ${request('flip-gift', icon('restart') + ' Turn over')}
        ${request('magnify', icon('expand') + ' Closer')}
        </div>
     </div>
   </div>
   <footer>
      ${list.length > 1 ? `<button type="button" class="prior-item" data-do="gift:${circulate(-1)}" aria-label="Previous gift">${icon('left')}<span>Previous</span></button>` : ''}
      <span>${bindings.text('Move', 'puzzle')} to rotate<span class="pocket-key"> &nbsp; · &nbsp; ${bindings.text('F', 'puzzle')} to turn over &nbsp; · &nbsp; ${bindings.text('Z', 'puzzle')} to zoom</span></span>
      ${list.length > 1 ? `<button type="button" class="next-item" data-do="gift:${circulate(1)}" aria-label="Next gift"><span>Next</span>${icon('right')}</button>` : ''}
   </footer>
 </section>`;
}
export function showSide(content: HTMLElement, box: Drawer) {
  const flip = content.querySelector<HTMLButtonElement>('[data-do="flip-gift"]')!;
  const zoom = content.querySelector<HTMLButtonElement>('[data-do="magnify"]')!;
  flip.setAttribute('aria-pressed', String(box.reverse));
  zoom.setAttribute('aria-pressed', String(box.enlarged));
  zoom.innerHTML = box.enlarged ? icon('shrink') + ' Fit' : icon('expand') + ' Closer';
  content.querySelector('.pocket-copy p')!.textContent = box.reverse ? under[box.index] : owner(box.index).note;
}
