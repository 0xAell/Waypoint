import { cash, type Mark, type Call, type Inspector } from '../core/service';
import { STOPS } from '../world/route';
import { crest, icon } from './glyphs';
import { picture, ridersSheet } from './riderbook';

export interface Report extends Inspector {
  night: number;
  served: number;
  streak: number;
  stamps: number;
  saved: boolean;
  best: boolean;
  money: number;
  total: string;
  rows: [string, string][];
  previous?: Mark;
  log: { id: string; name: string; mood: number; tip: number; line: string; stamp: boolean }[];
  calls: Call[];
}

function badge(on: boolean, i: number) {
  return `<svg viewBox="-16 -16 32 32" class="${on ? 'lit' : 'unlit'}" aria-hidden="true" style="--print:${0.08 * i + 0.075}s">
    <path fill="currentColor" d="M0 -15 4.3 -5.1 15 -4 6.9 3.1 9.2 13.6 0 8.2 -9.2 13.6 -6.9 3.1 -15 -4 -4.3 -5.1Z"/>
    <path fill="none" stroke="#15383e" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" d="M-5 -2 -2.8 3 0 -1 2.8 3 5 -2"/>
  </svg>`;
}

function takings(r: Report) {
  const prior = r.previous;
  const difference = prior ? r.money - prior.money : 0;
  const result = !prior
    ? ''
    : `<p class="r-compare">Earlier best for night ${r.night} <b>${cash(prior.money)}</b> · ${difference > 0 ? 'up ' : difference < 0 ? 'down ' : ''}${difference ? cash(Math.abs(difference)) : 'matched'}</p>`;
  return `<section class="r-till">
    <div class="total">
      <div><h3>Take-home pay</h3>${r.best ? '<span>New best</span>' : ''}</div><strong>${r.total}</strong>
    </div>
    <table aria-label="Receipts and fines"><tbody>
      ${r.rows.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}
    </tbody></table>
    ${result}
    <p class="r-inspect">${r.hint}</p>
  </section>`;
}

function people(r: Report) {
  return `<section class="r-party">
    <p class="r-intro">Earn a ticket at 80% mood. Every regular counts toward your rating, even those you leave behind.</p>
    <ol>${
      r.log
        .map(
          (l) => `<li>
      ${picture(l.id)}<div><div class="r-name"><b>${l.name}</b>${l.stamp ? `<small>${icon('ticket')} New</small>` : ''}</div>
        <p>${l.line}</p>
        <span class="r-outcome">${l.mood}% mood · ${l.tip ? cash(l.tip) + ' tip' : 'No tip'}</span>
      </div>
    </li>`,
        )
        .join('') || '<li>No unusual passengers tonight. Suspicious.</li>'
    }</ol>
    </section>`;
}

function timetable(r: Report) {
  return `<section class="r-calls">
    <p class="r-intro">Each on-time arrival earns $5. A precise stop is worth $2 to $5, depending on your streak.</p>
    <ol>${r.calls
      .map((c) => {
        const lateness = c.offset >= 10;
        const place = STOPS[c.leg % STOPS.length];
        return `<li class="${c.passed ? 'passed' : ''}"><small>${String(c.leg).padStart(2, '0')}</small>
        <span>${place.name}<em>${c.passed ? 'Missed' : c.precise ? 'Perfect stop' : 'Served'}</em></span>
        <strong class="${lateness || c.passed ? 'behind' : ''}">${c.passed ? '—' : lateness ? `${Math.round(c.offset)}s late` : 'On time'}</strong>
        <b>${cash(c.passed ? 0 : c.precise + (lateness ? 0 : 5))}</b></li>`;
      })
      .join('')}</ol>
  </section>`;
}

function inspection(r: Report) {
  const factors: [string, string, number][] = [
    ['Passenger mood', '50% of rating', r.moods],
    ['Comfort', '25% of rating', r.comfort],
    ['Punctuality', r.onTime + ' of ' + r.stops + ' on time · 25% of rating', Math.round((100 * r.onTime) / r.stops)],
  ];
  return `<section class="r-score"><h3>Inspection · ${r.points}/100</h3>
  ${factors
    .map(
      ([title, detail, pct]) => `<div class="r-factor"><b>${title}</b><span>${pct}%</span>
    <div><i style="width:${pct}%"></i></div>
    <small>${detail}</small></div>`,
    )
    .join('')}
  <p>Every $1 in fines costs 0.12 points. You paid <b>${cash(r.fines)}</b> in fines.</p>
  <p>Earn a second star at 45 points, a third at 62, a fourth at 77 and a fifth at 92. Whole points count toward your rating.</p>
  ${r.previous ? `<p>Your previous best on night ${r.night} was ${r.previous.stars} of 5 stars, with a best streak of ${r.previous.streak}.</p>` : ''}
  </section>`;
}

/** The closing page is a snapshot. A changed profile or an imported
 * journey must never rewrite what happened on this particular shift. */
export function morning(screen: HTMLElement, r: Report, next: () => void, again: () => void, home: () => void) {
  const art = document.querySelector<HTMLImageElement>('img[data-dawn]');
  const tabs = ['Takings', 'Riders', 'Stops', 'Rating'];
  screen.className = 'screen report on';
  screen.innerHTML = `<article class="r-wrap" aria-labelledby="r-title">
   <div class="r-portrait">
     <div class="r-cover"></div>
     <div class="r-heading">
       <div class="r-head">${crest}<span>Alderwick · Night ${r.night}</span></div>
       <h2 id="r-title">Shift report</h2>
       <div class="r-stars" role="img" aria-label="${r.stars} of 5 stars">${[1, 2, 3, 4, 5].map((i) => badge(i <= r.stars, i)).join('')}</div>
       <p class="r-verdict">${r.verdict}</p>
     </div>
   </div>
   <div class="r-statement">
     <div class="r-figures"><span>${r.served}/${r.stops} stops served</span><span>${r.streak} perfect in a row</span><span>${r.stamps} new ticket${r.stamps === 1 ? '' : 's'}</span></div>
     ${r.saved ? '' : '<p class="r-nosave">Storage unavailable. Progress lasts until you close this page.</p>'}
     <div class="r-sections" role="group" aria-label="Report sections">${tabs.map((label, i) => `<button data-review="${i}" aria-controls="review">${label}</button>`).join('')}</div>
     <div id="review" class="report-sheet" tabindex="0" role="region"></div>
   </div>
   <div class="r-btns">
     <button class="btn primary">Drive night ${Math.min(99999, r.night + 1)}</button>
     <button class="btn secondary">Repeat shift</button>
     <button class="text-link">Main menu</button>
   </div>
 </article>`;
  if (art) {
    const drawing = new Image();
    drawing.alt = '';
    drawing.src = art.src;
    screen.querySelector('.r-cover')!.append(drawing);
  }
  const pages = [takings, people, timetable, inspection];
  const leaf = screen.querySelector<HTMLElement>('.report-sheet')!;
  const choices = Array.from(screen.querySelectorAll<HTMLButtonElement>('[data-review]'));
  const turn = (n: number) => {
    choices.forEach((b, k) => b.setAttribute('aria-pressed', String(k === n)));
    leaf.setAttribute('aria-label', tabs[n]);
    leaf.innerHTML = pages[n](r);
    if (n === 1) ridersSheet(leaf);
    leaf.scrollTop = 0;
  };
  choices.forEach((b, n) => {
    b.onclick = () => turn(n);
    b.onkeydown = (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      event.stopPropagation();
      const i = (n + (event.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length;
      choices[i].focus();
      turn(i);
    };
  });
  turn(0);
  leaf.onkeydown = (e) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Space', 'Home', 'End'].includes(e.code)) e.stopPropagation();
  };
  const action = screen.querySelector<HTMLButtonElement>('.r-btns .primary')!;
  action.onclick = next;
  screen.querySelector<HTMLButtonElement>('.r-btns .secondary')!.onclick = again;
  screen.querySelector<HTMLButtonElement>('.r-btns .text-link')!.onclick = home;
  action.focus({ preventScroll: true });
}
