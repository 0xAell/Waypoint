import { icon } from '../ui/glyphs';
import type { Look, Reader } from '../inside/reader';
import { request } from './buttons';
import { lines } from './lines';
import './reading.css';

const paw = `<svg class="velvet-pad" viewBox="0 0 32 32" aria-hidden="true" fill="currentColor">
<ellipse cx="5.4" cy="13.2" rx="3.2" ry="4.8" transform="rotate(-24 5 13)"/><ellipse cx="11.9" cy="7.4" rx="3.3" ry="4.6" transform="rotate(-11 12 7)"/>
<ellipse cx="20.1" cy="7.4" rx="3.3" ry="4.6" transform="rotate(11 20 7)"/><ellipse cx="26.6" cy="13.2" rx="3.2" ry="4.8" transform="rotate(24 27 13)"/>
<path d="M16 14c4 0 11 7 11 11s-3 5-7 4q-4-1-8 0C0 32 6 20 12 16q2-2 4-2Z"/></svg>`;

// The crescent, three crooked chimneys and one open door are from Nell's story.
const ninth = `<svg class="gilt" viewBox="0 0 235 53" aria-hidden="true" fill="currentColor">
  <path d="M0 47h92l3-3h35l3 3h102l-3 2H3zM95 19l8-6v-4h4v1l4-3 19 12v3L111 11 95 22zM77 29l13-8 6 3v3l-5-3-14 8zM132 27l9-6 3 2v-5h4v7l6 5v2l-13-8-9 6z"/>
  <path fill-rule="evenodd" d="m99 22 12-8 15 9v23H99zM104 25v5h5v-5zm12 0v5h5v-5zm0 10v6h5v-6zm-12 0v11h5V35zM81 32l10-6 5 3v18H81zm5 1v5h5v-5zM132 32l9-6 10 7v14h-19zm4 2v5h4v-5zm9 0v5h3v-5z"/>
  <path d="M67 9a12 12 0 1 0 13 14A11 11 0 0 1 67 9zM160 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM79 7l1 4 4 1-4 1-1 4-1-4-4-1 4-1zM128 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>
  <path d="M61 47q6-1 5-6l-1-4 3 2h3l3-2-1 4q4 3 2 6zM159 46l4-6h-3l4-6h-3l5-7 5 7h-3l4 6h-3l4 6z"/>
  <path d="M13 43h40m124 0h45M10 51h215M64 47q-10-1-3-7" stroke="currentColor" fill="none"/></svg>`;
export const magnify = (near: boolean) => icon(near ? 'shrink' : 'expand') + (near ? 'Sit back' : 'Look closer');
export function libraryDesk(look: Look, cue: string, choice: string, action: string, reader: Reader) {
  const reading = look === 'read';
  const section = reading
    ? 'No. 9   ·   ' + (cue === 'page' ? '1 / 2' : '2 / 2')
    : look === 'cat'
      ? 'Row ten'
      : look === 'ledger'
        ? 'Lending desk'
        : 'Night Teas';
  const extra = reading
    ? `<button type="button" data-do="zoom-book" title="Change view" aria-pressed="${reader.leaf.zoom}">${magnify(reader.leaf.zoom)}</button>`
    : look !== 'ledger'
      ? `<button type="button" data-do="scratch" ${reader.canPet ? '' : 'hidden'} aria-label="Pet Marmalade">${paw}<span>Pet cat</span></button>`
      : '';
  return `<section class="night-copy" aria-label="The Night Reader">
  <header><i>${paw}</i><small>${section}</small></header>
  <div class="endpaper">${ninth}<h2>The Night Reader</h2></div>
  <blockquote><div><b>Nell</b><button type="button" data-do="listen" aria-label="Hear Nell again">${icon('sound')}</button></div>
  <p aria-live="polite">${lines.nell[cue][0]}</p></blockquote>
  <nav>${extra}
  ${look === 'serve' || (look === 'tea' && cue !== 'tea') ? `<button type="button" data-do="copy-book" title="Save the eight-page book to print and fold" aria-label="Save the printable book">${icon('export')} Save book</button>` : ''}
  ${cue === 'page2' ? request('read:0', icon('left') + ' Go back') : ''}
  ${choice === 'walk' ? '' : request('walk', 'Leave', 'put-back')}</nav>
  <footer>${request(choice, action + icon('arrow'), 'next-leaf')}</footer>
  </section>`;
}

export function petButton(reader: Reader, button: HTMLElement) {
  if (button.hidden === reader.canPet) button.hidden = !reader.canPet;
  if (reader.canPet && button.classList.contains('rumble') !== reader.purring) {
    button.classList.toggle('rumble', reader.purring);
    button.querySelector('span')!.textContent = reader.purring ? 'Purring' : 'Pet cat';
  }
}
