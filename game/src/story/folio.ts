import { secondary } from './buttons';
import { bindings } from '../core/bindings';
import { crest, icon } from '../ui/glyphs';
import { type Roll, commissions, views, stockLabel, firstLoose, exposures, canHunt, subject, self } from './film';
import { primary, request, closeX, two } from './logbook';
import type { Passage } from './route';
import { saveAction } from './darkroom';
import { engraving, postage } from './postmarks';

export function receiver(p: Passage, roll: Roll) {
  if (p.press.delivered && roll.at(self)) return 'See Nell’s postcards';
  if (!p.press.invited) return 'Talk to the printer';
  if (roll.progress !== 3) return 'For Nell · ' + roll.progress + ' of 3 collected';
  if (!p.press.reviewed) return 'Show Nina all three';
  return roll.at(self) ? 'Give Nina your portrait' : 'Pose for Nina';
}

const letters = [
  'Nell, did you know that school was on the other bank once? This was the school bus. Some of the children came home with damp socks.',
  'Nina says the little parcel has gone round three times. I think the porter likes having somebody to wave at.',
  'You have to be five minutes early here to be exactly on time. Professor Tock looks at it every morning and looks pleased.',
  'You see all the roads and none of the passengers. Here’s one who would go round again.',
];

export function album(p: Passage, roll: Roll) {
  const seen = p.press.invited;
  const tally = roll.progress;
  const last = !!roll.at(self) && tally === 3;
  const done = last && p.press.delivered;
  const print = (i: number) => {
    if (!subject(i)) {
      const shot = roll.at(i);
      const tag = two(i - firstLoose + 1);
      if (!shot) {
        const empty = i === roll.firstVacancy;
        return empty
          ? request(
              'finder',
              '<span>' + icon('camera') + ' <b>Take one</b></span><small>' + tag + ' +</small>',
              'negative next-frame',
            )
          : '<div class="negative reserve" aria-hidden="true"><span>+</span><small>' + tag + '</small></div>';
      }
      return request(
        'show-card:' + i,
        '<span><img data-contact="' +
          i +
          '" alt="' +
          views[shot.town] +
          '"></span><small>' +
          tag +
          ' ' +
          stockLabel(shot.stock) +
          '</small>',
        'negative',
      );
    }
    const image = roll.at(i);
    const open = canHunt(p, i);
    const { title: label, place: note, action: tag } = commissions[i];
    const job = i === self ? 'show-prints' : 'photo-walk:' + i;
    const code = image ? 'show-card:' + i : open ? job : seen ? '' : 'meet-cards';
    return request(
      code,
      `<span class="contact-paper">
      <span class="contact-photo">${image ? '<img alt="" data-contact="' + i + '"/>' : engraving(i, !open)}</span>
      <span class="proof-title"><small>${two(i + 1)}</small><b>${open || image ? label : !seen ? 'Ask Nina' : 'Last picture'}</b></span></span>
      <span class="proof-label">${image ? note : !seen ? 'At Clock Market' : open ? tag : 'After the first three'}${code && !image ? icon('right') : ''}</span>`,
      'slot' + (image ? ' filled' : ' missing'),
      !code,
    );
  };
  let help = 'Nina has a commission for someone with a good eye.';
  if (seen)
    help = done
      ? 'A copy for the shop. Another for the sun visor.'
      : last
        ? 'Take your portrait back to the print shop.'
        : tally < 3
          ? 'Take these three pictures for Nina. Choose a space to walk to a good view.'
          : p.press.reviewed
            ? 'There’s one more face Nina wants in this set.'
            : 'The first three are ready for the print shop.';
  const action = !seen
    ? primary('meet-cards', 'Visit Nina ' + icon('right'))
    : done
      ? primary('visor', 'See it in the cab ' + icon('right'))
      : tally === 3
        ? primary('show-prints', p.press.reviewed && !last ? 'Pose for Nina' : 'Return to Nina')
        : request('meet-cards', 'Visit the shop', 'text-link');
  const loose = Array.from({ length: exposures - firstLoose }, (_, i) => i + firstLoose).filter((i) => roll.at(i));
  return `<div class="book-cover album-cover"><section class="book-inner photo-album" role="dialog" aria-modal="true" aria-label="Photographs">
    <header>${crest}<div><span class="mini">Dave’s spare lens</span><h2>Photographs</h2></div>
     ${primary('finder', icon('camera') + ' Camera')} ${closeX('Close album')}</header>
    <div class="pages">
      <div class="commission-top"><div><h3>Postcards for Nell</h3><p>${help}</p></div>${action}</div>
      <div class="contact-set">${[0, 1, 2, 3].map(print).join('')}</div>
      <div class="commission-top"><div><h3>Loose prints &nbsp;·&nbsp; ${loose.length} / ${exposures - firstLoose}</h3>
        <p>${loose.length ? 'Select a picture to open it.' : 'Take pictures anywhere you walk. Your six spaces are separate from Nell’s set.'}</p></div>
      </div>
      <div class="free-roll" aria-label="Loose prints">${Array.from({ length: exposures - firstLoose }, (_, i) => print(i + firstLoose)).join('')}</div>
      <div class="field-instructions"><div><b>Dave’s notes</b> <span>Drag to aim. Pinch to zoom. Freeze a moment to take your time.</span></div>
        <div class="film-keys">${bindings.keysIn('<span><kbd>V</kbd> Selfie</span><span><kbd>Q</kbd> Pose</span><span><kbd>F</kbd> Freeze</span><span><kbd>G</kbd> Grid</span><span><kbd>L</kbd> Exposure</span><span><kbd>T</kbd> Film</span><span><kbd>R</kbd> Reset</span><span><kbd>Space</kbd> Shutter</span>', 'lens')}</div>
      </div>
    </div>
    <footer><small>${roll.safe ? 'Saved on this device' : 'Session only'}</small>
      ${request('book','Journal','text-link')}${secondary('stationery','Make card')}${primary('walk','Town')}</footer>
  </section></div>`;
}

export function mountContacts(host: HTMLElement, roll: Roll) {
  host.querySelectorAll<HTMLImageElement>('img[data-contact]').forEach((e) => {
    const shot = roll.at(Number(e.dataset.contact));
    if (shot) e.src = shot.data;
  });
}

export function printName(roll: Roll, index: number) {
  const shot = roll.at(index);
  return subject(index) ? commissions[index].caption : shot ? views[shot.town] : '';
}

export function mountedPrint(roll: Roll, i: number, back = false, confirm = false) {
  const shot = roll.at(i);
  if (!shot) return '';
  const card = subject(i);
  const index = Array.from({ length: exposures }, (_, k) => k).filter((k) => !!roll.at(k));
  const nth = index.indexOf(i);
  const jump = (d: number) => 'show-card:' + index[(nth + d + index.length) % index.length];
  const arrow = (forward: boolean) =>
    `<button type="button" class="round print-jump" aria-label="${forward ? 'Next picture' : 'Previous picture'}" data-do="${jump(forward ? 1 : -1)}">${icon(forward ? 'right' : 'left')}</button>`;
  const art =
    card && back
      ? `<div class="postcard-back">
    <div class="hand"><h2>Postcard</h2><p>${letters[i]}</p><em>Pip</em></div>
    <div class="addressed">${postage(i)}<small>TO</small>
     <div>Nell</div><div>The first seat</div><div>Alderwick</div></div>
    </div>`
      : `<div class="photo-window"><img data-contact="${i}" alt="${printName(roll, i)}"></div>`;
  return `<section class="print-review from-album" aria-label="Photograph">
    <div class="proof-copy">
      <div class="photo-mount">${art}
      <header><div><small>${card ? 'For Nell · ' + two(i + 1) : 'Loose print · ' + two(i - firstLoose + 1)}</small><h2>${printName(roll, i)}</h2></div>
      <span>${stockLabel(shot.stock)}<br>${two(nth + 1)} / ${two(index.length)}</span></header></div>
      <footer class="review-actions">${
        confirm
          ? '<strong>Remove this print?</strong>' +
            request('show-card:' + i, 'Cancel', 'btn secondary') +
            primary('clear-card:' + i, 'Remove')
          : request('photos', 'Album', 'text-link') +
            (card
              ? request((back ? 'show-card:' : 'read-card:') + i, 'Turn over', 'text-link') +
                request(i === self ? 'pose-again' : 'photo-walk:' + i, 'Retake', 'text-link')
              : request('ask-clear:' + i, 'Remove', 'text-link')) +
            saveAction('export-card:' + i) +
            primary('walk', 'Town')
      }</footer>
      ${index.length > 1 && !confirm ? '<div class="navigate-prints">' + arrow(false) + arrow(true) + '</div>' : ''}
    </div>
    ${closeX('Close picture', 'photos')}
  </section>`;
}
