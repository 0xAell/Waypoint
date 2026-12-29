import { crest, icon } from '../ui/glyphs';
import { letters } from '../air/courier';
import { openNote, title } from './atlas';
import { whaleNames } from './album';
import { request, two } from './buttons';
import { districtCut, stampBlock } from './etching';
import { cast, chapters, clippings, fareStubs, endings, type Passage } from './route';
import { register } from './conductor';
import { seal } from './seals';

function joiner(label: string, count: string, code: string, link = '') {
  return `<h3 class="file-title" id="file-${code}" tabindex="-1"><span>${label}</span>${count ? '<small>' + count + '</small>' : ''}<i></i>${link}</h3>`;
}
const sum = (x: number, y: number) => x + ' / ' + y;
const step = (code: string, name: string) => request(code, name + ' ' + icon('right'), 'browse-link');
const fold = (index: number, n: number, what: string) =>
  `<span role="img" aria-label="${n} of three ${what}">${Array.from({ length: 3 }, (_, j) => `<i class="${j < n ? 'nicked' : ''}">${index ? '<span></span>' : ''}</i>`).join('')}</span>`;

function transfers(p: Passage) {
  return `<div class="trip-history">${stampBlock()}${chapters
    .map((place, i) => {
      const done = i < p.stage;
      const ready = i === p.stage && p.ready;
      const here = i === p.stage;
      const earned = p.arches[i] + p.luggage[i];
      return `<article class="journey-stamp colour-${i} ${done ? 'collected' : here ? 'now' : 'future'}">
      <div class="ink-top"><span>Line 13 · ${two(i + 1)}</span><b>${done ? 'Punched' : ready ? 'Ready' : here ? 'Here' : 'Later'}</b></div>
      <div class="cancellation">
        ${districtCut(i)}
        <div><b>${place.name}</b><small>${place.stamp}</small></div>
      </div>
      <div class="perforation"></div>
      ${
        done
          ? `<div class="punch-divisions"><div>Lights${fold(0, p.arches[i], 'road lights')}</div><div>Cases${fold(1, p.luggage[i], 'cases')}</div></div>`
          : `<p>${ready ? 'Collect your stamp at the punch.' : here ? (p.done ? 'Help one more neighbour to start this drive.' : 'Help two neighbours to start this drive.') : 'Find the ' + place.item.toLowerCase() + ' in ' + place.name + '.'}</p>`
      }
      ${done ? step('repeat:' + i, earned === 6 ? 'Replay drive' : 'Drive again') : ready ? step('press', 'To the punch') : here ? step('tab:0', 'Back to the map') : '<span class="stamp-wait">' + icon('wheel') + ' ' + place.destination + '</span>'}
    </article>`;
    })
    .join('')}</div>`;
}

function gifts(p: Passage) {
  return (
    `<div class="gift-list">` +
    cast
      .map((n, i) => {
        const done = p.served.has(i);
        const accessible = Math.floor(i / 3) <= p.stage;
        const label = done ? n.keepsake : n.title;
        const tiny = `<span class="display-piece" style="--offset-x:${(i % 5) * 25}%;--offset-y:${i < 5 ? 0 : 100}%" aria-hidden="true"></span>`;
        const hint = done
          ? 'Inspect ' + icon('expand')
          : accessible
            ? 'Visit ' + icon('right')
            : title(Math.floor(i / 3));
        return `<button type="button" class="kept-item ${done ? 'received' : accessible ? 'meet' : 'wrapped'}" data-do="${done ? 'gift:' : 'go:'}${i}" ${!accessible ? 'disabled' : ''}>
      <span class="kept-icon">${done ? tiny : seal(i)}</span>
      <span class="engraved"><small>${two(i + 1)} · ${n.name}</small><b>${label}</b>
      <span class="${done ? 'handle-gift' : 'next-errand'}">${hint}</span></span>
    </button>`;
      })
      .join('') +
    '</div>'
  );
}

function photographs(p: Passage) {
  if (!p.served.has(5))
    return `<div class="handwritten">${seal(5)}
    <p>Dave keeps a spare lens. Find him by the arcade and he’ll show you how to use it.</p>
    ${p.stage ? step('go:5', 'Find Dave') : ''}</div>`;
  return `<div class="kept-press">
      ${request('photos', icon('camera') + '<span><b>Postcards for Nell</b><small>' + (p.press.delivered ? 'One for the shop and one for the visor.' : 'Use Dave’s lens on foot. Visit Nina to make a set.') + '</small></span><strong>Open album ' + icon('right') + '</strong>', 'camera-commission')}
    </div>
    <h4 class="lens-heading">Dave’s photographs ${step('go:5', 'Visit Dave')}</h4>
    <div class="photo-strip">${whaleNames.map((name, i) => `<button class="print" data-do="plate:${i}" aria-label="Enlarge ${name}’s photograph"><img data-print="${i}" alt="${name} in the rafters" hidden><span>${name}</span></button>`).join('')}</div>
    ${joiner('Marigold’s air mail', sum(p.mail.filter((n) => n >= 0).length, 3), 'mail', step('air', 'Departures'))}
    <div class="letter-tray">${letters
      .map((l, i) => {
        const delivered = p.mail[i] >= 0;
        return `<article class="kept-letter ${delivered ? 'posted' : 'counter'}">
        <small>${l.cargo}</small><b>${l.place}</b>
        ${delivered ? '<p>“' + l.secret + '”</p>' : '<p>' + l.time + ' · ' + l.wind + '</p>'}
        ${step('flight:' + i, delivered ? 'Fly again · ' + p.mail[i] + '/13' : 'Fly out')}
      </article>`;
      })
      .join('')}</div>`;
}

function uniform(p: Passage) {
  return `<div class="uniform-tray">
    <article class="${p.wings ? 'earned' : ''}">${crest}<div><b>Golden wings</b><p>${p.wings ? 'Issued to Pip by Lost Property.' : 'Choose Ride along, then Chase luggage. Find three cases on each drive.'}</p></div></article>
    <article class="${p.pressCard ? 'earned' : ''}"><span class="press-id">PRESS</span><div><b>Press card</b><p>${p.pressCard ? 'Night correspondent for the Finch &amp; Anchor.' : 'Set all four word ladders with Mr Finch in row three.'}</p></div></article>
    <article class="${p.postman ? 'earned' : ''}">${seal(8)}<div><b>Air mail cap</b><p>${p.postman ? 'Signed for by Marigold.' : 'Help Dave and deliver all three letters above the luggage rack.'}</p></div></article>
  </div>`;
}

function futures(p: Passage) {
  return (
    `<div class="future-file">` +
    Object.entries(endings)
      .map(([key, d], i) => {
        const done = p.ends.has(key as keyof typeof endings);
        return `<article class="choice-colour-${i} ${done ? 'elected' : ''}"><span>${done ? icon('check') : two(i + 1)}</span><div>
        <b>${d.name}</b><p>${done ? d.detail : key === 'bridge' && !p.all ? 'Collect all ten gifts, then return to the station.' : p.stage === 3 ? d.label : 'Meet the first driver at Alderwick Station.'}</p>
        </div></article>`;
      })
      .join('') +
    '</div>'
  );
}

export function collection(p: Passage) {
  const list = [
    ['stamps', 'Drives'],
    ['gifts', 'Gifts'],
    ['photos', 'Photos'],
    ...(p.served.has(5) ? [['mail', 'Air mail']] : []),
    ['uniform', 'Uniform'],
    ['futures', 'Futures'],
  ];
  return `<div class="inventory ledger">
    <div class="file-ribbon" role="group" aria-label="Jump to">
      ${list.map(([key, name]) => request('leaf:' + key, name, 'file-jump')).join('')}
    </div>
    <div class="shelf-pair">
      ${register(p)}
      ${p.records.length ? request('records','<span class="wax"></span><span><b>Voices of Alderwick</b><small>Read or replay dialogue</small></span>'+icon('right'),'listen-index'):''}
    </div>
    ${joiner('Route stamps', sum(p.stage, 3), 'stamps')}
    ${transfers(p)}
    ${joiner('Gifts', sum(p.served.size, cast.length), 'gifts', step('tab:0', 'See map'))}
    ${gifts(p)}
    ${joiner('Photographs', '', 'photos')}
    ${photographs(p)}
    ${p.cutting ? '<div class="handwritten">' + seal(11) + '<p>Mr Gale’s geranium is riding up front. ' + (p.watered ? 'You’ve coaxed every bud open.' : 'Give it a little water.') + '</p>' + step('plant', 'Visit the cab') + '</div>' : ''}
    ${joiner('Uniform', sum(Number(p.wings) + Number(p.postman) + Number(p.pressCard), 3), 'uniform')}
    ${uniform(p)}
    ${joiner('Futures', sum(p.ends.size, 3), 'futures', p.stage === 3 ? step('go:9', 'See the driver') : '')}
    ${futures(p)}
    ${request('leaf:top', icon('book') + ' Back to the index', 'to-index')}
  </div>`;
}

export function tickets(p: Passage) {
  const full = p.notes.size === clippings.length;
  const desk = p.press.printed
    ? 'See The School Run'
    : full
      ? 'Take all nine to Nina'
      : p.press.visited
        ? 'Back to Nina'
        : 'Visit Nina’s print shop';
  const hint = p.press.printed
    ? 'The picture on the back of all nine tickets.'
    : full
      ? 'Nina can put them together.'
      : 'Found along both quays. Keep them for the printer.';
  return `<div class="inventory ticket-file">
    ${joiner('Lost property', sum(p.notes.size, clippings.length), 'slips')}
    <div class="press-invite">
      ${request(p.press.printed ? 'impression' : 'printer', seal(10) + '<span><b>' + desk + '</b><small>' + hint + '</small></span>' + icon('right'), 'ticket-punch')}
    </div>
    <div class="ticket-rail">
      ${clippings
        .map((ticket, i) => {
          const found = p.notes.has(i);
          const location = chapters.filter((c) => ticket.z < c.end).length;
          const active = openNote(p, i);
          const side = ticket.x < 0 ? 'West' : 'East';
          const caption = found ? ticket.name : side + ' quay';
          return `<article class="fare-slip colour-${location} ${found ? 'found' : active ? 'available' : 'unissued'}">
          <div class="fare-body">
            <div class="way-type"><small>${title(location)}</small><span>${found ? icon('expand') : '№ 13'}</span></div>
            <b>${caption}</b>
            ${found ? '<p>' + ticket.text + '</p>' : active ? step('note:' + i, 'Find ticket ' + two(i + 1)) : '<p class="future-ticket">Further down the line</p>'}
            ${found && i === 0 ? step('moss', p.cutting ? 'Sunday service' : 'Visit row seven') : ''}
            <small class="serial">BW · 0013 – ${two(i + 1)} ${found ? '&nbsp; / &nbsp;' + side.toUpperCase() : ''}</small>
          </div>
          ${found ? `<button type="button" aria-label="Inspect ticket ${two(i + 1)}" data-do="examine:${i}" class="perforated" title="Look at both sides">` : '<div class="perforated">'}<small>${found ? fareStubs[i] : side + ' quay'}</small><strong>${two(i + 1)}</strong>
          ${found ? '<span class="nicked"></span></button>' : icon('ticket') + '</div>'}
        </article>`;
        })
        .join('')}
    </div>
  </div>`;
}

export function bindCollection(root: HTMLElement) {
  const leaf = root.querySelector<HTMLElement>('.gift-list');
  const sheet = document.querySelector<HTMLImageElement>('img[data-gifts]');
  if (leaf && sheet && leaf.querySelector('.display-piece')) {
    leaf.style.setProperty('--cabinet', 'url("' + sheet.src + '")');
  }
}

export function leaf(root: HTMLElement, key: string) {
  const paper = root.querySelector<HTMLElement>('.pages');
  if (!paper) return;
  if (key === 'top') {
    paper.scrollTop = 0;
    paper.querySelector<HTMLButtonElement>('.file-jump')?.focus({ preventScroll: true });
    return;
  }
  const place = [...paper.querySelectorAll<HTMLElement>('.file-title')].find((el) => el.id === 'file-' + key);
  if (!place) return;
  place.focus({ preventScroll: true });
  paper.scrollTop += place.getBoundingClientRect().top - paper.getBoundingClientRect().top - 12;
}
