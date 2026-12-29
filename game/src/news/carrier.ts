import { request } from '../story/buttons';
import { names } from '../inside/shops';
import { halts, type BackStep } from '../inside/backStep';
import { icon } from '../ui/glyphs';
import { type PaperRound, roundCount, wholeRound } from './round';
import type { Passage } from '../story/route';
import './carrier.css';

export const endpoint = (at: number, stage: number) => (at * 2 <= stage ? stage : 0);
const press = `<svg class="late-copy" width="34" height="32" viewBox="0 0 38 34" stroke-width="2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">
  <path d="M2 28V10h5m0-6h28v22q0 4-4 4H5a3 3 0 0 1-3-3q5 3 5-2V4Z"/>
  <path d="M12 9h18M12 24h18m-6-6h6m-6-5h6"/><path d="M12 13h8v7h-8z" fill="currentColor" stroke="none"/>
</svg>`;

export function offer(at: number, stage: number) {
  const end = endpoint(at, stage);
  const n = 2 * Math.abs(end - at);
  return request(
    'rail:paper',
    `
    <span class="line-numeral">${press}</span><span><b>Paper round</b><small>${n} papers to ${halts[end].short}</small></span>${icon('right')}`,
    'line-choice special-delivery',
  );
}

export const board = (touch: boolean) => `<div class="paper-route" hidden>
  <section class="paper-status">
    <header>${press} <div><small>Finch &amp; Anchor</small><strong>Paper round</strong></div></header>
    <div class="round-score" aria-live="polite"></div>
  </section>
  <footer>
    <button class="throw-paper" type="button" data-do="rail:throw">
      <i class="timing" aria-hidden="true"><i></i><b></b></i>
      <span>${touch ? '' : '<kbd>Space</kbd>'} <b>Wait for the flag</b></span>
    </button>
    ${request('rail:leave', 'Next stop', 'end-round')}
  </footer>
</div>`;

export class Carrier {
  private shell;
  private exit;
  private line;
  private face;
  private legend;
  private position;
  private count;
  private last = '';
  private text = '';
  private cls = '';
  private lastMark = '';
  constructor(host: HTMLElement) {
    const el = (selector: string) => host.querySelector<HTMLElement>('.paper-route ' + selector)!;
    this.shell = host.querySelector<HTMLElement>('.paper-route')!;
    this.exit = el('.end-round');
    this.line = el('.paper-status strong');
    this.face = el('.throw-paper');
    this.legend = el('.throw-paper span b');
    this.position = el('.timing b');
    this.count = el('.round-score');
  }
  update(r: BackStep) {
    const f = r.paper;
    this.shell.hidden = !f || r.requesting;
    if (!f || r.requesting) return;
    this.exit.hidden = !r.mayStop;
    const fresh = f.reply && f.reply.age < 0.638 ? f.reply : undefined;
    let flag = 'wait',
      label = 'Wait for the flag';
    if (fresh) {
      flag = fresh.kind === 'hit' ? 'caught' : 'miss';
      label = ({ early: 'Too early', late: 'Too late', hit: 'Delivered', past: 'Missed' } as const)[fresh.kind];
    } else if (f.done) {
      flag = 'finish';
      label = f.score === f.stops.length ? 'Every copy delivered' : f.score + ' of ' + f.stops.length + ' delivered';
    } else if (f.toss) {
      flag = 'away';
      label = 'In the air';
    } else if (f.aiming) {
      flag = 'throw';
      label = 'Toss now';
    } else if (f.gauge > 1) {
      flag = 'miss';
      label = 'Too late';
    } else if (f.ready && f.gauge > -2) label = 'Get ready';
    const line = f.done ? 'To ' + halts[r.next].name : names[(fresh?.address ?? f.next).shop];
    if (line !== this.last) this.line.textContent = this.last = line;
    if (label !== this.text) this.legend.textContent = this.text = label;
    if (flag !== this.cls) this.face.dataset.signal = this.cls = flag;
    this.position.style.transform = 'translateX(' + (25 * f.gauge).toFixed(1) + '%)';
    const marks = [f.stops.length, f.finished, f.delivered].join('-');
    if (marks !== this.lastMark) {
      this.lastMark = marks;
      this.count.setAttribute('aria-label', f.score + ' of ' + f.stops.length + ' delivered');
      this.count.innerHTML = f.stops
        .map(
          ({ bit }, i) =>
            `<i class="${f.delivered & bit ? 'posted' : i < f.finished ? 'failed' : ''}" aria-hidden="true">${f.delivered & bit ? '✓' : i < f.finished ? '×' : i + 1}</i>`,
        )
        .join('');
    }
  }
}

export function receipt(f: PaperRound, p: Passage) {
  const previous = p.subscribers;
  p.subscribers |= f.delivered;
  if (previous !== p.subscribers) p.save();
  if (previous !== wholeRound && p.subscribers === wholeRound)
    return 'Six doorsteps  ·  Penny’s stamp at the postcard shop';
  const score = f.score + ' / ' + f.stops.length;
  if (f.score === 0) return 'Watch for the gold flag. Try the return trip.';
  if (p.subscribers !== wholeRound) return score + ' delivered  ·  ' + roundCount(p.subscribers) + ' of 6 doorsteps';
  return (f.score === f.stops.length ? 'A perfect round' : 'Finch & Anchor') + '  ·  ' + score + ' delivered';
}
