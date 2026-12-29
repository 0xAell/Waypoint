import { crest, icon } from '../ui/glyphs';
import { title } from './atlas';
import { request, two, primary, secondary } from './buttons';
import { die } from './engravings';
import { seal } from './seals';
import { chapters, clippings, fareStubs, type Passage } from './route';
import { backs } from './pieces';
import { school, scenes, impressionOn } from './proofs';
import './fares.css';

// The three tickets from the Clock Market carry readings. The other six
// are private scraps from the quays and the lining of Nell's coat.
export const readings: ReadonlyArray<string | undefined> = ['fare', 'weather', 'boots'];

const turnIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
 <path d="M5 11v-5h14v5m0 7H5v-5m-1 1C-4 6 27 5 22 13q-1 2-7 2m2.5-2.8-3 3 3 2.8"/>
</svg>`;

export function looseTicket(p: Passage, index: number, inBook: boolean) {
  const slip = clippings[index];
  const side = slip.x < 0 ? 'West' : 'East';
  const district = chapters.filter((c) => slip.z < c.end).length;
  const aside =
    index === 0
      ? secondary('moss', seal(11) + ' <span>Row seven</span>')
      : p.notes.size === clippings.length && !p.press.printed
        ? secondary('printer', seal(10) + ' <span>Visit Nina</span>')
        : '';
  const serial = two(index + 1);
  const leave = inBook
    ? primary('return-slip', icon('book') + ' Journal')
    : primary('walk', 'Keep ticket ' + icon('book'));
  return `<article class="loose-fare colour-${district}" data-ticket="${index}" data-issued="${inBook}" aria-label="Ticket ${serial}">
    <div class="fare-caption"><span>Lost property</span><b>${p.notes.size} / 9</b></div>
    <div class="turn-table">
      <button type="button" class="little-slip" data-do="turn-slip" title="Turn over">
        <span class="slip-a">
          <span class="receipt">
            <span class="ticket-heading"><b>Waypoint</b>${crest}<b>№ 13</b></span>
            <span class="souvenir-art">${die(index)}</span>
            <strong>${slip.name}</strong>
            <span class="ticket-reading">${slip.text}</span>
            <span class="ticket-foot"><span>${title(district)}</span><span>${side} quay</span></span>
          </span>
          <span class="stub"><b>${serial}</b><span>${fareStubs[index]}</span><i aria-hidden="true"></i><small>BW 0013</small></span>
        </span>
        <span class="slip-b" aria-hidden="true"><canvas width="600" height="400" role="img" aria-label="A fragment of a drawing showing ${scenes[backs[index]]}"></canvas><small>BW · 0013 – ${serial}</small></span>
        <span class="sr-fare">Turn over</span>
      </button>
    </div>
    <div class="ticket-controls">
      <div class="ticket-turn">${readings[index] ? '<button type="button" class="round" data-do="hear-slip" title="Hear the ticket" aria-label="Hear the ticket">' + icon('sound') + '</button>' : ''}
      ${request('turn-slip', turnIcon + '<span>Turn over</span>', 'text-link')}
      </div><div class="ticket-exit">${aside}${leave}</div>
    </div>
  </article>`;
}

export function inkBack(root: HTMLElement, index: number) {
  const paper = root.querySelector<HTMLCanvasElement>('.slip-b canvas')!;
  const image = school();
  const complete = () => {
    if (paper.isConnected && image?.naturalWidth) impressionOn(paper, image, backs[index]);
  };
  const fail = () => {
    if (!paper.isConnected) return;
    const side = paper.parentElement!;
    side.classList.add('failed');
    side.textContent = 'The picture on the back didn’t open. You can still see this ticket in the journal.';
  };
  if (!image) fail();
  else if (image.complete && image.naturalWidth) complete();
  else image.decode().then(complete, fail);
}

export function turnOver(root: HTMLElement) {
  const paper = root.querySelector<HTMLElement>('.little-slip');
  if (!paper) return;
  const back = paper.classList.toggle('face-down');
  paper.querySelector('.slip-a')?.setAttribute('aria-hidden', String(back));
  paper.querySelector('.slip-b')?.setAttribute('aria-hidden', String(!back));
  paper.title = back ? 'Read ticket' : 'Turn over';
  paper.querySelector('.sr-fare')!.textContent = paper.title;
  root.querySelector('.ticket-controls .text-link span')!.textContent = paper.title;
}
