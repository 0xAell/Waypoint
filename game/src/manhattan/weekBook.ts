import { week, shiftLine, jobTime, evaluate, type Week } from './roster';
import { imprint } from './imprints';
import { driverName } from './recorder';
import { serviceName } from './patterns';
import { button, clock, options } from './sheet';
import { skies } from './skies';
import { readRelief } from './relief';
import { alignment, services } from './line';
import { run, manifest } from './schedule';
import type { RecordCard } from './duty';
import { crest } from '../ui/glyphs';
import { bindings } from '../core/bindings';
import './weekBook.css';

function printSlot(i: number) {
  const w = week[i];
  return `<span class="wk-mono">${w.day}<i> / </i>${services[w.line].code} · ${serviceName[w.pattern]}</span>`;
}
const request = (i: number) => week[i].request.replace('press F ', () => 'press ' + bindings.name('F') + ' ');
function margin(i: number) {
  const w = week[i];
  return `<blockquote class="wk-letter">“${w.letter}” <strong>— ${w.name}</strong></blockquote>`;
}
export function shiftReceipt(q: RecordCard, active: boolean, book: Week) {
  if (q.slot === undefined || !week[q.slot]) return '';
  const w = week[q.slot],
    mark = evaluate(q);
  const note = active ? w.name + ' · ' + request(q.slot) : mark.star ? margin(q.slot) : mark.reason;
  const update = active ? '' : book.temporary ? ' · This session only' : mark.star ? ' · Commended' : ' · Filed';
  return `<div class="wk-receipt">${imprint(q.slot)}<div>${printSlot(q.slot)}<span class="wk-stamp">${update}</span><div>${note}</div></div></div>`;
}
const summaries = week.map((w, i) => {
  const line = shiftLine(i);
  const riders = manifest(line, w.seed, +w.rest);
  return { count: riders.length, minutes: Math.round(run(line, alignment(line), riders, w.sky).at(-1)!.due / 60) };
});
export function desk(book: Week, selected: number, wheel: boolean, pedal: boolean) {
  const w = week[selected],
    slip = book.slips[selected];
  const line = shiftLine(selected);
  const tt = summaries[selected];
  const checkpoint = readRelief();
  const resume = checkpoint?.slot === selected ? checkpoint : undefined;
  const menu = week
    .map((job, i) => {
      const q = book.slips[i];
      const sign = q?.star ? '★' : q ? '✓' : '';
      const label = `<b>${i < 7 ? job.day.slice(0, 3) : `<span>Cover </span>${job.day.at(-1)}`}</b><span>${job.title}</span><em>${services[job.line].code}</em><time>${clock(jobTime(i), false)}</time><strong class="${q?.star ? 'wk-metal' : ''}" aria-label="${q?.star ? 'Commended' : q ? 'Completed' : 'Available'}">${sign}</strong>`;
      return (
        (i === 7 ? '<small class="wk-mono wk-extra">Extra board</small>' : '') +
        button('day-' + i, label, undefined, 'wk-row', selected === i)
      );
    })
    .join('');
  const name = book.enamel === 2 ? 'Gilt badge' : book.enamel ? 'Enamel badge' : 'One week on the line';
  return `<section class="ms-card wk-card">
  <header><span>Line 13<i>/</i>Roster</span>${button('dispatch', 'Dispatch', 'exit')}</header>
  <div class="wk-pages">
  <div class="wk-binder">
   <div class="wk-stat"><h2>First week</h2><div><b>${book.completed} / 7</b> complete</div></div>
   <div class="wk-list" role="group" aria-label="Select a shift">${menu}</div>
   <div class="wk-prize grade-${book.enamel}">${crest}<div><strong>${name}</strong><p>${book.enamel === 2 ? 'Your cab mug carries the gold crest.' : book.enamel ? 'A new mug in the cab. Earn all nine stars for gold.' : 'Finish the week in any order for a new cab mug.'}</p></div><span>★ ${book.stars}/9</span></div>
   ${book.temporary ? '<p class="wk-save">Storage is full or blocked. Progress is held for this session.</p>' : ''}
  </div>
  <aside class="wk-leaf">
   <div aria-live="polite" aria-atomic="true">
    <div class="wk-top">${imprint(selected)}<div>${printSlot(selected)}
    <h2>${w.title}</h2>
    <b>${clock(jobTime(selected), false)} · ${skies[w.sky].name} · ~${tt.minutes} min</b></div></div>
    <div class="wk-summary">${line.name} · ${line.calls.length + 1} calls · ${tt.count} riders</div>
    <div class="wk-route"><b>${w.name}</b><span>${w.from} → ${w.to}</span></div>
    <p class="wk-story">${w.slip}</p>
    <div class="wk-ticket"><div><b class="wk-mono">★ Passenger request</b><p>${request(selected)}</p></div>
    <small>For a star, drive at least half the route and serve every stop without contacts, red-light violations or recovery. Driving aids count.</small></div>
    ${slip ? `<div class="wk-signed"><b>Best ${slip.best}/100</b> · ${driverName(slip.driver)}${slip.solo !== undefined && slip.driver !== 'solo' ? ' · Full control ' + slip.solo : ''}${slip.helped ? ' · Reminder given' : ''}</div>` : ''}
    ${slip?.star ? margin(selected) : ''}
   </div>
   <div class="wk-go">
   ${options(wheel, pedal)}
   ${resume ? button('week-resume', 'Resume at ' + line.calls[resume.index].name, 'clock', 'ms-relief') : ''}
   <div class="ms-bottom ms-pull">
    ${button('clock-in', '<span>' + (resume ? 'Restart' : slip ? 'Replay' : 'Start shift') + '<small>Quick departure</small></span>', 'arrow', selected === 8 ? 'ms-operator' : 'ms-yes')}
    ${button('clock-cold', '<span>Operator shift<small>Cold start · manual controls</small></span>', undefined, selected === 8 ? 'ms-yes' : 'ms-operator')}
   </div>
   </div>
  </aside>
  </div>
 </section>`;
}
