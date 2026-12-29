import type { Interior } from '../inside/town';
import type { Sound } from '../core/audio';
import { icon, crest } from '../ui/glyphs';
import { initial, visit } from '../ui/focus';
import { request, secondary } from '../story/buttons';
import { lines } from '../story/lines';
import { extra, issues, finished, TypeCase } from './editions';
import { blockPrint } from './linocut';
import { printExtra } from './stoppress';

const rewind = `<button class="repeat-finch" aria-label="Repeat dialogue" data-do="voice">${icon('sound')}</button>`;
const title = 'Finch &amp; Anchor';

export function desk() {
  return `<div class="night-desk">
    ${secondary('walk', icon('left') + ' Back to the aisle')}
    <section class="ink-column" aria-label="Mr Finch">
      <h2>Mr Finch <small>Night editor</small></h2>${rewind}
      <p aria-live="polite"></p>
    </section>
    <div class="galley" aria-label="Finch and Anchor"></div>
  </div>`;
}
function front(n: number) {
  const { headline, copy, ad } = n === 4 ? extra : issues[n];
  return `<div class="letterpress-art">
   <h2>${headline}</h2>
   <figure>
      <img src="${blockPrint(n)}" alt="">
      <p>${copy}</p>
   </figure>
   <aside>${ad}</aside>
 </div>`;
}

function puzzle(g: TypeCase, stage: number) {
  const { clue, step, paper, run } = g;
  const order = [paper.start, ...paper.ladder.slice(0, step).map((a) => a[0])];
  const count = finished(run);
  if (!clue) {
    const title = count === 4 ? 'A new correspondent' : 'All four words in print';
    const text =
      count === 4
        ? 'Finch slips a press card into your cap. You’ve made the front page.'
        : count > stage
          ? 'Find the next edition here after the next drive.'
          : 'You can still play the other editions in this rack.';
    return `<div class="set-news">
     <div class="proof-stamp">Set in type</div>
     <h3>${title}</h3>
     <p>${text}</p>
     <ol>${order.map((v, i) => `<li><strong>${v}</strong> ${i ? paper.ladder[i - 1][1] : 'First word'}</li>`).join('')}</ol>
    </div>`;
  }
  const [answer, question, rack] = clue;
  const where = g.which;
  const other = (kind: string, letters: string, marked: number, pick: number) =>
    [...letters]
      .map(
        (letter, i) =>
          `<button class="${kind}-block ${marked === i ? 'marked' : ''}" aria-label="${kind === 'spot' ? 'Change' : 'Use'} ${letter}, position ${i + 1}"
      aria-pressed="${pick === i}" data-do="news:${kind}-${i}">${letter}</button>`,
      )
      .join('');
  let action = 'Pick a letter in the word and its replacement.';
  if (g.mistake) action = g.mistake + ' doesn’t fit. Try another pair.';
  if (g.spot !== -1) action = `Choose a new letter for the ${g.word[g.spot]}.`;
  if (g.key !== -1) action = `Where does the ${rack[g.key]} go?`;
  if (g.hint === 1) action = `Change the ${['first', 'second', 'third', 'last'][where]} letter.`;
  if (g.hint === 2) action = `Select ${g.word[where]} in the word and ${answer[where]} in the tray.`;
  return `<div class="news-puzzle">
    <div class="word-title"><h2>Word ladder</h2>
      <span>Clue ${step + 1} / 4</span>
    </div>
    <div class="ink-rungs" aria-label="Set words">${order.map((o) => `<span>${o}</span>`).join('')}<span>?</span></div>
    <p class="ink-question" aria-live="polite">${question}</p>
    <div class="ink-word" role="group" aria-label="Word to change">${other('spot', g.word, g.hint ? where : -1, g.spot)}</div>
    <p class="ink-action ${g.mistake && !g.hint ? 'ink-err' : ''}" role="status">${action}</p>
    <div class="ink-keys" role="group" aria-label="Choose a new letter">${other('key', rack, g.hint === 2 ? g.change : -1, g.key)}</div>
 </div>`;
}

export class Desk {
  private holder: HTMLElement;
  private words: HTMLElement;
  private game: TypeCase;
  private bonus = false;
  private back = false;
  private current = '';
  private next = -1;
  private taught = false;
  constructor(
    inside: HTMLElement,
    private w: Interior,
    private sound: Sound,
    private say: (key: string) => void,
  ) {
    this.holder = inside.querySelector('.galley')!;
    this.words = inside.querySelector('.ink-column p')!;
    const p = w.pass;
    this.game = new TypeCase(p.extra);
    const first = p.extra.every((n) => n === -1);
    this.select(finished(p.extra) === 4 ? 4 : p.stage, first);
  }
  private tell(key: string) {
    if (key === this.current) return;
    this.current = key;
    this.words.textContent = lines.finch[key][0];
    this.say(key);
  }
  private turn() {
    this.sound.fx('paper', 0.939 + this.game.issue * 0.046);
    this.w.finch.rustleAt(this.w.elapsed);
  }
  private select(n: number, first = false) {
    const p = this.w.pass;
    const all = finished(p.extra) === 4;
    const special = n === 4 && all;
    if (!special && !this.game.open(n, p.stage)) return;
    if (!special) p.save();
    this.w.finch.edition = n;
    this.bonus = special;
    this.back = false;
    this.turn();
    this.tell(first ? 'intro' : special ? 'copy' : issues[n].cue);
    this.show();
  }
  private show(keep = false) {
    const g = this.game,
      p = this.w.pass;
    const index = this.bonus ? 4 : g.issue,
      district = this.bonus ? 'Special edition' : g.paper.district;
    const all = finished(p.extra) === 4;
    this.next = issues.findIndex((_, n) => n <= p.stage && p.extra[n] < 4 && n !== g.issue);
    const edition = `<nav class="ink-archive" aria-label="Newspaper editions">
       <span>Issues</span>${[0, 1, 2, 3, ...(all ? [4] : [])]
         .map(
           (i) =>
             `<button data-do="news:issue-${i}" aria-label="${i === 4 ? 'Extra' : issues[i].district + (i > p.stage ? ' · After drive ' + i : '')}"
           title="${i === 4 ? 'Extra' : issues[i].district}" aria-pressed="${i === index}" ${i !== 4 && i > p.stage ? 'disabled' : ''}>
          ${i === 4 ? 'Extra' : i + 1}${p.extra[i] === 4 ? icon('check') : ''}
        </button>`,
         )
         .join('')}
      </nav>`;
    let tools = '';
    if (this.bonus) tools = request('news:save', icon('export') + ' Save the front page', 'news-forward');
    else if (!this.back)
      tools = request(
        'news:flip',
        (g.clue ? (g.step ? 'Continue word ladder' : 'Play word ladder') : 'Read the answers') + icon('right'),
        'news-forward',
      );
    else {
      tools = request('news:flip', icon('left') + ' Front page', 'news-link');
      if (g.clue)
        tools += request(
          'news:hint',
          icon('lamp') + (g.hint === 2 ? 'Shown' : g.hint ? 'More help' : 'Hint'),
          'news-link',
          g.hint === 2,
        );
      else if (all) tools += request('news:issue-4', 'Read extra' + icon('right'), 'news-forward');
      else if (this.next >= 0)
        tools += request('news:issue-' + this.next, 'Issue ' + (this.next + 1) + icon('right'), 'news-forward');
      else tools += request('walk', 'Back to the aisle', 'news-forward');
    }
    const active = document.activeElement;
    const focus =
      active instanceof HTMLButtonElement && this.holder.contains(active) && active.matches(':focus-visible');
    const prev = focus && active.dataset.do;
    const before = this.holder.querySelector('.edition-page')?.scrollTop ?? 0;
    const serial = this.bonus ? 'Extra' : 'No. ' + (321 + index);
    this.holder.innerHTML = `${edition}
      <section class="ink-paper ${this.back ? 'ink-back' : ''} ${keep ? '' : 'ink-unfold'}">
        <div class="edition-page" tabindex="0">
          <header>
           <div><i>${serial}</i><h1>${title}</h1><i>${this.bonus ? 'Free' : '1d'}</i></div>
           <h3><b>Alderwick</b>${crest}<b>${district}</b></h3>
          </header>
          ${this.back ? puzzle(g, p.stage) : front(index)}
        </div>
        <footer>${tools}</footer>
      </section>`;
    const scroll = this.holder.querySelector('.edition-page')!;
    if (keep) scroll.scrollTop = before;
    if (focus) {
      const selector = keep && prev ? `[data-do="${prev}"]|` : '';
      visit(initial(this.holder, selector + '.spot-block|.news-forward|.news-link'));
    }
  }
  action(value: string) {
    const [action, number] = value.split('-');
    const index = Number(number);
    if (action === 'issue') {
      if (index === this.w.finch.edition && !this.back) return;
      return this.select(index);
    }
    if (this.bonus) {
      if (action === 'save') {
        printExtra();
        this.sound.fx('stamp');
      }
      return;
    }
    const g = this.game;
    if (action === 'flip') {
      this.back = !this.back;
      this.turn();
      if (this.back && !this.taught && g.clue) {
        this.taught = true;
        this.tell('rules');
      }
      this.show();
      return;
    }
    if (!this.back) return;
    const event = g.choose(action, index);
    if (event === 'skip') return;
    if (event === 'miss') this.sound.fx('bump', 0.78);
    else if (event === 'placed') this.sound.fx('wood', 1.17 + index * 0.06);
    else if (event === 'hint') {
      this.tell('rules');
      this.sound.fx('button');
    } else {
      this.sound.fx(event === 'set' ? 'press' : 'stamp', 0.85 + 0.12 * g.step);
      this.w.pass.save();
      if (event === 'done' || event === 'all') {
        this.tell(event === 'all' ? 'extra' : ['school', 'pencil', 'lovely'][finished(g.run) - 1]);
      } else if (g.step === 2) this.tell('wait');
    }
    this.show(event !== 'done' && event !== 'all');
  }
  key(code: string) {
    if (code === 'KeyF' && !this.bonus) this.action('flip');
    if (code === 'KeyH') this.action('hint');
    if (/^Digit[1-4]$/.test(code)) this.action('spot-' + (Number(code.at(-1)) - 1));
  }
}
