import { names } from '../inside/shops';
import { bindings } from '../core/bindings';
import { primary, secondary } from './buttons';
import './visiting.css';

// Shop stationery, written on both faces. Never required for a crossing.
// Keep each side short enough to read while watching the person's hands.
const scraps: Record<number, [string, string, string]> = {
  0: [
    'Claim check',
    'Brown bowler. Left in June. Warm to the touch.',
    'Keep it upside down. A robin has laid four eggs in it.',
  ],
  1: [
    'Oven book',
    'One loaf for Gus, paid in full with a length of pipe.',
    'Nell wants both ends. Keep the middle for Gus.',
  ],
  2: [
    'Standing order',
    'One pot, two cups and a saucer for Marmalade.',
    'Milk in the saucer first. We learnt that the hard way.',
  ],
  6: ['Small ads', 'Lost one small harbour. Last seen on the number 13.', 'Found. Please bring a large towel.'],
  9: [
    'Stocktake',
    'Six apples. One brass weight. A tiny tooth mark.',
    'Paint the weight blue before we open tomorrow.',
  ],
  12: [
    'Window cards',
    'Keep a loose print with Dave’s lens. Look for it here.',
    'Six spaces, one for each loose print in your album.',
  ],
  13: [
    'Night ledger',
    'Incoming tide delayed. Driver helping a passenger.',
    'New arrival time, ten minutes after the ducks.',
  ],
  14: ['Stage door', 'Flowers for the lady who plays the moon.', 'Mind the stems. They catch in her silver gloves.'],
  17: [
    'Kitchen chit',
    'Order for the little house. One bowl of soup, no spoon.',
    'Stand well back. It likes to dip its feet.',
  ],
  19: [
    'Sorting slip',
    'All letters addressed to Yesterday go in the red bag.',
    'Empty the red bag first thing yesterday morning.',
  ],
};

export function counterTicket(shop: number, touch: boolean) {
  const [kind, front] = scraps[shop];
  const cap = (key: string) => (touch ? '' : bindings.cap(key, 'walk') + ' ');
  return `<div class="shop-stop" data-shop="${shop}">
    <aside aria-label="${kind}">
      <header><strong>${names[shop]}</strong><span>${kind}</span></header>
      <p aria-live="polite">${front}</p>
    </aside>
    <footer>${(shop===12 ? primary('stationery','Make card') + secondary('punchCall', cap('H')+'Greet') : primary('punchCall',cap('H')+'Greet')) + secondary('walk',cap('E')+'Leave')}</footer>
  </div>`;
}

export function turnTicket(content: HTMLElement) {
  const slip = content.querySelector<HTMLElement>('.shop-stop');
  if (!slip) return;
  const back = slip.toggleAttribute('data-back');
  slip.querySelector('p')!.textContent = scraps[Number(slip.dataset.shop)][back ? 2 : 1];
}

// Nina sent five scraps of exercise paper home on the night the water
// rose. The dates washed out. The skippers remember their order.
const letters = [
  ['Dad, the sea came up to my desk today. I saved my sums.', 'Then I thought about it a bit and put them back.'],
  ['We made a sail out of the big map in the hall.', 'Miss says it’s the furthest we’ve ever got in geography.'],
  ['I can see the lights of our street from the boat.', 'I know which one is ours. You left the little one on.'],
  ['We came past the shop. Every clock had stopped.', 'I knocked on the side of the boat. Did you hear it?'],
  ['Dad, I’m on the bus. You can start the clocks now.', 'I kept your end of the scarf warm. Love, Nina.'],
];

const sender = (i: number) => 'Nina to Dad · ' + (i + 1) + ' of 5';

export function oldNote(i: number, name: string, touch: boolean) {
  const cap = (key: string) => (touch ? '' : bindings.cap(key, 'walk') + ' ');
  return `<div class="shop-stop small-post" data-post="${i}">
    <aside aria-label="School post">
      <header><strong>${sender(i)}</strong><span>${name} · Boat post</span></header>
      <p aria-live="polite">${letters[i][0]}</p>
    </aside>
    <footer>${primary('punchCall', cap('H') + '<b>Turn over</b>') + secondary('walk', cap('E') + 'Leave')}</footer>
  </div>`;
}

export function turnLetter(content: HTMLElement, i: number, marks: number) {
  const card = content.querySelector<HTMLElement>('.small-post')!;
  const all = marks === 31;
  const step = (Number(card.dataset.page || 0) + 1) % (all ? 4 : 2);
  const reply = step > 1;
  card.dataset.page = String(step);
  card.toggleAttribute('data-back', reply);
  card.querySelector('strong')!.textContent = reply ? 'Dad to Nina' : sender(i);
  card.querySelector('p')!.textContent =
    step === 3
      ? 'I’ve set them five minutes fast. Five more minutes to walk you to school.'
      : step === 2
        ? 'Two short, one long. I’d know your knock in a room full of clocks.'
        : letters[i][step];
  card.querySelector('b')!.textContent = step === 1 && all ? 'Read reply' : step === 3 ? 'Nina’s letter' : 'Turn over';
  return step % 2 === 1;
}
