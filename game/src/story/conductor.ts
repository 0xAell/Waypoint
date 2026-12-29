import { nellId } from '../inside/timepiece';
import { address, readerText } from '../inside/reader';
import { finished } from '../news/editions';
import { icon } from '../ui/glyphs';
import { openNote } from './atlas';
import { request, two } from './buttons';
import { dayPass, dies } from './dayPass';
import { punches, count, keeper } from './duty';
import { cast, clippings, type Passage } from './route';
import './conductor.css';

const stamp = (i: number) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${dies[i]}"/></svg>`;

export function register(p: Passage) {
  const n = count(punches(p));
  const earned = keeper(p);
  return request(
    'tab:4',
    `<span class="register-hole">${earned ? icon('check') : n}<small> / 13</small></span>
    <span><b>Nell’s round</b><small>${earned ? 'Keeper of the line' : 'Your pass and the stops you’ve missed'}</small></span>
    ${icon('right')}`,
    'round-register',
  );
}

export type Job = [name: string, note: string, action: string, progress?: string];

// Use existing addresses, never grant a task or open a later stop from a shortcut.
export function errands(p: Passage, collecting = false): Job[] {
  const missing = cast.findIndex((_, i) => Math.floor(i / 3) <= p.stage && !p.served.has(i));
  const ahead = p.ready ? 'press' : 'tab:0';
  const next = missing !== -1 ? 'go:' + missing : p.stage === 3 ? 'go:9' : ahead;
  const until = p.ready ? 'Take the next drive.' : 'Help two neighbours to open the next drive.';
  const slip = clippings.findIndex((_, i) => !p.notes.has(i) && openNote(p, i));
  const boat = [0, 1, 2, 3, 4].find((i) => Math.ceil(i / 2) <= p.stage && !(p.letters & (1 << i)));
  const loose = p.luggage.findIndex((n, i) => i < p.stage && n < 3);
  const countUp = (n: number, total: number) => n + ' / ' + total;
  const boxes = count(p.subscribers);
  const route = boxes < p.stage * 2;
  const full = p.notes.size === 9;
  const dave = p.served.has(5);
  const first = dave ? '' : p.stage ? 'go:5' : ahead;
  const lens = p.stage ? 'Meet Dave in Lantern Arcade.' : until;
  const paper = finished(p.extra);
  return [
    [
      'A length of green',
      p.scarf ? 'Take the scarf to Professor Tock.' : 'Look under the seat at row twelve.',
      p.scarf ? 'go:0' : 'seat',
    ],
    [
      'The Night Reader',
      readerText[p.reader] + (p.reader === 0 ? ' has a book for you.' : '.'),
      'find:' + address(p.reader),
      countUp(p.reader, 4),
    ],
    ['All stations', 'Listen to every call on the timetable in row five.', 'sheet', countUp(p.callCount, 11)],
    [
      'A little water',
      p.cutting
        ? 'Water Mr Gale’s geranium in the cab.'
        : p.halfFare === 4
          ? 'Collect the cutting from Mrs Moss.'
          : 'Ride all three lines with Mrs Moss in row seven.',
      p.cutting ? 'plant' : 'moss',
    ],
    [
      'The late edition',
      paper > p.stage ? until : 'Set the word ladder in each issue. Mr Finch sits in row three.',
      paper > p.stage ? ahead : 'gazette',
      countUp(paper, 4),
    ],
    [
      'On the water',
      boat === undefined ? until : 'Walk to a mail boat, then click to unfold a letter.',
      boat === undefined ? ahead : 'mooring:' + boat,
      countUp(count(p.letters), 5),
    ],
    [
      'The paper round',
      collecting
        ? 'Bring the chicks home to Kappa first.'
        : route
          ? 'Ask Penny for the paper round. Deliver to every box.'
          : until,
      collecting ? 'gather' : route ? 'stand:0' : ahead,
      countUp(boxes, 6),
    ],
    [
      'The School Run',
      full ? 'Turn the tickets over on Nina’s table.' : slip !== -1 ? 'Collect the nine lost tickets for Nina.' : until,
      full ? 'printer' : slip !== -1 ? 'note:' + slip : ahead,
      countUp(p.notes.size, 9),
    ],
    ['The sun visor', !dave ? lens : 'Fill Nina’s order for postcards with Dave’s lens.', first || 'photos'],
    [
      'Golden wings',
      loose < 0 && !p.ready ? until : 'Choose Ride along, then Chase luggage. Keep three cases on each drive.',
      loose >= 0 ? 'repeat:' + loose : ahead,
      countUp(
        p.luggage.reduce((a, b) => a + b, 0),
        9,
      ),
    ],
    [
      'Above the rack',
      !dave ? lens : 'Deliver three letters with Marigold.',
      first || 'air',
      countUp(p.mail.filter((n) => n >= 0).length, 3),
    ],
    [
      'The full set',
      missing >= 0 ? 'Visit ' + cast[missing].name + ' for the next gift.' : until,
      next,
      countUp(p.served.size, 10),
    ],
    [
      'A driver’s choice',
      !p.served.has(9)
        ? p.stage === 3
          ? 'Meet the first driver under the clock.'
          : 'Help your neighbours to reach Alderwick Station.'
        : p.ends.size === 2 && !p.all
          ? 'Collect all ten gifts to unlock the third choice.'
          : 'Try each future at Alderwick Station.',
      !p.served.has(9) && p.stage === 3 ? 'go:9' : !p.served.has(9) || (p.ends.size === 2 && !p.all) ? next : 'pick',
      countUp(p.ends.size, 3),
    ],
  ];
}

const memories = [
  'Tock can make a winter of it now.',
  'Marmalade has a saucer of his own.',
  'You know the stops by ear.',
  'The cab’s in bloom.',
  'Four issues in the bag.',
  'Five little letters by water.',
  'Every doorstep got a copy.',
  'All nine tickets in one picture.',
  'Nell kept one in the cab.',
  'All nine cases accounted for.',
  'Three replies from the sky.',
  'Ten little thank-yous.',
  'Every way home.',
];

export function roundSheet(p: Passage, collecting: boolean) {
  const bits = punches(p);
  const all = keeper(p);
  const rows = errands(p, collecting).map(([label, note, key, tally], i) => {
    const done = bits & (1 << i);
    const text = `<i>${stamp(i)}</i><span><b>${label}</b><small>${done ? memories[i] : note}</small></span>
      <span class="punch-tally">${done ? icon('check') + '<span class="round-sr">Punched</span>' : (tally || '') + icon('right')}</span>`;
    return done ? `<div class="task-row punched">${text}</div>` : request(key, text, 'task-row');
  });
  return `<section class="night-record" aria-labelledby="night-round">
    <div class="round-ticket">
      <small>ALDERWICK TRANSIT &nbsp; / &nbsp; 13</small>
      <h3 id="night-round">Nell’s round</h3>
      <canvas role="img" aria-label="Pip’s conductor pass. ${count(bits)} of thirteen punches." width="1000" height="600"></canvas>
      <div class="round-report"><strong>${all ? 'Keeper of the line' : two(count(bits)) + ' of 13 punched'}</strong>
      ${request('keep-pass', icon('export') + ' Save pass', 'print-fare')}</div>
      <p>${all ? '“I set this watch by the first bus I ever drove. It’s yours now, Pip.”' : '“Take your time, Pip. There’s a watch in my top pocket for you when you’ve made all thirteen calls.”'} <b>— Nell</b></p>
      ${all ? request('gift:' + nellId, icon('clock') + ' See the watch', 'reward-pocket print-fare') : ''}
      ${request('tab:1', icon('left') + ' Keepsakes', 'back-to-list')}
    </div>
    <div class="night-stops">
      <h4>${all ? 'The whole line' : 'Choose a stop to visit'}</h4>
      ${rows.join('')}
    </div>
  </section>`;
}

export function proof(host: HTMLElement, p: Passage) {
  const canvas = host.querySelector<HTMLCanvasElement>('.night-record canvas')!;
  const photo = document.querySelector<HTMLImageElement>('[data-stamps]');
  const draw = () => {
    if (!canvas.isConnected) return;
    canvas.getContext('2d')!.drawImage(dayPass(punches(p), 1), 0, 0);
  };
  draw();
  if (photo && !photo.complete) {
    photo.loading = 'eager';
    void photo
      .decode()
      .then(draw)
      .catch(() => {});
  }
}
