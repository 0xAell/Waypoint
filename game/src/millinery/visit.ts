import { icon, crest } from '../ui/glyphs';
import type { Sound } from '../core/audio';
import { lines } from '../story/lines';
import { request, secondary } from '../story/buttons';
import type { Milliner } from './linnet';

const questions = [
  ['hat', 'Did you make it?'],
  ['maker', 'Who was it for?'],
  ['order', 'Just six?'],
  ['first', 'What did you do?'],
  ['bride', 'She wore it?'],
  ['aisle', 'One fare or four?'],
  ['fare', 'Let them sleep'],
  ['lull', 'Back to the aisle'],
] as const;

const birds = ['Thimble', 'Velvet', 'Bobbin'];
const thread = ['#785035', '#176758', '#335478'];
const cherries = `<svg class="hat-fruit" viewBox="0 0 76 65" aria-hidden="true">
  <path fill="#216751" d="M44 13Q24-9 4 14Q18 28 44 13M43 13Q67 8 68 30Q49 30 43 13"/>
  <path fill="none" stroke="#acba7b" stroke-width="2" d="M45 13Q28 11 14 14M41 12Q55 14 62 25"/>
  <path fill="none" stroke="#553f2a" stroke-width="3" d="M23 43Q39 35 44 5Q43 30 57 47"/>
  <path fill="#b62740" d="M14 33c10-1 5 5 15 3c15-2 15 29-5 27-22-2-24-30-10-30M47 33c9-4 6 1 14-3 14-8 22 18 5 25-16 8-29-17-19-22"/>
  <path fill="#881634" d="M7 42q12 25 30 5c-5 26-32 15-30-5M46 38q14 21 27 0c3 20-24 26-27 0"/>
  <path stroke="#ffe490" stroke-linecap="round" stroke-width="4" d="M13 41l3-2m36 1 2-2"/>
  </svg>`;

// The three thread cards run from left to right in the same order as the birds on screen.
const badge = (i: number) => `<svg viewBox="0 0 58 55" aria-hidden="true" fill="${thread[i]}">
  <path d="M4 39q-3-24 18-30L16 3l11 4 1-7 5 8 12-3-6 7q16 5 15 26L42 50H17Z"/>
  <path fill="#ba3143" d="M8 36q4-16 19-4 13-10 23 3-4 19-20 19Q12 53 8 36"/>
  <path fill="#ed7738" d="M16 41q13-11 26 0-4 12-13 11-8 0-13-11"/>
  <path fill="#2b1724" d="M11 28a7 7 0 1 0 14 0 7 7 0 1 0-14 0M33 28a7 7 0 1 0 14 0 7 7 0 1 0-14 0"/>
  <path fill="#fff8d5" d="M14 26a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M36 26a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0"/>
  <path fill="#fed55a" d="M22 35l7-4 8 4-8 7z"/>
</svg>`;

export function millinery() {
  return `<section class="hat-scene" aria-label="The wedding hat">
 ${secondary('walk', icon('left') + ' Back to the aisle')}
 <div class="hat-swatch"><section>
 <header>${cherries}<div><small>Row nine · Milliner</small><strong>Miss Linnet</strong></div>
 <button class="hat-repeat" data-do="hat:repeat" aria-label="Hear that again">${icon('sound')}</button></header>
 <p aria-live="polite" class="hat-voice"></p>
 <div class="hat-choices">
 ${request('hat:more', '<span></span>' + icon('right'), 'hat-ask')}
 ${request('hat:punchCall', crest + ' Greet softly', 'hat-punchCall')}
 </div>
 <div class="hat-larks">${birds.map((name, i) => request('hat:' + name.toLowerCase(), badge(i) + name, 'hat-pin')).join('')}</div>
 </section></div>
 </section>`;
}

export class Hatbox {
  private question = 0;
  private hue: HTMLElement;
  private line: HTMLElement;
  private text: HTMLElement;
  private badges: HTMLElement[];
  private delay = 0;
  private last = '';
  constructor(
    scope: HTMLElement,
    private actor: Milliner,
    private sound: Sound,
    private say: (key: string) => void,
    private leave: () => void,
  ) {
    this.hue = scope.querySelector('.hat-swatch')!;
    this.line = scope.querySelector('.hat-voice')!;
    this.text = scope.querySelector('.hat-ask span')!;
    this.badges = Array.from(scope.querySelectorAll('.hat-pin'));
    this.cue('hat');
  }
  get listening() {
    return this.delay > 0;
  }
  private caption(text: string) {
    if (text !== this.line.textContent) this.line.textContent = text;
  }
  private cue(key: string) {
    this.last = key;
    this.delay = 0;
    this.hue.classList.remove('singing');
    this.text.textContent = questions[this.question][1];
    this.caption(lines.linnet[key][0]);
    for (let i = 0; i < 3; i++) this.badges[i].setAttribute('aria-pressed', String(birds[i].toLowerCase() === key));
    this.say(key);
  }
  action(action: string) {
    if (action === 'more') {
      if (this.question >= questions.length - 1) return this.leave();
      this.cue(questions[++this.question][0]);
      return;
    }
    if (action === 'repeat') {
      if (this.listening) return;
      if (this.last !== 'all') return this.cue(this.last);
      action = 'punchCall';
    }
    if (action === 'punchCall') {
      if (this.listening) return;
      this.sound.hush();
      this.actor.punchCall();
      this.sound.fx('punchCall');
      this.delay = 3.27;
      this.hue.classList.add('singing');
      this.caption('Two quiet clicks…');
      for (const b of this.badges) b.setAttribute('aria-pressed', 'false');
      return;
    }
    if (birds.some((b) => b.toLowerCase() === action)) this.cue(action);
  }
  step(dt: number) {
    // Use the simulation clock so the call and response can be paused at
    // any point. Picking a bird or returning to the aisle cancels the reply.
    if (this.listening) {
      this.delay -= dt;
      if (this.delay <= 0) this.cue('all');
      else if (this.delay <= 0.8) this.caption('And one last peep from Bobbin.');
      else if (this.delay <= 2.08) this.caption('Velvet sings a long, rolling trill.');
      else if (this.delay <= 2.6) this.caption('Thimble chirps twice.');
    }
    for (let n = 0; n < 3; n++) {
      const b = this.badges[n],
        lit = this.actor.birds[[1, 2, 0][n]].calling;
      if (lit !== b.classList.contains('calling')) b.classList.toggle('calling', lit);
    }
  }
}
